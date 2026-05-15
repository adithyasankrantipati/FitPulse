// progressRing.js — SVG ring progress component for macro tracking

export function createProgressRing({ value, max, size = 100, strokeWidth = 8, color = '#22d3ee', label = '', sublabel = '', bgOpacity = 0.08 }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const percent = Math.min(value / max, 1);
  const offset = circumference * (1 - percent);
  const center = size / 2;

  return `
    <div class="progress-ring-wrap" style="width:${size}px;height:${size}px;position:relative">
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg)">
        <circle cx="${center}" cy="${center}" r="${radius}" fill="none"
          stroke="${color}" stroke-width="${strokeWidth}" opacity="${bgOpacity}" />
        <circle cx="${center}" cy="${center}" r="${radius}" fill="none"
          stroke="${color}" stroke-width="${strokeWidth}"
          stroke-dasharray="${circumference}" stroke-dashoffset="${offset}"
          stroke-linecap="round"
          style="transition:stroke-dashoffset 1s cubic-bezier(0.16,1,0.3,1)" />
      </svg>
      <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
        <div style="font-size:${size > 80 ? '1.25rem' : '0.9rem'};font-weight:700;color:${color};line-height:1.1">${label}</div>
        ${sublabel ? `<div style="font-size:0.65rem;color:var(--text-tertiary);margin-top:2px">${sublabel}</div>` : ''}
      </div>
    </div>
  `;
}

export function createMacroRings(macros, intake) {
  const proteinPct = intake.protein;
  const carbsPct = intake.carbs;
  const fatPct = intake.fat;

  return `
    <div class="macro-rings">
      <div class="macro-ring-item">
        ${createProgressRing({ value: proteinPct, max: macros.protein.grams, size: 100, strokeWidth: 8, color: '#22d3ee', label: `${proteinPct}g`, sublabel: `/ ${macros.protein.grams}g` })}
        <div class="macro-ring-label">Protein</div>
      </div>
      <div class="macro-ring-item">
        ${createProgressRing({ value: carbsPct, max: macros.carbs.grams, size: 100, strokeWidth: 8, color: '#34d399', label: `${carbsPct}g`, sublabel: `/ ${macros.carbs.grams}g` })}
        <div class="macro-ring-label">Carbs</div>
      </div>
      <div class="macro-ring-item">
        ${createProgressRing({ value: fatPct, max: macros.fat.grams, size: 100, strokeWidth: 8, color: '#fb923c', label: `${fatPct}g`, sublabel: `/ ${macros.fat.grams}g` })}
        <div class="macro-ring-label">Fat</div>
      </div>
    </div>
  `;
}
