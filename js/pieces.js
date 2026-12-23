window.ChessPieces = (() => {
  const SETS = {
    neo: {
      name: 'Neo Minimal',
      render(type, color) {
        const fill = color === 'w' ? '#ffffff' : '#1b2029';
        const stroke = color === 'w' ? '#1e293b' : '#0b0e14';
        const inner = color === 'w' ? '#1e293b' : '#e2e8f0';
        const shapes = {
          K: `<path d="M22.5 11.6V6M20 8h5" stroke="${stroke}" stroke-width="2.4" stroke-linecap="round"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="${fill}" stroke="${stroke}" stroke-width="2"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><path d="M11.5 30c5.5-3 15.5-3 21 0M11.5 34c5.5-3 15.5-3 21 0" stroke="${inner}" stroke-width="1.6" fill="none"/>`,
          Q: `<circle cx="8" cy="12" r="2.6" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/><circle cx="15" cy="9" r="2.6" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/><circle cx="22.5" cy="8" r="2.8" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/><circle cx="30" cy="9" r="2.6" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/><circle cx="37" cy="12" r="2.6" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-13.5V25L7 14l2 12z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>`,
          R: `<path d="M11 38h23v-4H11v4zm3-4l2-3h13l2 3H14zm1-16v13h15V18H15zm-3-9v6l3 3h15l3-3V9h-4v3h-4V9h-5v3h-4V9h-4z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>`,
          B: `<circle cx="22.5" cy="8" r="2.8" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><path d="M17.5 24l10-6.5M19 28h7" stroke="${inner}" stroke-width="1.8" stroke-linecap="round"/><path d="M11 38c3.5-2 8.5-2 11.5 0 3-2 8-2 11.5 0l-1-3c-3.5-1.5-7.5-1.5-10.5 0-3-1.5-7-1.5-10.5 0l-1 3z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>`,
          N: `<path d="M13 38h20v-4H13v4zm3-4c1-6 4-9 6-12-2 0-5 2-7 1-2-1-2-4 0-6l5-6c1-2 2-4 2-4l3 2c4 0 9 4 10 11 1 6-1 11-2 14H16z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><circle cx="19.5" cy="15.5" r="1.4" fill="${inner}"/>`,
          P: `<circle cx="22.5" cy="13" r="5" fill="${fill}" stroke="${stroke}" stroke-width="2"/><path d="M17 21c0-2 2.5-3 5.5-3s5.5 1 5.5 3c0 2-2 3-2 5 0 3 4 5 5 11H14c1-6 5-8 5-11 0-2-2-3-2-5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>`
        };
        return `<svg viewBox="0 0 45 45" class="piece-svg">${shapes[type]}</svg>`;
      }
    },

    chunky: {
      name: 'Bold Chunky',
      render(type, color) {
        const fill = color === 'w' ? '#f8fafc' : '#18181b';
        const stroke = color === 'w' ? '#0f172a' : '#09090b';
        const accent = color === 'w' ? '#334155' : '#a1a1aa';
        const shapes = {
          K: `<rect x="11" y="33" width="23" height="6" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2.4"/><path d="M14 33l-2-14 6 4 4.5-9 4.5 9 6-4-2 14H14z" fill="${fill}" stroke="${stroke}" stroke-width="2.4" stroke-linejoin="round"/><path d="M22.5 5v8M18.5 9h8" stroke="${stroke}" stroke-width="2.8" stroke-linecap="round"/>`,
          Q: `<rect x="11" y="33" width="23" height="6" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2.4"/><path d="M13 33L8 15l8 7 6.5-11 6.5 11 8-7-5 18H13z" fill="${fill}" stroke="${stroke}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="8" cy="12" r="2.3" fill="${fill}" stroke="${stroke}" stroke-width="2"/><circle cx="22.5" cy="8" r="2.5" fill="${fill}" stroke="${stroke}" stroke-width="2"/><circle cx="37" cy="12" r="2.3" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`,
          R: `<rect x="11" y="33" width="23" height="6" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2.4"/><rect x="15" y="17" width="15" height="16" fill="${fill}" stroke="${stroke}" stroke-width="2.4"/><path d="M12 17V9h5v4h3.5V9h4v4H28V9h5v8H12z" fill="${fill}" stroke="${stroke}" stroke-width="2.4" stroke-linejoin="round"/>`,
          B: `<rect x="12" y="33" width="21" height="6" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2.4"/><path d="M16 33c-2-8 1-16 6.5-21 5.5 5 8.5 13 6.5 21H16z" fill="${fill}" stroke="${stroke}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="22.5" cy="8.5" r="2.6" fill="${fill}" stroke="${stroke}" stroke-width="2"/><path d="M19 22l7-5" stroke="${accent}" stroke-width="2.2" stroke-linecap="round"/>`,
          N: `<rect x="12" y="33" width="21" height="6" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2.4"/><path d="M15 33c1-8 5-12 6-14-3 1-7 2-8-1s2-7 8-10l3-2c6 1 11 7 11 16 0 4-1 8-2 11H15z" fill="${fill}" stroke="${stroke}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="20" cy="14.5" r="1.5" fill="${accent}"/>`,
          P: `<rect x="13" y="33" width="19" height="6" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2.4"/><path d="M16 33l3-13h7l3 13H16z" fill="${fill}" stroke="${stroke}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="22.5" cy="14" r="6" fill="${fill}" stroke="${stroke}" stroke-width="2.4"/>`
        };
        return `<svg viewBox="0 0 45 45" class="piece-svg">${shapes[type]}</svg>`;
      }
    },

    staunton: {
      name: 'Classic Staunton',
      render(type, color) {
        const fill = color === 'w' ? '#fffbeb' : '#262626';
        const stroke = color === 'w' ? '#451a03' : '#0a0a0a';
        const detail = color === 'w' ? '#78350f' : '#d4d4d8';
        const shapes = {
          K: `<path d="M22.5 11.5V6M19.5 8.5h6" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round"/><path d="M13 38h19v-3.5H13V38zm1.5-3.5l1.5-3h13l1.5 3h-16z" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/><path d="M16 31.5c-2-4-5-7-4-12 1.2-5 7-6 10.5-1 3.5-5 9.3-4 10.5 1 1 5-2 8-4 12H16z" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/><circle cx="22.5" cy="14" r="3" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>`,
          Q: `<path d="M13 38h19v-3.5H13V38zm1-3.5l1-3h15l1 3H14z" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/><path d="M15 31.5L10 14l7 8 5.5-11 5.5 11 7-8-5 17.5H15z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="10" cy="11.5" r="2" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/><circle cx="22.5" cy="8.5" r="2.2" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/><circle cx="35" cy="11.5" r="2" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>`,
          R: `<path d="M12 38h21v-3.5H12V38zm2-3.5l1.5-3h14l1.5 3H14z" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/><path d="M16 31.5V17h13v14.5H16z" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/><path d="M13 17l2-3h15l2 3H13zm0-3V9h4v3h3.5V9h4v3H28V9h4v5H13z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>`,
          B: `<path d="M13 38h19v-3.5H13V38zm1.5-3.5l1.5-3h13l1.5 3h-16z" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/><path d="M16.5 31.5c-2-5 0-14 6-18.5 6 4.5 8 13.5 6 18.5h-12z" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/><circle cx="22.5" cy="9.5" r="2.5" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/><path d="M19.5 23.5l6-5.5" stroke="${detail}" stroke-width="1.6" stroke-linecap="round"/>`,
          N: `<path d="M13 38h19v-3.5H13V38zm1.5-3.5l1.5-3h13l1.5 3h-16z" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/><path d="M16.5 31.5c.5-6 3.5-9 5.5-12-2.5.5-5.5 2-7 .5-1.5-1.5-.5-4.5 2-7l4.5-4.5 3.5 1.5c5.5 1 9.5 6.5 9.5 14 0 3-.5 5.5-1.5 7.5H16.5z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="20" cy="15.5" r="1.3" fill="${detail}"/>`,
          P: `<path d="M14 38h17v-3.5H14V38zm1.5-3.5l1.5-3h11l1.5 3h-14z" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/><path d="M17.5 31.5c1-4 2-7.5 2-10.5h6c0 3 1 6.5 2 10.5h-10z" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/><circle cx="22.5" cy="14.5" r="5" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/><path d="M17 20.5h11" stroke="${stroke}" stroke-width="2" stroke-linecap="round"/>`
        };
        return `<svg viewBox="0 0 45 45" class="piece-svg">${shapes[type]}</svg>`;
      }
    },

    geometric: {
      name: 'Abstract Geometric',
      render(type, color) {
        const fill = color === 'w' ? '#ffffff' : '#111827';
        const stroke = color === 'w' ? '#1e293b' : '#f8fafc';
        const sw = color === 'w' ? '2.2' : '1.8';
        const shapes = {
          K: `<polygon points="22.5,6 37,22.5 22.5,39 8,22.5" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/><path d="M22.5 15v15M15 22.5h15" stroke="${stroke}" stroke-width="2.6" stroke-linecap="round"/>`,
          Q: `<polygon points="22.5,6 27.5,16.5 39,18 30.5,26 32.5,37.5 22.5,32 12.5,37.5 14.5,26 6,18 17.5,16.5" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`,
          R: `<rect x="11" y="11" width="23" height="23" rx="3" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/><rect x="17" y="17" width="11" height="11" rx="1" fill="none" stroke="${stroke}" stroke-width="2"/>`,
          B: `<polygon points="22.5,7 34,35 11,35" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/><line x1="22.5" y1="16" x2="22.5" y2="29" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round"/>`,
          N: `<polygon points="14,35 14,17 26,9 33,17 25,24 32,35" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`,
          P: `<circle cx="22.5" cy="22.5" r="10.5" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`
        };
        return `<svg viewBox="0 0 45 45" class="piece-svg">${shapes[type]}</svg>`;
      }
    }
  };

  function renderPiece(type, color, setId = 'neo') {
    const set = SETS[setId] || SETS.neo;
    return set.render(type, color);
  }

  return { SETS, renderPiece };
})();
