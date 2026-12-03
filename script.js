/* ═══════════════════════════════════════════════════════════
   Hugo Cavalcante — Portfólio
   ═══════════════════════════════════════════════════════════ */
(() => {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const INK = '#f2f2ee';
  const BG = '#050505';

  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  /* Executa a animação de um canvas só enquanto ele está visível */
  function whenVisible(el, start, stop, margin = '120px') {
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), { rootMargin: margin });
    io.observe(el);
  }

  /* Gerador pseudoaleatório com semente (visuais estáveis) */
  function rng(seed) {
    return () => {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ─── Relógio de São Luís ─── */
  const clockFmt = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Fortaleza', hour: '2-digit', minute: '2-digit' });
  const tick = () => { const t = clockFmt.format(new Date()); $$('[data-clock]').forEach(el => (el.textContent = t)); };
  tick(); setInterval(tick, 10000);
  $('#year').textContent = new Date().getFullYear();

  /* ─── Scroll suave ─── */
  let lenis = null;
  if (hasGsap && window.Lenis && !reduced) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  function scrollToHash(hash) {
    const target = hash === '#top' ? 0 : $(hash);
    if (target === null) return;
    if (lenis) lenis.scrollTo(target, { duration: 1.4 });
    else if (target === 0) scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    else target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const hash = a.getAttribute('href');
    if (hash.length < 2) return;
    e.preventDefault();
    closeMenu();
    scrollToHash(hash);
    if (hash !== '#top') history.replaceState(null, '', hash);
  });

  /* ─── Menu mobile ─── */
  const toggle = $('#nav-toggle');
  const menu = $('#menu');
  function closeMenu() {
    if (menu.hidden) return;
    menu.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Abrir menu');
    document.body.style.overflow = '';
    lenis && lenis.start();
  }
  toggle.addEventListener('click', () => {
    if (!menu.hidden) return closeMenu();
    menu.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Fechar menu');
    document.body.style.overflow = 'hidden';
    lenis && lenis.stop();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  matchMedia('(min-width: 901px)').addEventListener('change', closeMenu);

  /* ─── Link ativo na navegação ─── */
  const navLinks = $$('[data-nav]');
  const navIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      navLinks.forEach(a => a.classList.toggle('is-active', a.dataset.nav === e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['sobre', 'trajetoria', 'projetos', 'contato'].forEach(id => navIO.observe($('#' + id)));

  /* ─── Botão voltar ao topo ─── */
  const toTop = $('#to-top');
  const onScroll = () => toTop.classList.toggle('is-visible', scrollY > innerHeight * 0.9);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ─── Cursor ─── */
  if (finePointer && !reduced) {
    const cur = $('#cursor');
    let mx = -100, my = -100, cx = -100, cy = -100;
    addEventListener('pointermove', e => {
      mx = e.clientX; my = e.clientY;
      cur.classList.add('is-on');
      const t = e.target;
      const view = t.closest && t.closest('a[data-cursor]');
      cur.classList.toggle('is-view', !!view);
      cur.classList.toggle('is-link', !view && !!(t.closest && t.closest('a, button, input, textarea, label')));
    }, { passive: true });
    document.addEventListener('pointerleave', () => cur.classList.remove('is-on'));
    (function loop() {
      cx = lerp(cx, mx, 0.22); cy = lerp(cy, my, 0.22);
      cur.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      requestAnimationFrame(loop);
    })();
  }

  /* ═══ Hero: dither em WebGL ═══ */
  const hero = $('.hero');
  const heroMouse = { x: 0.7, y: 0.5, on: 0, target: 0 };
  const heroState = { intro: reduced ? 1 : 0 };

  (function initDither() {
    const canvas = $('#dither');
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false });
    if (!gl) { canvas.remove(); return; }
    const CELL = 4;

    const vs = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
    const fs = `
      precision highp float;
      uniform vec2 uRes; uniform float uTime; uniform vec2 uMouse; uniform float uMouseOn;
      uniform vec2 uCenter; uniform float uRadius; uniform float uIntro; uniform float uDim;

      float bayer2(vec2 a){ a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
      float bayer4(vec2 a){ return bayer2(0.5 * a) * 0.25 + bayer2(a); }
      float bayer8(vec2 a){ return bayer4(0.5 * a) * 0.25 + bayer2(a); }
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

      float map(vec3 p){
        p.xz *= rot(uTime * 0.22);
        p.xy *= rot(uTime * 0.11);
        float d = length(p) - 1.0;
        d += 0.12 * sin(3.1 * p.x + uTime * 0.9) * sin(2.7 * p.y - uTime * 0.7) * sin(3.3 * p.z + uTime * 0.5);
        d += 0.035 * sin(9.0 * p.y + uTime * 1.3);
        return d;
      }
      vec3 normal(vec3 p){
        vec2 e = vec2(0.004, -0.004);
        return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
      }

      void main(){
        vec2 cell = floor(gl_FragCoord.xy);
        vec2 c = cell + 0.5;
        float aspect = uRes.x / uRes.y;
        vec2 uv = (c - uCenter * uRes) / (uRadius * mix(0.35, 1.0, uIntro));

        float a = 0.0;
        if (dot(uv, uv) < 2.4) {
          vec3 ro = vec3(uv, 3.0); vec3 rd = vec3(0.0, 0.0, -1.0);
          float t = 1.4; float hit = 0.0;
          for (int i = 0; i < 40; i++) {
            float d = map(ro + rd * t);
            if (d < 0.002) { hit = 1.0; break; }
            t += d * 0.75;
            if (t > 4.6) break;
          }
          if (hit > 0.5) {
            vec3 p = ro + rd * t;
            vec3 n = normal(p);
            vec2 m = (uMouse - uCenter) * vec2(aspect, 1.0) * 2.2;
            vec3 Ld = normalize(vec3(-0.6 + 0.3 * sin(uTime * 0.3), 0.7, 0.9));
            vec3 L = normalize(mix(Ld, normalize(vec3(m, 1.0)), uMouseOn));
            float dif = pow(max(dot(n, L), 0.0), 1.3);
            float rim = pow(1.0 - max(n.z, 0.0), 2.6);
            float shade = 0.04 + 0.92 * dif + 0.3 * rim;
            a = step(bayer8(cell), shade * uIntro * uDim);
          }
        }

        // grade de fundo + brilho perto do mouse
        vec2 g = mod(cell, 8.0);
        float grid = (g.x < 0.5 && g.y < 0.5) ? 1.0 : 0.0;
        float md = length((c - uMouse * uRes) * vec2(1.0, 1.0));
        float glow = uMouseOn * smoothstep(44.0, 0.0, md);
        float halo = smoothstep(2.6, 1.0, length(uv)) * 0.25;
        float bg = grid * (0.14 + halo + 0.65 * glow);
        bg = max(bg, step(bayer8(cell + 3.0), glow * 0.28) * 0.45);
        bg = max(bg, step(0.9986, hash(cell + floor(uTime * 2.0))) * 0.5);

        a = max(a, bg);
        vec3 col = mix(vec3(0.0196), vec3(0.949, 0.949, 0.933), a);
        gl_FragColor = vec4(col, 1.0);
      }`;

    function sh(type, src) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
      return s;
    }
    const v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) { canvas.remove(); return; }
    const prog = gl.createProgram();
    gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.remove(); return; }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const U = {};
    ['uRes', 'uTime', 'uMouse', 'uMouseOn', 'uCenter', 'uRadius', 'uIntro', 'uDim'].forEach(n => (U[n] = gl.getUniformLocation(prog, n)));

    let cols = 0, rows = 0, center = [0.7, 0.55], radius = 60, dim = 1;
    function resize() {
      const w = hero.clientWidth, h = hero.clientHeight;
      cols = Math.ceil(w / CELL); rows = Math.ceil(h / CELL);
      canvas.width = cols; canvas.height = rows;
      canvas.style.width = cols * CELL + 'px'; canvas.style.height = rows * CELL + 'px';
      gl.viewport(0, 0, cols, rows);
      const mobile = w < 900;
      center = mobile ? [0.9, 0.62] : [0.68, 0.56];
      dim = mobile ? 0.45 : 1;
      radius = mobile ? (w * 0.34) / CELL : Math.min(h * 0.26, w * 0.2) / CELL;
    }
    resize();
    addEventListener('resize', resize);

    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      heroMouse.x = (e.clientX - r.left) / (cols * CELL);
      heroMouse.y = 1 - (e.clientY - r.top) / (rows * CELL);
      heroMouse.target = 1;
    });
    hero.addEventListener('pointerleave', () => (heroMouse.target = 0));

    let raf = 0, running = false, t0 = performance.now(), last = 0;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (now - last < 1000 / 45) return; // ~45 fps basta para o dither
      last = now;
      heroMouse.on = lerp(heroMouse.on, heroMouse.target, 0.08);
      const time = reduced ? 8 : (now - t0) / 1000;
      gl.uniform2f(U.uRes, cols, rows);
      gl.uniform1f(U.uTime, time);
      gl.uniform2f(U.uMouse, heroMouse.x, heroMouse.y);
      gl.uniform1f(U.uMouseOn, heroMouse.on);
      gl.uniform2f(U.uCenter, center[0], center[1]);
      gl.uniform1f(U.uRadius, radius);
      gl.uniform1f(U.uIntro, heroState.intro);
      gl.uniform1f(U.uDim, dim);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (reduced) { cancelAnimationFrame(raf); running = false; }
    }
    whenVisible(hero, () => { if (!running) { running = true; raf = requestAnimationFrame(frame); } },
      () => { cancelAnimationFrame(raf); running = false; }, '0px');
  })();

  /* ═══ Títulos divididos em palavras ═══ */
  $$('[data-split]').forEach(el => {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map(w => `<span class="line" aria-hidden="true"><span>${w}</span></span>`).join(' ');
  });

  /* Texto de abertura do "Sobre": palavra por palavra */
  const lead = $('[data-words]');
  let leadWords = [];
  if (lead) {
    const txt = lead.textContent.trim();
    lead.setAttribute('aria-label', txt);
    lead.innerHTML = txt.split(/\s+/).map(w => `<span class="w" aria-hidden="true">${w}</span>`).join(' ');
    leadWords = $$('.w', lead);
  }

  /* ═══ Contagem de stack ═══ */
  const stackCount = $$('.skills__grid li').length;
  $('#stack-count').textContent = String(stackCount).padStart(2, '0');

  /* ═══ Animações com GSAP ═══ */
  function setupScroll() {
    if (!hasGsap || reduced) {
      leadWords.forEach(w => (w.style.opacity = 1));
      $('.work').classList.add('work--native');
      return;
    }

    // Títulos grandes: palavras sobem ao entrar
    $$('[data-split]').forEach(el => {
      gsap.from($$('.line > span', el), {
        yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.06,
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      });
    });

    // Texto que "acende" conforme a rolagem
    if (leadWords.length) {
      ScrollTrigger.create({
        trigger: lead, start: 'top 80%', end: 'bottom 40%', scrub: true,
        onUpdate: self => {
          const n = Math.round(self.progress * leadWords.length);
          leadWords.forEach((w, i) => (w.style.opacity = i < n ? 1 : 0.2));
        },
      });
    }

    // Marquee: movimento contínuo em JS, acelera de leve com a rolagem
    const marquee = $('.marquee');
    const row = $('.marquee__row');
    marquee.classList.add('marquee--js');
    let mx = 0, boost = 0, lastT = 0, lastY = scrollY, mRaf = 0, mOn = false;
    const mLoop = now => {
      mRaf = requestAnimationFrame(mLoop);
      const dt = Math.min((now - (lastT || now)) / 1000, 0.05); // evita saltos ao voltar para a aba
      lastT = now;
      const half = row.scrollWidth / 2;
      const base = half / 40; // uma volta a cada ~40 s
      const v = lenis ? Math.abs(lenis.velocity) : Math.abs(scrollY - lastY);
      lastY = scrollY;
      boost = lerp(boost, Math.min(v * 0.08, 1.2), 0.05); // no máximo 2,2× a velocidade base
      mx = (mx + base * (1 + boost) * dt) % half;
      row.style.transform = `translate3d(${-mx}px, 0, 0)`;
    };
    whenVisible(marquee, () => { if (!mOn) { mOn = true; lastT = 0; mRaf = requestAnimationFrame(mLoop); } },
      () => { cancelAnimationFrame(mRaf); mOn = false; }, '0px');

    // Projetos: rolagem horizontal fixada
    const mm = gsap.matchMedia();
    mm.add('(min-width: 901px)', () => {
      const track = $('#work-track');
      const bar = $('#work-progress');
      const dist = () => Math.max(0, track.scrollWidth - innerWidth);
      const tween = gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: {
          trigger: '.work__pin', pin: true, start: 'top top',
          end: () => '+=' + dist(), scrub: 0.8, invalidateOnRefresh: true,
          onUpdate: self => (bar.style.transform = `scaleX(${self.progress})`),
        },
      });
      return () => tween.kill();
    });

    // Resultados entram em sequência
    gsap.from('.results li', {
      opacity: 0, y: 24, duration: 0.8, ease: 'power3.out', stagger: 0.07,
      scrollTrigger: { trigger: '.results', start: 'top 85%', once: true },
    });
  }

  /* ═══ Globo de pontos ═══ */
  (function initGlobe() {
    const canvas = $('#globe');
    const section = $('#origin');
    const kmEl = $('#km');
    const ctx = canvas.getContext('2d');
    const KM = 281;
    const SLZ = { lat: -2.53, lon: -44.3 };
    const rad = d => (d * Math.PI) / 180;

    // Pontos de terra a partir da máscara 360×180
    const pts = [];
    if (window.LAND_MASK) {
      const bin = atob(window.LAND_MASK);
      const land = (lon, lat) => {
        const i = clamp(Math.floor(lon + 180), 0, 359), j = clamp(Math.floor(90 - lat), 0, 179);
        const n = j * 360 + i;
        return (bin.charCodeAt(n >> 3) >> (n & 7)) & 1;
      };
      const step = 1.6;
      for (let lat = -80; lat <= 82; lat += step) {
        const ls = step / Math.max(0.18, Math.cos(rad(lat)));
        for (let lon = -180; lon < 180; lon += ls) {
          if (land(lon, lat)) pts.push([rad(lat), rad(lon)]);
        }
      }
    }

    let W = 0, H = 0, dpr = 1;
    function resize() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize(); addEventListener('resize', resize);

    function progress() {
      const r = section.getBoundingClientRect();
      const vh = innerHeight;
      if (r.height > vh * 1.5) return clamp(-r.top / (r.height - vh), 0, 1); // desktop: sticky
      return clamp((vh * 0.85 - r.top) / (vh * 0.8), 0, 1); // mobile
    }

    function project(lat, lon, lat0, lon0) {
      const dl = lon - lon0;
      const x = Math.cos(lat) * Math.sin(dl);
      const y = Math.sin(lat);
      const z = Math.cos(lat) * Math.cos(dl);
      const y2 = y * Math.cos(lat0) - z * Math.sin(lat0);
      const z2 = y * Math.sin(lat0) + z * Math.cos(lat0);
      return [x, y2, z2];
    }

    /* ─── Visitante: localização aproximada (Vercel, pelo IP) ─── */
    const EARTH = 6371;
    const toVec = (lat, lon) => [Math.cos(rad(lat)) * Math.cos(rad(lon)), Math.cos(rad(lat)) * Math.sin(rad(lon)), Math.sin(rad(lat))];
    const S_VEC = toVec(SLZ.lat, SLZ.lon);
    let visitor = null;
    let shown = -1;

    const fmtCoord = (v, pos, neg) => `${Math.abs(v).toFixed(2)}°${v >= 0 ? pos : neg}`;
    const kmFmt = new Intl.NumberFormat('pt-BR');

    function setVisitor(g) {
      const vec = toVec(g.lat, g.lon);
      const dot = clamp(vec[0] * S_VEC[0] + vec[1] * S_VEC[1] + vec[2] * S_VEC[2], -1, 1);
      const omega = Math.acos(dot);
      const km = Math.round(omega * EARTH);
      const city = (g.city || '').trim();
      const place = city
        ? (g.country && g.country !== 'BR' ? `${city}, ${g.country}` : g.region ? `${city}, ${g.region}` : city)
        : (g.country || 'Sua região');
      const near = km < 40;
      visitor = { ...g, vec, omega, km, near, label: (city || 'Você').toUpperCase().slice(0, 18) };

      $('#origin-kicker').textContent = '[ Distância ] · Você → São Luís';
      $('#origin-sub').textContent = near ? 'você está aqui pertinho' : 'entre você e mim';
      const from = $('#origin-from');
      from.replaceChildren();
      const sp = document.createElement('span'); sp.textContent = 'Você';
      const st = document.createElement('strong'); st.textContent = place;
      const em = document.createElement('em'); em.textContent = `${fmtCoord(g.lat, 'N', 'S')} · ${fmtCoord(g.lon, 'E', 'W')}`;
      from.append(sp, st, em);
      $('#origin-copy').textContent = near
        ? 'Você também está na Ilha de São Luís. Se tiver uma vaga ou um projeto em mente, dá para conversar pessoalmente.'
        : `Você está em ${place}, a ${kmFmt.format(km)} km da Ilha de São Luís, onde eu moro. Trabalho presencialmente ou de forma remota, então a distância não atrapalha.`;
      $('#origin-note').hidden = false;
      canvas.setAttribute('aria-label', `Globo mostrando a distância de ${kmFmt.format(km)} km entre ${place} e São Luís, no Maranhão`);
      shown = -1;
    }

    // ?geo=lat,lon,Cidade permite testar localmente
    const test = new URLSearchParams(location.search).get('geo');
    if (test) {
      const [la, lo, ...c] = test.split(',');
      if (Number.isFinite(+la) && Number.isFinite(+lo)) setVisitor({ lat: +la, lon: +lo, city: c.join(','), country: 'BR' });
    } else if (location.protocol === 'https:') {
      const ctrl = new AbortController();
      setTimeout(() => ctrl.abort(), 4000);
      fetch('/api/geo', { signal: ctrl.signal, cache: 'no-store' })
        .then(r => (r.status === 200 ? r.json() : null))
        .then(g => { if (g && Number.isFinite(g.lat) && Number.isFinite(g.lon)) setVisitor(g); })
        .catch(() => {});
    }

    // ponto na geodésica entre visitante e São Luís (f de 0 a 1): [lat, lon] em radianos
    function along(f) {
      const { vec: A, omega: w } = visitor;
      if (w < 1e-6) return [rad(SLZ.lat), rad(SLZ.lon)];
      const a = Math.sin((1 - f) * w) / Math.sin(w), b = Math.sin(f * w) / Math.sin(w);
      const x = a * A[0] + b * S_VEC[0], y = a * A[1] + b * S_VEC[1], z = a * A[2] + b * S_VEC[2];
      return [Math.asin(clamp(z, -1, 1)), Math.atan2(y, x)];
    }

    function pin(px, py, label, alpha, now, left) {
      ctx.strokeStyle = INK; ctx.lineWidth = 1;
      const pulse = reduced ? 0 : (now / 1400) % 1;
      ctx.globalAlpha = alpha * (1 - pulse);
      ctx.beginPath(); ctx.arc(px, py, 6 + pulse * 16, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = BG;
      ctx.fillRect(px - 5, py - 5, 10, 10); ctx.strokeRect(px - 5, py - 5, 10, 10);
      ctx.fillStyle = INK; ctx.fillRect(px - 2, py - 2, 4, 4);
      ctx.font = '500 10px "Geist Mono", monospace';
      const tw = ctx.measureText(label).width;
      const bx = left ? px - 14 - (tw + 14) : px + 14;
      ctx.fillStyle = BG; ctx.fillRect(bx, py - 9, tw + 14, 18);
      ctx.strokeRect(bx, py - 9, tw + 14, 18);
      ctx.fillStyle = INK; ctx.fillText(label, bx + 7, py + 3.5);
    }

    function draw(now) {
      const p = reduced ? 1 : progress();
      const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; // easeInOutCubic
      const V = visitor;
      let lat0, lon0, zoom = 1;
      if (V) {
        // o globo acompanha o arco; se os dois pontos cabem na mesma face, termina no meio do caminho
        [lat0, lon0] = along(e * (V.omega < 1.7 ? 0.5 : 1));
        // aproxima quando a distância é curta, para o arco não ficar minúsculo
        zoom = 1 + e * clamp((1.1 - V.omega) / 1.1, 0, 1) * 1.6;
      } else {
        const drift = reduced ? 0 : Math.sin(now / 4000) * 0.03 * (1 - e);
        lon0 = rad(lerp(25, SLZ.lon, e)) + drift;
        lat0 = rad(lerp(28, SLZ.lat + 8, e));
      }
      const base = Math.min(W, H) * 0.44, R = base * zoom, cx = W / 2, cy = H / 2;
      const clipR = Math.min(W, H) * 0.5;

      ctx.clearRect(0, 0, W, H);
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, clipR, 0, Math.PI * 2); ctx.clip();

      // halo e contorno; com zoom, o contorno vira a borda da "lente" em vez de cortar o mapa
      const edge = Math.min(R, clipR - 1);
      const g = ctx.createRadialGradient(cx, cy, edge * 0.6, cx, cy, edge * 1.25);
      g.addColorStop(0, 'rgba(242,242,238,0.05)'); g.addColorStop(1, 'rgba(242,242,238,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, edge * 1.25, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(242,242,238,0.14)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, edge, 0, Math.PI * 2); ctx.stroke();

      // terra
      ctx.fillStyle = INK;
      const s0 = Math.max(1.1, base / 210) * Math.sqrt(zoom);
      for (let i = 0; i < pts.length; i++) {
        const [x, y, z] = project(pts[i][0], pts[i][1], lat0, lon0);
        if (z <= 0.02) continue;
        const sx = cx + x * R, sy = cy - y * R;
        if (Math.abs(sx - cx) > clipR || Math.abs(sy - cy) > clipR) continue;
        ctx.globalAlpha = 0.18 + 0.82 * z;
        const s = s0 * (0.55 + 0.75 * z);
        ctx.fillRect(sx - s / 2, sy - s / 2, s, s);
      }

      if (V) {
        // arco elevado do visitante até São Luís, crescendo com a rolagem
        const head = clamp(p / 0.85, 0, 1);
        const lift = 0.14 * Math.min(1, V.omega * 1.5);
        const N = 90;
        ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.setLineDash([3, 3]);
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        let pen = false, hx = NaN, hy = 0;
        for (let k = 0; k <= N; k++) {
          const f = (k / N) * head;
          const [la, lo] = along(f);
          const h = 1 + lift * Math.sin(Math.PI * f);
          let [x, y, z] = project(la, lo, lat0, lon0);
          x *= h; y *= h; z *= h;
          const visible = z > 0 || x * x + y * y > 1;
          const sx = cx + x * R, sy = cy - y * R;
          if (visible) { pen ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); pen = true; } else pen = false;
          if (k === N && visible) { hx = sx; hy = sy; }
        }
        ctx.stroke(); ctx.setLineDash([]);
        if (head > 0 && head < 1 && Number.isFinite(hx)) { ctx.globalAlpha = 1; ctx.fillStyle = INK; ctx.fillRect(hx - 3, hy - 3, 6, 6); }

        // marcadores: visitante (rótulo à esquerda) e São Luís (à direita)
        const [vx, vy, vz] = project(rad(V.lat), rad(V.lon), lat0, lon0);
        if (vz > 0 && !V.near) pin(cx + vx * R, cy - vy * R, `VOCÊ · ${V.label}`, 1, now, true);
        const [sx, sy, sz] = project(rad(SLZ.lat), rad(SLZ.lon), lat0, lon0);
        const sA = V.near ? 1 : clamp((p - 0.55) / 0.3, 0, 1);
        if (sz > 0 && sA > 0) pin(cx + sx * R, cy - sy * R, V.near ? 'VOCÊ E EU · SLZ' : 'EU · SÃO LUÍS', sA, now, false);
      } else {
        // Equador
        const eqA = clamp((p - 0.35) / 0.3, 0, 1);
        if (eqA > 0) {
          for (let d = -180; d < 180; d += 2.5) {
            const [x, y, z] = project(0, rad(d), lat0, lon0);
            if (z <= 0) continue;
            ctx.globalAlpha = eqA * (0.25 + 0.6 * z);
            ctx.fillRect(cx + x * R - 1.5, cy - y * R - 0.5, 3, 1);
          }
        }
        // São Luís
        const pinA = clamp((p - 0.6) / 0.25, 0, 1);
        const [sx, sy, sz] = project(rad(SLZ.lat), rad(SLZ.lon), lat0, lon0);
        if (sz > 0 && pinA > 0) {
          const px = cx + sx * R, py = cy - sy * R;
          const [ex, ey] = project(0, rad(SLZ.lon), lat0, lon0);
          ctx.globalAlpha = pinA; ctx.strokeStyle = INK; ctx.setLineDash([2, 3]);
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(cx + ex * R, cy - ey * R); ctx.stroke();
          ctx.setLineDash([]);
          pin(px, py, 'SLZ · 2.53°S', pinA, now, false);
        }
      }
      ctx.restore();
      ctx.globalAlpha = 1;

      const total = V ? V.km : KM;
      const km = Math.round(total * clamp(p / 0.85, 0, 1));
      if (km !== shown) { kmEl.textContent = kmFmt.format(km); shown = km; }
    }

    let raf = 0, running = false;
    const loop = now => { draw(now); raf = requestAnimationFrame(loop); };
    whenVisible(section, () => {
      if (reduced) { requestAnimationFrame(draw); return; }
      if (!running) { running = true; raf = requestAnimationFrame(loop); }
    }, () => { cancelAnimationFrame(raf); running = false; }, '0px');
  })();

  /* ═══ Ilustrações generativas (canvas 2D) ═══ */
  const noise = (x, t) => Math.sin(x * 1.3 + t) * 0.5 + Math.sin(x * 2.7 - t * 1.4) * 0.3 + Math.sin(x * 5.1 + t * 0.6) * 0.2;

  const ARTS = {
    // #01 · IA: raios a partir de um núcleo
    burst(ctx, W, H, t) {
      const cx = W / 2, cy = H / 2, n = 260, R = Math.min(W, H) * 0.58;
      ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.sin(i * 12.9898) * 0.02;
        const k = 0.5 + 0.5 * noise(i * 0.37, t * 0.9);
        const r0 = 22 + 10 * Math.abs(Math.sin(i * 7.1));
        const r1 = r0 + R * (0.25 + 0.75 * k) * (0.6 + 0.4 * Math.abs(Math.sin(i * 3.3)));
        ctx.globalAlpha = 0.25 + 0.6 * k;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
        ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = BG; ctx.beginPath(); ctx.arc(cx, cy, 20, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2); ctx.stroke();
      label(ctx, 'LLM · LOCAL', 14, H - 14);
      label(ctx, 'OLLAMA', W - 14, 22, 'right');
    },

    // #02 · Dados: linhas de relevo
    ridges(ctx, W, H, t, wide) {
      const lines = wide ? 46 : 30;
      const top = H * (wide ? 0.08 : 0.16), span = H * (wide ? 0.92 : 0.72);
      const steps = wide ? 120 : 90;
      const sigma = wide ? 0.16 : 0.18;
      // a curva (gaussiana) é igual para todas as linhas: calcula uma vez por quadro
      const bumps = new Float32Array(steps + 1);
      for (let s = 0; s <= steps; s++) bumps[s] = Math.exp(-Math.pow((s / steps - 0.5) / sigma, 2));
      ctx.lineWidth = 1;
      ctx.fillStyle = BG;
      ctx.strokeStyle = `rgba(242,242,238,${wide ? 0.35 : 0.8})`;
      const pad = H * 0.02;
      for (let l = 0; l < lines; l++) {
        const y0 = top + (l / (lines - 1)) * span;
        const curve = new Path2D();
        for (let s = 0; s <= steps; s++) {
          const u = s / steps, x = u * W, bump = bumps[s];
          // longe do pico a linha é reta: pula o cálculo de ruído
          const y = bump < 0.01 ? y0 : y0
            - Math.max(0, (wide ? 0.18 : 0.26) * H * bump * (0.5 + 0.5 * noise(u * 9 + l * 0.7, t * 0.6 + l * 0.15)))
            - 0.012 * H * noise(u * 31 + l, t) * bump;
          s ? curve.lineTo(x, y) : curve.moveTo(x, y);
        }
        // preenche só até a própria linha de base (antes ia até o fim do canvas):
        // basta para esconder as linhas de trás e pinta uma fração da área
        const area = new Path2D(curve);
        area.lineTo(W, y0 + pad); area.lineTo(0, y0 + pad); area.closePath();
        ctx.fill(area);
        ctx.stroke(curve);
      }
      if (!wide) { label(ctx, 'DADOS ABERTOS', 14, 22); label(ctx, W < 480 ? '~180 MIL' : '~180 MIL REGISTROS', W - 14, 22, 'right'); }
    },

    // #03 · Web: camadas isométricas
    stack(ctx, W, H, t) {
      const narrow = W < 480; // no celular: rótulos curtos e camadas mais à esquerda
      const names = narrow ? ['REACT', 'FASTAPI', 'POSTGRESQL'] : ['REACT · INTERFACE', 'FASTAPI · FLASK', 'POSTGRESQL · MYSQL'];
      const cx = W * (narrow ? 0.36 : 0.44), s = Math.min(W, H) * 0.2, n = 11;
      const iso = (x, y) => [cx + (x - y) * s * 0.9, (x + y) * s * 0.45];
      const corners = [];
      for (let k = 0; k < 3; k++) {
        const base = H * 0.18 + k * H * 0.22 + Math.sin(t * 1.1 + k * 1.3) * 6;
        // pontos do plano
        ctx.fillStyle = INK;
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          const [x, y] = iso(i / (n - 1) * 2 - 1, j / (n - 1) * 2 - 1);
          const wave = 0.5 + 0.5 * Math.sin(i * 0.8 + j * 0.6 - t * 2 + k);
          ctx.globalAlpha = 0.2 + 0.7 * wave;
          ctx.fillRect(x - 1, base + y - 1, 2, 2);
        }
        ctx.globalAlpha = 0.6; ctx.strokeStyle = INK; ctx.lineWidth = 1;
        ctx.beginPath();
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], q) => {
          const [x, y] = iso(a * 1.08, b * 1.08);
          q ? ctx.lineTo(x, base + y) : ctx.moveTo(x, base + y);
        });
        ctx.closePath(); ctx.stroke();
        const [rx, ry] = iso(1.08, -1.08);
        corners.push([rx, base + ry]);
        ctx.globalAlpha = 1;
        label(ctx, names[k], rx + 18, base + ry + 4);
      }
      ctx.setLineDash([2, 4]); ctx.globalAlpha = 0.4; ctx.strokeStyle = INK;
      ctx.beginPath(); ctx.moveTo(...corners[0]); ctx.lineTo(...corners[2]); ctx.stroke();
      ctx.setLineDash([]); ctx.globalAlpha = 1;
      label(ctx, 'DOCKER COMPOSE', 14, H - 14);
    },

    // #04 · Segurança: matriz de hashes
    hash(ctx, W, H, t, _w, state) {
      const cw = 9, ch = 16;
      const cols = Math.floor((W - 20) / cw), rows = Math.floor((H - 20) / ch);
      if (!state.grid || state.cols !== cols || state.rows !== rows) {
        state.cols = cols; state.rows = rows;
        state.grid = Array.from({ length: cols * rows }, () => Math.floor(Math.random() * 16));
      }
      const r = Math.random;
      for (let k = 0; k < 18; k++) state.grid[Math.floor(r() * state.grid.length)] = Math.floor(r() * 16);
      ctx.font = '500 11px "Geist Mono", monospace';
      const scan = ((t * 0.25) % 1) * rows;
      const bx = W / 2 - 92, by = H / 2 - 30, bw = 184, bh = 60;
      for (let j = 0; j < rows; j++) {
        const dist = Math.abs(j - scan);
        for (let i = 0; i < cols; i++) {
          const x = 10 + i * cw, y = 10 + (j + 1) * ch - 4;
          if (x > bx - 8 && x < bx + bw + 4 && y > by - 4 && y < by + bh + 14) continue;
          ctx.globalAlpha = dist < 1 ? 0.95 : 0.12 + 0.18 * Math.max(0, 1 - dist / 4);
          ctx.fillStyle = INK;
          ctx.fillText(state.grid[j * cols + i].toString(16), x, y);
        }
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(bx + 0.5, by + 0.5, bw, bh);
      ctx.fillStyle = INK; ctx.fillRect(bx + 14, by + 22, 14, 12);
      ctx.beginPath(); ctx.lineWidth = 2; ctx.arc(bx + 21, by + 22, 5, Math.PI, 0); ctx.stroke(); ctx.lineWidth = 1;
      label(ctx, 'SENHA COM HASH', bx + 40, by + 26);
      label(ctx, 'CSRF · SESSÃO OK', bx + 40, by + 40, 'left', true);
    },
  };

  function label(ctx, txt, x, y, align = 'left', dim = false) {
    ctx.save();
    ctx.font = '500 10px "Geist Mono", monospace';
    ctx.textAlign = align;
    ctx.fillStyle = dim ? '#8a8a86' : INK;
    ctx.globalAlpha = 1;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '1.4px';
    ctx.fillText(txt, x, y);
    ctx.restore();
  }

  $$('canvas[data-art]').forEach(canvas => {
    const kind = canvas.dataset.art;
    const wide = kind === 'ridges-wide';
    const fn = ARTS[wide ? 'ridges' : kind];
    const ctx = canvas.getContext('2d');
    const state = {};
    let W = 0, H = 0;
    function resize() {
      // o canvas do rodapé ocupa a largura toda: resolução menor basta para linhas finas e esmaecidas
      const dpr = Math.min(devicePixelRatio || 1, wide ? 1.25 : 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function paint(now) {
      ctx.clearRect(0, 0, W, H);
      if (!wide) { ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H); }
      fn(ctx, W, H, reduced ? 2 : now / 1000, wide, state);
    }
    resize();
    addEventListener('resize', () => { resize(); if (reduced) paint(0); });
    let raf = 0, running = false, last = 0;
    const fps = kind === 'hash' ? 14 : wide ? 30 : 40;
    const loop = now => {
      raf = requestAnimationFrame(loop);
      if (now - last < 1000 / fps) return;
      last = now; paint(now);
    };
    whenVisible(canvas, () => {
      if (reduced) { paint(0); return; }
      if (!running) { running = true; raf = requestAnimationFrame(loop); }
    }, () => { cancelAnimationFrame(raf); running = false; });
  });

  /* ═══ Visuais SVG dos projetos ═══ */
  const box = (x, y, w, h, txt, on = false, sub = '') => `
    <rect class="v-box ${on ? 'v-box--on' : ''}" x="${x}" y="${y}" width="${w}" height="${h}"/>
    <text class="v-txt ${on ? 'v-txt--inv' : ''}" x="${x + w / 2}" y="${y + (sub ? h / 2 - 1 : h / 2 + 3)}" text-anchor="middle">${txt}</text>
    ${sub ? `<text class="v-txt v-txt--dim" x="${x + w / 2}" y="${y + h / 2 + 11}" text-anchor="middle" style="font-size:7px">${sub}</text>` : ''}`;
  const gridBg = (step = 24) => {
    let s = '';
    for (let x = step; x < 480; x += step) s += `<line class="v-grid" x1="${x}" y1="0" x2="${x}" y2="300"/>`;
    for (let y = step; y < 300; y += step) s += `<line class="v-grid" x1="0" y1="${y}" x2="480" y2="${y}"/>`;
    return s;
  };

  const VISUALS = {
    fiscal() {
      const cx = 240, cy = 150, r = 92, R = rng(7);
      let s = gridBg();
      const nodes = [[64, 54, 'DADOS ABERTOS'], [416, 54, 'FLASK API'], [64, 246, 'MYSQL'], [416, 246, 'ALERTAS']];
      nodes.forEach(([x, y]) => (s += `<line class="v-dash" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}"/>`));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.78;
        const flag = R() > 0.55;
        s += `<line class="v-line" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" style="opacity:.5"/>`;
        s += box(x - 15, y - 9, 30, 18, 'R' + (i + 1), flag);
      }
      nodes.forEach(([x, y, t]) => (s += box(x - 52, y - 12, 104, 24, t)));
      s += `<circle cx="${cx}" cy="${cy}" r="34" class="v-fill"/>`;
      s += `<text class="v-txt v-txt--inv" x="${cx}" y="${cy - 2}" text-anchor="middle">LLM</text>`;
      s += `<text class="v-txt v-txt--inv" x="${cx}" y="${cy + 10}" text-anchor="middle" style="font-size:7px">OLLAMA</text>`;
      return s;
    },
    radar() {
      const R = rng(21);
      let s = gridBg(30);
      s += `<text class="v-big" x="28" y="92">180K</text>`;
      s += `<text class="v-txt v-txt--dim" x="30" y="112">REGISTROS · COTA PARLAMENTAR</text>`;
      const n = 34, x0 = 28, w = 424 / n, base = 270;
      let hiX = 0, hiH = 0;
      for (let i = 0; i < n; i++) {
        const h = 30 + R() * 110 + Math.sin(i * 0.5) * 18;
        const x = x0 + i * w;
        const hi = i === 23;
        for (let y = base; y > base - h; y -= 5) s += `<rect class="${hi ? 'v-fill' : 'v-fill--dim'}" x="${x + 1}" y="${y - 3}" width="${w - 4}" height="3"/>`;
        if (hi) { hiX = x; hiH = h; }
      }
      s += `<line class="v-dash" x1="28" y1="${base - 80}" x2="452" y2="${base - 80}"/>`;
      s += `<text class="v-txt v-txt--dim" x="452" y="${base - 86}" text-anchor="end">MÉDIA</text>`;
      s += `<line class="v-line" x1="${hiX + w / 2}" y1="${base - hiH - 6}" x2="${hiX + w / 2}" y2="${base - hiH - 30}"/>`;
      s += box(hiX - 34, base - hiH - 52, 76, 22, 'ACIMA', true);
      ['REACT', 'FASTAPI', 'POSTGRES'].forEach((t, i) => (s += box(352, 26 + i * 26, 100, 20, t, i === 1)));
      return s;
    },
    cyber() {
      let s = gridBg();
      s += `<rect class="v-box" x="30" y="28" width="270" height="244"/>`;
      s += `<line class="v-line" x1="30" y1="50" x2="300" y2="50"/>`;
      [42, 54, 66].forEach(x => (s += `<rect class="v-fill--dim" x="${x}" y="35" width="7" height="7"/>`));
      s += `<text class="v-txt v-txt--dim" x="288" y="43" text-anchor="end">CIBERSEC · TERMINAL</text>`;
      const lines = [['$ login --usuario aluno', 0], ['> token csrf validado', 1], ['> sessão iniciada', 1], ['$ desafio --nivel 4', 0], ['> flag encontrada', 1], ['> +150 XP', 1]];
      lines.forEach(([t, dim], i) => (s += `<text class="v-txt ${dim ? 'v-txt--dim' : ''}" x="46" y="${80 + i * 22}" style="text-transform:none">${t}</text>`));
      s += `<text class="v-txt" x="46" y="${80 + 6 * 22}">NÍVEL 04</text>`;
      for (let i = 0; i < 10; i++) s += `<rect class="${i < 6 ? 'v-fill' : 'v-fill--dim'}" x="${120 + i * 16}" y="${80 + 6 * 22 - 9}" width="12" height="10"/>`;
      // escudo
      s += `<path class="v-line" d="M390 64 L446 84 L446 150 Q446 206 390 236 Q334 206 334 150 L334 84 Z" style="stroke:#f2f2ee;stroke-width:1.5"/>`;
      s += `<path class="v-line" d="M390 84 L428 98 L428 150 Q428 192 390 214 Q352 192 352 150 L352 98 Z"/>`;
      s += `<path d="M370 150 L385 166 L412 134" fill="none" stroke="#f2f2ee" stroke-width="3"/>`;
      s += `<text class="v-txt v-txt--dim" x="390" y="262" text-anchor="middle">MVC · PHP 8</text>`;
      return s;
    },
    news() {
      const R = rng(5);
      let s = gridBg();
      let y = 44;
      for (let row = 0; row < 8; row++) {
        let x = 30;
        while (x < 260) {
          const w = 14 + R() * 38;
          if (x + w > 270) break;
          const hot = R() > 0.86;
          s += `<rect class="${hot ? 'v-fill' : 'v-fill--dim'}" x="${x}" y="${y}" width="${w}" height="10"/>`;
          x += w + 6;
        }
        y += 26;
      }
      s += `<text class="v-txt v-txt--dim" x="30" y="268">TOKENS · NOTÍCIA EM PT-BR</text>`;
      s += `<line class="v-dash" x1="286" y1="30" x2="286" y2="270"/>`;
      s += `<text class="v-txt" x="310" y="58">XLM-ROBERTA</text>`;
      s += `<text class="v-txt v-txt--dim" x="310" y="74">CLASSIFICAÇÃO</text>`;
      [['FALSA', 0.87, true], ['VERDADEIRA', 0.13, false]].forEach(([t, v, on], i) => {
        const yy = 110 + i * 56;
        s += `<text class="v-txt" x="310" y="${yy}">${t}</text>`;
        s += `<text class="v-txt v-txt--dim" x="450" y="${yy}" text-anchor="end">${v.toFixed(2)}</text>`;
        s += `<rect class="v-box" x="310" y="${yy + 8}" width="140" height="14"/>`;
        s += `<rect class="${on ? 'v-fill' : 'v-fill--dim'}" x="312" y="${yy + 10}" width="${136 * v}" height="10"/>`;
      });
      s += `<text class="v-txt v-txt--dim" x="310" y="252">EXEMPLO ILUSTRATIVO</text>`;
      return s;
    },
    habits() {
      const R = rng(42);
      let s = '';
      const c = 14, gap = 3, cols = 24, rows = 7, x0 = 30, y0 = 70;
      ['SEG', 'QUA', 'SEX'].forEach((d, i) => (s += `<text class="v-txt v-txt--dim" x="${x0}" y="${y0 + (i * 2 + 1) * (c + gap) + 10}">${d}</text>`));
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const v = Math.min(1, Math.max(0, R() * 0.9 + i / cols * 0.45 - 0.2));
        const x = x0 + 34 + i * (c + gap), y = y0 + j * (c + gap);
        s += `<rect x="${x}" y="${y}" width="${c}" height="${c}" fill="#f2f2ee" fill-opacity="${(0.06 + v * 0.94).toFixed(2)}"/>`;
      }
      s += `<text class="v-txt" x="30" y="44">HÁBITOS · ÚLTIMAS SEMANAS</text>`;
      s += `<line class="v-line" x1="30" y1="214" x2="450" y2="214"/>`;
      ['LER', 'TREINAR', 'ESTUDAR'].forEach((t, i) => {
        s += box(30 + i * 142, 230, 130, 40, t, i === 2, i === 2 ? 'EM DIA' : 'REGISTRADO');
      });
      return s;
    },
    quest() {
      let s = gridBg();
      const pts = [[60, 230], [130, 170], [200, 210], [270, 140], [340, 180], [410, 100]];
      s += `<polyline class="v-dash" points="${pts.map(p => p.join(',')).join(' ')}"/>`;
      pts.forEach(([x, y], i) => {
        const done = i < 3, cur = i === 3;
        s += `<rect class="v-box ${done ? 'v-box--on' : ''}" x="${x - 16}" y="${y - 16}" width="32" height="32" ${cur ? 'style="stroke:#f2f2ee;stroke-width:2"' : ''}/>`;
        s += `<text class="v-txt ${done ? 'v-txt--inv' : ''}" x="${x}" y="${y + 3}" text-anchor="middle">${i + 1}</text>`;
      });
      s += `<text class="v-txt" x="410" y="70" text-anchor="middle">META</text>`;
      s += `<text class="v-txt" x="30" y="44">CONCURSO QUEST · TRILHA DE ESTUDOS</text>`;
      s += `<rect class="v-box" x="30" y="262" width="420" height="10"/>`;
      s += `<rect class="v-fill" x="32" y="264" width="230" height="6"/>`;
      s += `<text class="v-txt v-txt--dim" x="450" y="254" text-anchor="end">XP · NÍVEL 4</text>`;
      return s;
    },
  };
  $$('svg[data-visual]').forEach(svg => {
    const fn = VISUALS[svg.dataset.visual];
    if (fn) svg.innerHTML = fn();
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  });

  /* ═══ Formulário: abre o app de e-mail ═══ */
  const form = $('#contact-form');
  const count = $('#char-count');
  const status = $('#form-status');
  form.mensagem.addEventListener('input', () => (count.textContent = form.mensagem.value.length));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const nome = form.nome.value.trim();
    const email = form.email.value.trim();
    const msg = form.mensagem.value.trim();
    if (!nome) { status.textContent = 'Preencha seu nome'; form.nome.focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { status.textContent = 'Use um e-mail válido, como nome@dominio.com'; form.email.focus(); return; }
    if (!msg) { status.textContent = 'Escreva uma mensagem'; form.mensagem.focus(); return; }
    const subject = `Contato pelo portfólio: ${nome}`;
    const body = `${msg}\n\n${nome}\n${email}`;
    location.href = `mailto:cavalcantehugo627@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    status.textContent = 'Mensagem pronta no seu app de e-mail';
  });

  /* ═══ Carregamento + abertura ═══ */
  const loader = $('#loader');
  const countEl = $('#loader-count');
  const barEl = $('#loader-bar');

  function intro() {
    document.body.classList.remove('is-loading');
    setupScroll();
    if (!hasGsap || reduced) {
      loader.remove();
      heroState.intro = 1;
      return;
    }
    const tl = gsap.timeline();
    tl.to(loader, { yPercent: -100, duration: 0.9, ease: 'expo.inOut', onComplete: () => loader.remove() })
      .from('.hero__title .line > span', { yPercent: 110, duration: 1.2, ease: 'expo.out', stagger: 0.08 }, '-=0.35')
      .from('.hero__word', { yPercent: 100, duration: 1.3, ease: 'expo.out' }, '<0.1')
      .from('.hero__vert', { opacity: 0, duration: 0.8 }, '<0.4')
      .from(['.hero__notice', '.hero__meta', '.hero__status', '.hero__card', '.hero__foot'], { opacity: 0, y: 10, duration: 0.8, stagger: 0.06, ease: 'power2.out' }, '<')
      .to(heroState, { intro: 1, duration: 2.2, ease: 'expo.out' }, '<-0.6');
    ScrollTrigger.refresh();
  }

  if (reduced) { intro(); return; }

  // Contador 000 → 100 enquanto as fontes carregam
  const t0 = performance.now();
  const MIN = 1300;
  let fontsReady = false;
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => (fontsReady = true));
  setTimeout(() => (fontsReady = true), 4000);
  $('.hero__mark').style.overflow = 'hidden';
  (function count() {
    const k = clamp((performance.now() - t0) / MIN, 0, fontsReady ? 1 : 0.9);
    const e = 1 - Math.pow(1 - k, 3);
    countEl.textContent = String(Math.round(e * 100)).padStart(3, '0');
    barEl.style.transform = `scaleX(${e})`;
    if (k < 1) requestAnimationFrame(count);
    else setTimeout(intro, 180);
  })();
})();
