window.ChessVisuals = (() => {
  const LOGOS = {
    grid2x2: {
      name: '2×2 Checkered Grid',
      svg: `
        <svg viewBox="0 0 36 36" class="logo-svg">
          <rect x="3" y="3" width="14" height="14" rx="3" fill="#e8edf5"/>
          <rect x="19" y="3" width="14" height="14" rx="3" fill="none" stroke="#4f9cf9" stroke-width="2.2"/>
          <rect x="3" y="19" width="14" height="14" rx="3" fill="none" stroke="#4f9cf9" stroke-width="2.2"/>
          <rect x="19" y="19" width="14" height="14" rx="3" fill="#4f9cf9"/>
        </svg>`
    },
    hollowKnight: {
      name: 'Hollow Knight',
      svg: `
        <svg viewBox="0 0 36 36" class="logo-svg">
          <path d="M9 30h18v-3H9v3zm2.5-3c.5-4.5 2.8-7.5 4.5-10-1.8.3-3.8 1.2-5.2.2-1.2-.8-.5-3 1.2-4.6l3.5-3.4.9-2.2 2.6 1.6c4.5.7 7.6 4.8 7.6 10.6 0 3-.6 5.6-1.6 7.8H11.5z" fill="none" stroke="#e8edf5" stroke-width="2" stroke-linejoin="round"/>
          <circle cx="15.8" cy="12.5" r="1.3" fill="#4f9cf9"/>
        </svg>`
    },
    splitCrown: {
      name: 'Geometric Crown',
      svg: `
        <svg viewBox="0 0 36 36" class="logo-svg">
          <path d="M6 26L4 12l7.5 6L18 8l6.5 10L32 12l-2 14H6z" fill="none" stroke="#e8edf5" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M7 30h22" stroke="#4f9cf9" stroke-width="2.6" stroke-linecap="round"/>
        </svg>`
    },
    cornerRook: {
      name: 'Minimalist Rook',
      svg: `
        <svg viewBox="0 0 36 36" class="logo-svg">
          <path d="M9 30h18v-3H9v3zm2.5-3V14.5h13V27h-13zM9.5 14.5V8.5h4v2.8h3V8.5h3v2.8h3V8.5h4v6H9.5z" fill="none" stroke="#e8edf5" stroke-width="2" stroke-linejoin="round"/>
          <path d="M14 19h8" stroke="#4f9cf9" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`
    },
    diamondCheck: {
      name: 'Rotated Diamond',
      svg: `
        <svg viewBox="0 0 36 36" class="logo-svg">
          <polygon points="18,3 33,18 18,33 3,18" fill="none" stroke="#e8edf5" stroke-width="2.2" stroke-linejoin="round"/>
          <polygon points="18,10 26,18 18,26 10,18" fill="#4f9cf9" opacity="0.85"/>
        </svg>`
    },
    monogramSC: {
      name: 'Tile Emblem',
      svg: `
        <svg viewBox="0 0 36 36" class="logo-svg">
          <rect x="4" y="4" width="28" height="28" rx="7" fill="none" stroke="#e8edf5" stroke-width="2.2"/>
          <path d="M18 4v28M4 18h28" stroke="#2b3547" stroke-width="1.8"/>
          <rect x="18" y="4" width="14" height="14" rx="2" fill="#4f9cf9" opacity="0.85"/>
          <rect x="4" y="18" width="14" height="14" rx="2" fill="#4f9cf9" opacity="0.35"/>
        </svg>`
    }
  };

  const BACKGROUNDS = {
    hollowShapes: { name: 'Floating Hollow Shapes' },
    chessOutlines: { name: 'Drifting Chess Outlines' },
    constellation: { name: 'Constellation Nodes' },
    gridPulse: { name: 'Architectural 6×6 Grid' },
    ripples: { name: 'Concentric Ripples' },
    ambientGlow: { name: 'Ambient Slate Glow' }
  };

  let currentBg = 'hollowShapes';
  let canvas = null;
  let ctx = null;
  let particles = [];
  let animId = null;

  function initBackground(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    seedParticles();
    loop();
  }

  function resize() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function seedParticles() {
    particles = [];
    const count = 26;
    const shapeTypes = ['square', 'triangle', 'hex', 'circle', 'diamond'];
    const chessChars = ['♔', '♕', '♖', '♗', '♘', '♙'];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * (canvas ? canvas.width : 1200),
        y: Math.random() * (canvas ? canvas.height : 800),
        vx: (Math.random() - 0.5) * 0.28,
        vy: -0.15 - Math.random() * 0.25,
        size: 16 + Math.random() * 28,
        angle: Math.random() * Math.PI * 2,
        vAngle: (Math.random() - 0.5) * 0.005,
        shape: shapeTypes[i % shapeTypes.length],
        chess: chessChars[i % chessChars.length],
        alpha: 0.04 + Math.random() * 0.05
      });
    }
  }

  function setBackground(id) {
    currentBg = BACKGROUNDS[id] ? id : 'hollowShapes';
  }

  function drawPolygon(x, y, radius, sides, angle) {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = angle + (i * Math.PI * 2) / sides;
      const px = x + Math.cos(a) * radius;
      const py = y + Math.sin(a) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  function loop(time = 0) {
    if (!ctx || !canvas) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle ambient top-center glow shared gently
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.2, 40, w * 0.5, h * 0.45, Math.max(w, h) * 0.75);
    grad.addColorStop(0, 'rgba(79, 156, 249, 0.07)');
    grad.addColorStop(1, 'rgba(15, 19, 26, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (currentBg === 'hollowShapes') {
      ctx.lineWidth = 1.4;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.angle += p.vAngle;
        if (p.y < -60) p.y = h + 60;
        if (p.x < -60) p.x = w + 60;
        if (p.x > w + 60) p.x = -60;

        ctx.strokeStyle = `rgba(154, 167, 189, ${p.alpha})`;
        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.5, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.shape === 'square') {
          drawPolygon(p.x, p.y, p.size * 0.55, 4, p.angle);
        } else if (p.shape === 'diamond') {
          drawPolygon(p.x, p.y, p.size * 0.58, 4, p.angle + Math.PI / 4);
        } else if (p.shape === 'triangle') {
          drawPolygon(p.x, p.y, p.size * 0.58, 3, p.angle);
        } else {
          drawPolygon(p.x, p.y, p.size * 0.55, 6, p.angle);
        }
      }
    } else if (currentBg === 'chessOutlines') {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 1.1;
      for (const p of particles) {
        p.x += p.vx * 0.7;
        p.y += p.vy;
        if (p.y < -60) p.y = h + 60;
        if (p.x < -60) p.x = w + 60;
        if (p.x > w + 60) p.x = -60;

        ctx.font = `${Math.round(p.size * 1.15)}px serif`;
        ctx.strokeStyle = `rgba(154, 167, 189, ${p.alpha * 1.3})`;
        ctx.strokeText(p.chess, p.x, p.y);
      }
    } else if (currentBg === 'constellation') {
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy * 0.5;
        if (p.y < -20) p.y = h + 20;
        if (p.x < -20) p.x = w + 20;
        if (p.x > w + 20) p.x = -20;

        ctx.fillStyle = 'rgba(154, 167, 189, 0.16)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.lineWidth = 1;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const d = Math.hypot(particles[i].x - particles[j].x, particles[i].y - particles[j].y);
          if (d < 160) {
            ctx.strokeStyle = `rgba(79, 156, 249, ${(1 - d / 160) * 0.08})`;
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }
    } else if (currentBg === 'gridPulse') {
      const step = 64;
      const offset = (time * 0.008) % step;
      ctx.strokeStyle = 'rgba(154, 167, 189, 0.045)';
      ctx.lineWidth = 1;
      for (let x = offset; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = offset; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    } else if (currentBg === 'ripples') {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxR = Math.hypot(cx, cy);
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 6; i++) {
        const progress = ((time * 0.00006 + i / 6) % 1);
        const r = progress * maxR;
        const alpha = (1 - progress) * 0.08;
        ctx.strokeStyle = `rgba(79, 156, 249, ${alpha})`;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    animId = requestAnimationFrame(loop);
  }

  return { LOGOS, BACKGROUNDS, initBackground, setBackground };
})();
