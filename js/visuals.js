window.ChessVisuals = (() => {
  const LOGO_SVG = `
    <svg viewBox="0 0 36 36" class="logo-svg">
      <rect x="3" y="3" width="14" height="14" rx="3" fill="#e8edf5"/>
      <rect x="19" y="3" width="14" height="14" rx="3" fill="none" stroke="#4f9cf9" stroke-width="2.2"/>
      <rect x="3" y="19" width="14" height="14" rx="3" fill="none" stroke="#4f9cf9" stroke-width="2.2"/>
      <rect x="19" y="19" width="14" height="14" rx="3" fill="#4f9cf9"/>
    </svg>`;

  let canvas = null;
  let ctx = null;
  let particles = [];

  function initBackground(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    seedParticles();
    requestAnimationFrame(loop);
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
        alpha: 0.04 + Math.random() * 0.05
      });
    }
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

  function loop() {
    if (!ctx || !canvas) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const grad = ctx.createRadialGradient(w * 0.5, h * 0.2, 40, w * 0.5, h * 0.45, Math.max(w, h) * 0.75);
    grad.addColorStop(0, 'rgba(79, 156, 249, 0.07)');
    grad.addColorStop(1, 'rgba(15, 19, 26, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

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

    requestAnimationFrame(loop);
  }

  return { LOGO_SVG, initBackground };
})();
