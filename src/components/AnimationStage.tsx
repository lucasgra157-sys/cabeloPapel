import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Film,
  Music,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Scissors,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { liveAudio } from '../engine/audioEngine';
import {
  buildGeometry,
  buildStripSpecs,
  CharacterAccessory,
  CHARACTERS,
  EpisodeTimeline,
  formatTimeMMSS,
} from '../engine/characters';
import {
  BroadcastSettings,
  clientToCharCoords,
  ManualInteractiveState,
  renderAutomatedFrame,
  renderManualFrame,
  StageTheme,
  VideoFormat,
} from '../engine/renderer';
import { CharThumbSvg } from './CharThumbSvg';

interface AnimationStageProps {
  timeline: EpisodeTimeline;
  selectedCharIds: string[];
  onToggleChar: (id: string) => void;
  onSelectPreset: (ids: string[]) => void;
  cutSpeed: number;
  onCutSpeedChange: (s: number) => void;
  includeIntroOutro: boolean;
  onToggleIntroOutro: (v: boolean) => void;
  settings: BroadcastSettings;
  onSettingsChange: (next: BroadcastSettings) => void;
  sfxEnabled: boolean;
  onToggleSfx: (v: boolean) => void;
  musicEnabled: boolean;
  onToggleMusic: (v: boolean) => void;
  onOpenExport: () => void;
}

export const AnimationStage: React.FC<AnimationStageProps> = ({
  timeline,
  selectedCharIds,
  onToggleChar,
  onSelectPreset,
  cutSpeed,
  onCutSpeedChange,
  includeIntroOutro,
  onToggleIntroOutro,
  settings,
  onSettingsChange,
  sfxEnabled,
  onToggleSfx,
  musicEnabled,
  onToggleMusic,
  onOpenExport,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'auto' | 'manual'>('auto');
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [loop, setLoop] = useState<boolean>(true);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [activeSegIdx, setActiveSegIdx] = useState<number>(0);

  // Manual interactive state
  const [manualCharId, setManualCharId] = useState<string>(selectedCharIds[0] || CHARACTERS[0].id);
  const manualStateRef = useRef<ManualInteractiveState | null>(null);
  const pointerDownRef = useRef(false);
  const lastManualPtRef = useRef<{ x: number; y: number } | null>(null);

  // Refs for RAF loop
  const timeRef = useRef<number>(0);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const loopRef = useRef<boolean>(loop);
  const timelineRef = useRef<EpisodeTimeline>(timeline);
  const settingsRef = useRef<BroadcastSettings>(settings);
  const sfxRef = useRef<boolean>(sfxEnabled);
  const musicRef = useRef<boolean>(musicEnabled);
  const modeRef = useRef<'auto' | 'manual'>(mode);
  const firedCuesRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);
  useEffect(() => {
    loopRef.current = loop;
  }, [loop]);
  useEffect(() => {
    timelineRef.current = timeline;
    if (timeRef.current > timeline.totalDuration) {
      timeRef.current = 0;
      setCurrentTime(0);
    }
    firedCuesRef.current.clear();
  }, [timeline]);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);
  useEffect(() => {
    sfxRef.current = sfxEnabled;
  }, [sfxEnabled]);
  useEffect(() => {
    musicRef.current = musicEnabled;
    if (isPlaying && mode === 'auto' && musicEnabled) {
      liveAudio.startMusicLoop(true);
    } else {
      liveAudio.stopMusicLoop();
    }
  }, [musicEnabled, isPlaying, mode]);
  useEffect(() => {
    modeRef.current = mode;
    if (mode === 'manual') {
      liveAudio.stopMusicLoop();
    }
  }, [mode]);

  // Initialize manual state when manualCharId changes
  const resetManualState = React.useCallback((charId: string) => {
    const ch = CHARACTERS.find((c) => c.id === charId) || CHARACTERS[0];
    const geo = buildGeometry(ch);
    const idx = Math.max(1, CHARACTERS.findIndex((c) => c.id === ch.id) + 1);
    const strips = buildStripSpecs(ch, geo, idx);
    manualStateRef.current = {
      char: ch,
      geo,
      strips,
      cutProgress: geo.L.slice(1, geo.n + 1).map((pts) => new Array<number>(pts.length).fill(0)),
      lineDone: new Array<boolean>(geo.n).fill(false),
      stripFreeAt: new Array<number | null>(geo.m).fill(null),
      scissorPos: null,
      scissorDir: 90,
      scissorTravel: 0,
      finishedAt: null,
      boingAt: null,
    };
  }, []);

  useEffect(() => {
    resetManualState(manualCharId);
  }, [manualCharId, resetManualState]);

  // Main Animation Loop (handles both Auto Timeline and Manual Physics)
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const canvas = canvasRef.current;
      if (canvas) {
        const isVert = settingsRef.current.format === '9:16';
        const targetW = isVert ? 720 : 1280;
        const targetH = isVert ? 1280 : 720;
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          if (modeRef.current === 'auto') {
            const tl = timelineRef.current;
            if (isPlayingRef.current) {
              const prevT = timeRef.current;
              let nextT = prevT + dt;

              // Check sound cues crossed in [prevT, nextT]
              if (sfxRef.current) {
                for (const seg of tl.segments) {
                  for (const lw of seg.lineWindows) {
                    const key = `snip_${seg.charIndex}_${lw.lineIdx}`;
                    if (prevT < lw.end && nextT >= lw.end && !firedCuesRef.current.has(key)) {
                      firedCuesRef.current.add(key);
                      liveAudio.playSnip(true);
                    }
                  }
                  const fanKey = `fan_${seg.charIndex}`;
                  if (
                    prevT < seg.celebrateStart &&
                    nextT >= seg.celebrateStart &&
                    !firedCuesRef.current.has(fanKey)
                  ) {
                    firedCuesRef.current.add(fanKey);
                    liveAudio.playFanfare(true);
                  }
                }
              }

              if (nextT >= tl.totalDuration) {
                if (loopRef.current) {
                  nextT = 0;
                  firedCuesRef.current.clear();
                } else {
                  nextT = tl.totalDuration - 0.01;
                  setIsPlaying(false);
                  liveAudio.stopMusicLoop();
                }
              }

              timeRef.current = nextT;
              setCurrentTime(nextT);
            }

            const evalResult = renderAutomatedFrame(
              ctx,
              targetW,
              targetH,
              tl,
              timeRef.current,
              settingsRef.current
            );
            setActiveSegIdx(evalResult.segmentIndex);
          } else if (manualStateRef.current) {
            renderManualFrame(
              ctx,
              targetW,
              targetH,
              manualStateRef.current,
              now / 1000,
              settingsRef.current
            );
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      liveAudio.stopMusicLoop();
    };
  }, []);

  const handlePlayPause = () => {
    liveAudio.unlock();
    if (timeRef.current >= timeline.totalDuration - 0.05) {
      timeRef.current = 0;
      setCurrentTime(0);
      firedCuesRef.current.clear();
    }
    setIsPlaying((prev) => !prev);
  };

  const handleRestart = () => {
    liveAudio.unlock();
    if (mode === 'manual') {
      resetManualState(manualCharId);
      return;
    }
    timeRef.current = 0;
    setCurrentTime(0);
    firedCuesRef.current.clear();
    setIsPlaying(true);
  };

  const handleScrub = (val: number) => {
    timeRef.current = val;
    setCurrentTime(val);
    firedCuesRef.current.clear();
  };

  const jumpToTime = (sec: number) => {
    liveAudio.unlock();
    setMode('auto');
    timeRef.current = sec;
    setCurrentTime(sec);
    firedCuesRef.current.clear();
    setIsPlaying(true);
  };

  // Manual Pointer Cutting Handlers
  const cutManualAt = (pt: { x: number; y: number }) => {
    const st = manualStateRef.current;
    if (!st || st.finishedAt !== null) return;
    const R2 = 22 * 22;
    const nowSec = performance.now() / 1000;
    let newlyCompletedLine = false;

    for (let li = 0; li < st.geo.n; li++) {
      if (st.lineDone[li]) continue;
      const pts = st.geo.L[li + 1];
      let cutCount = 0;
      for (let i = 0; i < pts.length; i++) {
        if (!st.cutProgress[li][i]) {
          const dx = pts[i].x - pt.x;
          const dy = pts[i].y - pt.y;
          if (dx * dx + dy * dy < R2) {
            st.cutProgress[li][i] = 1;
          }
        }
        if (st.cutProgress[li][i]) cutCount++;
      }
      if (cutCount / pts.length >= 0.9) {
        st.lineDone[li] = true;
        st.cutProgress[li].fill(1);
        newlyCompletedLine = true;
      }
    }

    if (newlyCompletedLine) {
      let fresh = false;
      let allFree = true;
      st.strips.forEach((_, k) => {
        const lOk = k === 0 || st.lineDone[k - 1];
        const rOk = k === st.geo.n || st.lineDone[k];
        if (st.stripFreeAt[k] === null && lOk && rOk) {
          st.stripFreeAt[k] = nowSec;
          fresh = true;
        }
        if (st.stripFreeAt[k] === null) allFree = false;
      });
      if (fresh) liveAudio.playSnip(sfxEnabled);
      if (allFree && st.finishedAt === null) {
        st.finishedAt = nowSec;
        st.scissorPos = null;
        liveAudio.playFanfare(sfxEnabled);
      }
    }
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode !== 'manual') return;
    liveAudio.unlock();
    const canvas = canvasRef.current;
    const st = manualStateRef.current;
    if (!canvas || !st) return;

    const pt = clientToCharCoords(
      e.clientX,
      e.clientY,
      canvas.getBoundingClientRect(),
      canvas.width,
      canvas.height
    );

    if (st.finishedAt !== null) {
      st.boingAt = performance.now() / 1000;
      liveAudio.playSnip(sfxEnabled);
      return;
    }

    pointerDownRef.current = true;
    lastManualPtRef.current = pt;
    st.scissorPos = pt;
    cutManualAt(pt);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode !== 'manual') return;
    const canvas = canvasRef.current;
    const st = manualStateRef.current;
    if (!canvas || !st) return;

    const pt = clientToCharCoords(
      e.clientX,
      e.clientY,
      canvas.getBoundingClientRect(),
      canvas.width,
      canvas.height
    );

    if (st.scissorPos) {
      const dx = pt.x - st.scissorPos.x;
      const dy = pt.y - st.scissorPos.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 2) {
        const target = (Math.atan2(dy, dx) * 180) / Math.PI;
        const diff = ((target - st.scissorDir + 540) % 360) - 180;
        st.scissorDir += diff * 0.35;
        st.scissorTravel += dist;
      }
    }
    st.scissorPos = st.finishedAt !== null ? null : pt;

    if (pointerDownRef.current && st.finishedAt === null) {
      const prev = lastManualPtRef.current;
      if (prev) {
        const dx = pt.x - prev.x;
        const dy = pt.y - prev.y;
        const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6));
        for (let s = 1; s <= steps; s++) {
          cutManualAt({ x: prev.x + (dx * s) / steps, y: prev.y + (dy * s) / steps });
        }
      } else {
        cutManualAt(pt);
      }
      lastManualPtRef.current = pt;
    }
  };

  const handleCanvasPointerUp = () => {
    pointerDownRef.current = false;
    lastManualPtRef.current = null;
  };

  const activeSeg = timeline.segments[activeSegIdx] || null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
      {/* Left: Video Stage & Player Controls */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        {/* Top Stage Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <span className="font-semibold text-slate-900">
              {mode === 'auto'
                ? activeSeg
                  ? `${activeSeg.char.name} · ${activeSeg.char.mood}`
                  : 'Episódio YouTube Kids'
                : `Modo Manual · ${CHARACTERS.find((c) => c.id === manualCharId)?.name}`}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums font-mono text-xs text-slate-500">
              {settings.format === '16:9' ? '1920×1080' : '1080×1920'}
            </span>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setMode('auto')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'auto'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Animação Automática
            </button>
            <button
              type="button"
              onClick={() => setMode('manual')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'manual'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Scissors className="w-3.5 h-3.5" />
              Cortar Manual
            </button>
          </div>
        </div>

        {/* Canvas Viewport */}
        <div className="relative bg-slate-900 rounded-xl overflow-hidden flex items-center justify-center">
          <canvas
            ref={canvasRef}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerLeave={() => {
              handleCanvasPointerUp();
              if (manualStateRef.current) manualStateRef.current.scissorPos = null;
            }}
            className={`block bg-slate-950 touch-none select-none ${
              settings.format === '16:9'
                ? 'w-full aspect-video'
                : 'h-[540px] w-auto max-w-full aspect-[9/16]'
            } ${mode === 'manual' ? 'cursor-none' : 'cursor-default'}`}
          />
        </div>

        {/* Transport & Timeline */}
        {mode === 'auto' ? (
          <div className="space-y-3 pt-1">
            {/* Scrubber with chapter markers */}
            <div className="space-y-1.5">
              <div className="relative flex items-center">
                <input
                  type="range"
                  min={0}
                  max={Math.max(0.1, timeline.totalDuration)}
                  step={0.05}
                  value={currentTime}
                  onChange={(e) => handleScrub(parseFloat(e.target.value))}
                  aria-label="Linha do tempo do episódio"
                  className="w-full accent-[#0B78C8] cursor-pointer h-2"
                />
              </div>
              <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-500">
                <span>{formatTimeMMSS(currentTime)}</span>
                <span>
                  {timeline.segments.length} personagens · {formatTimeMMSS(timeline.totalDuration)}
                </span>
              </div>
            </div>

            {/* Playback Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePlayPause}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B78C8] hover:bg-[#0967AC] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {isPlaying ? 'Pausar' : 'Reproduzir'}
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Reiniciar
                </button>
                <button
                  type="button"
                  onClick={() => setLoop((v) => !v)}
                  aria-pressed={loop}
                  className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    loop
                      ? 'border-[#0B78C8] bg-sky-50 text-[#0B78C8]'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Repeat className="w-4 h-4" />
                  Loop
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {[0.75, 1, 1.5, 2].map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => onCutSpeedChange(sp)}
                      className={`px-2.5 py-1 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer ${
                        cutSpeed === sp
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {sp}x
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => onToggleSfx(!sfxEnabled)}
                  aria-pressed={sfxEnabled}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    sfxEnabled
                      ? 'border-slate-300 bg-slate-50 text-slate-900'
                      : 'border-slate-200 text-slate-500'
                  }`}
                >
                  {sfxEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  Efeitos
                </button>

                <button
                  type="button"
                  onClick={() => onToggleMusic(!musicEnabled)}
                  aria-pressed={musicEnabled}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    musicEnabled
                      ? 'border-slate-300 bg-slate-50 text-slate-900'
                      : 'border-slate-200 text-slate-500'
                  }`}
                >
                  <Music className="w-3.5 h-3.5" />
                  Música
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-sm text-slate-600">
              Arraste a tesoura sobre as linhas pontilhadas no palco ou clique em outro personagem ao lado.
            </p>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Recomeçar Personagem
            </button>
          </div>
        )}
      </div>

      {/* Right: Playlist & YouTube Kids Channel Layout Controls */}
      <aside className="space-y-5">
        {/* Character Playlist Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Elenco do Episódio</h2>
              <p className="text-xs text-slate-500">
                {selectedCharIds.length} de {CHARACTERS.length} selecionados · Clique para editar ou pular
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectPreset(CHARACTERS.map((c) => c.id))}
              className="px-2.5 py-1 text-xs font-semibold rounded-md border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
            >
              Todos ({CHARACTERS.length})
            </button>
            <button
              type="button"
              onClick={() =>
                onSelectPreset(['lala', 'tuto', 'zuzu', 'miau', 'donato', 'belinha'])
              }
              className="px-2.5 py-1 text-xs font-semibold rounded-md border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 cursor-pointer"
            >
              Novos Cortes &amp; Acessórios (6)
            </button>
            <button
              type="button"
              onClick={() =>
                onSelectPreset(
                  CHARACTERS.filter((c) => c.material && c.material !== 'paper').map((c) => c.id)
                )
              }
              className="px-2.5 py-1 text-xs font-semibold rounded-md border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 cursor-pointer"
            >
              Feltro, Lã &amp; Tecido (
              {CHARACTERS.filter((c) => c.material && c.material !== 'paper').length})
            </button>
            <button
              type="button"
              onClick={() => onSelectPreset(CHARACTERS.slice(0, 4).map((c) => c.id))}
              className="px-2.5 py-1 text-xs font-semibold rounded-md border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
            >
              Rápido (4)
            </button>
            <button
              type="button"
              onClick={() => onSelectPreset([selectedCharIds[0] || CHARACTERS[0].id])}
              className="px-2.5 py-1 text-xs font-semibold rounded-md border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
            >
              Solo (1)
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2.5">
            {CHARACTERS.map((ch) => {
              const isSelected = selectedCharIds.includes(ch.id);
              const seg = timeline.segments.find((s) => s.char.id === ch.id);
              const isActive =
                mode === 'auto'
                  ? activeSeg?.char.id === ch.id
                  : manualCharId === ch.id;

              return (
                <div key={ch.id} className="relative group">
                  <button
                    type="button"
                    onClick={() => {
                      if (mode === 'manual') {
                        setManualCharId(ch.id);
                      } else if (seg) {
                        jumpToTime(seg.startTime);
                      } else {
                        onToggleChar(ch.id);
                      }
                    }}
                    title={`${ch.name} (${ch.mood})`}
                    className={`w-full rounded-xl overflow-hidden border-2 transition-transform hover:scale-[1.03] cursor-pointer ${
                      isActive
                        ? 'border-slate-900 ring-2 ring-[#0B78C8]/40'
                        : isSelected
                        ? 'border-slate-200'
                        : 'border-transparent opacity-45 grayscale-[40%]'
                    }`}
                  >
                    <CharThumbSvg
                      char={ch}
                      accessoryOverride={settings.accessoryOverrides?.[ch.id]}
                      className="w-full h-auto block"
                    />
                  </button>

                  {/* Toggle checkbox in top-right */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleChar(ch.id);
                    }}
                    aria-label={isSelected ? `Remover ${ch.name} do episódio` : `Incluir ${ch.name} no episódio`}
                    className={`absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow-xs transition-colors cursor-pointer ${
                      isSelected ? 'bg-emerald-600 text-white' : 'bg-slate-300 text-slate-600'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Active Character Accessory Selector */}
          {(() => {
            const focusedChar =
              mode === 'manual'
                ? CHARACTERS.find((c) => c.id === manualCharId)
                : activeSeg?.char ||
                  CHARACTERS.find((c) => c.id === selectedCharIds[0]) ||
                  CHARACTERS[0];
            if (!focusedChar) return null;
            const currentAcc =
              settings.accessoryOverrides?.[focusedChar.id] ??
              focusedChar.accessory ??
              'none';
            return (
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-slate-700 truncate">
                  Acessório de {focusedChar.name}
                </span>
                <select
                  value={currentAcc}
                  onChange={(e) => {
                    const nextVal = e.target.value as CharacterAccessory;
                    onSettingsChange({
                      ...settings,
                      accessoryOverrides: {
                        ...(settings.accessoryOverrides || {}),
                        [focusedChar.id]: nextVal,
                      },
                    });
                  }}
                  className="px-2.5 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0B78C8]"
                >
                  <option value="none">Sem acessório</option>
                  <option value="crown">Coroa Real</option>
                  <option value="glasses">Óculos Divertidos</option>
                  <option value="bow">Laço de Fita</option>
                  <option value="catears">Orelhinhas de Gato</option>
                  <option value="headphones">Fone de Ouvido DJ</option>
                  <option value="mustache">Bigode Estiloso</option>
                  <option value="flower">Florzinha</option>
                  <option value="bowtie">Gravata Borboleta</option>
                  <option value="starclip">Presilha de Estrela</option>
                </select>
              </div>
            );
          })()}
        </div>

        {/* YouTube Kids Channel Broadcast Settings */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Layout YouTube Kids</h2>
            <p className="text-xs text-slate-500">
              Personalize a identidade visual gravada no vídeo MP4
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nome do Canal
              </label>
              <input
                type="text"
                value={settings.channelName}
                onChange={(e) =>
                  onSettingsChange({ ...settings, channelName: e.target.value })
                }
                placeholder="Ex: Turma do Cabelo Maluco"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B78C8]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Título na Abertura
              </label>
              <input
                type="text"
                value={settings.episodeTitle}
                onChange={(e) =>
                  onSettingsChange({ ...settings, episodeTitle: e.target.value })
                }
                placeholder="Ex: Hora de Cortar e Soltar os Cabelos!"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B78C8]"
              />
            </div>

            {/* Format */}
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                Formato do Vídeo
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(['16:9', '9:16'] as VideoFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => onSettingsChange({ ...settings, format: fmt })}
                    className={`px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      settings.format === fmt
                        ? 'border-[#0B78C8] bg-sky-50 text-[#0B78C8]'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {fmt === '16:9' ? '16:9 YouTube' : '9:16 Shorts'}
                  </button>
                ))}
              </div>
            </div>

            {/* Stage Theme */}
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                Cenário do Palco
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['sky', 'Céu Ensolarado'],
                    ['notebook', 'Caderno Criativo'],
                    ['rainbow', 'Arco-Íris'],
                    ['night', 'Noite Mágica'],
                  ] as [StageTheme, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onSettingsChange({ ...settings, theme: key })}
                    className={`px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      settings.theme === key
                        ? 'border-[#0B78C8] bg-sky-50 text-[#0B78C8]'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Toggles */}
            <div className="pt-1 space-y-2 text-xs text-slate-700">
              <label className="flex items-center justify-between cursor-pointer">
                <span>Abertura e encerramento ("Inscreva-se")</span>
                <input
                  type="checkbox"
                  checked={includeIntroOutro}
                  onChange={(e) => onToggleIntroOutro(e.target.checked)}
                  className="accent-[#0B78C8] w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span>Selo do canal no vídeo</span>
                <input
                  type="checkbox"
                  checked={settings.showChannelBadge}
                  onChange={(e) =>
                    onSettingsChange({ ...settings, showChannelBadge: e.target.checked })
                  }
                  className="accent-[#0B78C8] w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span>Placa de nome e progresso</span>
                <input
                  type="checkbox"
                  checked={settings.showCharNameplate}
                  onChange={(e) =>
                    onSettingsChange({ ...settings, showCharNameplate: e.target.checked })
                  }
                  className="accent-[#0B78C8] w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span>Chuva de confetes ao finalizar</span>
                <input
                  type="checkbox"
                  checked={settings.showConfetti}
                  onChange={(e) =>
                    onSettingsChange({ ...settings, showConfetti: e.target.checked })
                  }
                  className="accent-[#0B78C8] w-4 h-4"
                />
              </label>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenExport}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <Film className="w-4 h-4" />
            Exportar Animação em MP4
          </button>
        </div>
      </aside>
    </div>
  );
};
