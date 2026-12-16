import React, { useEffect, useRef } from 'react';
import { Download, Sparkles } from 'lucide-react';
import { CHARACTERS } from '../engine/characters';
import {
  renderThumbnail,
  ThumbnailConfig,
  ThumbnailPalette,
  ThumbnailTemplate,
  ThumbnailTextStyle,
} from '../engine/thumbnailRenderer';

interface ThumbnailStudioProps {
  config: ThumbnailConfig;
  onChange: (next: ThumbnailConfig) => void;
  hookSuggestions: string[];
  onPreviewDataUrl?: (dataUrl: string) => void;
}

const QUICK_HOOKS = [
  'CABELO MALUCO!',
  'CORTE DIVERTIDO!',
  'OLHA O CABELO!',
  'SURPRESA GIGANTE!',
  '12 CORES LOUCAS!',
];

export const ThumbnailStudio: React.FC<ThumbnailStudioProps> = ({
  config,
  onChange,
  hookSuggestions,
  onPreviewDataUrl,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const draw = () => {
      if (cancelled) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      renderThumbnail(ctx, config);

      if (onPreviewDataUrl) {
        try {
          onPreviewDataUrl(canvas.toDataURL('image/jpeg', 0.85));
        } catch {
          // ignore
        }
      }
    };

    draw();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(draw);
    }
    return () => {
      cancelled = true;
    };
  }, [config, onPreviewDataUrl]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `thumbnail-cabelo-maluco-${config.primaryCharId}.png`;
    a.click();
  };

  const allHooks = Array.from(new Set([...hookSuggestions, ...QUICK_HOOKS])).slice(0, 6);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
      {/* Left: Live 1280x720 Preview */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Thumbnail YouTube Kids
            </h2>
            <p className="text-xs text-slate-500">
              Resolução nativa 1280×720 px · Alto contraste para celular e TV
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B78C8] hover:bg-[#0967AC] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Baixar PNG (1280×720)
          </button>
        </div>

        <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
          <canvas
            ref={canvasRef}
            className="block w-full aspect-video h-auto"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs font-semibold text-slate-500 flex items-center gap-1 mr-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            Chamadas rápidas:
          </span>
          {allHooks.map((hook) => (
            <button
              key={hook}
              type="button"
              onClick={() => onChange({ ...config, headline: hook })}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                config.headline === hook
                  ? 'border-[#0B78C8] bg-sky-50 text-[#0B78C8]'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {hook}
            </button>
          ))}
        </div>
      </div>

      {/* Right: Thumbnail Controls */}
      <aside className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Personalizar Capa</h3>
          <p className="text-xs text-slate-500">
            Ajuste composição, cores, texto de impacto e personagens
          </p>
        </div>

        {/* Template */}
        <div>
          <span className="block text-xs font-semibold text-slate-700 mb-1.5">
            Modelo de Composição
          </span>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ['explosao', 'Explosão'],
                ['antes_depois', 'Antes/Depois'],
                ['turma', 'Trio Turma'],
              ] as [ThumbnailTemplate, string][]
            ).map(([tpl, label]) => (
              <button
                key={tpl}
                type="button"
                onClick={() => onChange({ ...config, template: tpl })}
                className={`px-2.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  config.template === tpl
                    ? 'border-[#0B78C8] bg-sky-50 text-[#0B78C8]'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Text Style */}
        <div>
          <span className="block text-xs font-semibold text-slate-700 mb-1.5">
            Estilo do Texto
          </span>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ['placas', 'Faixas'],
                ['contorno', 'Contorno'],
                ['pop3d', '3D Pop'],
              ] as [ThumbnailTextStyle, string][]
            ).map(([st, label]) => (
              <button
                key={st}
                type="button"
                onClick={() => onChange({ ...config, textStyle: st })}
                className={`px-2.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  config.textStyle === st
                    ? 'border-[#0B78C8] bg-sky-50 text-[#0B78C8]'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Palette */}
        <div>
          <span className="block text-xs font-semibold text-slate-700 mb-1.5">
            Paleta Vibrante
          </span>
          <div className="grid grid-cols-4 gap-2">
            {(
              [
                ['solar', 'Solar', '#0B78C8'],
                ['chiclete', 'Roxo', '#9333EA'],
                ['floresta', 'Verde', '#10B981'],
                ['arcoiris', 'Laranja', '#F97316'],
              ] as [ThumbnailPalette, string, string][]
            ).map(([pal, label, swatch]) => (
              <button
                key={pal}
                type="button"
                onClick={() => onChange({ ...config, palette: pal })}
                className={`flex flex-col items-center gap-1 p-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  config.palette === pal
                    ? 'border-slate-900 bg-slate-50 text-slate-900'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span
                  className="w-5 h-5 rounded-full border border-slate-900/20"
                  style={{ backgroundColor: swatch }}
                />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Text Fields */}
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Texto Principal (2 a 3 palavras)
            </label>
            <input
              type="text"
              value={config.headline}
              onChange={(e) => onChange({ ...config, headline: e.target.value })}
              maxLength={32}
              className="w-full px-3 py-2 text-sm font-semibold border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B78C8]"
            />
          </div>

          {config.template !== 'antes_depois' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Subtítulo de Apoio
              </label>
              <input
                type="text"
                value={config.subheadline}
                onChange={(e) => onChange({ ...config, subheadline: e.target.value })}
                maxLength={36}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B78C8]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Selo de Destaque (Topo)
            </label>
            <input
              type="text"
              value={config.badgeText}
              onChange={(e) => onChange({ ...config, badgeText: e.target.value })}
              maxLength={24}
              placeholder="Ex: NOVO EPISÓDIO"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B78C8]"
            />
          </div>
        </div>

        {/* Character Selectors */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Personagem Principal
            </label>
            <select
              value={config.primaryCharId}
              onChange={(e) => onChange({ ...config, primaryCharId: e.target.value })}
              className="w-full px-2.5 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0B78C8]"
            >
              {CHARACTERS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.colorName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Personagem Secundário
            </label>
            <select
              value={config.secondaryCharId}
              onChange={(e) => onChange({ ...config, secondaryCharId: e.target.value })}
              className="w-full px-2.5 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0B78C8]"
            >
              {CHARACTERS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.colorName})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Prop Toggles */}
        <div className="pt-1 space-y-2 text-xs text-slate-700">
          <label className="flex items-center justify-between cursor-pointer">
            <span>Tesoura gigante chamativa</span>
            <input
              type="checkbox"
              checked={config.showBigScissor}
              onChange={(e) =>
                onChange({ ...config, showBigScissor: e.target.checked })
              }
              className="accent-[#0B78C8] w-4 h-4"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span>Seta vermelha apontando para o cabelo</span>
            <input
              type="checkbox"
              checked={config.showArrow}
              onChange={(e) => onChange({ ...config, showArrow: e.target.checked })}
              className="accent-[#0B78C8] w-4 h-4"
            />
          </label>
        </div>
      </aside>
    </div>
  );
};
