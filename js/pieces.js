window.ChessPieces = (() => {
  const COLOR_PALETTES = {
    ivoryCharcoal: {
      name: 'Ivory & Charcoal',
      w: { fill: '#ffffff', stroke: '#1e293b', detail: '#334155' },
      b: { fill: '#3f4756', stroke: '#0f172a', detail: '#cbd5e1' }
    },
    creamEspresso: {
      name: 'Cream & Espresso',
      w: { fill: '#fef3c7', stroke: '#451a03', detail: '#78350f' },
      b: { fill: '#5c4033', stroke: '#1c1008', detail: '#fde68a' }
    },
    frostMidnight: {
      name: 'Frost & Midnight',
      w: { fill: '#e0f2fe', stroke: '#0c4a6e', detail: '#0284c7' },
      b: { fill: '#334155', stroke: '#020617', detail: '#7dd3fc' }
    },
    mintPlum: {
      name: 'Mint & Plum',
      w: { fill: '#bbf7d0', stroke: '#14532d', detail: '#15803d' },
      b: { fill: '#6b21a8', stroke: '#2e1065', detail: '#e9d5ff' }
    },
    goldCrimson: {
      name: 'Gold & Crimson',
      w: { fill: '#fde047', stroke: '#713f12', detail: '#854d0e' },
      b: { fill: '#991b1b', stroke: '#450a0a', detail: '#fecaca' }
    },
    cyanCoral: {
      name: 'Cyan & Coral',
      w: { fill: '#67e8f9', stroke: '#164e63', detail: '#0e7490' },
      b: { fill: '#be123c', stroke: '#4c0519', detail: '#fecdd3' }
    }
  };

  function renderPiece(type, color, paletteId = 'ivoryCharcoal') {
    const pal = (COLOR_PALETTES[paletteId] || COLOR_PALETTES.ivoryCharcoal)[color];
    const { fill, stroke, detail } = pal;

    const shapes = {
      K: `
        <path d="M22.5 5.5v5.5M19.5 8h6" stroke="${stroke}" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M13 36.5h19v-3.5H13v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M14.5 33l-2.5-11.5c-.8-3.5 1.8-6.5 5.2-6.5 2.4 0 4.3 1.5 5.3 3.5 1-2 2.9-3.5 5.3-3.5 3.4 0 6 3 5.2 6.5L30.5 33h-16z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="22.5" cy="13.5" r="2.6" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        <path d="M15.5 29.5h14" stroke="${detail}" stroke-width="1.6" stroke-linecap="round"/>
      `,
      Q: `
        <path d="M12.5 36.5h20v-3.5h-20v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M13.5 33L8.5 16l6.5 6.5 2.5-10.5 5 9.5 5-9.5 2.5 10.5L36.5 16l-5 17h-18z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="8" cy="13.5" r="2.1" fill="${fill}" stroke="${stroke}" stroke-width="1.7"/>
        <circle cx="17.5" cy="10" r="2.1" fill="${fill}" stroke="${stroke}" stroke-width="1.7"/>
        <circle cx="22.5" cy="8.5" r="2.3" fill="${fill}" stroke="${stroke}" stroke-width="1.7"/>
        <circle cx="27.5" cy="10" r="2.1" fill="${fill}" stroke="${stroke}" stroke-width="1.7"/>
        <circle cx="37" cy="13.5" r="2.1" fill="${fill}" stroke="${stroke}" stroke-width="1.7"/>
        <path d="M15 29.5h15" stroke="${detail}" stroke-width="1.6" stroke-linecap="round"/>
      `,
      R: `
        <path d="M12 36.5h21v-3.5H12v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M14.5 33l1.5-3h13l1.5 3h-16z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M16 30V18h13v12H16z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M13 18l2-3h15l2 3H13z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M13 15V9.5h4v2.8h3.5V9.5h4v2.8H28V9.5h4V15H13z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
      `,
      B: `
        <circle cx="22.5" cy="8.5" r="2.6" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        <path d="M13 36.5h19v-3.5H13v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M15.5 33c-2-5.5 0-14 7-19.5 7 5.5 9 14 7 19.5h-14z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M19.5 24l6-5.5" stroke="${detail}" stroke-width="2" stroke-linecap="round"/>
        <path d="M17.5 28.5h10" stroke="${detail}" stroke-width="1.6" stroke-linecap="round"/>
      `,
      N: `
        <path d="M12.5 36.5h20v-3.5h-20v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M15.5 33c.8-6 4-9.5 6-12.5-2.2.4-4.8 1.6-6.5.4-1.5-1-.8-3.8 1.2-5.8l4.3-4.3 1-2.8 3.2 2c5.2.8 9.3 5.8 9.3 13 0 3.8-.8 7.2-2 10H15.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="20.2" cy="14.8" r="1.4" fill="${detail}"/>
      `,
      P: `
        <path d="M13.5 36.5h18v-3.5h-18v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M16.5 33c1.2-4.2 2.2-8 2.2-11.2h7.6c0 3.2 1 7 2.2 11.2h-12z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="22.5" cy="14.5" r="5.2" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
        <path d="M17.5 21.5h10" stroke="${stroke}" stroke-width="2" stroke-linecap="round"/>
      `
    };

    return `<svg viewBox="0 0 45 45" class="piece-svg">${shapes[type]}</svg>`;
  }

  return { COLOR_PALETTES, renderPiece };
})();
