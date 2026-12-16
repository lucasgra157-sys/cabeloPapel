import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import { AudioOptions, renderEpisodeAudioBuffer } from './audioEngine';
import { EpisodeTimeline } from './characters';
import { BroadcastSettings, renderAutomatedFrame } from './renderer';

export type ResolutionPreset = '1080p' | '720p' | '4k';

export interface ExportConfig {
  resolution: ResolutionPreset;
  fps: 30 | 60;
  timeline: EpisodeTimeline;
  settings: BroadcastSettings;
  audioOptions: AudioOptions;
}

export interface ExportProgress {
  phase: 'audio' | 'video' | 'finalizing';
  frame: number;
  totalFrames: number;
  percent: number;
}

export interface ExportResult {
  blob: Blob;
  mimeType: string;
  extension: 'mp4' | 'webm';
  width: number;
  height: number;
  durationSec: number;
  usedFallback: boolean;
}

export function getExportDimensions(
  resolution: ResolutionPreset,
  format: '16:9' | '9:16'
): { width: number; height: number } {
  const isVertical = format === '9:16';
  if (resolution === '4k') {
    return isVertical ? { width: 2160, height: 3840 } : { width: 3840, height: 2160 };
  }
  if (resolution === '720p') {
    return isVertical ? { width: 720, height: 1280 } : { width: 1280, height: 720 };
  }
  return isVertical ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 };
}

async function pickSupportedVideoCodec(width: number, height: number, fps: number, bitrate: number) {
  if (typeof VideoEncoder === 'undefined') return null;

  const candidates = [
    'avc1.640033', // High L5.1 (supports 4K)
    'avc1.640028', // High L4.0 (supports 1080p)
    'avc1.4d0028', // Main L4.0
    'avc1.420028', // Baseline L4.0
    'avc1.42E01F', // Baseline L3.1
  ];

  for (const codec of candidates) {
    try {
      const support = await VideoEncoder.isConfigSupported({
        codec,
        width,
        height,
        bitrate,
        framerate: fps,
      });
      if (support.supported) {
        return codec;
      }
    } catch {
      // try next
    }
  }
  return null;
}

async function isAacSupported(sampleRate: number, numberOfChannels: number): Promise<boolean> {
  if (typeof AudioEncoder === 'undefined') return false;
  try {
    const support = await AudioEncoder.isConfigSupported({
      codec: 'mp4a.40.2',
      sampleRate,
      numberOfChannels,
      bitrate: 128_000,
    });
    return Boolean(support.supported);
  } catch {
    return false;
  }
}

export async function exportEpisodeToMp4(
  config: ExportConfig,
  onProgress: (p: ExportProgress) => void,
  signal?: AbortSignal
): Promise<ExportResult> {
  const { width, height } = getExportDimensions(config.resolution, config.settings.format);
  const fps = config.fps;
  const totalFrames = Math.max(1, Math.ceil(config.timeline.totalDuration * fps));
  const bitrate =
    config.resolution === '4k'
      ? 22_000_000
      : config.resolution === '1080p'
      ? 10_000_000
      : 5_000_000;

  const videoCodec = await pickSupportedVideoCodec(width, height, fps, bitrate);

  // WebCodecs + mp4-muxer fast deterministic path
  if (videoCodec) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Falha ao inicializar contexto Canvas 2D para exportação.');

    onProgress({ phase: 'audio', frame: 0, totalFrames, percent: 2 });

    let audioBuffer: AudioBuffer | null = null;
    const sampleRate = 48000;
    const aacOk = await isAacSupported(sampleRate, 2);

    if (aacOk && (config.audioOptions.sfxEnabled || config.audioOptions.musicEnabled)) {
      audioBuffer = await renderEpisodeAudioBuffer(
        config.timeline,
        config.audioOptions,
        sampleRate
      );
    }

    const target = new ArrayBufferTarget();
    const muxer = new Muxer({
      target,
      video: {
        codec: 'avc',
        width,
        height,
      },
      audio: audioBuffer
        ? {
            codec: 'aac',
            numberOfChannels: 2,
            sampleRate,
          }
        : undefined,
      fastStart: 'in-memory',
      firstTimestampBehavior: 'offset',
    });

    let encoderError: Error | null = null;

    const videoEncoder = new VideoEncoder({
      output: (chunk, meta) => {
        muxer.addVideoChunk(chunk, meta);
      },
      error: (err) => {
        encoderError = err instanceof Error ? err : new Error(String(err));
      },
    });

    videoEncoder.configure({
      codec: videoCodec,
      width,
      height,
      bitrate,
      framerate: fps,
      avc: { format: 'avc' },
    });

    let audioEncoder: AudioEncoder | null = null;
    if (audioBuffer) {
      audioEncoder = new AudioEncoder({
        output: (chunk, meta) => {
          muxer.addAudioChunk(chunk, meta);
        },
        error: (err) => {
          encoderError = err instanceof Error ? err : new Error(String(err));
        },
      });
      audioEncoder.configure({
        codec: 'mp4a.40.2',
        sampleRate,
        numberOfChannels: 2,
        bitrate: 128_000,
      });

      // Encode audio buffer in 1024-frame planar Float32 AudioData chunks
      const ch0 = audioBuffer.getChannelData(0);
      const ch1 = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : ch0;
      const chunkFrames = 1024;
      for (let offset = 0; offset < audioBuffer.length; offset += chunkFrames) {
        if (signal?.aborted) throw new DOMException('Exportação cancelada', 'AbortError');
        const count = Math.min(chunkFrames, audioBuffer.length - offset);
        const planar = new Float32Array(count * 2);
        planar.set(ch0.subarray(offset, offset + count), 0);
        planar.set(ch1.subarray(offset, offset + count), count);

        const audioData = new AudioData({
          format: 'f32-planar',
          sampleRate,
          numberOfChannels: 2,
          numberOfFrames: count,
          timestamp: Math.round((offset / sampleRate) * 1_000_000),
          data: planar,
        });
        audioEncoder.encode(audioData);
        audioData.close();
      }
    }

    // Encode deterministic video frames
    const frameDurationUs = Math.round(1_000_000 / fps);
    for (let i = 0; i < totalFrames; i++) {
      if (signal?.aborted) {
        try {
          videoEncoder.close();
          audioEncoder?.close();
        } catch {
          // ignore
        }
        throw new DOMException('Exportação cancelada', 'AbortError');
      }
      if (encoderError) throw encoderError;

      const t = i / fps;
      renderAutomatedFrame(ctx, width, height, config.timeline, t, config.settings);

      const frame = new VideoFrame(canvas, {
        timestamp: i * frameDurationUs,
        duration: frameDurationUs,
      });

      const keyFrame = i % (fps * 2) === 0;
      videoEncoder.encode(frame, { keyFrame });
      frame.close();

      // Backpressure + UI yield every 6 frames so browser stays responsive
      if (videoEncoder.encodeQueueSize > 8 || i % 6 === 0) {
        while (videoEncoder.encodeQueueSize > 12) {
          await new Promise((r) => setTimeout(r, 8));
        }
        onProgress({
          phase: 'video',
          frame: i + 1,
          totalFrames,
          percent: Math.min(96, Math.round(4 + ((i + 1) / totalFrames) * 92)),
        });
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    onProgress({ phase: 'finalizing', frame: totalFrames, totalFrames, percent: 98 });

    await videoEncoder.flush();
    videoEncoder.close();

    if (audioEncoder) {
      await audioEncoder.flush();
      audioEncoder.close();
    }

    if (encoderError) throw encoderError;

    muxer.finalize();
    const blob = new Blob([target.buffer], { type: 'video/mp4' });

    onProgress({ phase: 'finalizing', frame: totalFrames, totalFrames, percent: 100 });

    return {
      blob,
      mimeType: 'video/mp4',
      extension: 'mp4',
      width,
      height,
      durationSec: config.timeline.totalDuration,
      usedFallback: false,
    };
  }

  // Fallback: MediaRecorder real-time capture if WebCodecs VideoEncoder H.264 is unsupported
  return exportViaMediaRecorderFallback(config, width, height, onProgress, signal);
}

async function exportViaMediaRecorderFallback(
  config: ExportConfig,
  width: number,
  height: number,
  onProgress: (p: ExportProgress) => void,
  signal?: AbortSignal
): Promise<ExportResult> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Falha ao inicializar canvas.');

  const mimeCandidates = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm',
  ];
  const chosenMime =
    mimeCandidates.find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) ||
    'video/webm';

  const stream = canvas.captureStream(config.fps);
  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(stream, {
    mimeType: chosenMime,
    videoBitsPerSecond: 8_000_000,
  });

  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  const stopped = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });

  recorder.start(250);

  const totalFrames = Math.ceil(config.timeline.totalDuration * config.fps);
  const startWall = performance.now();

  for (let i = 0; i < totalFrames; i++) {
    if (signal?.aborted) {
      recorder.stop();
      throw new DOMException('Exportação cancelada', 'AbortError');
    }
    const t = i / config.fps;
    renderAutomatedFrame(ctx, width, height, config.timeline, t, config.settings);

    onProgress({
      phase: 'video',
      frame: i + 1,
      totalFrames,
      percent: Math.round(((i + 1) / totalFrames) * 98),
    });

    const targetMs = ((i + 1) / config.fps) * 1000;
    const elapsed = performance.now() - startWall;
    const wait = Math.max(0, targetMs - elapsed);
    await new Promise((r) => setTimeout(r, wait));
  }

  recorder.stop();
  await stopped;

  const isMp4 = chosenMime.includes('mp4');
  const blob = new Blob(chunks, { type: chosenMime });
  onProgress({ phase: 'finalizing', frame: totalFrames, totalFrames, percent: 100 });

  return {
    blob,
    mimeType: chosenMime,
    extension: isMp4 ? 'mp4' : 'webm',
    width,
    height,
    durationSec: config.timeline.totalDuration,
    usedFallback: true,
  };
}
