import React from 'react';
import type { GarmentCategory } from '../types/boutique';

function colorToHex(colorText: string): string {
  const c = (colorText || '').toLowerCase();
  if (c.includes('crimson') || c.includes('red') || c.includes('maroon')) return '#9F1239';
  if (c.includes('rose') || c.includes('blush') || c.includes('pink')) return '#BE185D';
  if (c.includes('navy') || c.includes('indigo') || c.includes('blue')) return '#1E3A8A';
  if (c.includes('emerald') || c.includes('green') || c.includes('sage')) return '#065F46';
  if (c.includes('gold') || c.includes('amber') || c.includes('mustard') || c.includes('yellow'))
    return '#B45309';
  if (c.includes('purple') || c.includes('plum') || c.includes('violet')) return '#5B21B6';
  if (c.includes('peach') || c.includes('coral') || c.includes('orange')) return '#C2410C';
  if (c.includes('charcoal') || c.includes('black') || c.includes('obsidian')) return '#1E293B';
  if (c.includes('ivory') || c.includes('cream') || c.includes('white')) return '#E2E8F0';
  return '#475569';
}

export const GarmentCatalogArt: React.FC<{
  category: GarmentCategory | string;
  color: string;
  sku: string;
}> = ({ category, color, sku }) => {
  const fill = colorToHex(color);
  const isLight = fill === '#E2E8F0';
  const stroke = isLight ? '#64748B' : '#0F172A';

  return (
    <div className="w-full h-full bg-gradient-to-b from-slate-50 to-slate-100 flex flex-col items-center justify-center p-3 relative overflow-hidden">
      <svg
        viewBox="0 0 120 110"
        className="w-20 h-20 drop-shadow-xs"
        aria-hidden="true"
      >
        {category === 'Sarees' ? (
          <>
            <path
              d="M36 18 L84 18 L92 94 L28 94 Z"
              fill={fill}
              fillOpacity="0.88"
              stroke={stroke}
              strokeWidth="1.5"
            />
            <path
              d="M36 18 L84 62 L84 18 Z"
              fill="#F59E0B"
              fillOpacity="0.45"
              stroke={stroke}
              strokeWidth="1.2"
            />
            <line x1="28" y1="84" x2="92" y2="84" stroke="#F59E0B" strokeWidth="2.5" />
          </>
        ) : category === 'Trousers' || category === 'Skirts' ? (
          category === 'Skirts' ? (
            <path
              d="M42 20 L78 20 L96 92 L24 92 Z"
              fill={fill}
              fillOpacity="0.88"
              stroke={stroke}
              strokeWidth="1.5"
            />
          ) : (
            <path
              d="M38 18 L82 18 L86 94 L64 94 L60 52 L56 94 L34 94 Z"
              fill={fill}
              fillOpacity="0.88"
              stroke={stroke}
              strokeWidth="1.5"
            />
          )
        ) : category === 'Suits' || category === 'Shirts' ? (
          <path
            d="M44 16 L60 28 L76 16 L96 28 L88 54 L78 46 L78 94 L42 94 L42 46 L32 54 L24 28 Z"
            fill={fill}
            fillOpacity="0.9"
            stroke={stroke}
            strokeWidth="1.5"
          />
        ) : category === 'Blouses' ? (
          <path
            d="M42 22 Q60 36 78 22 L94 32 L86 50 L76 44 L76 74 L44 74 L44 44 L34 50 L26 32 Z"
            fill={fill}
            fillOpacity="0.9"
            stroke={stroke}
            strokeWidth="1.5"
          />
        ) : (
          <path
            d="M44 16 Q60 28 76 16 L94 28 L86 48 L76 42 L84 94 L36 94 L44 42 L34 48 L26 28 Z"
            fill={fill}
            fillOpacity="0.88"
            stroke={stroke}
            strokeWidth="1.5"
          />
        )}
      </svg>
      <span className="font-mono text-[10px] text-slate-500 tracking-tight mt-0.5">{sku}</span>
    </div>
  );
};

export const GarmentBlueprintPreview: React.FC<{
  category: string;
  fabricColor: string;
  neckDesign: string;
  sleeveDesign: string;
  frontDesign: string;
  chest: number;
  waist: number;
  hip: number;
  shoulder: number;
  garmentLength: number;
}> = ({
  category,
  fabricColor,
  neckDesign,
  sleeveDesign,
  frontDesign,
  chest,
  waist,
  hip,
  shoulder,
  garmentLength,
}) => {
  const fill = colorToHex(fabricColor);
  const isSleeveless = sleeveDesign.toLowerCase().includes('sleeveless');
  const isVNeck = neckDesign.toLowerCase().includes('v-neck') || neckDesign.toLowerCase().includes('sweetheart');
  const isMandarin = neckDesign.toLowerCase().includes('mandarin');

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-col items-center">
      <svg
        viewBox="0 0 220 270"
        className="w-full max-w-[190px]"
        aria-label="Customer garment blueprint preview"
      >
        {/* Tailoring grid backdrop */}
        <defs>
          <pattern id="grid20" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#E2E8F0" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="220" height="270" fill="url(#grid20)" rx="6" />

        {/* Mannequin Head/Neck */}
        <circle cx="110" cy="24" r="10" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.2" />
        <line x1="104" y1="34" x2="104" y2="44" stroke="#94A3B8" strokeWidth="1.2" />
        <line x1="116" y1="34" x2="116" y2="44" stroke="#94A3B8" strokeWidth="1.2" />

        {/* Garment Silhouette */}
        <path
          d={
            isSleeveless
              ? 'M82 44 L138 44 L144 96 L138 134 L154 236 L66 236 L82 134 L76 96 Z'
              : 'M82 44 L44 62 L32 132 L50 138 L68 82 L76 134 L62 236 L158 236 L144 134 L152 82 L170 138 L188 132 L176 62 L138 44 Z'
          }
          fill={fill}
          fillOpacity="0.18"
          stroke={fill === '#E2E8F0' ? '#475569' : fill}
          strokeWidth="2"
        />

        {/* Neckline cutout */}
        {isVNeck ? (
          <path d="M94 44 L110 72 L126 44" fill="#FFFFFF" stroke="#6D28D9" strokeWidth="1.8" />
        ) : isMandarin ? (
          <rect x="96" y="38" width="28" height="8" rx="2" fill="#FFFFFF" stroke="#6D28D9" strokeWidth="1.6" />
        ) : (
          <path d="M92 44 Q110 62 128 44" fill="#FFFFFF" stroke="#6D28D9" strokeWidth="1.8" />
        )}

        {/* Front Style Seam Overlay */}
        {frontDesign.toLowerCase().includes('princess') ? (
          <>
            <path d="M92 60 Q94 108 86 150" fill="none" stroke="#EA580C" strokeWidth="1.3" strokeDasharray="3 2" />
            <path d="M128 60 Q126 108 134 150" fill="none" stroke="#EA580C" strokeWidth="1.3" strokeDasharray="3 2" />
          </>
        ) : (
          <line x1="110" y1="68" x2="110" y2="232" stroke="#EA580C" strokeWidth="1.2" strokeDasharray="4 2" />
        )}

        {/* Dimension Callout Lines */}
        <line x1="68" y1="90" x2="152" y2="90" stroke="#4F46E5" strokeWidth="1.2" strokeDasharray="2 2" />
        <line x1="76" y1="132" x2="144" y2="132" stroke="#059669" strokeWidth="1.2" strokeDasharray="2 2" />
        <line x1="69" y1="172" x2="151" y2="172" stroke="#D97706" strokeWidth="1.2" strokeDasharray="2 2" />

        {/* Labels */}
        <text x="110" y="255" textAnchor="middle" fontSize="9" fill="#475569" fontFamily="monospace">
          {category} · {garmentLength} cm len
        </text>
      </svg>

      <div className="w-full mt-2.5 pt-2.5 border-t border-slate-200 grid grid-cols-2 gap-1.5 text-[11px]">
        <div className="bg-white border border-slate-200 rounded px-2 py-1 flex justify-between">
          <span className="text-slate-500">Shoulder</span>
          <span className="font-mono font-semibold text-slate-900">{shoulder}</span>
        </div>
        <div className="bg-white border border-slate-200 rounded px-2 py-1 flex justify-between">
          <span className="text-slate-500">Chest</span>
          <span className="font-mono font-semibold text-slate-900">{chest}</span>
        </div>
        <div className="bg-white border border-slate-200 rounded px-2 py-1 flex justify-between">
          <span className="text-slate-500">Waist</span>
          <span className="font-mono font-semibold text-slate-900">{waist}</span>
        </div>
        <div className="bg-white border border-slate-200 rounded px-2 py-1 flex justify-between">
          <span className="text-slate-500">Hip</span>
          <span className="font-mono font-semibold text-slate-900">{hip}</span>
        </div>
      </div>
    </div>
  );
};
