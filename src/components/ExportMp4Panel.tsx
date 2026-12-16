import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Film,
  Loader2,
  XCircle,
} from 'lucide-react';
import {
  buildEpisodeTimeline,
  EpisodeTimeline,
  formatTimeMMSS,
} from '../engine/characters';
import {
  exportEpisodeToMp4,
  ExportProgress,
  ExportResult,
  getExportDimensions,
  ResolutionPreset,
} from '../engine/mp4Exporter';
import { BroadcastSettings } from '../engine/renderer';

interface ExportMp4PanelProps {
  timeline: EpisodeTimeline;
  selectedCharIds: string[];
  cutSpeed: number;
  includeIntroOutro: boolean;
  settings: BroadcastSettings;
  sfxEnabled: boolean;
  musicEnabled: boolean;
}

export const ExportMp4Panel: React.FC<ExportMp4PanelProps> = ({
  timeline,
  selectedCharIds,
  cutSpeed,
  includeIntroOutro,
  settings,
  sfxEnabled,
  musicEnabled,
}) => {
  const [resolution, setResolution] = useState<ResolutionPreset>('1080p');
  const [fps, setFps] = useState<30 | 60>(30);
  const [scope, setScope] = useState<'episode' | 'single'>('episode');
  const [audioMode, setAudioMode] = useState<'both' | 'sfx' | 'mute'>(
    sfxEnabled && musicEnabled ? 'both' : sfxEnabled ? 'sfx' : 'mute'
  );

  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [result, setResult] = useState<ExportResult | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
  }, [resultUrl]);

  const targetTimeline = React.useMemo(() => {
    if (scope === 'episode') return timeline;
    return buildEpisodeTimeline({
      selectedCharIds: [selectedCharIds[0] || 'rubi'],
      cutSpeedMultiplier: cutSpeed,
      includeIntroOutro,
    });
  }, [scope, timeline, selectedCharIds, cutSpeed, includeIntroOutro]);

  const dims = getExportDimensions(resolution, settings.format);

  const handleStartExport = async () => {
    setError(null);
    if (resultUrl) {
      URL.revokeObjectURL(resultUrl);
      setResultUrl(null);
    }
    setResult(null);
    setExporting(true);
    setProgress({ phase: 'audio', frame: 0, totalFrames: Math.ceil(targetTimeline.totalDuration * fps), percent: 1 });

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await exportEpisodeToMp4(
        {
          resolution,
          fps,
          timeline: targetTimeline,
          settings,
          audioOptions: {
            sfxEnabled: audioMode === 'both' || audioMode === 'sfx',
            musicEnabled: audioMode === 'both',
          },
        },
        (p) => setProgress(p),
        controller.signal
      );

      const url = URL.createObjectURL(res.blob);
      setResult(res);
      setResultUrl(url);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('Exportação cancelada pelo usuário.');
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'Não foi possível codificar o vídeo MP4 neste navegador.'
        );
      }
    } finally {
      setExporting(false);
      abortRef.current = null;
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  const handleDownload = () => {
    if (!resultUrl || !result) return;
    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = `cabelo-maluco-${resolution}-${settings.format === '9:16' ? 'shorts' : 'youtube'}.${result.extension}`;
    a.click();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
      {/* Left: Export Settings & Progress */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Exportar Animação em MP4 de Alta Resolução
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Renderização quadro a quadro em H.264 + AAC sem perda de frames, pronta para envio direto ao YouTube Kids.
          </p>
        </div>

        {/* Options Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-2">
              Resolução de Saída
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['720p', '720p HD'],
                  ['1080p', '1080p FHD'],
                  ['4k', '4K UHD'],
                ] as [ResolutionPreset, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  disabled={exporting}
                  onClick={() => setResolution(key)}
                  className={`px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    resolution === key
                      ? 'border-[#0B78C8] bg-sky-50 text-[#0B78C8]'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-2">
              Taxa de Quadros (FPS)
            </span>
            <div className="grid grid-cols-2 gap-2">
              {([30, 60] as const).map((rate) => (
                <button
                  key={rate}
                  type="button"
                  disabled={exporting}
                  onClick={() => setFps(rate)}
                  className={`px-3 py-2.5 rounded-lg border text-xs font-semibold font-mono transition-colors cursor-pointer ${
                    fps === rate
                      ? 'border-[#0B78C8] bg-sky-50 text-[#0B78C8]'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {rate} fps
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-2">
              Conteúdo do Vídeo
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={exporting}
                onClick={() => setScope('episode')}
                className={`px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  scope === 'episode'
                    ? 'border-[#0B78C8] bg-sky-50 text-[#0B78C8]'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                Episódio Completo ({timeline.segments.length})
              </button>
              <button
                type="button"
                disabled={exporting}
                onClick={() => setScope('single')}
                className={`px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  scope === 'single'
                    ? 'border-[#0B78C8] bg-sky-50 text-[#0B78C8]'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                Apenas 1º Personagem
              </button>
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-2">
              Trilha Sonora no MP4
            </span>
            <select
              disabled={exporting}
              value={audioMode}
              onChange={(e) => setAudioMode(e.target.value as 'both' | 'sfx' | 'mute')}
              className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0B78C8]"
            >
              <option value="both">Efeitos de Tesoura + Música Infantil</option>
              <option value="sfx">Apenas Efeitos Sonoros</option>
              <option value="mute">Sem Áudio (Mudo)</option>
            </select>
          </div>
        </div>

        {/* Spec Summary Strip */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 py-3 px-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
          <span>
            Dimensões:{' '}
            <strong className="font-mono tabular-nums text-slate-900">
              {dims.width}×{dims.height}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Duração:{' '}
            <strong className="font-mono tabular-nums text-slate-900">
              {formatTimeMMSS(targetTimeline.totalDuration)}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Total de frames:{' '}
            <strong className="font-mono tabular-nums text-slate-900">
              {Math.ceil(targetTimeline.totalDuration * fps)}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Formato: <strong className="text-slate-900">MP4 (H.264 / AAC)</strong>
          </span>
        </div>

        {/* Action / Progress */}
        {!exporting ? (
          <button
            type="button"
            onClick={handleStartExport}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#0B78C8] hover:bg-[#0967AC] text-white text-sm font-bold transition-colors cursor-pointer"
          >
            <Film className="w-4 h-4" />
            Gerar e Exportar MP4 ({dims.width}×{dims.height})
          </button>
        ) : (
          <div className="space-y-3 p-4 rounded-xl border border-sky-200 bg-sky-50/70">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
              <span className="inline-flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#0B78C8]" />
                {progress?.phase === 'audio'
                  ? 'Sintetizando trilha sonora e efeitos...'
                  : progress?.phase === 'finalizing'
                  ? 'Finalizando arquivo MP4...'
                  : `Renderizando frame ${progress?.frame ?? 0} de ${progress?.totalFrames ?? 0}`}
              </span>
              <span className="font-mono tabular-nums">{progress?.percent ?? 0}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-sky-100 overflow-hidden">
              <div
                className="h-full bg-[#0B78C8] transition-all duration-150"
                style={{ width: `${progress?.percent ?? 0}%` }}
              />
            </div>
            <button
              type="button"
              onClick={handleCancel}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:underline cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              Cancelar renderização
            </button>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Right: Exported MP4 Preview & Download */}
      <aside className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Arquivo Pronto</h3>
          <p className="text-xs text-slate-500">
            Reproduza e baixe o vídeo final após a renderização
          </p>
        </div>

        {result && resultUrl ? (
          <div className="space-y-4">
            <div className="rounded-xl overflow-hidden bg-slate-950 border border-slate-200">
              <video
                src={resultUrl}
                controls
                playsInline
                className="w-full max-h-[340px] object-contain"
              />
            </div>

            <div className="flex items-start gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <div>
                <div className="font-semibold">
                  Vídeo {result.extension.toUpperCase()} gerado com sucesso!
                </div>
                <div className="font-mono tabular-nums text-emerald-700 mt-0.5">
                  {result.width}×{result.height} · {(result.blob.size / (1024 * 1024)).toFixed(2)} MB
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownload}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Baixar {result.extension.toUpperCase()}
            </button>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center space-y-2">
            <Film className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-xs font-semibold text-slate-700">
              Nenhum vídeo renderizado ainda
            </p>
            <p className="text-xs text-slate-500">
              Escolha a resolução à esquerda e clique em Gerar e Exportar MP4.
            </p>
          </div>
        )}
      </aside>
    </div>
  );
};
