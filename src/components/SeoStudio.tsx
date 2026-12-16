import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  RefreshCw,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { CHARACTERS, EpisodeTimeline, formatTimeMMSS } from '../engine/characters';

export interface SeoData {
  title: string;
  alternativeTitles: string[];
  description: string;
  tags: string;
  hashtags: string[];
  thumbnailHooks: string[];
}

interface SeoStudioProps {
  channelName: string;
  format: '16:9' | '9:16';
  timeline: EpisodeTimeline;
  selectedCharIds: string[];
  thumbnailPreviewUrl: string | null;
  seoData: SeoData;
  onSeoChange: (next: SeoData) => void;
  onApplyHookToThumbnail: (hook: string) => void;
}

export function buildChaptersText(timeline: EpisodeTimeline): string {
  const lines: string[] = [];
  if (timeline.introDuration > 0) {
    lines.push('00:00 Abertura Cabelo Maluco');
  }
  timeline.segments.forEach((seg) => {
    lines.push(
      `${formatTimeMMSS(seg.startTime)} ${seg.char.name} (${seg.char.colorName} · ${seg.char.mood})`
    );
  });
  return lines.join('\n');
}

export function buildDefaultSeoData(
  channelName: string,
  timeline: EpisodeTimeline,
  selectedCharIds: string[],
  format: '16:9' | '9:16'
): SeoData {
  const chars = selectedCharIds
    .map((id) => CHARACTERS.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  const active = chars.length > 0 ? chars : [CHARACTERS[0]];
  const namesPreview = active
    .slice(0, 3)
    .map((c) => c.name)
    .join(', ');
  const chapters = buildChaptersText(timeline);
  const isShorts = format === '9:16';

  const title = isShorts
    ? `Cabelo Maluco! Cortando o Cabelo de ${active[0].name} #Shorts`
    : `Cabelo Maluco! Cortando ${active.length} Personagens Coloridos (${namesPreview})`;

  const alternativeTitles = [
    title,
    `Desenho Infantil Cabelo Maluco: Cores, Tesoura e Diversão!`,
    `Corte de Cabelo Divertido com ${namesPreview} | Vídeo Infantil`,
    `Aprendendo Cores e Emoções com Cabelo Maluco (${active.length} Personagens)`,
  ];

  const description = [
    `Venha se divertir com a turma de ${channelName || 'Cabelo Maluco'}! Neste episódio super colorido para crianças, nossa tesoura animada recorta as linhas pontilhadas e revela os cabelos mais malucos e divertidos.`,
    '',
    `Ideal para estimular a atenção, o reconhecimento das cores, formas de recorte (ondas, zigue-zague e reto) e expressões faciais de um jeito alegre e seguro.`,
    '',
    'Capítulos do Episódio:',
    chapters,
    '',
    'Inscreva-se no canal e acompanhe novos vídeos infantis educativos toda semana!',
    '',
    '#CabeloMaluco #DesenhoInfantil #YouTubeKids #CoresParaCrianças',
  ].join('\n');

  const baseTags = [
    'cabelo maluco',
    'desenho infantil',
    'youtube kids brasil',
    'corte de cabelo divertido',
    'aprender as cores',
    'coordenação motora infantil',
    'animação infantil',
    'vídeo para crianças',
    'tesoura infantil',
    'emoções para crianças',
    ...active.slice(0, 6).map((c) => `cabelo maluco ${c.name.toLowerCase()}`),
  ];

  // Trim tags to stay safely under 500 characters
  const keptTags: string[] = [];
  for (const tag of baseTags) {
    const candidate = [...keptTags, tag].join(', ');
    if (candidate.length <= 470) {
      keptTags.push(tag);
    }
  }

  return {
    title: title.slice(0, 100),
    alternativeTitles,
    description,
    tags: keptTags.join(', '),
    hashtags: ['#CabeloMaluco', '#DesenhoInfantil', '#YouTubeKids', '#CoresParaCrianças'],
    thumbnailHooks: ['CABELO MALUCO!', 'CORTE DIVERTIDO!', 'OLHA O CABELO!', 'SURPRESA GIGANTE!'],
  };
}

export const SeoStudio: React.FC<SeoStudioProps> = ({
  channelName,
  format,
  timeline,
  selectedCharIds,
  thumbnailPreviewUrl,
  seoData,
  onSeoChange,
  onApplyHookToThumbnail,
}) => {
  const [ageGroup, setAgeGroup] = useState('2 a 6 anos');
  const [contentAngle, setContentAngle] = useState('Cores, emoções e coordenação motora');
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const chaptersText = useMemo(() => buildChaptersText(timeline), [timeline]);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      // ignore
    }
  };

  const handleGenerateAi = async () => {
    setLoadingAi(true);
    setAiError(null);
    try {
      const charsPayload = selectedCharIds
        .map((id) => CHARACTERS.find((c) => c.id === id))
        .filter((c): c is NonNullable<typeof c> => Boolean(c))
        .map((c) => ({ name: c.name, mood: c.mood, colorName: c.colorName }));

      const res = await fetch('/api/seo/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channelName,
          characters: charsPayload,
          ageGroup,
          contentAngle,
          chaptersText,
          format,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao gerar SEO com Gemini.');
      }

      const tagsJoined = Array.isArray(data.tags) ? data.tags.join(', ').slice(0, 495) : seoData.tags;
      const titles = Array.isArray(data.titles) && data.titles.length > 0 ? data.titles : seoData.alternativeTitles;

      onSeoChange({
        title: String(titles[0] || seoData.title).slice(0, 100),
        alternativeTitles: titles.map(String),
        description: String(data.description || seoData.description),
        tags: tagsJoined,
        hashtags: Array.isArray(data.hashtags) ? data.hashtags.map(String) : seoData.hashtags,
        thumbnailHooks: Array.isArray(data.thumbnailHooks)
          ? data.thumbnailHooks.map(String)
          : seoData.thumbnailHooks,
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Falha na comunicação com o servidor.');
    } finally {
      setLoadingAi(false);
    }
  };

  const handleSyncChaptersAndTemplate = () => {
    onSeoChange(buildDefaultSeoData(channelName, timeline, selectedCharIds, format));
    setAiError(null);
  };

  const titleLen = seoData.title.length;
  const tagsLen = seoData.tags.length;

  const readinessChecks = [
    {
      label: 'Título legível e objetivo (até 70 caracteres)',
      ok: titleLen > 10 && titleLen <= 70,
      detail: `${titleLen} / 100 chars`,
    },
    {
      label: 'Capítulos com minutagem na descrição',
      ok: seoData.description.includes('00:'),
      detail: `${timeline.segments.length} personagens`,
    },
    {
      label: 'Tags dentro do limite do YouTube (até 500 chars)',
      ok: tagsLen > 40 && tagsLen <= 500,
      detail: `${tagsLen} / 500 chars`,
    },
    {
      label: 'Marcar no YouTube Studio: "Sim, é conteúdo para crianças" (COPPA)',
      ok: true,
      detail: 'Obrigatório',
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
      {/* Left: SEO Editor */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Otimizador de SEO YouTube Kids
            </h2>
            <p className="text-xs text-slate-500">
              Metadados em Português sincronizados com a ordem e minutagem do seu episódio
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSyncChaptersAndTemplate}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sincronizar Capítulos
            </button>
            <button
              type="button"
              onClick={handleGenerateAi}
              disabled={loadingAi}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B78C8] hover:bg-[#0967AC] disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" />
              {loadingAi ? 'Gerando com Gemini...' : 'Gerar SEO com Gemini'}
            </button>
          </div>
        </div>

        {/* Context Parameters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Faixa Etária Alvo
            </label>
            <select
              value={ageGroup}
              onChange={(e) => setAgeGroup(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B78C8]"
            >
              <option value="2 a 4 anos">2 a 4 anos (Pré-escolar)</option>
              <option value="2 a 6 anos">2 a 6 anos (Educação Infantil)</option>
              <option value="4 a 8 anos">4 a 8 anos (Criativo / DIY)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Foco do Conteúdo
            </label>
            <select
              value={contentAngle}
              onChange={(e) => setContentAngle(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B78C8]"
            >
              <option value="Cores, emoções e coordenação motora">
                Cores, emoções e coordenação motora
              </option>
              <option value="ASMR satisfatório de recorte infantil">
                ASMR satisfatório de recorte infantil
              </option>
              <option value="História divertida com personagens">
                História divertida com personagens
              </option>
            </select>
          </div>
        </div>

        {aiError && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <span>{aiError}</span>
          </div>
        )}

        {/* Title */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700">
              Título do Vídeo
            </label>
            <div className="flex items-center gap-3">
              <span
                className={`text-xs font-mono tabular-nums ${
                  titleLen > 70 ? 'text-amber-600 font-semibold' : 'text-slate-500'
                }`}
              >
                {titleLen} / 100
              </span>
              <button
                type="button"
                onClick={() => handleCopy('title', seoData.title)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B78C8] hover:underline cursor-pointer"
              >
                {copiedKey === 'title' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'title' ? 'Copiado' : 'Copiar'}
              </button>
            </div>
          </div>
          <input
            type="text"
            value={seoData.title}
            maxLength={100}
            onChange={(e) => onSeoChange({ ...seoData, title: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm font-semibold border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B78C8]"
          />
          {seoData.alternativeTitles.length > 1 && (
            <div className="space-y-1 pt-1">
              <span className="text-xs text-slate-500 font-medium">Sugestões alternativas:</span>
              <div className="flex flex-wrap gap-1.5">
                {seoData.alternativeTitles.map((alt, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => onSeoChange({ ...seoData, title: alt.slice(0, 100) })}
                    className="text-left px-2.5 py-1 text-xs rounded-md border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
                  >
                    {alt}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Description */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700">
              Descrição + Capítulos Automáticos
            </label>
            <button
              type="button"
              onClick={() => handleCopy('desc', seoData.description)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B78C8] hover:underline cursor-pointer"
            >
              {copiedKey === 'desc' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === 'desc' ? 'Copiado' : 'Copiar'}
            </button>
          </div>
          <textarea
            rows={8}
            value={seoData.description}
            onChange={(e) => onSeoChange({ ...seoData, description: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B78C8] leading-relaxed"
          />
        </div>

        {/* Tags */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700">
              Tags de Busca (separadas por vírgula)
            </label>
            <div className="flex items-center gap-3">
              <span
                className={`text-xs font-mono tabular-nums ${
                  tagsLen > 500 ? 'text-red-600 font-semibold' : 'text-slate-500'
                }`}
              >
                {tagsLen} / 500
              </span>
              <button
                type="button"
                onClick={() => handleCopy('tags', seoData.tags)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B78C8] hover:underline cursor-pointer"
              >
                {copiedKey === 'tags' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'tags' ? 'Copiado' : 'Copiar'}
              </button>
            </div>
          </div>
          <textarea
            rows={3}
            value={seoData.tags}
            onChange={(e) => onSeoChange({ ...seoData, tags: e.target.value })}
            className="w-full px-3.5 py-2.5 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B78C8]"
          />
        </div>

        {/* Thumbnail Hooks */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold text-slate-700">
            Frases de Impacto para Thumbnail (clique para aplicar na capa)
          </span>
          <div className="flex flex-wrap gap-2">
            {seoData.thumbnailHooks.map((hook, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onApplyHookToThumbnail(hook)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-[#0B78C8] hover:bg-sky-50 text-xs font-bold text-slate-800 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                {hook}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right: YouTube Feed Preview + Readiness */}
      <aside className="space-y-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Prévia no YouTube Kids</h3>
            <p className="text-xs text-slate-500">
              Como a sua thumbnail e título aparecem juntos no feed
            </p>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
            <div className="relative aspect-video bg-slate-900">
              {thumbnailPreviewUrl ? (
                <img
                  src={thumbnailPreviewUrl}
                  alt="Prévia da thumbnail"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                  Abra a aba Thumbnail para renderizar a capa
                </div>
              )}
              <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/85 text-white text-[11px] font-mono tabular-nums font-semibold">
                {formatTimeMMSS(timeline.totalDuration)}
              </span>
            </div>
            <div className="p-3.5 space-y-1.5">
              <p className="text-sm font-bold text-slate-900 line-clamp-2 leading-snug">
                {seoData.title || 'Cabelo Maluco'}
              </p>
              <p className="text-xs text-slate-500">
                {channelName || 'Turma do Cabelo Maluco'} · Conteúdo para crianças
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <h3 className="text-lg font-bold text-slate-900">Checklist de Publicação</h3>
          <ul className="space-y-2.5">
            {readinessChecks.map((item, i) => (
              <li key={i} className="flex items-start gap-2.5 text-xs">
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    item.ok ? 'text-emerald-600' : 'text-amber-500'
                  }`}
                />
                <div className="flex-1">
                  <div className="font-semibold text-slate-800">{item.label}</div>
                  <div className="text-slate-500 font-mono tabular-nums">{item.detail}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
};
