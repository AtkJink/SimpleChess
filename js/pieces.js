window.ChessPieces = (() => {
  const PALETTE = {
    w: { fill: '#ffffff', stroke: '#1e293b', detail: '#475569' },
    b: { fill: '#3f4756', stroke: '#0f172a', detail: '#cbd5e1' }
  };

  // Multiple design iterations per piece so you can mix & match in the Piece Lab
  const PIECE_DESIGNS = {
    K: [
      {
        id: 'k1',
        name: 'Classic Cross',
        svg: ({ fill, stroke, detail }) => `
          <path d="M22.5 5.5v5.5M19.5 8h6" stroke="${stroke}" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M13 36.5h19v-3.5H13v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M14.5 33l-2.5-11.5c-.8-3.5 1.8-6.5 5.2-6.5 2.4 0 4.3 1.5 5.3 3.5 1-2 2.9-3.5 5.3-3.5 3.4 0 6 3 5.2 6.5L30.5 33h-16z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <circle cx="22.5" cy="13.5" r="2.4" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
          <path d="M15.5 29.5h14M15.5 33h14" stroke="${detail}" stroke-width="1.5" stroke-linecap="round"/>
        `
      },
      {
        id: 'k2',
        name: 'Sharp Crown',
        svg: ({ fill, stroke, detail }) => `
          <path d="M22.5 5.5v6M19.5 8.5h6" stroke="${stroke}" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M13 36.5h19v-3.5H13v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M14.5 33l-2-15 6 4.5 4-8.5 4 8.5 6-4.5-2 15h-16z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M16 29h13" stroke="${detail}" stroke-width="1.7" stroke-linecap="round"/>
        `
      }
    ],

    Q: [
      {
        id: 'q1',
        name: '3-Peak Crown',
        svg: ({ fill, stroke, detail }) => `
          <path d="M12.5 36.5h20v-3.5h-20v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M13.5 33L9 16l7.5 6.5L22.5 11l6 11.5L36 16l-4.5 17h-18z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <circle cx="8.8" cy="13.5" r="2.2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
          <circle cx="22.5" cy="9" r="2.4" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
          <circle cx="36.2" cy="13.5" r="2.2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
          <path d="M15 29.5h15" stroke="${detail}" stroke-width="1.6" stroke-linecap="round"/>
        `
      },
      {
        id: 'q2',
        name: '4-Peak Coronet',
        svg: ({ fill, stroke, detail }) => `
          <path d="M12.5 36.5h20v-3.5h-20v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M13.5 33L8.5 16l6.5 6.5 2.5-10.5 5 9.5 5-9.5 2.5 10.5L36.5 16l-5 17h-18z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <circle cx="8.2" cy="13.6" r="2" fill="${fill}" stroke="${stroke}" stroke-width="1.7"/>
          <circle cx="17.5" cy="10" r="2.1" fill="${fill}" stroke="${stroke}" stroke-width="1.7"/>
          <circle cx="27.5" cy="10" r="2.1" fill="${fill}" stroke="${stroke}" stroke-width="1.7"/>
          <circle cx="36.8" cy="13.6" r="2" fill="${fill}" stroke="${stroke}" stroke-width="1.7"/>
          <path d="M15 29.5h15" stroke="${detail}" stroke-width="1.6" stroke-linecap="round"/>
        `
      },
      {
        id: 'q3',
        name: 'Clean Tiara (No Balls)',
        svg: ({ fill, stroke, detail }) => `
          <path d="M12.5 36.5h20v-3.5h-20v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M13.5 33L9 14l7.5 8L22.5 9.5 28.5 22 36 14l-4.5 19h-18z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M15.5 29h14" stroke="${detail}" stroke-width="1.7" stroke-linecap="round"/>
        `
      }
    ],

    R: [
      {
        id: 'r1',
        name: 'Classic Tower',
        svg: ({ fill, stroke, detail }) => `
          <path d="M12 36.5h21v-3.5H12v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M14.5 33l1.5-3h13l1.5 3h-16z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M16 30V18h13v12H16z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M13 18l2-3h15l2 3H13z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M13 15V9.5h4v2.8h3.5V9.5h4v2.8H28V9.5h4V15H13z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M17.5 21h10M17.5 27h10" stroke="${detail}" stroke-width="1.5" stroke-linecap="round"/>
        `
      },
      {
        id: 'r2',
        name: 'Sturdy Bastion',
        svg: ({ fill, stroke, detail }) => `
          <path d="M11.5 36.5h22v-4h-22v4z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M14.5 32.5V16.5h16v16h-16z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M12 16.5V9.5h5v3.5h3.5V9.5h4V13H28V9.5h5v7H12z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M17 20.5h11M17 28.5h11" stroke="${detail}" stroke-width="1.6" stroke-linecap="round"/>
        `
      }
    ],

    B: [
      {
        id: 'b1',
        name: 'Pointed Mitre (No Ball)',
        svg: ({ fill, stroke, detail }) => `
          <path d="M13 36.5h19v-3.5H13v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M15.5 33c-2-5.5 0-16.5 7-23.5 7 7 9 18 7 23.5h-14z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M19.5 24l6-6" stroke="${detail}" stroke-width="2" stroke-linecap="round"/>
          <path d="M17.5 29h10" stroke="${detail}" stroke-width="1.6" stroke-linecap="round"/>
        `
      },
      {
        id: 'b2',
        name: 'Notched Spire',
        svg: ({ fill, stroke, detail }) => `
          <path d="M13 36.5h19v-3.5H13v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M15.5 33l2-4.5c-2.5-5-.5-13.5 5-19 2.2 2.2 3.8 4.8 4.6 7.5l-4.6 4.5 5.4-1.2c.6 3-.1 6-1.4 8.2l2 4.5h-13z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M17.5 28.5h10" stroke="${detail}" stroke-width="1.6" stroke-linecap="round"/>
        `
      },
      {
        id: 'b3',
        name: 'Crossed Mitre',
        svg: ({ fill, stroke, detail }) => `
          <path d="M13 36.5h19v-3.5H13v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M15.5 33c-1.8-6 .4-15.5 7-22.5 6.6 7 8.8 16.5 7 22.5h-14z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M22.5 17v9M18.5 21h8" stroke="${detail}" stroke-width="2" stroke-linecap="round"/>
          <path d="M17 29.5h11" stroke="${detail}" stroke-width="1.5" stroke-linecap="round"/>
        `
      },
      {
        id: 'b4',
        name: 'Sleek Diamond',
        svg: ({ fill, stroke, detail }) => `
          <path d="M13 36.5h19v-3.5H13v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M16 33l-2.5-9.5L22.5 9l9 14.5L29 33H16z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M19.5 23.5l6-5.5M17.5 29h10" stroke="${detail}" stroke-width="1.8" stroke-linecap="round"/>
        `
      }
    ],

    N: [
      {
        id: 'n1',
        name: 'Centered Charger',
        svg: ({ fill, stroke, detail }) => `
          <path d="M12.5 36.5h20v-3.5h-20v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M15 33c.6-5.5 3.4-9 5.5-12-2.2.4-4.5 1.5-6.2.3-1.4-1-.6-3.7 1.4-5.6l4.2-4.1 1.1-2.8 3.1 2c5.4.8 9.2 5.8 9.2 12.8 0 3.6-.8 6.8-2 9.4H15z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <circle cx="19.8" cy="15.2" r="1.4" fill="${detail}"/>
          <path d="M27 14.5c2 2.5 2.8 6.5 2.2 11.5M16.5 29.5h12" stroke="${detail}" stroke-width="1.5" stroke-linecap="round" fill="none"/>
        `
      },
      {
        id: 'n2',
        name: 'Angular Stallion',
        svg: ({ fill, stroke, detail }) => `
          <path d="M12.5 36.5h20v-3.5h-20v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M15 33l2-11-5.5-1.5 1.5-4.5 6.5-5.5 1.5-2.5 3.5 2.5c4.8 1.2 8 6.2 8 13.5 0 3.5-.6 6.5-1.5 9H15z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <circle cx="19.5" cy="15.2" r="1.4" fill="${detail}"/>
          <path d="M16.5 29.5h12" stroke="${detail}" stroke-width="1.5" stroke-linecap="round"/>
        `
      },
      {
        id: 'n3',
        name: 'Minimalist Knight',
        svg: ({ fill, stroke, detail }) => `
          <path d="M12.5 36.5h20v-3.5h-20v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M15.5 33c.5-6 3-10 5-12.5l-5.5.5c-1.8 0-2.5-2.2-1-4.2l5.5-6.8 2-1.8 2 1.8c5.5 1.8 8.5 7.2 8.5 14 0 3.5-.5 6.5-1.5 9h-15z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <circle cx="19.5" cy="14.5" r="1.4" fill="${detail}"/>
          <path d="M17 29.5h11" stroke="${detail}" stroke-width="1.5" stroke-linecap="round"/>
        `
      }
    ],

    P: [
      {
        id: 'p1',
        name: 'Classic Pawn',
        svg: ({ fill, stroke, detail }) => `
          <path d="M13.5 36.5h18v-3.5h-18v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M16.5 33c1.2-4.2 2.2-8 2.2-11.2h7.6c0 3.2 1 7 2.2 11.2h-12z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <circle cx="22.5" cy="14.5" r="5.2" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
          <path d="M17.5 21.5h10M18 29.5h9" stroke="${detail}" stroke-width="1.6" stroke-linecap="round"/>
        `
      },
      {
        id: 'p2',
        name: 'Slim Pawn',
        svg: ({ fill, stroke, detail }) => `
          <path d="M14 36.5h17v-3.5H14v3.5z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M17 33l2.2-11.5h6.6L28 33H17z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
          <circle cx="22.5" cy="14.5" r="4.8" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
          <path d="M18.5 29.5h8" stroke="${detail}" stroke-width="1.6" stroke-linecap="round"/>
        `
      }
    ]
  };

  const selectedDesign = {
    K: 'k1',
    Q: 'q1',
    R: 'r1',
    B: 'b1',
    N: 'n1',
    P: 'p1'
  };

  function setDesign(type, id) {
    selectedDesign[type] = id;
  }

  function getDesign(type) {
    return selectedDesign[type];
  }

  function renderPiece(type, color) {
    const pal = PALETTE[color];
    const list = PIECE_DESIGNS[type];
    const chosen = list.find(d => d.id === selectedDesign[type]) || list[0];
    return `<svg viewBox="0 0 45 45" class="piece-svg">${chosen.svg(pal)}</svg>`;
  }

  return { PIECE_DESIGNS, setDesign, getDesign, renderPiece };
})();
