import React from 'react';
import {
  buildGeometry,
  CARD_TOTAL_H,
  CHAR_W,
  CharacterAccessory,
  CharacterDef,
  HAIR_H,
  INK_COLOR,
} from '../engine/characters';

interface CharThumbSvgProps {
  char: CharacterDef;
  accessoryOverride?: CharacterAccessory;
  className?: string;
}

export const CharThumbSvg: React.FC<CharThumbSvgProps> = ({
  char,
  accessoryOverride,
  className,
}) => {
  const geo = React.useMemo(() => buildGeometry(char), [char]);
  const uid = `th_${char.id}`;
  const isFelt = char.material === 'felt';
  const isWool = char.material === 'wool';
  const isFabric = char.material === 'fabric';
  const accessory = accessoryOverride ?? char.accessory;
  const accColor = char.accessoryColor || '#FACC15';

  const renderEyes = (
    o: { rx?: number; ry?: number; pr?: number; look?: [number, number]; lid?: { c: number; t: number } } = {}
  ) => {
    const rx = o.rx ?? 26;
    const ry = o.ry ?? 25;
    const pr = isFelt ? Math.max(o.pr ?? 10, 12) : o.pr ?? 10;
    const look = o.look ?? [0, 0];

    return (['L', 'R'] as const).map((side) => {
      const cx = side === 'L' ? 102 : 198;
      const cy = 310;
      const clipId = `${uid}_${side}`;
      const yTop = cy - ry;
      const base = yTop + (o.lid ? o.lid.c * 2 * ry : 0);
      const yIn = base + (o.lid?.t ?? 0);
      const yOut = base - (o.lid?.t ?? 0);
      const xL = cx - rx - 6;
      const xR = cx + rx + 6;
      const yl = side === 'L' ? yOut : yIn;
      const yr = side === 'L' ? yIn : yOut;

      return (
        <g key={side}>
          <defs>
            <clipPath id={clipId}>
              <ellipse cx={cx} cy={cy} rx={rx} ry={ry} />
            </clipPath>
          </defs>
          <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={isFelt ? '#FFFDF7' : '#ffffff'} />
          <g transform={`translate(${cx + look[0]} ${cy + look[1]})`}>
            <circle r={pr} fill={INK_COLOR} />
            {isFelt ? (
              <>
                <line x1={-4} y1={-4} x2={4} y2={4} stroke="#FFFDF7" strokeWidth={2} />
                <line x1={4} y1={-4} x2={-4} y2={4} stroke="#FFFDF7" strokeWidth={2} />
              </>
            ) : (
              <circle r={pr * 0.32} cx={-pr * 0.32} cy={-pr * 0.36} fill="#ffffff" />
            )}
          </g>
          {o.lid && (
            <g clipPath={`url(#${clipId})`}>
              <polygon
                points={`${xL},${yTop - 8} ${xR},${yTop - 8} ${xR},${yr} ${xL},${yl}`}
                fill={char.color}
              />
              <line x1={xL} y1={yl} x2={xR} y2={yr} stroke={INK_COLOR} strokeWidth={5} />
            </g>
          )}
          <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={INK_COLOR} strokeWidth={3.5} />
        </g>
      );
    });
  };

  const renderFace = () => {
    switch (char.face) {
      case 'angry':
        return (
          <>
            {renderEyes({ lid: { c: 0.42, t: 13 }, look: [0, 5] })}
            <path d="M126 376 Q152 390 182 366" fill="none" stroke={INK_COLOR} strokeWidth={5.5} strokeLinecap="round" />
          </>
        );
      case 'teeth':
        return (
          <>
            {renderEyes()}
            <rect x={100} y={350} width={100} height={36} rx={9} fill="#fff" stroke={INK_COLOR} strokeWidth={4} />
            <line x1={101} y1={368} x2={199} y2={368} stroke={INK_COLOR} strokeWidth={2.5} />
            {[120, 140, 160, 180].map((tx) => (
              <line key={tx} x1={tx} y1={351} x2={tx} y2={385} stroke={INK_COLOR} strokeWidth={2.5} />
            ))}
          </>
        );
      case 'worried':
        return (
          <>
            {renderEyes({ look: [0, -6], ry: 23 })}
            <path d="M66 282 L116 262 M184 262 L234 282 M112 388 Q150 354 188 388" fill="none" stroke={INK_COLOR} strokeWidth={5.5} strokeLinecap="round" />
          </>
        );
      case 'happy':
        return (
          <>
            {renderEyes()}
            <path d="M94 350 Q150 414 206 350 Z" fill="#fff" stroke={INK_COLOR} strokeWidth={4.5} strokeLinejoin="round" />
          </>
        );
      case 'surprised':
        return (
          <>
            {renderEyes({ rx: 24, ry: 22, pr: 9, look: [7, -3] })}
            <path d="M68 274 Q98 250 128 270 M172 270 Q202 250 232 274" fill="none" stroke={INK_COLOR} strokeWidth={5.5} strokeLinecap="round" />
            <ellipse cx={150} cy={374} rx={10} ry={13} fill="#fff" stroke={INK_COLOR} strokeWidth={4.5} />
          </>
        );
      case 'growl':
        return (
          <>
            {renderEyes({ lid: { c: 0.5, t: 16 }, look: [0, 6] })}
            <g transform="rotate(-3 150 373)">
              <rect x={104} y={356} width={92} height={34} rx={9} fill="#fff" stroke={INK_COLOR} strokeWidth={4} />
              <line x1={105} y1={373} x2={195} y2={373} stroke={INK_COLOR} strokeWidth={2.5} />
            </g>
          </>
        );
      case 'shocked':
        return (
          <>
            {renderEyes({ rx: 28, ry: 28, pr: 6, look: [-8, 7] })}
            <path d="M98 376 q10 -13 20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke={INK_COLOR} strokeWidth={5.5} strokeLinecap="round" />
          </>
        );
      case 'grin':
        return (
          <>
            {renderEyes({ look: [0, 2] })}
            <path d="M88 346 Q150 428 212 346 Z" fill="#2B1B1B" stroke={INK_COLOR} strokeWidth={4.5} strokeLinejoin="round" />
          </>
        );
      case 'sly':
        return (
          <>
            {renderEyes({ lid: { c: 0.4, t: -3 }, look: [12, 3] })}
            <path d="M68 270 Q96 258 128 272 M172 262 Q204 244 234 258 M122 378 L182 370" fill="none" stroke={INK_COLOR} strokeWidth={5.5} strokeLinecap="round" />
          </>
        );
      case 'cheer':
        return (
          <>
            {renderEyes()}
            <path d="M92 350 Q150 410 208 350 Z" fill="#fff" stroke={INK_COLOR} strokeWidth={4.5} strokeLinejoin="round" />
          </>
        );
      case 'grumpy':
        return (
          <>
            {renderEyes({ lid: { c: 0.5, t: 18 }, look: [0, 7] })}
            <path d="M114 386 Q150 358 186 386" fill="none" stroke={INK_COLOR} strokeWidth={5.5} strokeLinecap="round" />
          </>
        );
      case 'curious':
      default:
        return (
          <>
            {renderEyes({ look: [-12, 7] })}
            <path d="M120 364 Q154 392 194 360" fill="none" stroke={INK_COLOR} strokeWidth={5.5} strokeLinecap="round" />
          </>
        );
    }
  };

  const renderAccessory = () => {
    if (!accessory || accessory === 'none') return null;
    switch (accessory) {
      case 'crown':
        return (
          <g transform="translate(150 250)">
            <path
              d="M-44 6 L-50 -34 L-20 -14 L0 -44 L20 -14 L50 -34 L44 6 Z"
              fill={accColor}
              stroke={INK_COLOR}
              strokeWidth={4}
              strokeLinejoin="round"
            />
            <circle cx={-22} cy={-6} r={5.5} fill="#EF4444" stroke={INK_COLOR} strokeWidth={2} />
            <circle cx={0} cy={-10} r={5.5} fill="#3B82F6" stroke={INK_COLOR} strokeWidth={2} />
            <circle cx={22} cy={-6} r={5.5} fill="#10B981" stroke={INK_COLOR} strokeWidth={2} />
          </g>
        );
      case 'glasses':
        return (
          <g>
            <circle cx={102} cy={310} r={34} fill="rgba(186,230,253,0.25)" stroke={accColor} strokeWidth={7} />
            <circle cx={198} cy={310} r={34} fill="rgba(186,230,253,0.25)" stroke={accColor} strokeWidth={7} />
            <path d="M136 308 Q150 298 164 308" fill="none" stroke={accColor} strokeWidth={6} strokeLinecap="round" />
          </g>
        );
      case 'bow':
        return (
          <g transform="translate(238 250) rotate(-15)">
            <path d="M0 0 C-26 -28 -48 -14 -42 6 C-38 22 -18 20 0 4 Z" fill={accColor} stroke={INK_COLOR} strokeWidth={4} />
            <path d="M0 0 C26 -28 48 -14 42 6 C38 22 18 20 0 4 Z" fill={accColor} stroke={INK_COLOR} strokeWidth={4} />
            <circle cx={0} cy={2} r={10} fill={accColor} stroke={INK_COLOR} strokeWidth={4} />
          </g>
        );
      case 'catears':
        return (
          <g>
            <g transform="translate(48 252) rotate(-10)">
              <path d="M-28 4 L0 -44 L28 4 Z" fill="#FFFFFF" stroke={INK_COLOR} strokeWidth={4} strokeLinejoin="round" />
              <path d="M-15 -2 L0 -28 L15 -2 Z" fill={accColor} />
            </g>
            <g transform="translate(252 252) rotate(10)">
              <path d="M-28 4 L0 -44 L28 4 Z" fill="#FFFFFF" stroke={INK_COLOR} strokeWidth={4} strokeLinejoin="round" />
              <path d="M-15 -2 L0 -28 L15 -2 Z" fill={accColor} />
            </g>
          </g>
        );
      case 'mustache':
        return (
          <g transform="translate(150 340)">
            <path
              d="M0 0 C-14 -14 -36 -12 -48 2 C-54 10 -42 20 -32 12 C-22 6 -10 14 0 8 C10 14 22 6 32 12 C42 20 54 10 48 2 C36 -12 14 -14 0 0 Z"
              fill={accColor}
              stroke={INK_COLOR}
              strokeWidth={3.5}
            />
          </g>
        );
      case 'headphones':
        return (
          <g>
            <path d="M6 294 Q10 240 150 240 Q290 240 294 294" fill="none" stroke={accColor} strokeWidth={10} strokeLinecap="round" />
            <rect x={-4} y={280} width={28} height={56} rx={12} fill={accColor} stroke={INK_COLOR} strokeWidth={4} />
            <rect x={276} y={280} width={28} height={56} rx={12} fill={accColor} stroke={INK_COLOR} strokeWidth={4} />
          </g>
        );
      case 'flower':
        return (
          <g transform="translate(48 256)">
            {[0, 72, 144, 216, 288].map((deg) => (
              <circle
                key={deg}
                cx={Math.cos((deg * Math.PI) / 180) * 14}
                cy={Math.sin((deg * Math.PI) / 180) * 14}
                r={11}
                fill="#FFFFFF"
                stroke={INK_COLOR}
                strokeWidth={3.5}
              />
            ))}
            <circle cx={0} cy={0} r={10} fill={accColor} stroke={INK_COLOR} strokeWidth={3.5} />
          </g>
        );
      case 'bowtie':
        return (
          <g transform="translate(150 404)">
            <path d="M0 0 L-34 -16 L-34 16 Z" fill={accColor} stroke={INK_COLOR} strokeWidth={3.5} strokeLinejoin="round" />
            <path d="M0 0 L34 -16 L34 16 Z" fill={accColor} stroke={INK_COLOR} strokeWidth={3.5} strokeLinejoin="round" />
            <circle cx={0} cy={0} r={8} fill={accColor} stroke={INK_COLOR} strokeWidth={3.5} />
          </g>
        );
      case 'starclip':
        return (
          <g transform="translate(248 254) rotate(10)">
            <polygon
              points="0,-22 6,-7 22,-7 9,3 14,19 0,10 -14,19 -9,3 -22,-7 -6,-7"
              fill={accColor}
              stroke={INK_COLOR}
              strokeWidth={3.5}
              strokeLinejoin="round"
            />
          </g>
        );
      default:
        return null;
    }
  };

  return (
    <svg viewBox={`0 0 ${CHAR_W} ${CARD_TOTAL_H}`} className={className} aria-hidden="true">
      <defs>
        {isWool && (
          <pattern id={`${uid}_wool`} width="36" height="32" patternUnits="userSpaceOnUse">
            <path
              d="M4 6 L18 22 L32 6"
              fill="none"
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </pattern>
        )}
        {isFabric && char.id === 'xadrezinho' && (
          <pattern id={`${uid}_plaid`} width="52" height="52" patternUnits="userSpaceOnUse">
            <rect width="24" height="52" fill="rgba(255,255,255,0.24)" />
            <rect width="52" height="24" fill="rgba(255,255,255,0.24)" />
          </pattern>
        )}
        {isFabric && char.id !== 'xadrezinho' && (
          <pattern id={`${uid}_polka`} width="44" height="44" patternUnits="userSpaceOnUse">
            <circle cx="12" cy="12" r="7" fill="rgba(255,255,255,0.34)" />
            <circle cx="34" cy="34" r="7" fill="rgba(255,255,255,0.34)" />
          </pattern>
        )}
      </defs>

      <rect width={CHAR_W} height={HAIR_H} fill={char.color} />
      {isWool && <rect width={CHAR_W} height={HAIR_H} fill={`url(#${uid}_wool)`} />}
      {isFabric && (
        <rect
          width={CHAR_W}
          height={HAIR_H}
          fill={`url(#${uid}_${char.id === 'xadrezinho' ? 'plaid' : 'polka'})`}
        />
      )}

      {geo.L.slice(1, geo.n + 1).map((pts, idx) => (
        <path
          key={idx}
          d={`M${pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}`}
          fill="none"
          stroke={INK_COLOR}
          strokeWidth={5}
          strokeDasharray="2 9"
          strokeLinecap="round"
          strokeOpacity={0.68}
        />
      ))}

      <path
        d={`M0 ${HAIR_H} H${CHAR_W} V${CARD_TOTAL_H - 22} A22 22 0 0 1 ${CHAR_W - 22} ${CARD_TOTAL_H} H22 A22 22 0 0 1 0 ${CARD_TOTAL_H - 22} Z`}
        fill={char.color}
      />
      {isWool && (
        <path
          d={`M0 ${HAIR_H} H${CHAR_W} V${CARD_TOTAL_H - 22} A22 22 0 0 1 ${CHAR_W - 22} ${CARD_TOTAL_H} H22 A22 22 0 0 1 0 ${CARD_TOTAL_H - 22} Z`}
          fill={`url(#${uid}_wool)`}
        />
      )}
      {isFabric && (
        <path
          d={`M0 ${HAIR_H} H${CHAR_W} V${CARD_TOTAL_H - 22} A22 22 0 0 1 ${CHAR_W - 22} ${CARD_TOTAL_H} H22 A22 22 0 0 1 0 ${CARD_TOTAL_H - 22} Z`}
          fill={`url(#${uid}_${char.id === 'xadrezinho' ? 'plaid' : 'polka'})`}
        />
      )}

      {(isFelt || isFabric || isWool) && (
        <path
          d={`M12 ${HAIR_H + 10} H${CHAR_W - 12} V${CARD_TOTAL_H - 24} A14 14 0 0 1 ${CHAR_W - 26} ${CARD_TOTAL_H - 12} H26 A14 14 0 0 1 12 ${CARD_TOTAL_H - 24} Z`}
          fill="none"
          stroke={char.stitchColor || '#FFFFFF'}
          strokeWidth={4}
          strokeDasharray="9 8"
          strokeLinecap="round"
        />
      )}

      {renderFace()}
      {renderAccessory()}
    </svg>
  );
};
