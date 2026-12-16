import { useEffect, useMemo, useState } from 'react';
import { AnimationStage } from './components/AnimationStage';
import { ExportMp4Panel } from './components/ExportMp4Panel';
import { buildDefaultSeoData, SeoData, SeoStudio } from './components/SeoStudio';
import { ThumbnailStudio } from './components/ThumbnailStudio';
import { buildEpisodeTimeline, CHARACTERS } from './engine/characters';
import { BroadcastSettings } from './engine/renderer';
import { renderThumbnail, ThumbnailConfig } from './engine/thumbnailRenderer';

type StudioTab = 'studio' | 'thumbnail' | 'seo' | 'export';

export default function App() {
  const [activeTab, setActiveTab] = useState<StudioTab>('studio');

  // Episode Choreography State (default 6 vibrant characters for punchy pacing, user can toggle all 12)
  const [selectedCharIds, setSelectedCharIds] = useState<string[]>(
    CHARACTERS.slice(0, 6).map((c) => c.id)
  );
  const [cutSpeed, setCutSpeed] = useState<number>(1);
  const [includeIntroOutro, setIncludeIntroOutro] = useState<boolean>(true);
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(true);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(true);

  const [broadcastSettings, setBroadcastSettings] = useState<BroadcastSettings>({
    channelName: 'Turma do Cabelo Maluco',
    episodeTitle: 'Hora de Cortar e Soltar os Cabelos!',
    theme: 'sky',
    format: '16:9',
    showChannelBadge: true,
    showCharNameplate: true,
    showSubscribeCta: true,
    showConfetti: true,
  });

  const timeline = useMemo(
    () =>
      buildEpisodeTimeline({
        selectedCharIds,
        cutSpeedMultiplier: cutSpeed,
        includeIntroOutro,
      }),
    [selectedCharIds, cutSpeed, includeIntroOutro]
  );

  // Thumbnail Studio State
  const [thumbnailConfig, setThumbnailConfig] = useState<ThumbnailConfig>({
    template: 'explosao',
    palette: 'solar',
    textStyle: 'placas',
    primaryCharId: 'rubi',
    secondaryCharId: 'bino',
    headline: 'CABELO MALUCO!',
    subheadline: 'CORTE SUPER DIVERTIDO',
    badgeText: 'NOVO EPISÓDIO',
    showArrow: true,
    showBigScissor: true,
  });

  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState<string | null>(null);

  // Render initial thumbnail preview so SEO feed preview is always populated
  useEffect(() => {
    let cancelled = false;
    const renderPreview = () => {
      if (cancelled) return;
      const off = document.createElement('canvas');
      off.width = 1280;
      off.height = 720;
      const ctx = off.getContext('2d');
      if (ctx) {
        renderThumbnail(ctx, thumbnailConfig);
        try {
          setThumbnailPreviewUrl(off.toDataURL('image/jpeg', 0.85));
        } catch {
          // ignore
        }
      }
    };
    renderPreview();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(renderPreview);
    }
    return () => {
      cancelled = true;
    };
  }, [thumbnailConfig]);

  // SEO State
  const [seoData, setSeoData] = useState<SeoData>(() =>
    buildDefaultSeoData(
      'Turma do Cabelo Maluco',
      buildEpisodeTimeline({
        selectedCharIds: CHARACTERS.slice(0, 6).map((c) => c.id),
        cutSpeedMultiplier: 1,
        includeIntroOutro: true,
      }),
      CHARACTERS.slice(0, 6).map((c) => c.id),
      '16:9'
    )
  );

  const handleToggleChar = (id: string) => {
    setSelectedCharIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev; // Keep at least 1 character
        return prev.filter((x) => x !== id);
      }
      // Preserve canonical character ordering
      const nextSet = new Set([...prev, id]);
      return CHARACTERS.filter((c) => nextSet.has(c.id)).map((c) => c.id);
    });
  };

  const handleApplyHookToThumbnail = (hook: string) => {
    setThumbnailConfig((prev) => ({ ...prev, headline: hook.toUpperCase() }));
    setActiveTab('thumbnail');
  };

  const navItems: { id: StudioTab; label: string }[] = [
    { id: 'studio', label: 'Animação' },
    { id: 'thumbnail', label: 'Thumbnail' },
    { id: 'seo', label: 'SEO Kids' },
    { id: 'export', label: 'Exportar MP4' },
  ];

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-slate-900 flex flex-col">
      {/* Clean 3-Zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <a
            href="#studio"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('studio');
            }}
            className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Cabelo Maluco Studio
          </a>

          {/* Zone 2: Clean single-line text nav links */}
          <nav
            aria-label="Navegação do Estúdio"
            className="flex items-center gap-5 sm:gap-7 overflow-x-auto"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#0B78C8]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 bottom-0 h-0.5 bg-[#0B78C8]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="hidden sm:flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('export')}
              className="px-4 py-2 rounded-lg bg-[#0B78C8] hover:bg-[#0967AC] text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Exportar MP4
            </button>
          </div>
        </div>
      </header>

      {/* Main Studio Workspace */}
      <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'studio' && (
          <AnimationStage
            timeline={timeline}
            selectedCharIds={selectedCharIds}
            onToggleChar={handleToggleChar}
            onSelectPreset={setSelectedCharIds}
            cutSpeed={cutSpeed}
            onCutSpeedChange={setCutSpeed}
            includeIntroOutro={includeIntroOutro}
            onToggleIntroOutro={setIncludeIntroOutro}
            settings={broadcastSettings}
            onSettingsChange={setBroadcastSettings}
            sfxEnabled={sfxEnabled}
            onToggleSfx={setSfxEnabled}
            musicEnabled={musicEnabled}
            onToggleMusic={setMusicEnabled}
            onOpenExport={() => setActiveTab('export')}
          />
        )}

        {activeTab === 'thumbnail' && (
          <ThumbnailStudio
            config={thumbnailConfig}
            onChange={setThumbnailConfig}
            hookSuggestions={seoData.thumbnailHooks}
            onPreviewDataUrl={setThumbnailPreviewUrl}
          />
        )}

        {activeTab === 'seo' && (
          <SeoStudio
            channelName={broadcastSettings.channelName}
            format={broadcastSettings.format}
            timeline={timeline}
            selectedCharIds={selectedCharIds}
            thumbnailPreviewUrl={thumbnailPreviewUrl}
            seoData={seoData}
            onSeoChange={setSeoData}
            onApplyHookToThumbnail={handleApplyHookToThumbnail}
          />
        )}

        {activeTab === 'export' && (
          <ExportMp4Panel
            timeline={timeline}
            selectedCharIds={selectedCharIds}
            cutSpeed={cutSpeed}
            includeIntroOutro={includeIntroOutro}
            settings={broadcastSettings}
            sfxEnabled={sfxEnabled}
            musicEnabled={musicEnabled}
          />
        )}
      </main>
    </div>
  );
}
