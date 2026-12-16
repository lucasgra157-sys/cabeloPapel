export type PatternType =
  | 'wave'
  | 'straight'
  | 'zigzag'
  | 'scallop'
  | 'step'
  | 'castle'
  | 'sawtooth'
  | 'diamond'
  | 'curl'
  | 'lightning';

export type FaceType =
  | 'angry'
  | 'teeth'
  | 'worried'
  | 'happy'
  | 'surprised'
  | 'growl'
  | 'shocked'
  | 'grin'
  | 'sly'
  | 'cheer'
  | 'grumpy'
  | 'curious';

export type CharacterMaterial = 'paper' | 'felt' | 'wool' | 'fabric';

export type CharacterAccessory =
  | 'none'
  | 'crown'
  | 'glasses'
  | 'bow'
  | 'catears'
  | 'mustache'
  | 'headphones'
  | 'flower'
  | 'bowtie'
  | 'starclip';

export interface CharacterDef {
  id: string;
  name: string;
  mood: string;
  color: string;
  colorName: string;
  face: FaceType;
  pattern: {
    type: PatternType;
    A?: number;
    wl?: number;
    p?: number;
  };
  lines: number;
  dash: string;
  material?: CharacterMaterial;
  stitchColor?: string;
  accessory?: CharacterAccessory;
  accessoryColor?: string;
}

export const CHAR_W = 300;
export const HAIR_H = 250;
export const CARD_TOTAL_H = 420;
export const INK_COLOR = '#1b1b1b';

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'rubi',
    name: 'Rubi',
    mood: 'brava',
    color: '#F0524F',
    colorName: 'Vermelho',
    face: 'angry',
    pattern: { type: 'wave', A: 8, wl: 40 },
    lines: 5,
    dash: '1 7',
  },
  {
    id: 'dentinho',
    name: 'Dentinho',
    mood: 'sorriso de dentes',
    color: '#2FB886',
    colorName: 'Verde Esmeralda',
    face: 'teeth',
    pattern: { type: 'straight' },
    lines: 5,
    dash: '11 7',
  },
  {
    id: 'limao',
    name: 'Limão',
    mood: 'preocupado',
    color: '#FFD23F',
    colorName: 'Amarelo',
    face: 'worried',
    pattern: { type: 'zigzag', A: 5, p: 20 },
    lines: 5,
    dash: '1.5 6',
  },
  {
    id: 'bino',
    name: 'Bino',
    mood: 'feliz',
    color: '#3FA9F5',
    colorName: 'Azul',
    face: 'happy',
    pattern: { type: 'wave', A: 5, wl: 30 },
    lines: 5,
    dash: '1 5',
  },
  {
    id: 'laranjinha',
    name: 'Laranjinha',
    mood: 'surpresa',
    color: '#FF8A2B',
    colorName: 'Laranja',
    face: 'surprised',
    pattern: { type: 'scallop', A: 9, p: 25 },
    lines: 5,
    dash: '1 6',
  },
  {
    id: 'rosinha',
    name: 'Rosinha',
    mood: 'rosnando',
    color: '#FF4FA8',
    colorName: 'Rosa',
    face: 'growl',
    pattern: { type: 'straight' },
    lines: 5,
    dash: '1 5',
  },
  {
    id: 'uvinha',
    name: 'Uvinha',
    mood: 'assustada',
    color: '#B26CF2',
    colorName: 'Lilás',
    face: 'shocked',
    pattern: { type: 'wave', A: 6, wl: 25 },
    lines: 5,
    dash: '1 6',
  },
  {
    id: 'verdinho',
    name: 'Verdinho',
    mood: 'sorridente',
    color: '#6CCB3F',
    colorName: 'Verde Limão',
    face: 'grin',
    pattern: { type: 'step', A: 9, p: 25 },
    lines: 4,
    dash: '8 6',
  },
  {
    id: 'violeta',
    name: 'Violeta',
    mood: 'desconfiada',
    color: '#7B4FC4',
    colorName: 'Roxo',
    face: 'sly',
    pattern: { type: 'zigzag', A: 9, p: 25 },
    lines: 5,
    dash: '1 6',
  },
  {
    id: 'magenta',
    name: 'Magenta',
    mood: 'contente',
    color: '#D045B5',
    colorName: 'Magenta',
    face: 'cheer',
    pattern: { type: 'zigzag', A: 14, p: 50 },
    lines: 4,
    dash: '9 6',
  },
  {
    id: 'coral',
    name: 'Coral',
    mood: 'emburrada',
    color: '#FF5C77',
    colorName: 'Coral',
    face: 'grumpy',
    pattern: { type: 'straight' },
    lines: 6,
    dash: '1 6',
  },
  {
    id: 'solzinho',
    name: 'Solzinho',
    mood: 'curioso',
    color: '#FFB13B',
    colorName: 'Dourado',
    face: 'curious',
    pattern: { type: 'zigzag', A: 4, p: 16 },
    lines: 5,
    dash: '1.5 6',
  },
  /* --- Personagens Feltro / Lã / Tecido --- */
  {
    id: 'fofuxa',
    name: 'Fofuxa',
    mood: 'feltro feliz',
    color: '#E86A58',
    colorName: 'Coral Feltro',
    face: 'happy',
    pattern: { type: 'wave', A: 7, wl: 38 },
    lines: 5,
    dash: '2 7',
    material: 'felt',
    stitchColor: '#FFF7ED',
    accessory: 'flower',
    accessoryColor: '#FDE047',
  },
  {
    id: 'botaozinho',
    name: 'Botãozinho',
    mood: 'feltro curioso',
    color: '#2CB1A6',
    colorName: 'Turquesa Feltro',
    face: 'curious',
    pattern: { type: 'scallop', A: 8, p: 28 },
    lines: 5,
    dash: '2 6',
    material: 'felt',
    stitchColor: '#FEF3C7',
    accessory: 'bowtie',
    accessoryColor: '#F97316',
  },
  {
    id: 'pompom',
    name: 'Pompom',
    mood: 'lã fofinha',
    color: '#F472B6',
    colorName: 'Rosa Lã',
    face: 'cheer',
    pattern: { type: 'wave', A: 10, wl: 34 },
    lines: 5,
    dash: '1.5 6',
    material: 'wool',
    stitchColor: '#FDF2F8',
    accessory: 'starclip',
    accessoryColor: '#FACC15',
  },
  {
    id: 'novelo',
    name: 'Novelo',
    mood: 'lã quentinha',
    color: '#F59E0B',
    colorName: 'Mostarda Lã',
    face: 'teeth',
    pattern: { type: 'zigzag', A: 7, p: 24 },
    lines: 5,
    dash: '10 6',
    material: 'wool',
    stitchColor: '#FFFBEB',
  },
  {
    id: 'retalho',
    name: 'Retalho',
    mood: 'tecido poá',
    color: '#6366F1',
    colorName: 'Índigo Poá',
    face: 'surprised',
    pattern: { type: 'step', A: 8, p: 28 },
    lines: 4,
    dash: '8 6',
    material: 'fabric',
    stitchColor: '#FFFFFF',
  },
  {
    id: 'xadrezinho',
    name: 'Xadrezinho',
    mood: 'tecido xadrez',
    color: '#10B981',
    colorName: 'Menta Xadrez',
    face: 'grin',
    pattern: { type: 'straight' },
    lines: 5,
    dash: '1 6',
    material: 'fabric',
    stitchColor: '#FFFFFF',
  },
  /* --- Novos Cortes & Acessórios --- */
  {
    id: 'lala',
    name: 'Lalá',
    mood: 'princesa feliz',
    color: '#FF6B9D',
    colorName: 'Rosa Chiclete',
    face: 'happy',
    pattern: { type: 'curl', A: 10, wl: 36 },
    lines: 5,
    dash: '1.5 6',
    material: 'fabric',
    stitchColor: '#FFFFFF',
    accessory: 'crown',
    accessoryColor: '#FACC15',
  },
  {
    id: 'tuto',
    name: 'Tuto',
    mood: 'dino radical',
    color: '#16A34A',
    colorName: 'Verde Dino',
    face: 'teeth',
    pattern: { type: 'sawtooth', A: 11, p: 28 },
    lines: 5,
    dash: '9 5',
    material: 'felt',
    stitchColor: '#DCFCE7',
    accessory: 'headphones',
    accessoryColor: '#38BDF8',
  },
  {
    id: 'zuzu',
    name: 'Zuzu',
    mood: 'sábia curiosa',
    color: '#0EA5E9',
    colorName: 'Azul Céu',
    face: 'curious',
    pattern: { type: 'diamond', A: 10, p: 32 },
    lines: 5,
    dash: '2 6',
    material: 'paper',
    accessory: 'glasses',
    accessoryColor: '#F97316',
  },
  {
    id: 'miau',
    name: 'Miau',
    mood: 'gatinha sapeca',
    color: '#A855F7',
    colorName: 'Violeta Feltro',
    face: 'sly',
    pattern: { type: 'castle', A: 9, p: 34 },
    lines: 4,
    dash: '8 6',
    material: 'felt',
    stitchColor: '#FAF5FF',
    accessory: 'catears',
    accessoryColor: '#F472B6',
  },
  {
    id: 'donato',
    name: 'Donato',
    mood: 'elegante contente',
    color: '#EA580C',
    colorName: 'Laranja Lã',
    face: 'cheer',
    pattern: { type: 'lightning', A: 11, p: 38 },
    lines: 5,
    dash: '10 6',
    material: 'wool',
    stitchColor: '#FFEDD5',
    accessory: 'mustache',
    accessoryColor: '#3B2314',
  },
  {
    id: 'belinha',
    name: 'Belinha',
    mood: 'doce e alegre',
    color: '#EC4899',
    colorName: 'Pink',
    face: 'grin',
    pattern: { type: 'curl', A: 9, wl: 30 },
    lines: 6,
    dash: '1.5 5.5',
    material: 'paper',
    accessory: 'bow',
    accessoryColor: '#FDE047',
  },
];

export interface BasePoint {
  dx: number;
  y: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface CharacterGeometry {
  base: BasePoint[];
  n: number;
  m: number;
  L: Point2D[][];
}

export interface StripSpec {
  k: number;
  N: number;
  y: number[];
  d: number[];
  w: number[];
  cx0: number;
  dir: number;
  target: number;
  sp: number;
  ph: number;
}

export function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function hex2rgb(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mixHex(h: string, t: string, f: number): string {
  const a = hex2rgb(h);
  const b = hex2rgb(t);
  return (
    '#' +
    a
      .map((v, i) =>
        Math.round(v + (b[i] - v) * f)
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  );
}

export function darkenHex(h: string, f = 0.3): string {
  return mixHex(h, '#000000', f);
}

export function lightenHex(h: string, f = 0.25): string {
  return mixHex(h, '#FFFFFF', f);
}

function subdivide(pts: BasePoint[], maxStep: number): BasePoint[] {
  const out: BasePoint[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const d = Math.hypot(b.dx - a.dx, b.y - a.y);
    const k = Math.max(1, Math.ceil(d / maxStep));
    for (let s = 1; s <= k; s++) {
      const t = s / k;
      out.push({ dx: a.dx + (b.dx - a.dx) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  return out;
}

export function basePoints(p: CharacterDef['pattern']): BasePoint[] {
  const pts: BasePoint[] = [];
  const A = p.A || 0;
  const P = p.wl || p.p || 40;

  if (p.type === 'straight') {
    for (let y = 0; y < HAIR_H; y += 5) pts.push({ dx: 0, y });
  } else if (p.type === 'wave') {
    for (let y = 0; y < HAIR_H; y += 4) pts.push({ dx: A * Math.sin((2 * Math.PI * y) / P), y });
  } else if (p.type === 'curl') {
    for (let y = 0; y < HAIR_H; y += 3) {
      const dx = A * (0.65 * Math.sin((2 * Math.PI * y) / P) + 0.35 * Math.cos((4 * Math.PI * y) / P));
      pts.push({ dx, y });
    }
    pts.push({
      dx: A * (0.65 * Math.sin((2 * Math.PI * HAIR_H) / P) + 0.35 * Math.cos((4 * Math.PI * HAIR_H) / P)),
      y: HAIR_H,
    });
    return subdivide(pts, 5);
  } else if (p.type === 'scallop') {
    for (let y = 0; y < HAIR_H; y += 3) {
      pts.push({ dx: A * Math.abs(Math.sin((Math.PI * y) / P)) - A / 2, y });
    }
  } else if (p.type === 'zigzag') {
    const half = P / 2;
    const n = Math.ceil(HAIR_H / half);
    for (let k = 0; k < n; k++) pts.push({ dx: k % 2 ? A : -A, y: k * half });
    pts.push({ dx: n % 2 ? A : -A, y: HAIR_H });
    return subdivide(pts, 5);
  } else if (p.type === 'step') {
    let k2 = 0;
    for (let y0 = 0; y0 < HAIR_H; y0 += P) {
      const y1 = Math.min(HAIR_H, y0 + P);
      const dx = k2 % 2 ? A : -A;
      pts.push({ dx, y: y0 }, { dx, y: y1 });
      k2++;
    }
    return subdivide(pts, 5);
  } else if (p.type === 'castle') {
    let k3 = 0;
    for (let y0 = 0; y0 < HAIR_H; y0 += P) {
      const dx = k3 % 2 ? A : -A;
      const dxNext = k3 % 2 ? -A : A;
      const yHold = Math.min(HAIR_H, y0 + P * 0.72);
      const yEnd = Math.min(HAIR_H, y0 + P);
      pts.push({ dx, y: y0 }, { dx, y: yHold });
      if (yHold < HAIR_H) pts.push({ dx: dxNext, y: yEnd });
      k3++;
    }
    return subdivide(pts, 5);
  } else if (p.type === 'sawtooth') {
    for (let y0 = 0; y0 < HAIR_H; y0 += P) {
      const yPeak = Math.min(HAIR_H, y0 + P * 0.82);
      const yEnd = Math.min(HAIR_H, y0 + P);
      pts.push({ dx: -A, y: y0 }, { dx: A, y: yPeak });
      if (yPeak < HAIR_H) pts.push({ dx: -A, y: yEnd });
    }
    return subdivide(pts, 5);
  } else if (p.type === 'diamond') {
    const q = P / 4;
    for (let y0 = 0; y0 < HAIR_H; y0 += P) {
      pts.push(
        { dx: 0, y: y0 },
        { dx: A, y: Math.min(HAIR_H, y0 + q) },
        { dx: 0, y: Math.min(HAIR_H, y0 + 2 * q) },
        { dx: -A, y: Math.min(HAIR_H, y0 + 3 * q) }
      );
    }
    pts.push({ dx: 0, y: HAIR_H });
    return subdivide(pts, 5);
  } else if (p.type === 'lightning') {
    for (let y0 = 0; y0 < HAIR_H; y0 += P) {
      pts.push(
        { dx: -A * 0.85, y: y0 },
        { dx: A * 0.9, y: Math.min(HAIR_H, y0 + P * 0.35) },
        { dx: -A * 0.25, y: Math.min(HAIR_H, y0 + P * 0.45) },
        { dx: A, y: Math.min(HAIR_H, y0 + P * 0.85) }
      );
    }
    pts.push({ dx: -A * 0.85, y: HAIR_H });
    return subdivide(pts, 5);
  }

  pts.push({ dx: pts[pts.length - 1].dx, y: HAIR_H });
  if (p.type === 'wave') pts[pts.length - 1].dx = A * Math.sin((2 * Math.PI * HAIR_H) / P);
  if (p.type === 'scallop') {
    pts[pts.length - 1].dx = A * Math.abs(Math.sin((Math.PI * HAIR_H) / P)) - A / 2;
  }
  return subdivide(pts, 5);
}

export function buildGeometry(ch: CharacterDef): CharacterGeometry {
  const base = basePoints(ch.pattern);
  const n = ch.lines;
  const m = n + 1;
  const L: Point2D[][] = [];
  for (let j = 0; j <= m; j++) {
    const x = (j * CHAR_W) / m;
    const edge = j === 0 || j === m;
    L.push(base.map((p) => ({ x: x + (edge ? 0 : p.dx), y: p.y })));
  }
  return { base, n, m, L };
}

export function buildStripSpecs(ch: CharacterDef, geo: CharacterGeometry, charSeed: number): StripSpec[] {
  const rng = seededRand(charSeed * 997 + 131);
  const specs: StripSpec[] = [];
  const N = geo.base.length;

  for (let k = 0; k < geo.m; k++) {
    const y = new Array<number>(N);
    const d = new Array<number>(N);
    const w = new Array<number>(N);
    const Lk = geo.L[k];
    const Rk = geo.L[k + 1];
    const cx0 = (Lk[N - 1].x + Rk[N - 1].x) / 2;

    for (let i = 0; i < N; i++) {
      y[i] = geo.base[i].y;
      d[i] = (Lk[i].x + Rk[i].x) / 2 - cx0;
      w[i] = (Rk[i].x - Lk[i].x) / 2;
    }

    const mid = (geo.m - 1) / 2;
    let dir = k < mid ? -1 : k > mid ? 1 : rng() < 0.5 ? -1 : 1;
    const outer = k === 0 || k === geo.m - 1;
    if (!outer && rng() < 0.2) dir = -dir;

    specs.push({
      k,
      N,
      y,
      d,
      w,
      cx0,
      dir,
      target: (outer ? 1.2 : 0.9) + rng() * (outer ? 1.5 : 1.3),
      sp: 1.6 + rng() * 1.6,
      ph: rng() * Math.PI * 2,
    });
  }

  return specs;
}

export function computeStripPolygon(
  s: StripSpec,
  amp: number,
  sway: number,
  t: number
): Point2D[] {
  const N = s.N;
  let sx = s.cx0;
  let sy = HAIR_H;
  let prevH = 0;
  let prevPhi = 0;
  const Lp = new Array<Point2D>(N);
  const Rp = new Array<Point2D>(N);

  for (let i = N - 1; i >= 0; i--) {
    const h = HAIR_H - s.y[i];
    const u = h / HAIR_H;
    const phi = s.dir * amp * Math.pow(u, 1.6) + sway * u * Math.sin(t * s.sp + s.ph);
    const dh = h - prevH;
    if (dh > 0) {
      const pm = (phi + prevPhi) / 2;
      sx += Math.sin(pm) * dh;
      sy -= Math.cos(pm) * dh;
    }
    prevH = h;
    prevPhi = phi;
    const c = Math.cos(phi);
    const sn = Math.sin(phi);
    const a = s.d[i] - s.w[i];
    const b = s.d[i] + s.w[i];
    Lp[i] = { x: sx + c * a, y: sy + sn * a };
    Rp[i] = { x: sx + c * b, y: sy + sn * b };
  }

  return [...Lp, ...Rp.reverse()];
}

/* ---------- Timeline Choreography Engine ---------- */

export interface EpisodeSegment {
  charIndex: number;
  char: CharacterDef;
  geo: CharacterGeometry;
  strips: StripSpec[];
  startTime: number;
  introEnd: number;
  lineWindows: Array<{ lineIdx: number; start: number; end: number; moveStart: number }>;
  celebrateStart: number;
  endTime: number;
}

export interface EpisodeTimeline {
  segments: EpisodeSegment[];
  introDuration: number;
  outroDuration: number;
  totalDuration: number;
}

export interface TimelineConfig {
  selectedCharIds: string[];
  cutSpeedMultiplier: number; // 1 = normal (1.1s per line), 1.5 = faster, 0.75 = slower
  includeIntroOutro: boolean;
}

export function buildEpisodeTimeline(config: TimelineConfig): EpisodeTimeline {
  const chars = config.selectedCharIds
    .map((id) => CHARACTERS.find((c) => c.id === id))
    .filter((c): c is CharacterDef => Boolean(c));

  const activeChars = chars.length > 0 ? chars : [CHARACTERS[0]];
  const speed = Math.max(0.4, config.cutSpeedMultiplier || 1);

  const introDuration = config.includeIntroOutro ? 2.2 : 0;
  const outroDuration = config.includeIntroOutro ? 2.6 : 0;

  let cursor = introDuration;
  const segments: EpisodeSegment[] = [];

  const charIntroDur = 0.85 / Math.sqrt(speed);
  const travelBetweenLines = 0.2 / speed;
  const cutLineDur = 1.05 / speed;
  const celebrateDur = 2.4;

  activeChars.forEach((ch, idx) => {
    const geo = buildGeometry(ch);
    const strips = buildStripSpecs(ch, geo, idx + 1);
    const startTime = cursor;
    const introEnd = startTime + charIntroDur;

    let lineCursor = introEnd;
    const lineWindows: EpisodeSegment['lineWindows'] = [];
    for (let j = 0; j < geo.n; j++) {
      const moveStart = lineCursor;
      const cutStart = lineCursor + (j === 0 ? 0.12 / speed : travelBetweenLines);
      const cutEnd = cutStart + cutLineDur;
      lineWindows.push({
        lineIdx: j,
        moveStart,
        start: cutStart,
        end: cutEnd,
      });
      lineCursor = cutEnd;
    }

    const celebrateStart = lineCursor;
    const endTime = celebrateStart + celebrateDur;

    segments.push({
      charIndex: idx,
      char: ch,
      geo,
      strips,
      startTime,
      introEnd,
      lineWindows,
      celebrateStart,
      endTime,
    });

    cursor = endTime;
  });

  return {
    segments,
    introDuration,
    outroDuration,
    totalDuration: cursor + outroDuration,
  };
}

export function formatTimeMMSS(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}
