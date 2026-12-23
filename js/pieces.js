window.ChessPieces = (() => {
  const PALETTE = {
    w: { fill: '#ffffff', stroke: '#1e293b', detail: '#475569' },
    b: { fill: '#3f4756', stroke: '#0f172a', detail: '#cbd5e1' }
  };

  const SHAPES = {
    // Classic Cross
    K: ({ fill, stroke, detail }) => `
      <path d="M22.5 5.5v5.5M19.5 8h6" stroke="${stroke}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M13 36.5h19v-3.5H13v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M14.5 33l-2.5-11.5c-.8-3.5 1.8-6.5 5.2-6.5 2.4 0 4.3 1.5 5.3 3.5 1-2 2.9-3.5 5.3-3.5 3.4 0 6 3 5.2 6.5L30.5 33h-16z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="22.5" cy="13.5" r="2.4" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
      <path d="M15.5 29.5h14M15.5 33h14" stroke="${detail}" stroke-width="1.5" stroke-linecap="round"/>
    `,
    // 4-Peak Coronet
    Q: ({ fill, stroke, detail }) => `
      <path d="M12.5 36.5h20v-3.5h-20v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M13.5 33L8.5 16l6.5 6.5 2.5-10.5 5 9.5 5-9.5 2.5 10.5L36.5 16l-5 17h-18z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="8.2" cy="13.6" r="2" fill="${fill}" stroke="${stroke}" stroke-width="1.7"/>
      <circle cx="17.5" cy="10" r="2.1" fill="${fill}" stroke="${stroke}" stroke-width="1.7"/>
      <circle cx="27.5" cy="10" r="2.1" fill="${fill}" stroke="${stroke}" stroke-width="1.7"/>
      <circle cx="36.8" cy="13.6" r="2" fill="${fill}" stroke="${stroke}" stroke-width="1.7"/>
      <path d="M15 29.5h15" stroke="${detail}" stroke-width="1.6" stroke-linecap="round"/>
    `,
    // Sturdy Bastion
    R: ({ fill, stroke, detail }) => `
      <path d="M11.5 36.5h22v-4h-22v4z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M14.5 32.5V16.5h16v16h-16z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M12 16.5V9.5h5v3.5h3.5V9.5h4V13H28V9.5h5v7H12z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M17 20.5h11M17 28.5h11" stroke="${detail}" stroke-width="1.6" stroke-linecap="round"/>
    `,
    // Sleek Diamond
    B: ({ fill, stroke, detail }) => `
      <path d="M13 36.5h19v-3.5H13v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M16 33l-2.5-9.5L22.5 9l9 14.5L29 33H16z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M19.5 23.5l6-5.5M17.5 29h10" stroke="${detail}" stroke-width="1.8" stroke-linecap="round"/>
    `,
    // Centered Charger
    N: ({ fill, stroke, detail }) => `
      <path d="M12.5 36.5h20v-3.5h-20v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M15 33c.6-5.5 3.4-9 5.5-12-2.2.4-4.5 1.5-6.2.3-1.4-1-.6-3.7 1.4-5.6l4.2-4.1 1.1-2.8 3.1 2c5.4.8 9.2 5.8 9.2 12.8 0 3.6-.8 6.8-2 9.4H15z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="19.8" cy="15.2" r="1.4" fill="${detail}"/>
      <path d="M27 14.5c2 2.5 2.8 6.5 2.2 11.5M16.5 29.5h12" stroke="${detail}" stroke-width="1.5" stroke-linecap="round" fill="none"/>
    `,
    // Slim Pawn
    P: ({ fill, stroke, detail }) => `
      <path d="M14 36.5h17v-3.5H14v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M17 33l2.2-11.5h6.6L28 33H17z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="22.5" cy="14.5" r="4.8" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
      <path d="M18.5 29.5h8" stroke="${detail}" stroke-width="1.6" stroke-linecap="round"/>
    `
  };

  function renderPiece(type, color) {
    const pal = PALETTE[color];
    return `<svg viewBox="0 0 45 45" class="piece-svg">${SHAPES[type](pal)}</svg>`;
  }

  return { renderPiece };
})();
