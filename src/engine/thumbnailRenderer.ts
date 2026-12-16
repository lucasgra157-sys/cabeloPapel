import {
  buildGeometry,
  buildStripSpecs,
  CHARACTERS,
  CharacterDef,
  INK_COLOR,
} from './characters';
import { drawCharacterCard, drawScissor } from './renderer';

export type ThumbnailTemplate = 'explosao' | 'antes_depois' | 'turma';
export type ThumbnailPalette = 'solar' | 'chiclete' | 'floresta' | 'arcoiris';
export type ThumbnailTextStyle = 'placas' | 'contorno' | 'pop3d';

export interface ThumbnailConfig {
  template: ThumbnailTemplate;
  palette: ThumbnailPalette;
  textStyle: ThumbnailTextStyle;
  primaryCharId: string;
  secondaryCharId: string;
  headline: string;
  subheadline: string;
  badgeText: string;
  showArrow: boolean;
  showBigScissor: boolean;
}

const PALETTES: Record<
  ThumbnailPalette,
  {
    bgA: string;
    bgB: string;
    ray: string;
    plaqueEvenBg: string;
    plaqueEvenInk: string;
    plaqueOddBg: string;
    plaqueOddInk: string;
    outlineFillEven: string;
    outlineFillOdd: string;
    badgeBg: string;
  }
> = {
  solar: {
    bgA: '#0B78C8',
    bgB: '#03386B',
    ray: 'rgba(253, 224, 71, 0.22)',
    plaqueEvenBg: '#FFFFFF',
    plaqueEvenInk: '#0F172A',
    plaqueOddBg: '#FACC15',
    plaqueOddInk: '#0F172A',
    outlineFillEven: '#FFFFFF',
    outlineFillOdd: '#FDE047',
    badgeBg: '#EF4444',
  },
  chiclete: {
    bgA: '#9333EA',
    bgB: '#4C1D95',
    ray: 'rgba(244, 114, 182, 0.24)',
    plaqueEvenBg: '#FFFFFF',
    plaqueEvenInk: '#3B0764',
    plaqueOddBg: '#FDE047',
    plaqueOddInk: '#3B0764',
    outlineFillEven: '#FFFFFF',
    outlineFillOdd: '#FDE047',
    badgeBg: '#EC4899',
  },
  floresta: {
    bgA: '#10B981',
    bgB: '#064E3B',
    ray: 'rgba(254, 240, 138, 0.22)',
    plaqueEvenBg: '#FFFFFF',
    plaqueEvenInk: '#064E3B',
    plaqueOddBg: '#FDE047',
    plaqueOddInk: '#064E3B',
    outlineFillEven: '#FFFFFF',
    outlineFillOdd: '#FDE047',
    badgeBg: '#F97316',
  },
  arcoiris: {
    bgA: '#F97316',
    bgB: '#BE185D',
    ray: 'rgba(255, 255, 255, 0.2)',
    plaqueEvenBg: '#FFFFFF',
    plaqueEvenInk: '#0F172A',
    plaqueOddBg: '#FEF08A',
    plaqueOddInk: '#0F172A',
    outlineFillEven: '#FFFFFF',
    outlineFillOdd: '#FEF08A',
    badgeBg: '#0B78C8',
  },
};

function drawStickerCharacter(
  ctx: CanvasRenderingContext2D,
  ch: CharacterDef,
  cx: number,
  cy: number,
  scale: number,
  rotDeg: number,
  hairWild: boolean,
  partialCut: boolean
) {
  const geo = buildGeometry(ch);
  const charIdx = Math.max(
    1,
    CHARACTERS.findIndex((c) => c.id === ch.id) + 1
  );
  const strips = buildStripSpecs(ch, geo, charIdx);

  const lineDone = new Array<boolean>(geo.n).fill(hairWild);
  if (partialCut && geo.n >= 3) {
    lineDone[0] = true;
    lineDone[1] = true;
  }

  const cutProgress = geo.L.slice(1, geo.n + 1).map((pts, idx) =>
    pts.map(() => (lineDone[idx] ? 1 : 0))
  );

  const stripFreeAt: (number | null)[] = strips.map((_, k) => {
    if (hairWild) return 0;
    if (partialCut && k < 2) return 0;
    return null;
  });

  const off = document.createElement('canvas');
  off.width = 620;
  off.height = 560;
  const octx = off.getContext('2d');
  if (!octx) return;

  octx.save();
  octx.translate(310, 300);
  octx.translate(-150, -205);

  drawCharacterCard(octx, {
    ch,
    geo,
    strips,
    time: 2.2,
    stripFreeAt,
    lineDone,
    cutProgress,
    activeGlowLineIdx: null,
    scissorPos: null,
    scissorDir: 90,
    scissorTravel: 0,
    isFinished: hairWild,
  });
  octx.restore();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((rotDeg * Math.PI) / 180);
  ctx.scale(scale, scale);

  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;

  const sil = document.createElement('canvas');
  sil.width = off.width;
  sil.height = off.height;
  const sctx = sil.getContext('2d');
  if (sctx) {
    sctx.drawImage(off, 0, 0);
    sctx.globalCompositeOperation = 'source-in';
    sctx.fillStyle = '#FFFFFF';
    sctx.fillRect(0, 0, sil.width, sil.height);

    const outlineR = 11;
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      ctx.drawImage(
        sil,
        -310 + Math.cos(ang) * outlineR,
        -300 + Math.sin(ang) * outlineR
      );
    }
  }

  ctx.shadowColor = 'transparent';
  ctx.drawImage(off, -310, -300);
  ctx.restore();
}

function drawCurvedArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number
) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(cx, cy, x2, y2);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 20;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.shadowColor = 'transparent';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(cx, cy, x2, y2);
  ctx.strokeStyle = '#EF4444';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.stroke();

  const angle = Math.atan2(y2 - cy, x2 - cx);
  ctx.translate(x2, y2);
  ctx.rotate(angle);

  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-22, -20);
  ctx.lineTo(-14, 0);
  ctx.lineTo(-22, 20);
  ctx.closePath();
  ctx.fillStyle = '#EF4444';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.restore();
}

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  baseSize: number,
  maxWidth: number,
  fontFamily = "'Fredoka', 'Plus Jakarta Sans', sans-serif",
  weight = 700
): number {
  let sz = baseSize;
  while (sz > 34) {
    ctx.font = `${weight} ${sz}px ${fontFamily}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    sz -= 4;
  }
  return sz;
}

function drawCleanHeadlineLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fontSize: number,
  style: ThumbnailTextStyle,
  fillColor: string,
  plaqueBg: string,
  plaqueInk: string,
  align: CanvasTextAlign = 'left',
  rotDeg = -2.5
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((rotDeg * Math.PI) / 180);
  ctx.font = `700 ${fontSize}px 'Fredoka', 'Plus Jakarta Sans', sans-serif`;
  ctx.textBaseline = 'middle';

  if (style === 'placas') {
    const metrics = ctx.measureText(text);
    const padX = Math.round(fontSize * 0.34);
    const boxW = metrics.width + padX * 2;
    const boxH = Math.round(fontSize * 1.24);
    const boxX = align === 'center' ? -boxW / 2 : 0;
    const boxY = -boxH / 2;

    // Crisp hard shadow behind plaque
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(boxX + 6, boxY + 8, boxW, boxH, 18);
    ctx.fill();

    // Main bright plaque
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 18);
    ctx.fillStyle = plaqueBg;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#0F172A';
    ctx.stroke();

    // Razor-sharp solid ink text inside plaque
    ctx.fillStyle = plaqueInk;
    ctx.textAlign = align;
    const textX = align === 'center' ? 0 : padX;
    ctx.fillText(text, textX, 3);
  } else if (style === 'pop3d') {
    ctx.textAlign = align;
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;

    // Clean 3D extruded dark block shadow (stepped cleanly below)
    for (let d = 9; d >= 1; d--) {
      ctx.lineWidth = Math.max(8, fontSize * 0.14);
      ctx.strokeStyle = '#0F172A';
      ctx.strokeText(text, d * 0.5, d);
      ctx.fillStyle = '#0F172A';
      ctx.fillText(text, d * 0.5, d);
    }

    // Crisp outer dark stroke ONLY (no blurry inner white stroke!)
    ctx.lineWidth = Math.max(8, fontSize * 0.14);
    ctx.strokeStyle = '#0F172A';
    ctx.strokeText(text, 0, 0);

    // Pure solid bright fill on top
    ctx.fillStyle = fillColor;
    ctx.fillText(text, 0, 0);
  } else {
    // 'contorno' - clean modern YouTube Kids stroke + soft shadow
    ctx.textAlign = align;
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;

    ctx.shadowColor = 'rgba(15, 23, 42, 0.72)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 7;

    ctx.lineWidth = Math.max(10, fontSize * 0.16);
    ctx.strokeStyle = '#0F172A';
    ctx.strokeText(text, 0, 0);

    ctx.shadowColor = 'transparent';
    ctx.fillStyle = fillColor;
    ctx.fillText(text, 0, 0);
  }

  ctx.restore();
}

function drawSubheadlinePill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((-1.5 * Math.PI) / 180);

  let sz = 30;
  while (sz > 18) {
    ctx.font = `800 ${sz}px 'Plus Jakarta Sans', sans-serif`;
    if (ctx.measureText(text).width + 44 <= maxWidth) break;
    sz -= 2;
  }

  const tw = ctx.measureText(text).width;
  const bw = tw + 40;
  const bh = Math.round(sz * 1.75);

  ctx.shadowColor = 'rgba(0,0,0,0.3)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;

  ctx.beginPath();
  ctx.roundRect(0, -bh / 2, bw, bh, 14);
  ctx.fillStyle = '#0F172A';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 20, 1);
  ctx.restore();
}

export function renderThumbnail(
  ctx: CanvasRenderingContext2D,
  config: ThumbnailConfig
) {
  const w = 1280;
  const h = 720;
  const pal = PALETTES[config.palette];

  const primaryChar =
    CHARACTERS.find((c) => c.id === config.primaryCharId) || CHARACTERS[0];
  const secondaryChar =
    CHARACTERS.find((c) => c.id === config.secondaryCharId) || CHARACTERS[3];
  const thirdChar =
    CHARACTERS.find(
      (c) => c.id !== primaryChar.id && c.id !== secondaryChar.id
    ) || CHARACTERS[2];

  // 1. Vibrant radial background + sunburst rays
  const rad = ctx.createRadialGradient(w * 0.72, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.85);
  rad.addColorStop(0, pal.bgA);
  rad.addColorStop(1, pal.bgB);
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, w, h);

  // Sunburst rays
  const rayCenterX = config.template === 'antes_depois' ? w * 0.5 : w * 0.75;
  const rayCenterY = h * 0.52;
  ctx.save();
  ctx.translate(rayCenterX, rayCenterY);
  ctx.fillStyle = pal.ray;
  const numRays = 18;
  for (let i = 0; i < numRays; i++) {
    const a1 = (i * 2 * Math.PI) / numRays;
    const a2 = a1 + Math.PI / numRays;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a1) * 1600, Math.sin(a1) * 1600);
    ctx.lineTo(Math.cos(a2) * 1600, Math.sin(a2) * 1600);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Left-side subtle contrast scrim for non-split layouts so text pops
  if (config.template !== 'antes_depois') {
    const scrim = ctx.createLinearGradient(0, 0, w * 0.58, 0);
    scrim.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
    scrim.addColorStop(0.75, 'rgba(15, 23, 42, 0.14)');
    scrim.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, w * 0.6, h);
  }

  // Confetti pops around frame
  const confettiSpots = [
    [600, 62, '#FDE047', 35],
    [1195, 95, '#FF4FA8', -20],
    [1205, 620, '#3FA9F5', 15],
    [95, 650, '#FF8A2B', -30],
    [610, 655, '#6CCB3F', 20],
  ] as const;
  confettiSpots.forEach(([x, y, col, rot]) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((rot * Math.PI) / 180);
    ctx.fillStyle = col;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.fillRect(-13, -8, 26, 16);
    ctx.strokeRect(-13, -8, 26, 16);
    ctx.restore();
  });

  // 2. Template Layout (Characters positioned safely to the right so text never overlaps)
  if (config.template === 'antes_depois') {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w * 0.54, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, h);
    ctx.lineTo(w * 0.44, h);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
    ctx.restore();

    drawStickerCharacter(ctx, primaryChar, w * 0.25, h * 0.51, 0.9, -5, false, false);
    drawStickerCharacter(ctx, primaryChar, w * 0.77, h * 0.48, 0.98, 6, true, false);

    if (config.showArrow) {
      drawCurvedArrow(ctx, w * 0.39, h * 0.45, w * 0.51, h * 0.31, w * 0.61, h * 0.41);
    }

    drawCleanHeadlineLine(
      ctx,
      'ANTES',
      w * 0.24,
      98,
      46,
      config.textStyle,
      '#FFFFFF',
      '#FFFFFF',
      '#0F172A',
      'center',
      -4
    );
    drawCleanHeadlineLine(
      ctx,
      'DEPOIS!',
      w * 0.77,
      98,
      48,
      config.textStyle,
      '#FDE047',
      '#FACC15',
      '#0F172A',
      'center',
      4
    );
  } else if (config.template === 'turma') {
    drawStickerCharacter(ctx, secondaryChar, w * 0.66, h * 0.55, 0.84, -9, true, false);
    drawStickerCharacter(ctx, thirdChar, w * 0.9, h * 0.56, 0.82, 9, true, false);
    drawStickerCharacter(ctx, primaryChar, w * 0.78, h * 0.5, 0.98, 2, true, false);
  } else {
    // explosao
    drawStickerCharacter(ctx, secondaryChar, w * 0.9, h * 0.57, 0.74, 11, true, false);
    drawStickerCharacter(ctx, primaryChar, w * 0.74, h * 0.52, 1.06, 4, true, false);

    if (config.showArrow) {
      drawCurvedArrow(ctx, w * 0.48, h * 0.52, w * 0.55, h * 0.28, w * 0.63, h * 0.33);
    }
  }

  // Giant Scissor prop placed in safe center-bottom zone away from text
  if (config.showBigScissor) {
    ctx.save();
    ctx.translate(
      config.template === 'antes_depois' ? w * 0.49 : w * 0.54,
      config.template === 'antes_depois' ? h * 0.61 : h * 0.61
    );
    ctx.rotate(-0.45);
    drawScissor(ctx, { x: 0, y: 0 }, 0, 14, 3.9);
    ctx.restore();
  }

  // 3. Top Badge
  if (config.badgeText.trim()) {
    const txt = config.badgeText.trim().toUpperCase();
    ctx.save();
    ctx.translate(58, 52);
    ctx.rotate(-0.025);
    ctx.font = `800 26px 'Plus Jakarta Sans', sans-serif`;
    const bw = ctx.measureText(txt).width + 42;
    const bh = 50;
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;

    ctx.beginPath();
    ctx.roundRect(0, 0, bw, bh, 14);
    ctx.fillStyle = pal.badgeBg;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#FFFFFF';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, 21, bh / 2 + 1);
    ctx.restore();
  }

  // 4. Giant Readable Headline (auto-wrapped + auto-fitted inside safe zone maxWidth=500px)
  const words = config.headline.trim().toUpperCase().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if ((current + ' ' + word).trim().length <= 12) {
      current = (current + ' ' + word).trim();
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  const displayLines = (lines.length ? lines : ['CABELO', 'MALUCO!']).slice(0, 3);

  const isSplit = config.template === 'antes_depois';
  if (!isSplit) {
    const maxLineW = 500;
    const baseSize = displayLines.length <= 2 ? 84 : 70;
    const lineH = displayLines.length <= 2 ? 114 : 94;
    const totalBlockH = displayLines.length * lineH;
    const startY = Math.max(195, 345 - totalBlockH / 2 + lineH / 2);

    displayLines.forEach((ln, idx) => {
      const fitted = fitFontSize(ctx, ln, baseSize, maxLineW);
      const isOdd = idx % 2 === 1;
      drawCleanHeadlineLine(
        ctx,
        ln,
        58,
        startY + idx * lineH,
        fitted,
        config.textStyle,
        isOdd ? pal.outlineFillOdd : pal.outlineFillEven,
        isOdd ? pal.plaqueOddBg : pal.plaqueEvenBg,
        isOdd ? pal.plaqueOddInk : pal.plaqueEvenInk,
        'left',
        -2.5
      );
    });

    if (config.subheadline.trim()) {
      const subY = Math.min(638, startY + displayLines.length * lineH - lineH / 2 + 48);
      drawSubheadlinePill(ctx, config.subheadline.trim().toUpperCase(), 60, subY, 520);
    }
  } else {
    const joined = displayLines.slice(0, 2).join(' ');
    const fitted = fitFontSize(ctx, joined, 68, 920);
    drawCleanHeadlineLine(
      ctx,
      joined,
      w * 0.5,
      h * 0.87,
      fitted,
      config.textStyle,
      pal.outlineFillOdd,
      pal.plaqueOddBg,
      pal.plaqueOddInk,
      'center',
      -1
    );
  }

  ctx.save();
  ctx.strokeStyle = INK_COLOR + '22';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, w - 4, h - 4);
  ctx.restore();
}
