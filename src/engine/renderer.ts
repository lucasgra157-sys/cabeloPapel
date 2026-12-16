import {
  CARD_TOTAL_H,
  CHAR_W,
  CharacterAccessory,
  CHARACTERS,
  CharacterDef,
  CharacterGeometry,
  computeStripPolygon,
  darkenHex,
  EpisodeSegment,
  EpisodeTimeline,
  HAIR_H,
  INK_COLOR,
  Point2D,
  seededRand,
  StripSpec,
} from './characters';

export type StageTheme = 'sky' | 'notebook' | 'rainbow' | 'night';
export type VideoFormat = '16:9' | '9:16';

export interface BroadcastSettings {
  channelName: string;
  episodeTitle: string;
  theme: StageTheme;
  format: VideoFormat;
  showChannelBadge: boolean;
  showCharNameplate: boolean;
  showSubscribeCta: boolean;
  showConfetti: boolean;
  accessoryOverrides?: Record<string, CharacterAccessory>;
}

export interface ManualInteractiveState {
  char: CharacterDef;
  geo: CharacterGeometry;
  strips: StripSpec[];
  cutProgress: number[][]; // [lineIdx][ptIdx] 0 or 1
  lineDone: boolean[];
  stripFreeAt: (number | null)[];
  scissorPos: Point2D | null;
  scissorDir: number;
  scissorTravel: number;
  finishedAt: number | null;
  boingAt: number | null;
}

function easeOutBack(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const t = Math.max(0, Math.min(1, x));
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeOutCubic(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - t, 3);
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

/* ---------- Scenery / Background ---------- */

export function drawStageBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: StageTheme,
  t: number
) {
  ctx.save();

  if (theme === 'sky') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#7DD3FC');
    grad.addColorStop(0.65, '#E0F2FE');
    grad.addColorStop(1, '#F0FDF4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Sun with rotating rays
    const sunX = w * 0.87;
    const sunY = h * 0.16;
    const sunR = Math.min(w, h) * 0.085;
    ctx.save();
    ctx.translate(sunX, sunY);
    ctx.rotate(t * 0.15);
    ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
    for (let i = 0; i < 12; i++) {
      ctx.rotate((Math.PI * 2) / 12);
      ctx.beginPath();
      ctx.moveTo(-sunR * 0.18, sunR * 1.15);
      ctx.lineTo(sunR * 0.18, sunR * 1.15);
      ctx.lineTo(0, sunR * 1.85);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fillStyle = '#FDE047';
    ctx.fill();
    ctx.lineWidth = Math.max(3, w * 0.003);
    ctx.strokeStyle = '#F59E0B';
    ctx.stroke();

    // Fluffy drifting clouds
    const drawCloud = (cx: number, cy: number, scale: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.arc(32, -10, 42, 0, Math.PI * 2);
      ctx.arc(72, -2, 34, 0, Math.PI * 2);
      ctx.arc(38, 12, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    const cloudScale = Math.min(w, h) / 720;
    drawCloud(((w * 0.15 + t * 18) % (w + 260)) - 130, h * 0.18, cloudScale * 1.05);
    drawCloud(((w * 0.58 + t * 12) % (w + 260)) - 130, h * 0.28, cloudScale * 0.82);

    // Rolling green hills
    ctx.fillStyle = '#86EFAC';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.85);
    ctx.quadraticCurveTo(w * 0.25, h * 0.77, w * 0.55, h * 0.84);
    ctx.quadraticCurveTo(w * 0.82, h * 0.9, w, h * 0.81);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.91);
    ctx.quadraticCurveTo(w * 0.35, h * 0.85, w * 0.7, h * 0.91);
    ctx.quadraticCurveTo(w * 0.88, h * 0.94, w, h * 0.89);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
  } else if (theme === 'notebook') {
    ctx.fillStyle = '#EFF2EC';
    ctx.fillRect(0, 0, w, h);

    const step = Math.max(24, Math.round(h / 24));
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.13)';
    ctx.lineWidth = Math.max(1.5, h * 0.002);
    for (let y = step; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Margin line
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.22)';
    ctx.lineWidth = Math.max(2, w * 0.0025);
    ctx.beginPath();
    ctx.moveTo(w * 0.09, 0);
    ctx.lineTo(w * 0.09, h);
    ctx.stroke();

    // Subtle floating dots
    const rng = seededRand(42);
    for (let i = 0; i < 16; i++) {
      const bx = rng() * w;
      const by = rng() * h + Math.sin(t * 1.4 + i) * 6;
      const r = (4 + rng() * 7) * (w / 1280);
      ctx.fillStyle = CHARACTERS[i % CHARACTERS.length].color + '26';
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'rainbow') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#FFFBEB');
    grad.addColorStop(1, '#FCE7F3');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.92;
    const maxR = Math.max(w, h) * 0.68;
    const band = maxR * 0.055;
    const colors = ['#FCA5A5', '#FDBA74', '#FDE047', '#86EFAC', '#93C5FD', '#C4B5FD'];
    colors.forEach((col, i) => {
      ctx.beginPath();
      ctx.arc(cx, cy, maxR - i * band, Math.PI, 0);
      ctx.strokeStyle = col + '66';
      ctx.lineWidth = band * 1.05;
      ctx.stroke();
    });
  } else {
    // night
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0F172A');
    grad.addColorStop(0.7, '#1E293B');
    grad.addColorStop(1, '#1E1B4B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const rng = seededRand(99);
    for (let i = 0; i < 42; i++) {
      const sx = rng() * w;
      const sy = rng() * h * 0.85;
      const pulse = 0.4 + 0.6 * Math.abs(Math.sin(t * (1.2 + rng() * 2) + i));
      const r = (1.5 + rng() * 3) * (w / 1280);
      ctx.fillStyle = `rgba(254, 240, 138, ${pulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crescent moon
    const mx = w * 0.86;
    const my = h * 0.17;
    const mr = Math.min(w, h) * 0.075;
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#151E32';
    ctx.beginPath();
    ctx.arc(mx + mr * 0.38, my - mr * 0.22, mr * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/* ---------- Character Face & Body Drawing ---------- */

function drawEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  side: 'L' | 'R',
  bg: string,
  lookOffset: Point2D,
  o: {
    rx?: number;
    ry?: number;
    pr?: number;
    look?: [number, number];
    lid?: { c: number; t: number };
    material?: CharacterDef['material'];
  } = {}
) {
  const rx = o.rx ?? 26;
  const ry = o.ry ?? 25;
  const pr = o.pr ?? 10;
  const baseLook = o.look ?? [0, 0];
  const isFelt = o.material === 'felt';

  ctx.save();

  // Sclera (warm cream button base for felt, crisp white otherwise)
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = isFelt ? '#FFFDF7' : '#FFFFFF';
  ctx.fill();

  // Clip inside eye for pupil + eyelid
  ctx.save();
  ctx.clip();

  // Button rim groove for felt characters
  if (isFelt) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx - 4, ry - 4, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(27,27,27,0.16)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // Pupil
  const px = cx + lookOffset.x + baseLook[0] * 0.4;
  const py = cy + lookOffset.y + baseLook[1] * 0.4;
  const pupilR = isFelt ? Math.max(pr, 11.5) : pr;
  ctx.beginPath();
  ctx.arc(px, py, pupilR, 0, Math.PI * 2);
  ctx.fillStyle = INK_COLOR;
  ctx.fill();

  if (isFelt) {
    // 4 tiny stitched button holes inside dark button pupil
    ctx.fillStyle = '#FFFDF7';
    const d = pupilR * 0.38;
    [
      [-d, -d],
      [d, -d],
      [-d, d],
      [d, d],
    ].forEach(([ox, oy]) => {
      ctx.beginPath();
      ctx.arc(px + ox, py + oy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    });
    // Cross-stitch thread
    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(px - d, py - d);
    ctx.lineTo(px + d, py + d);
    ctx.moveTo(px + d, py - d);
    ctx.lineTo(px - d, py + d);
    ctx.stroke();
  } else {
    // Catchlight
    ctx.beginPath();
    ctx.arc(px - pupilR * 0.32, py - pupilR * 0.36, pupilR * 0.32, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
  }

  // Eyelid
  if (o.lid) {
    const yTop = cy - ry;
    const base = yTop + o.lid.c * 2 * ry;
    const yIn = base + o.lid.t;
    const yOut = base - o.lid.t;
    const xL = cx - rx - 6;
    const xR = cx + rx + 6;
    const yl = side === 'L' ? yOut : yIn;
    const yr = side === 'L' ? yIn : yOut;

    ctx.beginPath();
    ctx.moveTo(xL, yTop - 8);
    ctx.lineTo(xR, yTop - 8);
    ctx.lineTo(xR, yr);
    ctx.lineTo(xL, yl);
    ctx.closePath();
    ctx.fillStyle = bg;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(xL, yl);
    ctx.lineTo(xR, yr);
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = 5;
    ctx.stroke();
  }

  ctx.restore(); // unclip

  // Eye outline
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = isFelt ? 4 : 3.5;
  ctx.stroke();

  ctx.restore();
}

function drawTeethBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cols: number,
  rotDeg: number
) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate((rotDeg * Math.PI) / 180);
  ctx.translate(-(x + w / 2), -(y + h / 2));

  roundRectPath(ctx, x, y, w, h, 9);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK_COLOR;
  ctx.stroke();

  ctx.lineWidth = 2.5;
  ctx.strokeStyle = INK_COLOR;
  for (let i = 1; i < cols; i++) {
    const tx = x + (w * i) / cols;
    ctx.beginPath();
    ctx.moveTo(tx, y + 1);
    ctx.lineTo(tx, y + h - 1);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x + 1, y + h / 2);
  ctx.lineTo(x + w - 1, y + h / 2);
  ctx.stroke();

  ctx.restore();
}

export function drawCharacterFace(
  ctx: CanvasRenderingContext2D,
  ch: CharacterDef,
  lookTarget: Point2D | null
) {
  const bg = ch.color;

  const computeLook = (cx: number, cy: number, bx: number, by: number): Point2D => {
    if (!lookTarget) return { x: bx, y: by };
    const dx = lookTarget.x - cx;
    const dy = lookTarget.y - cy;
    const d = Math.hypot(dx, dy) || 1;
    const m = Math.min(8, d / 10);
    return { x: (dx / d) * m, y: (dy / d) * m };
  };

  const drawBothEyes = (
    o: {
      rx?: number;
      ry?: number;
      pr?: number;
      look?: [number, number];
      lid?: { c: number; t: number };
    } = {}
  ) => {
    const base = o.look ?? [0, 0];
    const eyeOpts = { ...o, material: ch.material };
    drawEye(ctx, 102, 310, 'L', bg, computeLook(102, 310, base[0], base[1]), eyeOpts);
    drawEye(ctx, 198, 310, 'R', bg, computeLook(198, 310, base[0], base[1]), eyeOpts);
  };

  // Rosy felt/wool stitched cheeks before mouth/eyes
  if (ch.material === 'felt' || ch.material === 'wool') {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 130, 160, 0.42)';
    ctx.beginPath();
    ctx.ellipse(62, 352, 18, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(238, 352, 18, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    if (ch.material === 'felt') {
      ctx.strokeStyle = ch.stitchColor || '#FFF7ED';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
    }
    ctx.restore();
  }

  const strokeCurve = (drawFn: () => void, width = 5.5) => {
    ctx.save();
    ctx.beginPath();
    drawFn();
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  };

  switch (ch.face) {
    case 'angry':
      drawBothEyes({ lid: { c: 0.42, t: 13 }, look: [0, 5] });
      strokeCurve(() => {
        ctx.moveTo(126, 376);
        ctx.quadraticCurveTo(152, 390, 182, 366);
      });
      break;
    case 'teeth':
      drawBothEyes({});
      drawTeethBox(ctx, 100, 350, 100, 36, 5, 0);
      break;
    case 'worried':
      drawBothEyes({ look: [0, -6], ry: 23 });
      strokeCurve(() => {
        ctx.moveTo(66, 282);
        ctx.lineTo(116, 262);
      });
      strokeCurve(() => {
        ctx.moveTo(184, 262);
        ctx.lineTo(234, 282);
      });
      strokeCurve(() => {
        ctx.moveTo(112, 388);
        ctx.quadraticCurveTo(150, 354, 188, 388);
      });
      break;
    case 'happy':
      drawBothEyes({});
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(94, 350);
      ctx.quadraticCurveTo(150, 414, 206, 350);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = INK_COLOR;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(126, 351);
      ctx.lineTo(126, 364);
      ctx.moveTo(150, 351);
      ctx.lineTo(150, 368);
      ctx.moveTo(174, 351);
      ctx.lineTo(174, 364);
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
      break;
    case 'surprised':
      drawBothEyes({ rx: 24, ry: 22, pr: 9, look: [7, -3] });
      strokeCurve(() => {
        ctx.moveTo(68, 274);
        ctx.quadraticCurveTo(98, 250, 128, 270);
      });
      strokeCurve(() => {
        ctx.moveTo(172, 270);
        ctx.quadraticCurveTo(202, 250, 232, 274);
      });
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(150, 374, 10, 13, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = INK_COLOR;
      ctx.stroke();
      ctx.restore();
      break;
    case 'growl':
      drawBothEyes({ lid: { c: 0.5, t: 16 }, look: [0, 6] });
      drawTeethBox(ctx, 104, 356, 92, 34, 5, -3);
      break;
    case 'shocked':
      drawBothEyes({ rx: 28, ry: 28, pr: 6, look: [-8, 7] });
      strokeCurve(() => {
        ctx.moveTo(98, 376);
        for (let i = 0; i < 5; i++) {
          const sx = 98 + i * 20;
          ctx.quadraticCurveTo(sx + 10, i % 2 === 0 ? 363 : 389, sx + 20, 376);
        }
      });
      break;
    case 'grin':
      drawBothEyes({ look: [0, 2] });
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(88, 346);
      ctx.quadraticCurveTo(150, 428, 212, 346);
      ctx.closePath();
      ctx.fillStyle = '#2B1B1B';
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(80, 340, 140, 17);
      ctx.beginPath();
      ctx.ellipse(150, 398, 26, 16, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#FF7A8A';
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(88, 346);
      ctx.quadraticCurveTo(150, 428, 212, 346);
      ctx.closePath();
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = INK_COLOR;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
      break;
    case 'sly':
      drawBothEyes({ lid: { c: 0.4, t: -3 }, look: [12, 3] });
      strokeCurve(() => {
        ctx.moveTo(68, 270);
        ctx.quadraticCurveTo(96, 258, 128, 272);
      });
      strokeCurve(() => {
        ctx.moveTo(172, 262);
        ctx.quadraticCurveTo(204, 244, 234, 258);
      });
      strokeCurve(() => {
        ctx.moveTo(122, 378);
        ctx.lineTo(182, 370);
      });
      break;
    case 'cheer':
      drawBothEyes({});
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(92, 350);
      ctx.quadraticCurveTo(150, 410, 208, 350);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = 2.5;
      [114, 132, 150, 168, 186].forEach((x) => {
        ctx.beginPath();
        ctx.moveTo(x, 346);
        ctx.lineTo(x, 412);
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.moveTo(80, 366);
      ctx.lineTo(220, 366);
      ctx.stroke();
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(92, 350);
      ctx.quadraticCurveTo(150, 410, 208, 350);
      ctx.closePath();
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = INK_COLOR;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
      break;
    case 'grumpy':
      drawBothEyes({ lid: { c: 0.5, t: 18 }, look: [0, 7] });
      strokeCurve(() => {
        ctx.moveTo(114, 386);
        ctx.quadraticCurveTo(150, 358, 186, 386);
      });
      break;
    case 'curious':
    default:
      drawBothEyes({ look: [-12, 7] });
      strokeCurve(() => {
        ctx.moveTo(120, 364);
        ctx.quadraticCurveTo(154, 392, 194, 360);
      });
      break;
  }
}

export function drawScissor(
  ctx: CanvasRenderingContext2D,
  pos: Point2D,
  dirDeg: number,
  travel: number,
  scale = 1.18
) {
  const angleOpen = 10 + 14 * (0.5 + 0.5 * Math.sin(travel / 5));
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate((dirDeg * Math.PI) / 180);
  ctx.scale(scale, scale);
  ctx.translate(-30, 0);

  // Subtle shadow
  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 3;

  const drawBlade = (rotDeg: number) => {
    ctx.save();
    ctx.rotate((rotDeg * Math.PI) / 180);

    // Metallic blade
    ctx.beginPath();
    ctx.moveTo(-4, -3);
    ctx.lineTo(34, 0);
    ctx.lineTo(-4, 3);
    ctx.closePath();
    ctx.fillStyle = '#E9EEF2';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#5D6B78';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Red plastic handle ring
    ctx.beginPath();
    ctx.arc(-16, 0, 8, 0, Math.PI * 2);
    ctx.strokeStyle = '#E8452C';
    ctx.lineWidth = 4.5;
    ctx.stroke();

    ctx.restore();
  };

  drawBlade(angleOpen);
  drawBlade(-angleOpen);

  // Pivot screw
  ctx.shadowColor = 'transparent';
  ctx.beginPath();
  ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = '#5D6B78';
  ctx.fill();

  ctx.restore();
}

function drawMaterialTextureClipped(
  ctx: CanvasRenderingContext2D,
  ch: CharacterDef,
  isHair: boolean,
  stripIdx = 0
) {
  const mat = ch.material;
  if (!mat || mat === 'paper') return;

  ctx.save();
  ctx.clip();

  if (mat === 'felt') {
    // Warm soft felt micro-fibers and organic speckle
    const rng = seededRand((isHair ? 300 + stripIdx : 700) * 97);
    const yMin = isHair ? 0 : HAIR_H;
    const yMax = isHair ? HAIR_H : CARD_TOTAL_H;
    const count = isHair ? 36 : 95;
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < count; i++) {
      const x = rng() * CHAR_W;
      const y = yMin + rng() * (yMax - yMin);
      const ang = rng() * Math.PI * 2;
      const len = 3 + rng() * 5;
      ctx.strokeStyle =
        i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.12)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }
  } else if (mat === 'wool') {
    // Chunky knitted V-ribs on body & twisted yarn chevrons along hair strips
    const yMin = isHair ? -20 : HAIR_H;
    const yMax = isHair ? HAIR_H + 10 : CARD_TOTAL_H + 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (isHair) {
      // Twisted yarn braid lines every 16px vertically
      const xCenter = ((stripIdx + 0.5) * CHAR_W) / 6;
      ctx.lineWidth = 2.4;
      for (let y = yMin; y < yMax; y += 16) {
        ctx.strokeStyle = 'rgba(255,255,255,0.26)';
        ctx.beginPath();
        ctx.moveTo(xCenter - 45, y - 6);
        ctx.lineTo(xCenter + 45, y + 8);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(0,0,0,0.12)';
        ctx.beginPath();
        ctx.moveTo(xCenter - 45, y - 2);
        ctx.lineTo(xCenter + 45, y + 12);
        ctx.stroke();
      }
    } else {
      // Classic cozy knit V-pattern across card body
      ctx.lineWidth = 2.2;
      for (let row = yMin; row < yMax; row += 18) {
        for (let col = 8; col < CHAR_W; col += 20) {
          ctx.strokeStyle = 'rgba(255,255,255,0.22)';
          ctx.beginPath();
          ctx.moveTo(col - 6, row);
          ctx.lineTo(col, row + 10);
          ctx.lineTo(col + 6, row);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(0,0,0,0.09)';
          ctx.beginPath();
          ctx.moveTo(col - 6, row + 3);
          ctx.lineTo(col, row + 13);
          ctx.lineTo(col + 6, row + 3);
          ctx.stroke();
        }
      }
    }
  } else if (mat === 'fabric') {
    const yMin = isHair ? 0 : HAIR_H;
    const yMax = isHair ? HAIR_H : CARD_TOTAL_H;

    if (ch.id === 'xadrezinho') {
      // Gingham / Vichy plaid woven fabric
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      for (let x = 0; x < CHAR_W; x += 36) {
        ctx.fillRect(x, yMin, 16, yMax - yMin);
      }
      for (let y = yMin; y < yMax; y += 36) {
        ctx.fillRect(0, y, CHAR_W, 16);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.07)';
      for (let x = 18; x < CHAR_W; x += 36) {
        ctx.fillRect(x, yMin, 6, yMax - yMin);
      }
    } else {
      // Polka-dot cotton fabric (Poá)
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      let rowIdx = 0;
      for (let y = yMin + 14; y < yMax; y += 28) {
        const offset = (rowIdx % 2) * 16;
        for (let x = 14 + offset; x < CHAR_W; x += 32) {
          ctx.beginPath();
          ctx.arc(x, y, 6.2, 0, Math.PI * 2);
          ctx.fill();
        }
        rowIdx++;
      }
    }
  }

  ctx.restore();
}

export function drawCharacterAccessory(
  ctx: CanvasRenderingContext2D,
  accessory: CharacterAccessory | undefined,
  accColor = '#FACC15'
) {
  if (!accessory || accessory === 'none') return;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (accessory) {
    case 'crown': {
      ctx.translate(150, 250);
      ctx.shadowColor = 'rgba(0,0,0,0.22)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2;

      ctx.beginPath();
      ctx.moveTo(-44, 6);
      ctx.lineTo(-50, -34);
      ctx.lineTo(-20, -14);
      ctx.lineTo(0, -44);
      ctx.lineTo(20, -14);
      ctx.lineTo(50, -34);
      ctx.lineTo(44, 6);
      ctx.closePath();
      ctx.fillStyle = accColor;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = INK_COLOR;
      ctx.stroke();

      // Gems
      const gems: [number, number, string][] = [
        [-22, -6, '#EF4444'],
        [0, -10, '#3B82F6'],
        [22, -6, '#10B981'],
      ];
      gems.forEach(([gx, gy, col]) => {
        ctx.beginPath();
        ctx.arc(gx, gy, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK_COLOR;
        ctx.stroke();
      });
      break;
    }

    case 'glasses': {
      const frameColor = accColor || '#F97316';
      // Semi-transparent lens tint
      [102, 198].forEach((cx) => {
        ctx.beginPath();
        ctx.arc(cx, 310, 34, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(186, 230, 253, 0.22)';
        ctx.fill();

        // Diagonal glint
        ctx.beginPath();
        ctx.moveTo(cx - 16, 294);
        ctx.lineTo(cx - 6, 284);
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 4;
        ctx.stroke();

        // Outer frame
        ctx.beginPath();
        ctx.arc(cx, 310, 34, 0, Math.PI * 2);
        ctx.strokeStyle = INK_COLOR;
        ctx.lineWidth = 9;
        ctx.stroke();
        ctx.strokeStyle = frameColor;
        ctx.lineWidth = 5;
        ctx.stroke();
      });

      // Nose bridge & side temples
      ctx.beginPath();
      ctx.moveTo(136, 308);
      ctx.quadraticCurveTo(150, 298, 164, 308);
      ctx.moveTo(68, 306);
      ctx.lineTo(8, 296);
      ctx.moveTo(232, 306);
      ctx.lineTo(292, 296);
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = 4.5;
      ctx.stroke();
      break;
    }

    case 'bow': {
      ctx.translate(242, 250);
      ctx.rotate(-0.26);
      ctx.shadowColor = 'rgba(0,0,0,0.22)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2;

      const bowCol = accColor || '#FDE047';
      // Left & Right loops
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(dir * 26, -28, dir * 48, -14, dir * 42, 6);
        ctx.bezierCurveTo(dir * 38, 22, dir * 18, 20, 0, 4);
        ctx.closePath();
        ctx.fillStyle = bowCol;
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = INK_COLOR;
        ctx.stroke();
      });

      // Center knot
      ctx.beginPath();
      ctx.arc(0, 2, 10, 0, Math.PI * 2);
      ctx.fillStyle = darkenHex(bowCol, 0.14);
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = INK_COLOR;
      ctx.stroke();
      break;
    }

    case 'catears': {
      const earInner = accColor || '#F472B6';
      [48, 252].forEach((ex, idx) => {
        const tilt = idx === 0 ? -0.18 : 0.18;
        ctx.save();
        ctx.translate(ex, 252);
        ctx.rotate(tilt);

        // Outer ear
        ctx.beginPath();
        ctx.moveTo(-28, 4);
        ctx.lineTo(0, -44);
        ctx.lineTo(28, 4);
        ctx.closePath();
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 3.8;
        ctx.strokeStyle = INK_COLOR;
        ctx.stroke();

        // Inner pink felt triangle
        ctx.beginPath();
        ctx.moveTo(-15, -2);
        ctx.lineTo(0, -28);
        ctx.lineTo(15, -2);
        ctx.closePath();
        ctx.fillStyle = earInner;
        ctx.fill();
        ctx.restore();
      });
      break;
    }

    case 'mustache': {
      const mCol = accColor || '#3B2314';
      ctx.translate(150, 340);
      ctx.shadowColor = 'rgba(0,0,0,0.2)';
      ctx.shadowBlur = 3;
      ctx.shadowOffsetY = 2;

      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(dir * 14, -14, dir * 36, -12, dir * 48, 2);
        ctx.bezierCurveTo(dir * 54, 10, dir * 42, 20, dir * 32, 12);
        ctx.bezierCurveTo(dir * 22, 6, dir * 10, 14, 0, 8);
        ctx.closePath();
        ctx.fillStyle = mCol;
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.lineWidth = 3;
        ctx.strokeStyle = INK_COLOR;
        ctx.stroke();
      });
      break;
    }

    case 'headphones': {
      const hpCol = accColor || '#38BDF8';
      // Headband arch along top of face card
      ctx.beginPath();
      ctx.moveTo(2, 294);
      ctx.quadraticCurveTo(6, 240, 150, 240);
      ctx.quadraticCurveTo(294, 240, 298, 294);
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = 14;
      ctx.stroke();
      ctx.strokeStyle = hpCol;
      ctx.lineWidth = 8;
      ctx.stroke();

      // Left & right cushioned earcups
      [
        [-8, 308],
        [308, 308],
      ].forEach(([cx, cy], idx) => {
        const x = cx - 15;
        const y = cy - 28;
        roundRectPath(ctx, x, y, 30, 56, 13);
        ctx.fillStyle = hpCol;
        ctx.fill();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = INK_COLOR;
        ctx.stroke();

        // Cushion rim
        const padX = idx === 0 ? cx + 6 : cx - 14;
        roundRectPath(ctx, padX, cy - 24, 10, 48, 5);
        ctx.fillStyle = '#1E293B';
        ctx.fill();
      });
      break;
    }

    case 'flower': {
      const petalCol = '#FFFFFF';
      const centerCol = accColor || '#FDE047';
      ctx.translate(48, 256);
      for (let i = 0; i < 5; i++) {
        const ang = (i * Math.PI * 2) / 5 - Math.PI / 2;
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * 14, Math.sin(ang) * 14, 11, 0, Math.PI * 2);
        ctx.fillStyle = petalCol;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = INK_COLOR;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fillStyle = centerCol;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK_COLOR;
      ctx.stroke();
      break;
    }

    case 'bowtie': {
      const tieCol = accColor || '#F97316';
      ctx.translate(150, 408);
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(dir * 34, -16);
        ctx.lineTo(dir * 34, 16);
        ctx.closePath();
        ctx.fillStyle = tieCol;
        ctx.fill();
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = INK_COLOR;
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fillStyle = darkenHex(tieCol, 0.15);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK_COLOR;
      ctx.stroke();
      break;
    }

    case 'starclip': {
      const starCol = accColor || '#FACC15';
      ctx.translate(248, 254);
      ctx.rotate(0.18);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 22 : 10;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = starCol;
      ctx.fill();
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = INK_COLOR;
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

export function drawCharacterCard(
  ctx: CanvasRenderingContext2D,
  params: {
    ch: CharacterDef;
    geo: CharacterGeometry;
    strips: StripSpec[];
    time: number;
    stripFreeAt: (number | null)[];
    lineDone: boolean[];
    cutProgress: number[][];
    activeGlowLineIdx: number | null;
    scissorPos: Point2D | null;
    scissorDir: number;
    scissorTravel: number;
    isFinished: boolean;
    extraBoingAt?: number | null;
    accessoryOverride?: CharacterAccessory;
  }
) {
  const {
    ch,
    geo,
    strips,
    time,
    stripFreeAt,
    lineDone,
    cutProgress,
    activeGlowLineIdx,
    scissorPos,
    scissorDir,
    scissorTravel,
    isFinished,
    extraBoingAt,
    accessoryOverride,
  } = params;

  const darkEdge = darkenHex(ch.color, 0.3);

  // 1. Hair strips
  for (let k = 0; k < strips.length; k++) {
    const s = strips[k];
    const freeAt = stripFreeAt[k];
    let poly: Point2D[];
    if (freeAt == null) {
      poly = computeStripPolygon(s, 0, 0, time);
    } else {
      const te = Math.max(0, time - freeAt);
      const boingBoost =
        extraBoingAt != null && time >= extraBoingAt
          ? Math.exp(-4.2 * (time - extraBoingAt)) * Math.cos(9 * (time - extraBoingAt)) * 0.45
          : 0;
      const e = 1 - Math.exp(-4.2 * te) * Math.cos(9 * te) + boingBoost;
      const swayAmp = (isFinished ? 0.24 : 0.1) * Math.min(1, te * 1.4);
      poly = computeStripPolygon(s, s.target * e, swayAmp, time);
    }

    ctx.save();
    if (freeAt != null) {
      ctx.shadowColor = 'rgba(0,0,0,0.28)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2;
    }
    ctx.beginPath();
    poly.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.fillStyle = ch.color;
    ctx.fill();

    ctx.shadowColor = 'transparent';
    drawMaterialTextureClipped(ctx, ch, true, k);

    if (freeAt != null && (ch.material === 'felt' || ch.material === 'fabric')) {
      ctx.save();
      ctx.strokeStyle = ch.stitchColor || '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.restore();
    }

    ctx.strokeStyle = freeAt != null ? darkEdge : ch.color;
    ctx.lineWidth = freeAt != null ? 2.5 : 0.8;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }

  // 2. Cutting lines (glow, dotted, slit)
  for (let j = 0; j < geo.n; j++) {
    const leftFree = stripFreeAt[j] != null;
    const rightFree = stripFreeAt[j + 1] != null;
    if (leftFree && rightFree) continue;

    const pts = geo.L[j + 1];

    // Hint glow on next line
    if (activeGlowLineIdx === j && !lineDone[j]) {
      const pulse = 0.14 + 0.65 * (0.5 + 0.5 * Math.sin(time * 4.5));
      ctx.save();
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.strokeStyle = `rgba(255, 255, 255, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }

    // Dotted cutting guide
    if (!lineDone[j]) {
      const dashNums = ch.dash.split(' ').map(Number);
      ctx.save();
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.strokeStyle = 'rgba(27, 27, 27, 0.85)';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.setLineDash(dashNums);
      ctx.stroke();
      ctx.restore();
    }

    // White slit behind scissor
    const cuts = cutProgress[j];
    if (cuts) {
      ctx.save();
      ctx.beginPath();
      let running = false;
      for (let i = 0; i < pts.length; i++) {
        if (cuts[i]) {
          if (!running) {
            ctx.moveTo(pts[i].x, pts[i].y);
            running = true;
          } else {
            ctx.lineTo(pts[i].x, pts[i].y);
          }
        } else {
          running = false;
        }
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    }
  }

  // 3. Card bottom face box (M0 250 H300 V398 A22 22 0 0 1 278 420 H22 A22 22 0 0 1 0 398 Z)
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.26)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 4;

  ctx.beginPath();
  ctx.moveTo(0, HAIR_H);
  ctx.lineTo(CHAR_W, HAIR_H);
  ctx.lineTo(CHAR_W, CARD_TOTAL_H - 22);
  ctx.arcTo(CHAR_W, CARD_TOTAL_H, CHAR_W - 22, CARD_TOTAL_H, 22);
  ctx.lineTo(22, CARD_TOTAL_H);
  ctx.arcTo(0, CARD_TOTAL_H, 0, CARD_TOTAL_H - 22, 22);
  ctx.closePath();
  ctx.fillStyle = ch.color;
  ctx.fill();

  ctx.shadowColor = 'transparent';
  drawMaterialTextureClipped(ctx, ch, false, 0);

  // Decorative handcrafted stitching & patchwork for Feltro / Lã / Tecido
  if (ch.material === 'felt' || ch.material === 'fabric' || ch.material === 'wool') {
    ctx.save();
    const inset = 10;
    ctx.beginPath();
    ctx.moveTo(inset, HAIR_H + 8);
    ctx.lineTo(CHAR_W - inset, HAIR_H + 8);
    ctx.lineTo(CHAR_W - inset, CARD_TOTAL_H - 22);
    ctx.arcTo(CHAR_W - inset, CARD_TOTAL_H - inset, CHAR_W - 24, CARD_TOTAL_H - inset, 14);
    ctx.lineTo(24, CARD_TOTAL_H - inset);
    ctx.arcTo(inset, CARD_TOTAL_H - inset, inset, CARD_TOTAL_H - 24, 14);
    ctx.closePath();
    ctx.strokeStyle = ch.stitchColor || '#FFFFFF';
    ctx.lineWidth = ch.material === 'felt' ? 2.8 : 2.2;
    ctx.lineCap = 'round';
    ctx.setLineDash(ch.material === 'felt' ? [7, 7] : [6, 5]);
    ctx.stroke();

    // Cute fabric patchwork corner on 'retalho'
    if (ch.id === 'retalho') {
      ctx.setLineDash([]);
      ctx.translate(256, 386);
      ctx.rotate(-0.14);
      roundRectPath(ctx, -18, -14, 36, 28, 5);
      ctx.fillStyle = '#FDE047';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.beginPath();
  ctx.moveTo(0, HAIR_H);
  ctx.lineTo(0, CARD_TOTAL_H - 22);
  ctx.arcTo(0, CARD_TOTAL_H, 22, CARD_TOTAL_H, 22);
  ctx.lineTo(CHAR_W - 22, CARD_TOTAL_H);
  ctx.arcTo(CHAR_W, CARD_TOTAL_H, CHAR_W, CARD_TOTAL_H - 22, 22);
  ctx.lineTo(CHAR_W, HAIR_H);
  ctx.strokeStyle = darkEdge;
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.restore();

  // 4. Character Face
  drawCharacterFace(ctx, ch, scissorPos);

  // 4b. Character Accessory
  const activeAccessory = accessoryOverride ?? ch.accessory;
  drawCharacterAccessory(ctx, activeAccessory, ch.accessoryColor);

  // 5. Scissor
  if (scissorPos) {
    drawScissor(ctx, scissorPos, scissorDir, scissorTravel);
  }
}

/* ---------- Confetti & Sparkles ---------- */

function drawConfettiBurst(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  elapsed: number,
  seed: number
) {
  if (elapsed < 0 || elapsed > 3.2) return;
  const rng = seededRand(seed * 733 + 17);
  ctx.save();
  for (let i = 0; i < 48; i++) {
    const startX = rng() * w;
    const delay = rng() * 0.45;
    const speedY = (240 + rng() * 280) * (h / 720);
    const drift = (rng() - 0.5) * 90 * (w / 1280);
    const rotSpeed = (rng() - 0.5) * 8;
    const col = CHARACTERS[Math.floor(rng() * CHARACTERS.length)].color;

    const t = elapsed - delay;
    if (t < 0) continue;

    const x = startX + drift * t;
    const y = -20 + speedY * t + 110 * t * t;
    if (y > h + 30) continue;

    const alpha = t > 2.2 ? Math.max(0, 1 - (t - 2.2)) : 1;
    const sz = Math.max(8, w * 0.0085);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(t * rotSpeed);
    ctx.fillStyle = col;
    ctx.fillRect(-sz / 2, -sz * 0.7, sz, sz * 1.4);
    ctx.restore();
  }
  ctx.restore();
}

/* ---------- Broadcast Overlays (YouTube Kids) ---------- */

function drawBroadcastOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  settings: BroadcastSettings,
  seg: EpisodeSegment | null,
  segIndex: number,
  totalSegs: number,
  freedCount: number,
  totalStrips: number,
  isCelebrating: boolean,
  celebrateElapsed: number
) {
  const isVertical = h > w;
  const u = Math.min(w, h) / 720;

  ctx.save();

  // Channel badge top-left
  if (settings.showChannelBadge && settings.channelName.trim()) {
    const padX = 24 * u;
    const padY = 22 * u;
    ctx.font = `700 ${Math.round(20 * u)}px 'Fredoka', sans-serif`;
    const nameTxt = settings.channelName.trim();
    const tw = ctx.measureText(nameTxt).width;
    const badgeW = tw + 64 * u;
    const badgeH = 44 * u;

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.16)';
    ctx.shadowBlur = 10 * u;
    ctx.shadowOffsetY = 3 * u;
    roundRectPath(ctx, padX, padY, badgeW, badgeH, 22 * u);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.fill();
    ctx.restore();

    // Red YouTube-style play pill
    roundRectPath(ctx, padX + 8 * u, padY + 8 * u, 36 * u, 28 * u, 8 * u);
    ctx.fillStyle = '#EF4444';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(padX + 22 * u, padY + 15 * u);
    ctx.lineTo(padX + 22 * u, padY + 29 * u);
    ctx.lineTo(padX + 33 * u, padY + 22 * u);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#111827';
    ctx.textBaseline = 'middle';
    ctx.fillText(nameTxt, padX + 52 * u, padY + badgeH / 2 + 1 * u);
  }

  // Top-right Episode Counter
  if (seg && settings.showCharNameplate) {
    const countTxt = `${segIndex + 1} / ${totalSegs}`;
    ctx.font = `700 ${Math.round(18 * u)}px 'JetBrains Mono', monospace`;
    const cw = ctx.measureText(countTxt).width + 28 * u;
    const chH = 38 * u;
    const rx = w - cw - 24 * u;
    const ry = 25 * u;

    roundRectPath(ctx, rx, ry, cw, chH, 19 * u);
    ctx.fillStyle = 'rgba(17, 24, 39, 0.78)';
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(countTxt, rx + cw / 2, ry + chH / 2 + 1 * u);
    ctx.textAlign = 'left';
  }

  // Character Nameplate (left side on 16:9, bottom on 9:16)
  if (seg && settings.showCharNameplate) {
    const ch = seg.char;
    const cardW = isVertical ? w - 48 * u : 280 * u;
    const cardH = 98 * u;
    const cx = 24 * u;
    const cy = isVertical ? h - cardH - 28 * u : h - cardH - 24 * u;

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.18)';
    ctx.shadowBlur = 14 * u;
    ctx.shadowOffsetY = 4 * u;
    roundRectPath(ctx, cx, cy, cardW, cardH, 20 * u);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.fill();
    ctx.lineWidth = 3 * u;
    ctx.strokeStyle = ch.color;
    ctx.stroke();
    ctx.restore();

    // Color swatch dot
    ctx.beginPath();
    ctx.arc(cx + 28 * u, cy + 34 * u, 12 * u, 0, Math.PI * 2);
    ctx.fillStyle = ch.color;
    ctx.fill();
    ctx.lineWidth = 2.5 * u;
    ctx.strokeStyle = INK_COLOR;
    ctx.stroke();

    // Name + mood
    ctx.fillStyle = '#111827';
    ctx.font = `700 ${Math.round(28 * u)}px 'Fredoka', sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.fillText(ch.name, cx + 50 * u, cy + 33 * u);

    ctx.fillStyle = '#4B5563';
    ctx.font = `700 ${Math.round(14 * u)}px 'Plus Jakarta Sans', sans-serif`;
    ctx.fillText(`${ch.mood.toUpperCase()}  ·  ${freedCount}/${totalStrips} TIRAS`, cx + 20 * u, cy + 62 * u);

    // Mini progress bar
    const barX = cx + 20 * u;
    const barY = cy + 77 * u;
    const barW = cardW - 40 * u;
    const barH = 10 * u;
    roundRectPath(ctx, barX, barY, barW, barH, 5 * u);
    ctx.fillStyle = '#E5E7EB';
    ctx.fill();

    const pct = totalStrips > 0 ? freedCount / totalStrips : 0;
    if (pct > 0) {
      roundRectPath(ctx, barX, barY, Math.max(barH, barW * pct), barH, 5 * u);
      ctx.fillStyle = freedCount === totalStrips ? '#16A34A' : ch.color;
      ctx.fill();
    }
  }

  // Celebration Toast Banner
  if (isCelebrating && celebrateElapsed >= 0) {
    const pop = easeOutBack(Math.min(1, celebrateElapsed / 0.35));
    const bannerW = Math.min(w * 0.72, 420 * u);
    const bannerH = 56 * u;
    const bx = w / 2;
    const by = isVertical ? h * 0.16 : h - 54 * u;

    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(pop, pop);
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 14 * u;
    ctx.shadowOffsetY = 4 * u;

    roundRectPath(ctx, -bannerW / 2, -bannerH / 2, bannerW, bannerH, 28 * u);
    ctx.fillStyle = '#16A34A';
    ctx.fill();
    ctx.lineWidth = 3.5 * u;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(25 * u)}px 'Fredoka', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Cabelo Maluco Pronto!', 0, 1 * u);
    ctx.restore();
  }

  ctx.restore();
}

/* ---------- Intro & Outro Cards ---------- */

function drawIntroCard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  dur: number,
  settings: BroadcastSettings
) {
  const u = Math.min(w, h) / 720;
  const enter = easeOutBack(Math.min(1, t / 0.55));
  const exit = t > dur - 0.35 ? 1 - easeOutCubic((t - (dur - 0.35)) / 0.35) : 1;
  const s = enter * exit;

  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(s, s);

  // Big colorful title card
  const boxW = Math.min(w * 0.84, 720 * u);
  const boxH = 260 * u;
  ctx.shadowColor = 'rgba(0,0,0,0.22)';
  ctx.shadowBlur = 24 * u;
  ctx.shadowOffsetY = 10 * u;

  roundRectPath(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 36 * u);
  ctx.fillStyle = '#0B78C8';
  ctx.fill();
  ctx.lineWidth = 6 * u;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  ctx.shadowColor = 'transparent';

  // Mini colorful dots top
  const dots = ['#F0524F', '#FFD23F', '#2FB886', '#FF8A2B', '#B26CF2'];
  dots.forEach((col, i) => {
    const dx = (i - 2) * 34 * u;
    const dy = -boxH / 2 + 34 * u + Math.sin(t * 6 + i) * 4 * u;
    ctx.beginPath();
    ctx.arc(dx, dy, 10 * u, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.lineWidth = 2.5 * u;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
  });

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.round(68 * u)}px 'Fredoka', sans-serif`;
  ctx.fillText('Cabelo Maluco', 0, -14 * u);

  ctx.fillStyle = '#FEF08A';
  ctx.font = `700 ${Math.round(24 * u)}px 'Plus Jakarta Sans', sans-serif`;
  const sub = settings.episodeTitle.trim() || 'Hora de Cortar e Soltar os Cabelos!';
  ctx.fillText(sub, 0, 52 * u);

  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = `600 ${Math.round(18 * u)}px 'Plus Jakarta Sans', sans-serif`;
  ctx.fillText(settings.channelName.trim() || 'Turma do Cabelo Maluco', 0, 92 * u);

  ctx.restore();
}

function drawOutroCard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  tOutro: number,
  settings: BroadcastSettings
) {
  const u = Math.min(w, h) / 720;
  const pop = easeOutBack(Math.min(1, tOutro / 0.5));

  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(pop, pop);

  const boxW = Math.min(w * 0.84, 700 * u);
  const boxH = 290 * u;

  ctx.shadowColor = 'rgba(0,0,0,0.22)';
  ctx.shadowBlur = 24 * u;
  ctx.shadowOffsetY = 10 * u;
  roundRectPath(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 36 * u);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 6 * u;
  ctx.strokeStyle = '#0B78C8';
  ctx.stroke();
  ctx.shadowColor = 'transparent';

  // Mini character parade at top of card
  const sampleChars = [CHARACTERS[0], CHARACTERS[1], CHARACTERS[2], CHARACTERS[3], CHARACTERS[4]];
  sampleChars.forEach((c, idx) => {
    const cx = (idx - 2) * 86 * u;
    const cy = -82 * u + Math.abs(Math.sin(tOutro * 4.5 + idx * 0.7)) * -12 * u;
    ctx.beginPath();
    ctx.arc(cx, cy, 24 * u, 0, Math.PI * 2);
    ctx.fillStyle = c.color;
    ctx.fill();
    ctx.lineWidth = 3 * u;
    ctx.strokeStyle = INK_COLOR;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx - 7 * u, cy - 3 * u, 5 * u, 0, Math.PI * 2);
    ctx.arc(cx + 7 * u, cy - 3 * u, 5 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK_COLOR;
    ctx.beginPath();
    ctx.arc(cx - 7 * u, cy - 3 * u, 2.5 * u, 0, Math.PI * 2);
    ctx.arc(cx + 7 * u, cy - 3 * u, 2.5 * u, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#111827';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.round(46 * u)}px 'Fredoka', sans-serif`;
  ctx.fillText('Obrigado por Assistir!', 0, 2 * u);

  if (settings.showSubscribeCta) {
    const btnW = Math.min(boxW * 0.75, 390 * u);
    const btnH = 58 * u;
    const pulse = 1 + 0.04 * Math.sin(tOutro * 6);

    ctx.save();
    ctx.translate(0, 74 * u);
    ctx.scale(pulse, pulse);
    roundRectPath(ctx, -btnW / 2, -btnH / 2, btnW, btnH, 29 * u);
    ctx.fillStyle = '#EF4444';
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(24 * u)}px 'Fredoka', sans-serif`;
    ctx.fillText('INSCREVA-SE E DEIXE O LIKE!', 0, 1 * u);
    ctx.restore();
  }

  ctx.restore();
}

/* ---------- Full Automated Timeline Frame Evaluation ---------- */

export interface FrameEvaluation {
  segment: EpisodeSegment | null;
  segmentIndex: number;
  freedCount: number;
  totalStrips: number;
  isCelebrating: boolean;
}

export function renderAutomatedFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeline: EpisodeTimeline,
  t: number,
  settings: BroadcastSettings
): FrameEvaluation {
  drawStageBackground(ctx, w, h, settings.theme, t);

  // Intro
  if (timeline.introDuration > 0 && t < timeline.introDuration) {
    drawIntroCard(ctx, w, h, t, timeline.introDuration, settings);
    drawBroadcastOverlay(ctx, w, h, settings, null, 0, timeline.segments.length, 0, 0, false, -1);
    return {
      segment: null,
      segmentIndex: -1,
      freedCount: 0,
      totalStrips: 0,
      isCelebrating: false,
    };
  }

  // Outro
  const outroStart = timeline.totalDuration - timeline.outroDuration;
  if (timeline.outroDuration > 0 && t >= outroStart) {
    const tOutro = t - outroStart;
    if (settings.showConfetti) {
      drawConfettiBurst(ctx, w, h, tOutro, 999);
    }
    drawOutroCard(ctx, w, h, tOutro, settings);
    drawBroadcastOverlay(ctx, w, h, settings, null, 0, timeline.segments.length, 0, 0, false, -1);
    return {
      segment: null,
      segmentIndex: timeline.segments.length,
      freedCount: 0,
      totalStrips: 0,
      isCelebrating: false,
    };
  }

  // Find active segment
  let segIndex = timeline.segments.findIndex((s) => t >= s.startTime && t < s.endTime);
  if (segIndex === -1) {
    segIndex = Math.max(0, timeline.segments.length - 1);
  }
  const seg = timeline.segments[segIndex];

  // Compute line states & scissor position at time t
  const lineDone = new Array<boolean>(seg.geo.n).fill(false);
  const cutProgress: number[][] = seg.geo.L.slice(1, seg.geo.n + 1).map((pts) =>
    new Array<number>(pts.length).fill(0)
  );

  let scissorPos: Point2D | null = null;
  let scissorDir = 90;
  let scissorTravel = 0;
  let activeGlowLineIdx: number | null = null;

  for (let j = 0; j < seg.lineWindows.length; j++) {
    const lw = seg.lineWindows[j];
    const pts = seg.geo.L[j + 1];

    if (t >= lw.end) {
      lineDone[j] = true;
      cutProgress[j].fill(1);
      scissorTravel += 260;
    } else if (t >= lw.start) {
      const k = Math.min(1, (t - lw.start) / Math.max(0.01, lw.end - lw.start));
      const idx = Math.min(pts.length - 1, Math.floor(k * (pts.length - 1)));
      for (let p = 0; p <= idx; p++) cutProgress[j][p] = 1;
      scissorPos = pts[idx];
      const prev = pts[Math.max(0, idx - 2)];
      const next = pts[Math.min(pts.length - 1, idx + 2)];
      scissorDir = (Math.atan2(next.y - prev.y, next.x - prev.x) * 180) / Math.PI;
      scissorTravel += k * 260;
      activeGlowLineIdx = j;
    } else if (t >= lw.moveStart) {
      // Smooth glide from previous line bottom (or top center) to top of current line
      const prevPt: Point2D =
        j === 0
          ? { x: pts[0].x, y: -45 }
          : seg.geo.L[j][seg.geo.L[j].length - 1];
      const targetPt = pts[0];
      const m = easeOutCubic((t - lw.moveStart) / Math.max(0.01, lw.start - lw.moveStart));
      scissorPos = {
        x: prevPt.x + (targetPt.x - prevPt.x) * m,
        y: prevPt.y + (targetPt.y - prevPt.y) * m,
      };
      scissorDir = (Math.atan2(targetPt.y - prevPt.y, targetPt.x - prevPt.x) * 180) / Math.PI;
      activeGlowLineIdx = j;
    } else if (activeGlowLineIdx === null && !lineDone[j]) {
      activeGlowLineIdx = j;
    }
  }

  // Determine strip release times
  const stripFreeAt: (number | null)[] = seg.strips.map((_, k) => {
    const leftDoneAt = k === 0 ? seg.introEnd : seg.lineWindows[k - 1]?.end ?? seg.introEnd;
    const rightDoneAt = k === seg.geo.n ? seg.introEnd : seg.lineWindows[k]?.end ?? seg.introEnd;
    const leftOk = k === 0 || lineDone[k - 1];
    const rightOk = k === seg.geo.n || lineDone[k];
    if (!leftOk || !rightOk) return null;
    return Math.max(leftDoneAt, rightDoneAt);
  });

  const freedCount = stripFreeAt.filter((v) => v !== null).length;
  const isCelebrating = t >= seg.celebrateStart;
  const celebrateElapsed = t - seg.celebrateStart;

  // Card entrance/exit transform
  const localT = t - seg.startTime;
  const segDur = seg.endTime - seg.startTime;
  const enterProgress = easeOutBack(Math.min(1, localT / 0.45));
  const exitProgress =
    localT > segDur - 0.25 ? 1 - easeOutCubic((localT - (segDur - 0.25)) / 0.25) : 1;

  // Character viewport transform: SVG viewBox was -110 -40 520 480 (so char center is x=150, y=200)
  const isVertical = h > w;
  const availH = isVertical ? h * 0.66 : h * 0.84;
  const availW = isVertical ? w * 0.92 : w * 0.78;
  const scale = Math.min(availW / 520, availH / 480);

  const centerX = isVertical ? w * 0.5 : w * 0.56;
  const centerY = isVertical ? h * 0.48 : h * 0.5;

  const extraBoingAt = isCelebrating ? seg.celebrateStart + 1.15 : null;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.scale(scale * enterProgress * exitProgress, scale * enterProgress * exitProgress);
  ctx.translate(-150, -205);

  drawCharacterCard(ctx, {
    ch: seg.char,
    geo: seg.geo,
    strips: seg.strips,
    time: t,
    stripFreeAt,
    lineDone,
    cutProgress,
    activeGlowLineIdx,
    scissorPos,
    scissorDir,
    scissorTravel,
    isFinished: isCelebrating,
    extraBoingAt,
    accessoryOverride: settings.accessoryOverrides?.[seg.char.id],
  });

  ctx.restore();

  if (isCelebrating && settings.showConfetti) {
    drawConfettiBurst(ctx, w, h, celebrateElapsed, segIndex + 10);
  }

  drawBroadcastOverlay(
    ctx,
    w,
    h,
    settings,
    seg,
    segIndex,
    timeline.segments.length,
    freedCount,
    seg.geo.m,
    isCelebrating,
    celebrateElapsed
  );

  return {
    segment: seg,
    segmentIndex: segIndex,
    freedCount,
    totalStrips: seg.geo.m,
    isCelebrating,
  };
}

/* ---------- Manual Interactive Frame Rendering ---------- */

export function renderManualFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: ManualInteractiveState,
  t: number,
  settings: BroadcastSettings
) {
  drawStageBackground(ctx, w, h, settings.theme, t);

  const isVertical = h > w;
  const availH = isVertical ? h * 0.66 : h * 0.84;
  const availW = isVertical ? w * 0.92 : w * 0.78;
  const scale = Math.min(availW / 520, availH / 480);
  const centerX = isVertical ? w * 0.5 : w * 0.56;
  const centerY = isVertical ? h * 0.48 : h * 0.5;

  const nextUncut = state.lineDone.findIndex((d) => !d);
  const freedCount = state.stripFreeAt.filter((v) => v !== null).length;
  const isCelebrating = state.finishedAt !== null;
  const celebrateElapsed = state.finishedAt !== null ? t - state.finishedAt : -1;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.scale(scale, scale);
  ctx.translate(-150, -205);

  drawCharacterCard(ctx, {
    ch: state.char,
    geo: state.geo,
    strips: state.strips,
    time: t,
    stripFreeAt: state.stripFreeAt,
    lineDone: state.lineDone,
    cutProgress: state.cutProgress,
    activeGlowLineIdx: nextUncut === -1 ? null : nextUncut,
    scissorPos: state.scissorPos,
    scissorDir: state.scissorDir,
    scissorTravel: state.scissorTravel,
    isFinished: isCelebrating,
    extraBoingAt: state.boingAt,
    accessoryOverride: settings.accessoryOverrides?.[state.char.id],
  });

  ctx.restore();

  if (isCelebrating && settings.showConfetti) {
    drawConfettiBurst(ctx, w, h, celebrateElapsed, 77);
  }

  const dummySeg: EpisodeSegment = {
    charIndex: 0,
    char: state.char,
    geo: state.geo,
    strips: state.strips,
    startTime: 0,
    introEnd: 0,
    lineWindows: [],
    celebrateStart: 0,
    endTime: 10,
  };

  drawBroadcastOverlay(
    ctx,
    w,
    h,
    settings,
    dummySeg,
    0,
    1,
    freedCount,
    state.geo.m,
    isCelebrating,
    celebrateElapsed
  );
}

/* ---------- Helper to map pointer coordinates in Manual Mode ---------- */
export function clientToCharCoords(
  clientX: number,
  clientY: number,
  rect: DOMRect,
  canvasW: number,
  canvasH: number
): Point2D {
  const x = ((clientX - rect.left) / rect.width) * canvasW;
  const y = ((clientY - rect.top) / rect.height) * canvasH;

  const isVertical = canvasH > canvasW;
  const availH = isVertical ? canvasH * 0.66 : canvasH * 0.84;
  const availW = isVertical ? canvasW * 0.92 : canvasW * 0.78;
  const scale = Math.min(availW / 520, availH / 480);
  const centerX = isVertical ? canvasW * 0.5 : canvasW * 0.56;
  const centerY = isVertical ? canvasH * 0.48 : canvasH * 0.5;

  return {
    x: (x - centerX) / scale + 150,
    y: (y - centerY) / scale + 205,
  };
}
