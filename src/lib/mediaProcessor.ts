import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import { spawn } from 'child_process';

const DEFAULT_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes safety cap

export interface MediaMetadata {
  durationSec: number;
  width: number;
  height: number;
  fps: number;
  aspectRatio: string;
  videoCodec: string | null;
  audioCodec: string | null;
  hasAudio: boolean;
  formatName: string;
  sizeBytes: number;
}

export class ProcessCancelledError extends Error {
  constructor(message = 'Media process cancelled') {
    super(message);
    this.name = 'ProcessCancelledError';
  }
}

/**
 * Runs a binary safely without shell interpolation (shell: false),
 * enforcing timeout and cooperative AbortSignal cancellation.
 */
function runProcess(
  command: string,
  args: string[],
  options: { timeoutMs?: number; signal?: AbortSignal } = {}
): Promise<{ stdout: string; stderr: string }> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  return new Promise((resolve, reject) => {
    if (options.signal?.aborted) {
      return reject(new ProcessCancelledError());
    }

    const child = spawn(command, args, {
      shell: false,
      windowsHide: true,
    });

    let stdout = '';
    let stderr = '';
    let settled = false;

    const cleanup = () => {
      clearTimeout(timer);
      options.signal?.removeEventListener('abort', onAbort);
    };

    const killChild = () => {
      try {
        child.kill('SIGTERM');
        setTimeout(() => {
          try {
            if (!child.killed) child.kill('SIGKILL');
          } catch {}
        }, 1500);
      } catch {}
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      killChild();
      reject(new ProcessCancelledError());
    };

    options.signal?.addEventListener('abort', onAbort);

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      killChild();
      reject(new Error(`${command} timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString('utf8');
    });

    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });

    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    });

    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (code === 0) {
        resolve({ stdout, stderr });
      } else {
        reject(new Error(`${command} exited with code ${code}: ${stderr.slice(-500)}`));
      }
    });
  });
}

function assertPositiveNumber(val: number, label: string) {
  if (!Number.isFinite(val) || val < 0) {
    throw new Error(`Invalid ${label}: ${val}`);
  }
}

export async function probeMedia(inputPath: string, signal?: AbortSignal): Promise<MediaMetadata> {
  const { stdout } = await runProcess(
    'ffprobe',
    ['-v', 'quiet', '-print_format', 'json', '-show_format', '-show_streams', inputPath],
    { timeoutMs: 30_000, signal }
  );

  const parsed = JSON.parse(stdout || '{}');
  const streams: any[] = Array.isArray(parsed.streams) ? parsed.streams : [];
  const videoStream = streams.find((s) => s.codec_type === 'video');
  const audioStream = streams.find((s) => s.codec_type === 'audio');
  const format = parsed.format || {};

  const width = Number(videoStream?.width || 0);
  const height = Number(videoStream?.height || 0);
  let fps = 0;
  if (typeof videoStream?.r_frame_rate === 'string' && videoStream.r_frame_rate.includes('/')) {
    const [num, den] = videoStream.r_frame_rate.split('/').map(Number);
    if (den > 0) fps = Math.round((num / den) * 100) / 100;
  }

  return {
    durationSec: Math.round(Number(format.duration || 0) * 1000) / 1000,
    width,
    height,
    fps,
    aspectRatio: width && height ? `${width}:${height}` : 'unknown',
    videoCodec: videoStream?.codec_name || null,
    audioCodec: audioStream?.codec_name || null,
    hasAudio: Boolean(audioStream),
    formatName: String(format.format_name || 'unknown'),
    sizeBytes: Number(format.size || 0),
  };
}

export async function extractAudio(
  inputPath: string,
  outputWavPath: string,
  signal?: AbortSignal
): Promise<void> {
  await runProcess(
    'ffmpeg',
    [
      '-y',
      '-i',
      inputPath,
      '-vn',
      '-acodec',
      'pcm_s16le',
      '-ar',
      '16000',
      '-ac',
      '1',
      outputWavPath,
    ],
    { signal }
  );
}

export type AudioExportFormat = 'mp3' | 'wav' | 'aac' | 'm4a' | 'ogg';

function getAudioCodecArgs(format: AudioExportFormat, bitrateKbps = 192, sampleRate = 44100): string[] {
  const safeBr = Math.min(320, Math.max(64, Math.round(bitrateKbps)));
  const safeSr = [16000, 22050, 44100, 48000].includes(sampleRate) ? sampleRate : 44100;
  switch (format) {
    case 'wav':
      return ['-acodec', 'pcm_s16le', '-ar', String(safeSr)];
    case 'aac':
      return ['-acodec', 'aac', '-b:a', `${safeBr}k`, '-ar', String(safeSr), '-f', 'adts'];
    case 'm4a':
      return ['-acodec', 'aac', '-b:a', `${safeBr}k`, '-ar', String(safeSr), '-movflags', '+faststart'];
    case 'ogg':
      return ['-acodec', 'libvorbis', '-b:a', `${safeBr}k`, '-ar', String(safeSr)];
    case 'mp3':
    default:
      return ['-acodec', 'libmp3lame', '-b:a', `${safeBr}k`, '-ar', String(safeSr)];
  }
}

export async function extractAudioToFormat(params: {
  inputPath: string;
  outputPath: string;
  format: AudioExportFormat;
  startSec?: number;
  durationSec?: number;
  bitrateKbps?: number;
  sampleRate?: number;
  signal?: AbortSignal;
}): Promise<void> {
  const args: string[] = ['-y'];
  if (typeof params.startSec === 'number' && params.startSec > 0) {
    args.push('-ss', String(params.startSec));
  }
  args.push('-i', params.inputPath, '-vn');
  if (typeof params.durationSec === 'number' && params.durationSec > 0) {
    args.push('-t', String(params.durationSec));
  }
  args.push(...getAudioCodecArgs(params.format, params.bitrateKbps, params.sampleRate), params.outputPath);
  await runProcess('ffmpeg', args, { signal: params.signal });
}

export interface AudioTransformOptions {
  inputPath: string;
  outputPath: string;
  format: AudioExportFormat;
  startSec?: number;
  durationSec?: number;
  volume?: number; // 0.0 to 3.0
  fadeInSec?: number;
  fadeOutSec?: number;
  totalDurationSec?: number;
  speed?: number; // 0.5 to 2.0
  noiseReduction?: boolean;
  normalize?: boolean;
  silenceRemoval?: boolean;
  compression?: boolean;
  echoReduction?: boolean;
  eqPreset?: 'none' | 'voice_clarity' | 'warm' | 'bright';
  bitrateKbps?: number;
  sampleRate?: number;
  signal?: AbortSignal;
}

export async function processAudioTransform(opts: AudioTransformOptions): Promise<void> {
  const args: string[] = ['-y'];
  if (typeof opts.startSec === 'number' && opts.startSec > 0) {
    args.push('-ss', String(opts.startSec));
  }
  args.push('-i', opts.inputPath, '-vn');
  if (typeof opts.durationSec === 'number' && opts.durationSec > 0) {
    args.push('-t', String(opts.durationSec));
  }

  const filters: string[] = [];
  if (opts.noiseReduction) {
    filters.push('highpass=f=80', 'afftdn=nf=-25');
  }
  if (opts.echoReduction) {
    filters.push('aecho=0.8:0.88:6:0.15');
  }
  if (opts.eqPreset === 'voice_clarity') {
    filters.push('equalizer=f=3000:width_type=q:width=1.5:g=4', 'equalizer=f=180:width_type=q:width=1.2:g=-2');
  } else if (opts.eqPreset === 'warm') {
    filters.push('equalizer=f=200:width_type=q:width=1.0:g=3');
  } else if (opts.eqPreset === 'bright') {
    filters.push('equalizer=f=6000:width_type=q:width=1.2:g=3.5');
  }
  if (opts.compression) {
    filters.push('acompressor=threshold=-18dB:ratio=3:attack=10:release=120');
  }
  if (opts.silenceRemoval) {
    filters.push('silenceremove=start_periods=1:start_silence=0.3:start_threshold=-40dB:stop_periods=-1:stop_duration=0.6:stop_threshold=-40dB');
  }
  if (opts.normalize) {
    filters.push('loudnorm=I=-14:TP=-1.5:LRA=11');
  }
  if (typeof opts.volume === 'number' && Number.isFinite(opts.volume) && Math.abs(opts.volume - 1) > 0.01) {
    const vol = Math.min(3, Math.max(0, opts.volume));
    filters.push(`volume=${vol.toFixed(2)}`);
  }
  if (typeof opts.speed === 'number' && Number.isFinite(opts.speed) && Math.abs(opts.speed - 1) > 0.01) {
    const spd = Math.min(2, Math.max(0.5, opts.speed));
    filters.push(`atempo=${spd.toFixed(2)}`);
  }
  if (typeof opts.fadeInSec === 'number' && opts.fadeInSec > 0) {
    filters.push(`afade=t=in:st=0:d=${Math.min(15, opts.fadeInSec).toFixed(2)}`);
  }
  if (typeof opts.fadeOutSec === 'number' && opts.fadeOutSec > 0 && opts.totalDurationSec && opts.totalDurationSec > opts.fadeOutSec) {
    const dur = opts.durationSec && opts.durationSec > 0 ? opts.durationSec : opts.totalDurationSec;
    const st = Math.max(0, dur - opts.fadeOutSec);
    filters.push(`afade=t=out:st=${st.toFixed(2)}:d=${Math.min(15, opts.fadeOutSec).toFixed(2)}`);
  }

  if (filters.length > 0) {
    args.push('-af', filters.join(','));
  }
  args.push(...getAudioCodecArgs(opts.format, opts.bitrateKbps, opts.sampleRate), opts.outputPath);
  await runProcess('ffmpeg', args, { signal: opts.signal });
}

export async function mixAudioTracks(params: {
  tracks: Array<{
    inputPath: string;
    volume: number;
    delayMs?: number;
    isVoiceover?: boolean;
  }>;
  outputPath: string;
  format: AudioExportFormat;
  duckBackground?: boolean;
  normalize?: boolean;
  bitrateKbps?: number;
  signal?: AbortSignal;
}): Promise<void> {
  if (!params.tracks.length) {
    throw new Error('At least one audio track is required for mixing');
  }

  const args: string[] = ['-y'];
  for (const t of params.tracks) {
    args.push('-i', t.inputPath);
  }

  if (params.tracks.length === 1) {
    const t = params.tracks[0];
    const vol = Math.min(3, Math.max(0, t.volume));
    const af: string[] = [`volume=${vol.toFixed(2)}`];
    if (params.normalize) af.push('loudnorm=I=-14:TP=-1.5:LRA=11');
    args.push('-vn', '-af', af.join(','));
  } else {
    const filterParts: string[] = [];
    const mixLabels: string[] = [];
    params.tracks.forEach((t, idx) => {
      const vol = Math.min(3, Math.max(0, t.volume));
      const delay = Math.max(0, Math.round(t.delayMs || 0));
      const effectiveVol = params.duckBackground && !t.isVoiceover ? vol * 0.45 : vol;
      const label = `a${idx}`;
      const chain = delay > 0 ? `volume=${effectiveVol.toFixed(2)},adelay=${delay}|${delay}` : `volume=${effectiveVol.toFixed(2)}`;
      filterParts.push(`[${idx}:a]${chain}[${label}]`);
      mixLabels.push(`[${label}]`);
    });
    const normChain = params.normalize ? ',loudnorm=I=-14:TP=-1.5:LRA=11' : '';
    filterParts.push(`${mixLabels.join('')}amix=inputs=${params.tracks.length}:duration=longest:dropout_transition=2${normChain}[aout]`);
    args.push('-vn', '-filter_complex', filterParts.join(';'), '-map', '[aout]');
  }

  args.push(...getAudioCodecArgs(params.format, params.bitrateKbps), params.outputPath);
  await runProcess('ffmpeg', args, { signal: params.signal });
}

export async function computeAudioWaveformPeaks(
  inputPath: string,
  buckets = 64,
  signal?: AbortSignal
): Promise<number[]> {
  const safeBuckets = Math.min(256, Math.max(16, Math.round(buckets)));
  return new Promise((resolve, reject) => {
    const child = spawn(
      'ffmpeg',
      ['-i', inputPath, '-vn', '-ac', '1', '-ar', '4000', '-f', 's16le', 'pipe:1'],
      { shell: false, windowsHide: true }
    );
    const chunks: Buffer[] = [];
    const timer = setTimeout(() => {
      try { child.kill('SIGKILL'); } catch {}
      reject(new Error('Waveform computation timed out'));
    }, 30_000);

    if (signal) {
      signal.addEventListener('abort', () => {
        clearTimeout(timer);
        try { child.kill('SIGKILL'); } catch {}
        reject(new ProcessCancelledError());
      }, { once: true });
    }

    child.stdout.on('data', (c: Buffer) => chunks.push(c));
    child.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code !== 0) return reject(new Error(`ffmpeg waveform exited with ${code}`));
      const raw = Buffer.concat(chunks);
      const totalSamples = Math.floor(raw.length / 2);
      if (totalSamples === 0) return resolve(new Array(safeBuckets).fill(0));
      const step = Math.max(1, Math.floor(totalSamples / safeBuckets));
      const peaks: number[] = [];
      for (let b = 0; b < safeBuckets; b++) {
        const start = b * step;
        const end = Math.min(totalSamples, start + step);
        let maxAbs = 0;
        for (let i = start; i < end; i++) {
          const val = Math.abs(raw.readInt16LE(i * 2)) / 32768;
          if (val > maxAbs) maxAbs = val;
        }
        peaks.push(Number(maxAbs.toFixed(3)));
      }
      resolve(peaks);
    });
  });
}

export async function trimVideo(
  inputPath: string,
  outputPath: string,
  startSec: number,
  durationSec: number,
  signal?: AbortSignal
): Promise<void> {
  assertPositiveNumber(startSec, 'startSec');
  if (!Number.isFinite(durationSec) || durationSec <= 0) {
    throw new Error('durationSec must be greater than 0');
  }

  await runProcess(
    'ffmpeg',
    [
      '-y',
      '-ss',
      String(startSec),
      '-i',
      inputPath,
      '-t',
      String(durationSec),
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '23',
      '-c:a',
      'aac',
      '-movflags',
      '+faststart',
      outputPath,
    ],
    { signal }
  );
}

export async function splitVideo(
  inputPath: string,
  outputDir: string,
  segmentSec: number,
  signal?: AbortSignal
): Promise<string[]> {
  if (!Number.isFinite(segmentSec) || segmentSec <= 0) {
    throw new Error('segmentSec must be greater than 0');
  }
  await fsp.mkdir(outputDir, { recursive: true });
  const pattern = path.join(outputDir, 'part_%03d.mp4');

  await runProcess(
    'ffmpeg',
    [
      '-y',
      '-i',
      inputPath,
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '23',
      '-force_key_frames',
      `expr:gte(t,n_forced*${segmentSec})`,
      '-c:a',
      'aac',
      '-f',
      'segment',
      '-segment_time',
      String(segmentSec),
      '-reset_timestamps',
      '1',
      pattern,
    ],
    { signal }
  );

  const files = await fsp.readdir(outputDir);
  return files
    .filter((f) => f.startsWith('part_') && f.endsWith('.mp4'))
    .sort()
    .map((f) => path.join(outputDir, f));
}

export async function concatVideos(
  inputPaths: string[],
  outputPath: string,
  listFilePath: string,
  signal?: AbortSignal
): Promise<void> {
  if (!Array.isArray(inputPaths) || inputPaths.length === 0) {
    throw new Error('At least one input video is required for concatenation');
  }
  const listContent = inputPaths
    .map((p) => `file '${p.replace(/'/g, "'\\''")}'`)
    .join('\n');
  await fsp.writeFile(listFilePath, listContent, 'utf8');

  try {
    await runProcess(
      'ffmpeg',
      [
        '-y',
        '-f',
        'concat',
        '-safe',
        '0',
        '-i',
        listFilePath,
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '23',
        '-c:a',
        'aac',
        '-movflags',
        '+faststart',
        outputPath,
      ],
      { signal }
    );
  } finally {
    await fsp.unlink(listFilePath).catch(() => {});
  }
}

/**
 * Converts video to vertical 9:16 (1080x1920) using basic center or manual horizontal offset cropping.
 */
export async function convertToVertical916(
  inputPath: string,
  outputPath: string,
  cropOffsetRatio: number = 0.5,
  signal?: AbortSignal
): Promise<void> {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(cropOffsetRatio) ? cropOffsetRatio : 0.5));
  // Scale height to 1920 preserving aspect ratio, then crop 1080x1920 at manual/center horizontal ratio
  const vf = `scale=-2:1920,crop=1080:1920:(iw-1080)*${clamped}:0`;

  await runProcess(
    'ffmpeg',
    [
      '-y',
      '-i',
      inputPath,
      '-vf',
      vf,
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '23',
      '-c:a',
      'aac',
      '-movflags',
      '+faststart',
      outputPath,
    ],
    { signal }
  );
}

export async function generateThumbnail(
  inputPath: string,
  outputJpgPath: string,
  timestampSec: number = 1,
  signal?: AbortSignal
): Promise<void> {
  assertPositiveNumber(timestampSec, 'timestampSec');
  await runProcess(
    'ffmpeg',
    ['-y', '-ss', String(timestampSec), '-i', inputPath, '-vframes', '1', '-q:v', '2', outputJpgPath],
    { timeoutMs: 30_000, signal }
  );
}

export async function extractFrames(
  inputPath: string,
  outputDir: string,
  fps: number = 1,
  signal?: AbortSignal
): Promise<string[]> {
  if (!Number.isFinite(fps) || fps <= 0 || fps > 10) {
    throw new Error('fps must be between 0 and 10');
  }
  await fsp.mkdir(outputDir, { recursive: true });
  const pattern = path.join(outputDir, 'frame_%04d.jpg');

  await runProcess(
    'ffmpeg',
    ['-y', '-i', inputPath, '-vf', `fps=${fps}`, '-q:v', '3', pattern],
    { signal }
  );

  const files = await fsp.readdir(outputDir);
  return files
    .filter((f) => f.startsWith('frame_') && f.endsWith('.jpg'))
    .sort()
    .map((f) => path.join(outputDir, f));
}

/**
 * Escapes file path for FFmpeg libass subtitles filter on Windows/POSIX.
 */
function escapeFilterPath(filePath: string): string {
  return filePath.replace(/\\/g, '/').replace(/^([A-Za-z]):/, '$1\\:').replace(/'/g, "\\'");
}

export async function renderSubtitles(
  inputPath: string,
  srtPath: string,
  outputPath: string,
  signal?: AbortSignal
): Promise<void> {
  const escapedSrt = escapeFilterPath(path.resolve(srtPath));
  const vf = `subtitles='${escapedSrt}':force_style='Fontsize=18,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,Outline=2,Alignment=2,MarginV=48'`;

  await runProcess(
    'ffmpeg',
    [
      '-y',
      '-i',
      inputPath,
      '-vf',
      vf,
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '23',
      '-c:a',
      'aac',
      '-movflags',
      '+faststart',
      outputPath,
    ],
    { signal }
  );
}

export interface TranscriptionResult {
  modelUsed: string;
  language: string;
  languageProbability: number;
  duration: number;
  elapsedSec: number;
  pythonTracedPeakMb: number;
  processRssMb: number;
  processPeakRssMb: number;
  text: string;
  segments: Array<{
    id: number;
    start: number;
    end: number;
    text: string;
    words: Array<{ word: string; start: number; end: number; probability: number }>;
  }>;
  words: Array<{ word: string; start: number; end: number; probability: number }>;
  srt: string;
  vtt: string;
}

export async function transcribeAudio(
  wavPath: string,
  model: 'base' | 'tiny' = 'base',
  cpuThreads: number = 4,
  signal?: AbortSignal
): Promise<TranscriptionResult> {
  const pythonExe = path.join(process.cwd(), '.venv', 'Scripts', 'python.exe');
  const scriptPath = path.join(process.cwd(), 'scripts', 'transcribe.py');
  if (!fs.existsSync(pythonExe)) {
    throw new Error('Python virtual environment (.venv) not found');
  }

  const { stdout } = await runProcess(
    pythonExe,
    [scriptPath, wavPath, model, String(cpuThreads)],
    { timeoutMs: 10 * 60 * 1000, signal }
  );

  return JSON.parse(stdout) as TranscriptionResult;
}

function parseSrtTimeToSec(t: string): number {
  const m = t.trim().match(/^(\d{2}):(\d{2}):(\d{2})[,.](\d{3})$/);
  if (!m) return 0;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / 1000;
}

function formatSecToSrtTime(sec: number): string {
  const msTotal = Math.max(0, Math.round(sec * 1000));
  const hrs = Math.floor(msTotal / 3_600_000);
  const mins = Math.floor((msTotal % 3_600_000) / 60_000);
  const secs = Math.floor((msTotal % 60_000) / 1000);
  const ms = msTotal % 1000;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

/**
 * Slices a full-video SRT string to [startSec, endSec] and shifts timestamps to start at 00:00:00,000.
 */
export function sliceSrtForClip(srtText: string, startSec: number, endSec: number): string {
  const blocks = srtText.trim().split(/\r?\n\r?\n/);
  const out: string[] = [];
  let idx = 1;

  for (const block of blocks) {
    const lines = block.split(/\r?\n/);
    if (lines.length < 3) continue;
    const timeLine = lines[1];
    const parts = timeLine.split('-->');
    if (parts.length !== 2) continue;
    const s = parseSrtTimeToSec(parts[0]);
    const e = parseSrtTimeToSec(parts[1]);
    if (e <= startSec || s >= endSec) continue;

    const shiftedStart = Math.max(0, s - startSec);
    const shiftedEnd = Math.min(endSec - startSec, e - startSec);
    if (shiftedEnd <= shiftedStart) continue;

    out.push(`${idx}\n${formatSecToSrtTime(shiftedStart)} --> ${formatSecToSrtTime(shiftedEnd)}\n${lines.slice(2).join('\n')}`);
    idx += 1;
  }

  return out.length > 0 ? out.join('\n\n') + '\n' : '';
}

function hexToAssColor(hex: string): string {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '&H00FFFFFF';
  const r = clean.slice(0, 2);
  const g = clean.slice(2, 4);
  const b = clean.slice(4, 6);
  return `&H00${b}${g}${r}`.toUpperCase();
}

/**
 * Single-pass Clipping Studio render:
 * Trims [startSec, durationSec], applies basic 9:16 center/manual crop (1080x1920),
 * optional styled SRT captions, optional brand text, and optional logo overlay.
 */
export async function renderClipPipeline(params: {
  inputPath: string;
  outputPath: string;
  startSec: number;
  durationSec: number;
  cropOffsetRatio?: number;
  srtPath?: string | null;
  subtitleStyle?: {
    fontSize?: number;
    primaryColor?: string;
    position?: 'bottom' | 'center' | 'top';
  };
  brandText?: string;
  logoPath?: string | null;
  signal?: AbortSignal;
}): Promise<void> {
  assertPositiveNumber(params.startSec, 'startSec');
  if (!Number.isFinite(params.durationSec) || params.durationSec <= 0) {
    throw new Error('durationSec must be greater than 0');
  }

  const ratio = Math.max(
    0,
    Math.min(1, Number.isFinite(params.cropOffsetRatio) ? Number(params.cropOffsetRatio) : 0.5)
  );

  const filters: string[] = [`scale=-2:1920,crop=1080:1920:(iw-1080)*${ratio}:0`];

  if (params.srtPath && fs.existsSync(params.srtPath)) {
    const escapedSrt = escapeFilterPath(path.resolve(params.srtPath));
    const fontSize = Math.min(42, Math.max(10, Number(params.subtitleStyle?.fontSize || 18)));
    const assColor = hexToAssColor(params.subtitleStyle?.primaryColor || '#FFFFFF');
    const pos = params.subtitleStyle?.position || 'bottom';
    const alignment = pos === 'top' ? 6 : pos === 'center' ? 5 : 2;
    const marginV = pos === 'center' ? 0 : 64;
    filters.push(
      `subtitles='${escapedSrt}':force_style='Fontsize=${fontSize},PrimaryColour=${assColor},OutlineColour=&H00000000,Outline=2,Alignment=${alignment},MarginV=${marginV}'`
    );
  }

  if (params.brandText && params.brandText.trim()) {
    const safeText = params.brandText
      .trim()
      .slice(0, 60)
      .replace(/\\/g, '\\\\')
      .replace(/:/g, '\\:')
      .replace(/'/g, "\\'");
    const fontCandidates = [
      'C:/Windows/Fonts/arial.ttf',
      'C:/Windows/Fonts/segoeui.ttf',
      '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
    ];
    const fontPath = fontCandidates.find((p) => fs.existsSync(p));
    const fontOpt = fontPath ? `fontfile='${escapeFilterPath(fontPath)}':` : '';
    filters.push(
      `drawtext=${fontOpt}text='${safeText}':fontcolor=white@0.85:fontsize=30:x=48:y=64:box=1:boxcolor=black@0.45:boxborderw=10`
    );
  }

  const args: string[] = [
    '-y',
    '-ss',
    String(params.startSec),
    '-i',
    params.inputPath,
  ];

  if (params.logoPath && fs.existsSync(params.logoPath)) {
    args.push('-i', params.logoPath);
    const baseChain = filters.join(',');
    const filterComplex = `[0:v]${baseChain}[base];[1:v]scale=120:-1[logo];[base][logo]overlay=W-w-40:48[vout]`;
    args.push(
      '-t',
      String(params.durationSec),
      '-filter_complex',
      filterComplex,
      '-map',
      '[vout]',
      '-map',
      '0:a?'
    );
  } else {
    args.push('-t', String(params.durationSec), '-vf', filters.join(','));
  }

  args.push(
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '23',
    '-c:a',
    'aac',
    '-movflags',
    '+faststart',
    params.outputPath
  );

  await runProcess('ffmpeg', args, { signal: params.signal });
}

export type VideoExportFormat = 'mp4' | 'webm' | 'mov';

function getVideoCodecArgs(format: VideoExportFormat, crf = 23, alpha = false): string[] {
  const safeCrf = Math.min(40, Math.max(15, Math.round(crf)));
  if (format === 'webm') {
    return [
      '-c:v',
      'libvpx-vp9',
      '-crf',
      String(safeCrf),
      '-b:v',
      '0',
      ...(alpha ? ['-pix_fmt', 'yuva420p'] : ['-pix_fmt', 'yuv420p']),
      '-c:a',
      'libopus',
    ];
  }
  return [
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    String(safeCrf),
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-movflags',
    '+faststart',
  ];
}

function makeAtempoChain(speed: number): string {
  const s = Math.min(4, Math.max(0.25, speed));
  const parts: string[] = [];
  let rem = s;
  while (rem > 2.0) {
    parts.push('atempo=2.0');
    rem /= 2.0;
  }
  while (rem < 0.5) {
    parts.push('atempo=0.5');
    rem /= 0.5;
  }
  parts.push(`atempo=${rem.toFixed(3)}`);
  return parts.join(',');
}

export async function transformVideoAdvanced(params: {
  inputPath: string;
  outputPath: string;
  format: VideoExportFormat;
  startSec?: number;
  durationSec?: number;
  crop?: { width: number; height: number; x: number; y: number } | null;
  resize?: { width: number; height: number } | null;
  speed?: number;
  rotation?: 0 | 90 | 180 | 270;
  flipH?: boolean;
  flipV?: boolean;
  removeAudio?: boolean;
  fps?: number;
  crf?: number;
  signal?: AbortSignal;
}): Promise<void> {
  const meta = await probeMedia(params.inputPath, params.signal);
  const args: string[] = ['-y'];
  if (typeof params.startSec === 'number' && params.startSec > 0) {
    args.push('-ss', String(params.startSec));
  }
  args.push('-i', params.inputPath);
  if (typeof params.durationSec === 'number' && params.durationSec > 0) {
    args.push('-t', String(Math.min(600, params.durationSec)));
  }

  const vf: string[] = [];
  if (params.crop) {
    const cw = Math.max(16, Math.min(meta.width || 3840, Math.round(params.crop.width)) & ~1);
    const ch = Math.max(16, Math.min(meta.height || 3840, Math.round(params.crop.height)) & ~1);
    const cx = Math.max(0, Math.min((meta.width || cw) - cw, Math.round(params.crop.x)));
    const cy = Math.max(0, Math.min((meta.height || ch) - ch, Math.round(params.crop.y)));
    vf.push(`crop=${cw}:${ch}:${cx}:${cy}`);
  }
  if (params.resize) {
    const rw = Math.max(64, Math.min(3840, Math.round(params.resize.width)) & ~1);
    const rh = Math.max(64, Math.min(3840, Math.round(params.resize.height)) & ~1);
    vf.push(`scale=${rw}:${rh}:flags=lanczos`);
  }
  if (params.rotation === 90) vf.push('transpose=1');
  else if (params.rotation === 180) vf.push('transpose=1,transpose=1');
  else if (params.rotation === 270) vf.push('transpose=2');
  if (params.flipH) vf.push('hflip');
  if (params.flipV) vf.push('vflip');
  if (params.fps && params.fps >= 12 && params.fps <= 60) {
    vf.push(`fps=${Math.round(params.fps)}`);
  }

  const spd = params.speed && Number.isFinite(params.speed) ? Math.min(4, Math.max(0.25, params.speed)) : 1;
  if (Math.abs(spd - 1) > 0.01) {
    vf.push(`setpts=${(1 / spd).toFixed(4)}*PTS`);
  }

  if (vf.length > 0) {
    args.push('-vf', vf.join(','));
  }

  if (params.removeAudio || !meta.hasAudio) {
    args.push('-an');
  } else if (Math.abs(spd - 1) > 0.01) {
    args.push('-af', makeAtempoChain(spd));
  }

  const codecArgs = getVideoCodecArgs(params.format, params.crf ?? 23);
  if (params.removeAudio || !meta.hasAudio) {
    const idxA = codecArgs.indexOf('-c:a');
    if (idxA !== -1) codecArgs.splice(idxA, 2);
  }
  args.push(...codecArgs, params.outputPath);
  await runProcess('ffmpeg', args, { signal: params.signal });
}

export async function applyVideoEffects(params: {
  inputPath: string;
  outputPath: string;
  format: VideoExportFormat;
  brightness?: number; // -0.5 to 0.5
  contrast?: number; // 0.5 to 2.0
  saturation?: number; // 0 to 3.0
  gamma?: number; // 0.5 to 2.5
  hue?: number; // -180 to 180
  blur?: number; // 0 to 10
  sharpen?: boolean;
  vignette?: boolean;
  grayscale?: boolean;
  sepia?: boolean;
  filmGrain?: boolean;
  pixelate?: boolean;
  mirror?: boolean;
  signal?: AbortSignal;
}): Promise<void> {
  const meta = await probeMedia(params.inputPath, params.signal);
  const vf: string[] = [];

  const eqParts: string[] = [];
  if (typeof params.brightness === 'number' && params.brightness !== 0) {
    eqParts.push(`brightness=${Math.min(0.5, Math.max(-0.5, params.brightness)).toFixed(2)}`);
  }
  if (typeof params.contrast === 'number' && params.contrast !== 1) {
    eqParts.push(`contrast=${Math.min(2, Math.max(0.5, params.contrast)).toFixed(2)}`);
  }
  if (typeof params.saturation === 'number' && params.saturation !== 1) {
    eqParts.push(`saturation=${Math.min(3, Math.max(0, params.saturation)).toFixed(2)}`);
  }
  if (typeof params.gamma === 'number' && params.gamma !== 1) {
    eqParts.push(`gamma=${Math.min(2.5, Math.max(0.5, params.gamma)).toFixed(2)}`);
  }
  if (eqParts.length > 0) vf.push(`eq=${eqParts.join(':')}`);
  if (typeof params.hue === 'number' && params.hue !== 0) {
    vf.push(`hue=h=${Math.min(180, Math.max(-180, params.hue))}`);
  }
  if (typeof params.blur === 'number' && params.blur > 0) {
    const b = Math.min(10, Math.max(0.5, params.blur));
    vf.push(`boxblur=${b.toFixed(1)}:1`);
  }
  if (params.sharpen) vf.push('unsharp=5:5:1.0:5:5:0.0');
  if (params.vignette) vf.push('vignette=PI/4');
  if (params.grayscale) vf.push('hue=s=0');
  if (params.sepia) vf.push('colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131');
  if (params.filmGrain) vf.push('noise=alls=18:allf=t+u');
  if (params.pixelate) vf.push('scale=iw/12:ih/12:flags=neighbor,scale=iw*12:ih*12:flags=neighbor');
  if (params.mirror) vf.push('hflip');

  const args = ['-y', '-i', params.inputPath];
  if (vf.length > 0) args.push('-vf', vf.join(','));
  if (!meta.hasAudio) args.push('-an');
  const codecArgs = getVideoCodecArgs(params.format, 22);
  if (!meta.hasAudio) {
    const idxA = codecArgs.indexOf('-c:a');
    if (idxA !== -1) codecArgs.splice(idxA, 2);
  }
  args.push(...codecArgs, params.outputPath);
  await runProcess('ffmpeg', args, { signal: params.signal });
}

export async function renderVideoTransition(params: {
  clipAPath: string;
  clipBPath: string;
  outputPath: string;
  transition: 'fade' | 'wipeleft' | 'wiperight' | 'wipeup' | 'wipedown' | 'slideleft' | 'slideright' | 'circleopen' | 'radial' | 'dissolve';
  durationSec: number;
  width?: number;
  height?: number;
  signal?: AbortSignal;
}): Promise<void> {
  const [metaA, metaB] = await Promise.all([
    probeMedia(params.clipAPath, params.signal),
    probeMedia(params.clipBPath, params.signal),
  ]);
  const transDur = Math.min(3, Math.max(0.25, params.durationSec || 0.8));
  const offset = Math.max(0.2, (metaA.durationSec || 3) - transDur);
  const w = Math.max(240, Math.min(1920, (params.width || metaA.width || 1080) & ~1));
  const h = Math.max(240, Math.min(1920, (params.height || metaA.height || 1920) & ~1));

  const normA = `[0:v]scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2,fps=30,settb=AVTB,format=yuv420p[v0]`;
  const normB = `[1:v]scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2,fps=30,settb=AVTB,format=yuv420p[v1]`;
  const xfade = `[v0][v1]xfade=transition=${params.transition}:duration=${transDur.toFixed(2)}:offset=${offset.toFixed(2)}[vout]`;

  const bothAudio = metaA.hasAudio && metaB.hasAudio;
  const fc = bothAudio
    ? `${normA};${normB};${xfade};[0:a][1:a]acrossfade=d=${transDur.toFixed(2)}[aout]`
    : `${normA};${normB};${xfade}`;

  const args = ['-y', '-i', params.clipAPath, '-i', params.clipBPath, '-filter_complex', fc, '-map', '[vout]'];
  if (bothAudio) {
    args.push('-map', '[aout]');
  } else {
    args.push('-an');
  }
  args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23');
  if (bothAudio) args.push('-c:a', 'aac');
  args.push('-movflags', '+faststart', params.outputPath);
  await runProcess('ffmpeg', args, { signal: params.signal });
}

export async function videoToGif(params: {
  inputPath: string;
  outputPath: string;
  startSec?: number;
  durationSec?: number;
  width?: number;
  fps?: number;
  signal?: AbortSignal;
}): Promise<void> {
  const w = Math.min(720, Math.max(120, Math.round(params.width || 480) & ~1));
  const fps = Math.min(24, Math.max(5, Math.round(params.fps || 12)));
  const dur = Math.min(15, Math.max(0.5, params.durationSec || 5));
  const args: string[] = ['-y'];
  if (typeof params.startSec === 'number' && params.startSec > 0) {
    args.push('-ss', String(params.startSec));
  }
  args.push(
    '-t',
    String(dur),
    '-i',
    params.inputPath,
    '-vf',
    `fps=${fps},scale=${w}:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse`,
    '-loop',
    '0',
    params.outputPath
  );
  await runProcess('ffmpeg', args, { signal: params.signal });
}

export async function reverseVideo(params: {
  inputPath: string;
  outputPath: string;
  format: VideoExportFormat;
  signal?: AbortSignal;
}): Promise<void> {
  const meta = await probeMedia(params.inputPath, params.signal);
  if ((meta.durationSec || 0) > 30) {
    throw new Error('Reverse video is capped at 30 seconds to protect server memory. Trim the clip first.');
  }
  const args = ['-y', '-i', params.inputPath, '-vf', 'reverse'];
  if (meta.hasAudio) args.push('-af', 'areverse');
  else args.push('-an');
  const codecArgs = getVideoCodecArgs(params.format, 23);
  if (!meta.hasAudio) {
    const idxA = codecArgs.indexOf('-c:a');
    if (idxA !== -1) codecArgs.splice(idxA, 2);
  }
  args.push(...codecArgs, params.outputPath);
  await runProcess('ffmpeg', args, { signal: params.signal });
}

export async function renderMotionTextOverlay(params: {
  outputPath: string;
  text: string;
  width: number;
  height: number;
  durationSec: number;
  fps?: number;
  bgColor?: string;
  textColor?: string;
  fontSize?: number;
  animation?: 'none' | 'fade' | 'slide_up' | 'pop';
  format: 'mp4' | 'webm' | 'gif';
  transparent?: boolean;
  sourceVideoPath?: string;
  signal?: AbortSignal;
}): Promise<void> {
  const w = Math.max(240, Math.min(1920, Math.round(params.width) & ~1));
  const h = Math.max(240, Math.min(1920, Math.round(params.height) & ~1));
  const dur = Math.min(30, Math.max(1, params.durationSec || 3));
  const fps = Math.min(60, Math.max(12, Math.round(params.fps || 30)));
  const cleanBg = /^#[0-9a-fA-F]{6}$/.test(params.bgColor || '') ? params.bgColor! : '#0c0e13';
  const cleanFg = /^#[0-9a-fA-F]{6}$/.test(params.textColor || '') ? params.textColor! : '#ffffff';
  const safeText = (params.text || 'Clipflow Motion')
    .trim()
    .slice(0, 120)
    .replace(/\\/g, '\\\\')
    .replace(/:/g, '\\:')
    .replace(/'/g, "\\'");

  const fontCandidates = [
    'C:/Windows/Fonts/arialbd.ttf',
    'C:/Windows/Fonts/arial.ttf',
    'C:/Windows/Fonts/segoeui.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
  ];
  const fontPath = fontCandidates.find((p) => fs.existsSync(p));
  const fontOpt = fontPath ? `fontfile='${escapeFilterPath(fontPath)}':` : '';
  const fsize = Math.min(140, Math.max(18, Math.round(params.fontSize || 64)));

  let yExpr = '(h-text_h)/2';
  let alphaExpr = '1';
  if (params.animation === 'fade') {
    alphaExpr = "if(lt(t\\,0.5)\\,t/0.5\\,if(gt(t\\," + (dur - 0.5).toFixed(2) + ")\\,(" + dur.toFixed(2) + "-t)/0.5\\,1))";
  } else if (params.animation === 'slide_up') {
    yExpr = "if(lt(t\\,0.6)\\,(h-text_h)/2+(1-t/0.6)*80\\,(h-text_h)/2)";
  }

  const draw = `drawtext=${fontOpt}text='${safeText}':fontsize=${fsize}:fontcolor=${cleanFg}:alpha='${alphaExpr}':x=(w-text_w)/2:y=${yExpr}`;

  const args: string[] = ['-y'];
  if (params.sourceVideoPath) {
    args.push('-i', params.sourceVideoPath, '-t', String(dur), '-vf', `scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2,${draw}`);
  } else if (params.transparent && params.format === 'webm') {
    args.push('-f', 'lavfi', '-i', `color=c=black@0.0:s=${w}x${h}:d=${dur}:r=${fps},format=yuva420p`, '-vf', draw);
  } else {
    args.push('-f', 'lavfi', '-i', `color=c=${cleanBg}:s=${w}x${h}:d=${dur}:r=${fps}`, '-vf', draw);
  }

  if (params.format === 'gif') {
    args.push('-loop', '0', params.outputPath);
  } else if (params.format === 'webm') {
    args.push(...getVideoCodecArgs('webm', 24, Boolean(params.transparent)), params.outputPath);
  } else {
    args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', params.outputPath);
  }

  await runProcess('ffmpeg', args, { signal: params.signal });
}

