import React from 'react';

// Common SVG props: color ('w' or 'b'), size (number)
const getColors = (color) => {
  const isWhite = color === 'w';
  return {
    stroke: isWhite ? 'var(--color-o)' : 'var(--color-x)',
    fill: isWhite ? 'rgba(0, 240, 255, 0.12)' : 'rgba(255, 0, 127, 0.12)',
    glow: isWhite ? 'drop-shadow(0 0 8px rgba(0, 240, 255, 0.55))' : 'drop-shadow(0 0 8px rgba(255, 0, 127, 0.55))'
  };
};

export const Pawn = ({ color, size = 42 }) => {
  const { stroke, fill, glow } = getColors(color);
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ filter: glow }}>
      {/* Base */}
      <path d="M25 80 L75 80 L70 70 L30 70 Z" stroke={stroke} strokeWidth="5" fill={fill} strokeLinecap="round" strokeLinejoin="round" />
      {/* Body */}
      <path d="M50 70 L35 45 L50 25 L65 45 Z" stroke={stroke} strokeWidth="5" fill={fill} strokeLinecap="round" strokeLinejoin="round" />
      {/* Head */}
      <circle cx="50" cy="25" r="12" stroke={stroke} strokeWidth="5" fill={fill} />
    </svg>
  );
};

export const Rook = ({ color, size = 42 }) => {
  const { stroke, fill, glow } = getColors(color);
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ filter: glow }}>
      {/* Base */}
      <path d="M20 82 L80 82 L75 72 L25 72 Z" stroke={stroke} strokeWidth="5" fill={fill} strokeLinecap="round" strokeLinejoin="round" />
      {/* Shaft */}
      <path d="M30 72 L32 40 L68 40 L70 72 Z" stroke={stroke} strokeWidth="5" fill={fill} strokeLinecap="round" strokeLinejoin="round" />
      {/* Crenellations */}
      <path d="M28 40 L72 40 L72 20 L62 20 L62 28 L56 28 L56 20 L44 20 L44 28 L38 28 L38 20 L28 20 Z" stroke={stroke} strokeWidth="5" fill={fill} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

export const Knight = ({ color, size = 42 }) => {
  const { stroke, fill, glow } = getColors(color);
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ filter: glow }}>
      {/* Geometric Horse Silhouette */}
      <path d="M22 80 
               L78 80 
               L75 70 
               L68 55 
               C68 40, 58 25, 42 20 
               C30 16, 25 24, 25 32 
               L35 38 
               L22 45 
               L26 55 
               L42 55 
               L35 70 Z" 
            stroke={stroke} strokeWidth="5" fill={fill} strokeLinecap="round" strokeLinejoin="round" />
      {/* Eye dot */}
      <circle cx="44" cy="34" r="3.5" fill={stroke} />
    </svg>
  );
};

export const Bishop = ({ color, size = 42 }) => {
  const { stroke, fill, glow } = getColors(color);
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ filter: glow }}>
      {/* Base */}
      <path d="M25 80 L75 80 L70 72 L30 72 Z" stroke={stroke} strokeWidth="5" fill={fill} strokeLinecap="round" strokeLinejoin="round" />
      {/* Mitre (Head) */}
      <path d="M50 20 C32 40, 32 65, 32 72 L68 72 C68 65, 68 40, 50 20 Z" stroke={stroke} strokeWidth="5" fill={fill} strokeLinecap="round" strokeLinejoin="round" />
      {/* Bishop Slit */}
      <path d="M42 38 L58 48" stroke={stroke} strokeWidth="5" strokeLinecap="round" />
      {/* Cross on top */}
      <circle cx="50" cy="14" r="5" stroke={stroke} strokeWidth="3.5" fill={fill} />
    </svg>
  );
};

export const Queen = ({ color, size = 42 }) => {
  const { stroke, fill, glow } = getColors(color);
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ filter: glow }}>
      {/* Base */}
      <path d="M20 82 L80 82 L75 72 L25 72 Z" stroke={stroke} strokeWidth="5" fill={fill} strokeLinecap="round" strokeLinejoin="round" />
      {/* Shaft */}
      <path d="M28 72 L36 48 L64 48 L72 72 Z" stroke={stroke} strokeWidth="5" fill={fill} strokeLinecap="round" strokeLinejoin="round" />
      {/* Crown Points */}
      <path d="M24 48 L20 28 L36 38 L50 20 L64 38 L80 28 L76 48 Z" stroke={stroke} strokeWidth="5" fill={fill} strokeLinecap="round" strokeLinejoin="round" />
      {/* Crown jewels (dots on tips) */}
      <circle cx="20" cy="25" r="4.5" fill={stroke} />
      <circle cx="36" cy="35" r="4.5" fill={stroke} />
      <circle cx="50" cy="17" r="4.5" fill={stroke} />
      <circle cx="64" cy="35" r="4.5" fill={stroke} />
      <circle cx="80" cy="25" r="4.5" fill={stroke} />
    </svg>
  );
};

export const King = ({ color, size = 42 }) => {
  const { stroke, fill, glow } = getColors(color);
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ filter: glow }}>
      {/* Base */}
      <path d="M20 82 L80 82 L75 72 L25 72 Z" stroke={stroke} strokeWidth="5" fill={fill} strokeLinecap="round" strokeLinejoin="round" />
      {/* Crown Shaft */}
      <path d="M28 72 L34 45 L66 45 L72 72 Z" stroke={stroke} strokeWidth="5" fill={fill} strokeLinecap="round" strokeLinejoin="round" />
      {/* Crown */}
      <path d="M24 45 L32 30 L50 40 L68 30 L76 45 Z" stroke={stroke} strokeWidth="5" fill={fill} strokeLinecap="round" strokeLinejoin="round" />
      {/* Cross on top */}
      <path d="M50 28 L50 14 M43 21 L57 21" stroke={stroke} strokeWidth="5.5" strokeLinecap="round" />
    </svg>
  );
};

const piecesMap = {
  p: Pawn,
  r: Rook,
  n: Knight,
  b: Bishop,
  q: Queen,
  k: King
};

export default piecesMap;
