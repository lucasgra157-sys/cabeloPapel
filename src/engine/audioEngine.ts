import { EpisodeTimeline } from './characters';

export interface AudioOptions {
  sfxEnabled: boolean;
  musicEnabled: boolean;
}

class LiveAudioEngine {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  private stepIdx = 0;

  private ensureContext(): AudioContext | null {
    try {
      if (!this.ctx) {
        const Ctor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return null;
        this.ctx = new Ctor();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public unlock() {
    this.ensureContext();
  }

  public playSnip(enabled = true) {
    if (!enabled) return;
    const ac = this.ensureContext();
    if (!ac) return;
    scheduleSnip(ac, ac.currentTime);
  }

  public playFanfare(enabled = true) {
    if (!enabled) return;
    const ac = this.ensureContext();
    if (!ac) return;
    scheduleFanfare(ac, ac.currentTime);
  }

  public startMusicLoop(enabled: boolean) {
    this.stopMusicLoop();
    if (!enabled) return;
    const ac = this.ensureContext();
    if (!ac) return;

    const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 659.25, 523.25, 392.0];
    const playStep = () => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const freq = melody[this.stepIdx % melody.length];
      scheduleMarimbaNote(this.ctx, this.ctx.currentTime, freq, 0.16, 0.032);
      if (this.stepIdx % 2 === 0) {
        scheduleMarimbaNote(this.ctx, this.ctx.currentTime, freq * 0.5, 0.22, 0.022);
      }
      this.stepIdx++;
    };

    playStep();
    this.musicTimer = window.setInterval(playStep, 320);
  }

  public stopMusicLoop() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const liveAudio = new LiveAudioEngine();

function scheduleTone(
  ctx: BaseAudioContext,
  startTime: number,
  freq: number,
  dur: number,
  type: OscillatorType,
  vol: number
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(vol, startTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + dur + 0.03);
}

function scheduleMarimbaNote(
  ctx: BaseAudioContext,
  startTime: number,
  freq: number,
  dur: number,
  vol: number
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, startTime);
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(vol, startTime + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + dur + 0.02);
}

export function scheduleSnip(ctx: BaseAudioContext, when: number) {
  scheduleTone(ctx, when, 1900, 0.05, 'square', 0.035);
  scheduleTone(ctx, when + 0.07, 1300, 0.06, 'square', 0.035);
}

export function scheduleFanfare(ctx: BaseAudioContext, when: number) {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    scheduleTone(ctx, when + i * 0.11, f, 0.18, 'triangle', 0.07);
  });
}

export async function renderEpisodeAudioBuffer(
  timeline: EpisodeTimeline,
  options: AudioOptions,
  sampleRate = 48000
): Promise<AudioBuffer | null> {
  if (!options.sfxEnabled && !options.musicEnabled) {
    return null;
  }

  const totalFrames = Math.max(1, Math.ceil(timeline.totalDuration * sampleRate));
  const offline = new OfflineAudioContext(2, totalFrames, sampleRate);

  // Cheerful marimba background loop
  if (options.musicEnabled) {
    const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 659.25, 523.25, 392.0];
    const stepSec = 0.32;
    let step = 0;
    for (let t = 0.1; t < timeline.totalDuration - 0.3; t += stepSec) {
      const freq = melody[step % melody.length];
      scheduleMarimbaNote(offline, t, freq, 0.17, 0.036);
      if (step % 2 === 0) {
        scheduleMarimbaNote(offline, t, freq * 0.5, 0.24, 0.024);
      }
      step++;
    }
  }

  // Exact SFX synchronized to timeline
  if (options.sfxEnabled) {
    if (timeline.introDuration > 0) {
      scheduleFanfare(offline, 0.25);
    }

    for (const seg of timeline.segments) {
      for (const lw of seg.lineWindows) {
        scheduleSnip(offline, lw.end);
      }
      scheduleFanfare(offline, seg.celebrateStart);
      // Extra boing snip mid-celebration
      scheduleSnip(offline, seg.celebrateStart + 1.15);
    }

    const outroStart = timeline.totalDuration - timeline.outroDuration;
    if (timeline.outroDuration > 0) {
      scheduleFanfare(offline, outroStart + 0.1);
    }
  }

  return offline.startRendering();
}
