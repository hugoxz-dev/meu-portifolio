/* ═══════════════════════════════════════════════════════════════════
   HUGO CAVALCANTE — PORTFOLIO SCRIPT
   Navigation · Scroll Reveal · Particles · Filters · Terminal
   ═══════════════════════════════════════════════════════════════════ */

'use strict';

// ── Lucide icons init ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  if (window.lucide) lucide.createIcons();
  init();
});

function init() {
  setFooterYear();
  initNav();
  initMobileMenu();
  initScrollReveal();
  initParticles();
  initProjectFilters();
  initActiveNavLinks();
  initTerminalTypewriter();
  initHeroBackground();
}

/* ── Footer year ────────────────────────────────────────────────── */
function setFooterYear() {
  const el = document.getElementById('footer-year');
  if (el) el.textContent = new Date().getFullYear();
}

/* ══════════════════════════════════════════════════════════════════
   NAVIGATION
   ══════════════════════════════════════════════════════════════════ */
function initNav() {
  const header = document.getElementById('nav-header');
  if (!header) return;

  const onScroll = () => {
    if (window.scrollY > 24) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* ── Mobile menu ────────────────────────────────────────────────── */
function initMobileMenu() {
  const toggle  = document.getElementById('nav-toggle');
  const menu    = document.getElementById('mobile-menu');
  const header  = document.getElementById('nav-header');
  const links   = document.querySelectorAll('.mobile-nav-link, .mobile-cta');

  if (!toggle || !menu || !header) return;

  const open  = () => {
    header.classList.add('menu-open');
    menu.classList.add('open');
    menu.setAttribute('aria-hidden', 'false');
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Fechar menu');
    document.body.style.overflow = 'hidden';
  };

  const close = () => {
    header.classList.remove('menu-open');
    menu.classList.remove('open');
    menu.setAttribute('aria-hidden', 'true');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Abrir menu');
    document.body.style.overflow = '';
  };

  toggle.addEventListener('click', () => {
    header.classList.contains('menu-open') ? close() : open();
  });

  links.forEach(link => link.addEventListener('click', close));

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && header.classList.contains('menu-open')) close();
  });
}

/* ══════════════════════════════════════════════════════════════════
   SCROLL REVEAL (Intersection Observer)
   ══════════════════════════════════════════════════════════════════ */
function initScrollReveal() {
  const elements = document.querySelectorAll('.reveal');
  if (!elements.length) return;

  // Respect prefers-reduced-motion
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    elements.forEach(el => el.classList.add('revealed'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
  );

  elements.forEach(el => observer.observe(el));
}

/* ══════════════════════════════════════════════════════════════════
   CANVAS PARTICLES
   ══════════════════════════════════════════════════════════════════ */
function initParticles() {
  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const ctx = canvas.getContext('2d');
  let W, H, particles, raf;

  const VIOLET = { r: 139, g: 92,  b: 246 };
  const CYAN   = { r: 34,  g: 211, b: 238 };

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function lerp(a, b, t) { return a + (b - a) * t; }

  function randomColor() {
    const t = Math.random();
    return {
      r: Math.round(lerp(VIOLET.r, CYAN.r, t)),
      g: Math.round(lerp(VIOLET.g, CYAN.g, t)),
      b: Math.round(lerp(VIOLET.b, CYAN.b, t)),
    };
  }

  function createParticle() {
    const c = randomColor();
    return {
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 1.5 + 0.4,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      alpha: Math.random() * 0.5 + 0.1,
      color: c,
    };
  }

  function build() {
    const count = Math.min(90, Math.floor((W * H) / 12000));
    particles = Array.from({ length: count }, createParticle);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    particles.forEach(p => {
      // Move
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x = W;
      if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H;
      if (p.y > H) p.y = 0;

      // Draw dot
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.color.r},${p.color.g},${p.color.b},${p.alpha})`;
      ctx.fill();
    });

    // Draw connecting lines between nearby particles
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const maxDist = 120;
        if (dist < maxDist) {
          const alpha = (1 - dist / maxDist) * 0.12;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(139,92,246,${alpha})`;
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
      }
    }

    raf = requestAnimationFrame(draw);
  }

  resize();
  build();
  draw();

  window.addEventListener('resize', () => {
    resize();
    build();
  }, { passive: true });

  // Pause when not visible
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);
    } else {
      draw();
    }
  });
}

/* ══════════════════════════════════════════════════════════════════
   PROJECT FILTERS
   ══════════════════════════════════════════════════════════════════ */
function initProjectFilters() {
  const filterBtns = document.querySelectorAll('.filter-btn');
  const cards      = document.querySelectorAll('.project-card');

  if (!filterBtns.length) return;

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      // Update active state
      filterBtns.forEach(b => {
        b.classList.remove('filter-btn--active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('filter-btn--active');
      btn.setAttribute('aria-pressed', 'true');

      const filter = btn.dataset.filter;

      cards.forEach(card => {
        if (filter === 'all') {
          card.classList.remove('hidden');
        } else {
          const categories = (card.dataset.category || '').split(' ');
          if (categories.includes(filter)) {
            card.classList.remove('hidden');
          } else {
            card.classList.add('hidden');
          }
        }
      });
    });
  });
}

/* ══════════════════════════════════════════════════════════════════
   ACTIVE NAV LINKS (Scroll Spy)
   ══════════════════════════════════════════════════════════════════ */
function initActiveNavLinks() {
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-link');

  if (!sections.length || !navLinks.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute('id');
          navLinks.forEach(link => {
            if (link.dataset.section === id) {
              link.classList.add('active');
            } else {
              link.classList.remove('active');
            }
          });
        }
      });
    },
    { threshold: 0.3, rootMargin: `-${72}px 0px -40% 0px` }
  );

  sections.forEach(section => observer.observe(section));
}

/* ══════════════════════════════════════════════════════════════════
   TERMINAL TYPEWRITER (hero terminal)
   ══════════════════════════════════════════════════════════════════ */
function initTerminalTypewriter() {
  // The terminal content is already rendered in HTML for accessibility
  // This function adds a subtle idle animation to the cursor line only
  // (the cursor CSS animation handles blinking)

  // Optional: re-trigger terminal animation on hover
  const terminal = document.querySelector('.hero-terminal');
  if (!terminal) return;

  terminal.addEventListener('mouseenter', () => {
    terminal.style.boxShadow = `
      0 8px 40px rgba(0,0,0,0.6),
      0 0 40px rgba(139,92,246,0.35)
    `;
  });
  terminal.addEventListener('mouseleave', () => {
    terminal.style.boxShadow = '';
  });
}

/* ══════════════════════════════════════════════════════════════════
   SMOOTH SCROLL for anchor links
   ══════════════════════════════════════════════════════════════════ */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});


/* ══════════════════════════════════════════════════════════════════
   HERO BACKGROUND — imagem fragmentada em triângulos que se
   estilhaça conforme o scroll
   ══════════════════════════════════════════════════════════════════ */
function initHeroBackground() {
  const bg = document.getElementById('hero-bg');
  const hero = document.getElementById('hero');
  const canvas = document.getElementById('hero-bg-canvas');
  if (!bg || !hero || !canvas) return;

  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const img = new Image();
  img.src = canvas.dataset.src;

  const COLS = 16, ROWS = 13;
  let W = 0, H = 0, dpr = 1;
  let rect = null;     // área onde a imagem é desenhada
  let source = null;   // imagem já escalada, com bordas esfumaçadas
  let shards = [];
  let progress = 0;
  let running = false;

  const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
  const rand = (a, b) => a + Math.random() * (b - a);

  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);

    const mobile = W <= 900;
    const h = H * (mobile ? 0.7 : 0.92);
    const w = h * (img.naturalWidth / img.naturalHeight);
    rect = { x: (W - w) / 2, y: H - h, w, h, alpha: mobile ? 0.4 : 0.6 };

    // pré-renderiza a imagem escalada com máscara radial
    source = document.createElement('canvas');
    source.width = canvas.width;
    source.height = canvas.height;
    const s = source.getContext('2d');
    s.scale(dpr, dpr);
    s.drawImage(img, rect.x, rect.y, rect.w, rect.h);

    const cx = rect.x + rect.w / 2, cy = rect.y + rect.h * 0.55;
    s.globalCompositeOperation = 'destination-in';
    s.translate(cx, cy);
    s.scale(rect.w * 0.62, rect.h * 0.8);
    const g = s.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, '#000');
    g.addColorStop(0.55, '#000');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    s.fillStyle = g;
    s.fillRect(-50, -50, 100, 100);

    buildShards();
  }

  function buildShards() {
    shards = [];
    const cw = rect.w / COLS, ch = rect.h / ROWS;
    const cx = rect.x + rect.w / 2, cy = rect.y + rect.h * 0.5;

    // vértices levemente deslocados = malha orgânica
    const pts = [];
    for (let r = 0; r <= ROWS; r++) {
      pts[r] = [];
      for (let c = 0; c <= COLS; c++) {
        const edge = r === 0 || c === 0 || r === ROWS || c === COLS;
        pts[r][c] = {
          x: rect.x + c * cw + (edge ? 0 : rand(-0.3, 0.3) * cw),
          y: rect.y + r * ch + (edge ? 0 : rand(-0.3, 0.3) * ch),
        };
      }
    }

    const maxD = Math.hypot(rect.w / 2, rect.h / 2);
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const a = pts[r][c], b = pts[r][c + 1], d = pts[r + 1][c], e = pts[r + 1][c + 1];
        const tris = (r + c) % 2 ? [[a, b, e], [a, e, d]] : [[a, b, d], [b, e, d]];
        for (const v of tris) {
          const mx = (v[0].x + v[1].x + v[2].x) / 3;
          const my = (v[0].y + v[1].y + v[2].y) / 3;
          const dx = mx - cx, dy = my - cy;
          const len = Math.hypot(dx, dy) || 1;
          const dist = clamp(len / maxD);
          const xs = v.map(p => p.x), ys = v.map(p => p.y);
          const minX = Math.min(...xs), minY = Math.min(...ys);
          shards.push({
            v, mx, my, dist,
            box: [minX - 2, minY - 2, Math.max(...xs) - minX + 4, Math.max(...ys) - minY + 4],
            dirX: dx / len + rand(-0.4, 0.4),
            dirY: dy / len + rand(-0.4, 0.4) - 0.3,
            travel: rand(160, 420),
            rot: rand(-1.4, 1.4),
            delay: (1 - dist) * 0.55 + rand(0, 0.45),   // bordas quebram primeiro
            flake: dist > 0.42 && Math.random() < 0.28, // soltam em repouso
            seed: Math.random(),
            speed: rand(0.08, 0.18),
          });
        }
      }
    }
  }

  function drawShard(sh, ox, oy, rot, scale, alpha, outline) {
    if (alpha <= 0.01) return;
    const [p0, p1, p2] = sh.v;
    ctx.save();
    ctx.globalAlpha = alpha * rect.alpha;
    ctx.translate(sh.mx + ox, sh.my + oy);
    ctx.rotate(rot);
    ctx.scale(scale * 1.03, scale * 1.03); // 3% maior cobre as emendas
    ctx.translate(-sh.mx, -sh.my);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.closePath();
    ctx.save();
    ctx.clip();
    const [bx, by, bw, bh] = sh.box;
    ctx.drawImage(source, bx * dpr, by * dpr, bw * dpr, bh * dpr, bx, by, bw, bh);
    ctx.restore();
    if (outline > 0) {
      ctx.globalAlpha = alpha * outline;
      ctx.strokeStyle = '#A78BFA';
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }
    ctx.restore();
  }

  function render(time) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const p = progress;
    const t = time / 1000;

    // imagem inteira: some logo no começo do scroll
    const baseAlpha = 1 - clamp(p / 0.12);
    if (baseAlpha > 0) {
      ctx.globalAlpha = baseAlpha * rect.alpha;
      ctx.drawImage(source, 0, 0, W, H);
      ctx.globalAlpha = 1;
    }

    const outline = 0.12 + clamp(p * 3) * 0.3;

    for (const sh of shards) {
      // fragmentos se desprendendo em repouso
      if (sh.flake && !reduceMotion && baseAlpha > 0) {
        const f = (t * sh.speed + sh.seed) % 1;
        const amt = f * f * 38;
        drawShard(sh,
          sh.dirX * amt, sh.dirY * amt - f * 14,
          sh.rot * f * 0.4,
          1 - f * 0.3,
          (1 - f) * 0.9 * baseAlpha,
          0.5);
      }

      // estilhaçar com o scroll
      const lp = clamp((p - sh.delay * 0.6) / 0.4);
      const ease = lp * lp * (3 - 2 * lp);
      const alpha = (1 - baseAlpha) * (1 - ease);
      if (alpha > 0.01) {
        drawShard(sh,
          sh.dirX * sh.travel * ease,
          sh.dirY * sh.travel * ease - 50 * ease,
          sh.rot * ease,
          1 - ease * 0.35,
          alpha,
          outline);
      }
    }
  }

  function readScroll() {
    progress = clamp(window.scrollY / (hero.offsetHeight * 0.85));
    bg.style.visibility = progress >= 1 ? 'hidden' : 'visible';
  }

  function loop(time) {
    if (!running) return;
    if (progress < 1) render(time);
    requestAnimationFrame(loop);
  }

  function start() {
    layout();
    readScroll();

    if (reduceMotion) {
      // sem animação: apenas esmaece ao rolar
      render(0);
      const fade = () => { readScroll(); bg.style.opacity = String(1 - progress); };
      window.addEventListener('scroll', fade, { passive: true });
      fade();
    } else {
      running = true;
      requestAnimationFrame(loop);
      window.addEventListener('scroll', readScroll, { passive: true });
      document.addEventListener('visibilitychange', () => {
        running = !document.hidden;
        if (running) requestAnimationFrame(loop);
      });
    }

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        layout();
        readScroll();
        if (reduceMotion) render(0);
      }, 150);
    });
  }

  if (img.complete && img.naturalWidth) start();
  else img.addEventListener('load', start, { once: true });
}
