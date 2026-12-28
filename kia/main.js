/* AutoCarSur · versión «Kia». La lógica de catálogo, cotización y agenda usa la misma API que las versiones anteriores. */
(function () {
  'use strict';
  var CFG = window.ACS_CONFIG || {}, DEMO = !CFG.API_URL;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function safe(fn, n) { try { fn(); } catch (e) { console.error('[AutoCarSur] ' + n, e); } }
  var clp = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }), miles = new Intl.NumberFormat('es-CL', { useGrouping: 'always' });
  function plata(n) { return clp.format(Math.round(n || 0)); }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function aviso(t) { var a = $('#aviso'); a.textContent = t; a.classList.add('ver'); clearTimeout(aviso.t); aviso.t = setTimeout(function () { a.classList.remove('ver'); }, 2200); }
  function ir(sel) { $(sel).scrollIntoView({ behavior: quieto ? 'auto' : 'smooth' }); }
  var PASO = 12;
  var E = { productos: [], top: {}, linea: '', grupo: '', texto: '', stock: true, mostrar: PASO, cot: {} };

  function apiGet(accion, p) { return fetch(CFG.API_URL + '?' + new URLSearchParams(Object.assign({ accion: accion }, p || {}))).then(function (r) { return r.json(); }).then(function (j) { if (!j.ok) throw new Error(j.error || 'Error'); return j; }); }
  function apiPost(c) { return fetch(CFG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(c) }).then(function (r) { return r.json(); }).then(function (j) { if (!j.ok) throw new Error(j.error || 'Error'); return j; }); }

  /* ───────── portada: video de lluvia ───────── */
  var ahorro = !!(navigator.connection && navigator.connection.saveData), sinMov = quieto || ahorro;
  function initPortada() {
    var v = $('#video'); if (sinMov) return;
    v.muted = true; v.src = 'assets/kia/lluvia.mp4?v=3';
    new IntersectionObserver(function (es) { if (es[es.length - 1].isIntersecting) { var p = v.play(); if (p) p.catch(function () {}); } else v.pause(); }).observe(v);
  }

  /* ───────── secuencias que avanzan al deslizar ───────── */
  function img(src, ok) { var i = new Image(); i.onload = ok; i.src = src; return i; }
  function lista(i) { return i && i.complete && i.naturalWidth; }
  function cuadros(dir, n, pintar) {
    var c = [], pedido = false;
    return {
      cargar: function () { if (pedido) return; pedido = true; for (var i = 0; i < n; i++) c[i] = img(dir + ('00' + (i + 1)).slice(-3) + '.webp?v=3', pintar); },
      en: function (p) { var k = Math.round(p * (n - 1)); for (var v = -4; v <= 6; v++) { var s = c[k + v]; if (lista(s) && s.decode) s.decode().catch(function () {}); } for (var d = 0; d < n; d++) { if (lista(c[k - d])) return c[k - d]; if (lista(c[k + d])) return c[k + d]; } return null; }
    };
  }
  function lienzoDe(c) { var g0 = lienzoBase(c); g0.imageSmoothingEnabled = true; g0.imageSmoothingQuality = 'high'; return g0; }
  function lienzoBase(c) { var d = Math.min(devicePixelRatio || 1, 2), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return c.getContext('2d'); }
  function avance(sec) { var r = sec.getBoundingClientRect(), t = r.height - innerHeight; return Math.max(0, Math.min(1, t > 0 ? -r.top / t : 0)); }
  function suave(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function mezcla(a, b, t) { return a + (b - a) * t; }
  function alDeslizar(sec, fn, cargar) {
    var actual = -1, meta = 0, corre = false, antes = 0, forzar = true;
    function cuadro(ts) {
      var dt = antes ? Math.min(.05, (ts - antes) / 1000) : .016; antes = ts; meta = avance(sec);
      var r = sec.getBoundingClientRect(), lejos = r.bottom < -200 || r.top > innerHeight + 200;
      if (actual < 0 || lejos || sinMov) actual = meta; else actual += (meta - actual) * (1 - Math.exp(-dt * 8));
      var quieta = Math.abs(meta - actual) < .0004; if (quieta) actual = meta;
      if (!lejos || forzar) fn(actual); forzar = false;
      if (quieta) { corre = false; antes = 0; } else requestAnimationFrame(cuadro);
    }
    function pedir() { forzar = true; if (!corre) { corre = true; requestAnimationFrame(cuadro); } }
    addEventListener('scroll', function () { if (!corre) { corre = true; requestAnimationFrame(cuadro); } }, { passive: true }); addEventListener('resize', pedir);
    new IntersectionObserver(function (es, io) { if (es[0].isIntersecting) { io.disconnect(); cargar(); pedir(); } }, { rootMargin: '150% 0px' }).observe(sec);
    return pedir;
  }

  // funde los bordes de la imagen con el negro de la página
  function fundir(g, x, y, w, h) {
    var m = Math.min(w, h) * .2;
    [[x, y, x + m, y, x - 2, y - 2, m + 2, h + 4], [x + w, y, x + w - m, y, x + w - m, y - 2, m + 2, h + 4], [x, y, x, y + m, x - 2, y - 2, w + 4, m + 2], [x, y + h, x, y + h - m, x - 2, y + h - m, w + 4, m + 2]].forEach(function (a) {
      var l = g.createLinearGradient(a[0], a[1], a[2], a[3]); l.addColorStop(0, '#000'); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(a[4], a[5], a[6], a[7]);
    });
  }

  /* anatomía: 5 acercamientos sobre la imagen desarmada y luego el video del armado.
     Coordenadas en la imagen 2200x1238: centro x, centro y, ancho visible */
  var FOCOS = [[760, 820, 1300], [1120, 880, 1150], [1260, 800, 1200], [1240, 730, 1350], [1450, 860, 1450]];
  var TOMA = [1110, 655, 1560], PARTE = .66;
  function initAnatomia() {
    var sec = $('#anatomia'), cv = $('#ana-lienzo'), etapas = $$('.etapa'), movil = matchMedia('(max-width:860px)').matches, pintar = function () {};
    var foto = img('', null), video = cuadros('assets/kia/' + (movil ? 'am' : 'a') + '/', 156, function () { pintar(); }), activa = -1;
    function dibujar(p) {
      var g = lienzoDe(cv), W = cv.width, H = cv.height, n = FOCOS.length, i, t;
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      // zona libre para la imagen: a la derecha del texto en escritorio, arriba en celular
      var zx = movil ? 0 : W * .36, zy = movil ? H * .15 : H * .06, zw = movil ? W : W * .64, zh = movil ? H * .41 : H * .9;
      var armando = suave((p - PARTE) / .28), etapa = p >= PARTE ? (p > PARTE + .2 ? 5 : -1) : Math.min(n - 1, Math.floor(p / PARTE * n));
      if (p < PARTE || sinMov) {
        var u = p / PARTE * n; i = Math.min(n - 1, Math.floor(u)); t = suave((u - i) / .35);
        var de = i ? FOCOS[i - 1] : TOMA, a = FOCOS[i], sale = suave((p - PARTE + .04) / .04);
        var x = mezcla(mezcla(de[0], a[0], t), TOMA[0], sale), y = mezcla(mezcla(de[1], a[1], t), TOMA[1], sale), an = mezcla(mezcla(de[2], a[2], t), TOMA[2], sale);
        if (p >= PARTE) { x = TOMA[0]; y = TOMA[1]; an = TOMA[2]; }
        if (movil) an *= .85;
        var f = sinMov && p >= PARTE ? fin : foto;
        if (lista(f)) { var k = f.naturalWidth / 2200, e = Math.min(zw / an, zh / (an * .66)); if (f === fin) { e = Math.min(zw / 1700, zh / 960); x = 1400; y = 800; } var dx = zx + zw / 2 - x * e, dy = zy + zh / 2 - y * e, dw = f.naturalWidth / k * e, dh = f.naturalHeight / k * e; g.drawImage(f, dx, dy, dw, dh); fundir(g, dx, dy, dw, dh);
          // foco sobre la pieza de la etapa
          if (p < PARTE && !sinMov) { var luz = t * (1 - sale), cxz = zx + zw / 2, cyz = zy + zh / 2, R2 = Math.min(zw, zh * 1.4), sombra = g.createRadialGradient(cxz, cyz, R2 * .18, cxz, cyz, R2 * .62); sombra.addColorStop(0, 'rgba(0,0,0,0)'); sombra.addColorStop(1, 'rgba(0,0,0,' + .78 * luz + ')'); g.fillStyle = sombra; g.fillRect(0, 0, W, H); } }
      } else {
        var q = video.en(armando);
        if (q) {
          // del encuadre de la foto al cuadro completo
          var bx = movil ? 390 : 0, by = 0, bw = movil ? 780 * 2200 / 1135 : 2200, vw = q.naturalWidth, vh = q.naturalHeight;
          var iw = movil ? 880 * 2200 / 1280 : 2200, ih = iw * vh / vw, ox = movil ? 230 * 2200 / 1280 : 0, m = suave((p - PARTE) / .08);
          var an2 = mezcla(movil ? TOMA[2] * .85 : TOMA[2], movil ? 1400 : 1800, m), e2 = Math.min(zw / an2, zh / (an2 * .66)), cx = mezcla(TOMA[0], movil ? 1150 : 1200, m), cy = mezcla(TOMA[1], 700, m);
          var qx = zx + zw / 2 + (ox - cx) * e2, qy = zy + zh / 2 - cy * e2; g.drawImage(q, qx, qy, iw * e2, ih * e2); fundir(g, qx, qy, iw * e2, ih * e2);
        }
      }
      $('#ana-barra').style.transform = 'scaleX(' + p + ')';
      if (etapa !== activa) { activa = etapa; etapas.forEach(function (el, k2) { var on = k2 === etapa; el.classList.toggle('on', on); el.inert = !on; }); }
    }
    var fin = img('', null), ult = 0, pedir;
    pintar = function () { dibujar(ult); };
    pedir = alDeslizar(sec, function (p) { ult = p; dibujar(p); }, function () {
      foto.onload = pintar; foto.src = 'assets/kia/despiece.webp?v=3';
      if (sinMov) { fin.onload = pintar; fin.src = 'assets/kia/armado.webp?v=3'; } else video.cargar();
    });
    window.ACS_ANA = pintar;
  }
  var GRUPOS = { Motor: ['Filtros de aceite', 'Bujías'], Frenos: ['Pastillas', 'Líquidos'], 'Suspensión': ['Amortiguadores', 'Bandejas'], Escape: ['Silenciadores'], Ruedas: ['Neumáticos'] };
  function pintarEtapas() {
    $$('.etapa__prod').forEach(function (el) {
      var l = []; GRUPOS[el.getAttribute('data-grupos')].forEach(function (g) {
        var x = E.productos.filter(function (p) { return p.stock > 0 && p.linea === 'automotriz' && p.subgrupo === g; });
        x.sort(function (a, b) { return /kia rio/.test(norm(b.nombre)) - /kia rio/.test(norm(a.nombre)); }); if (x[0]) l.push(x[0]);
      });
      el.innerHTML = l.map(function (p) { return '<div class="fila"><div><b>' + esc(p.nombre) + '</b><small>' + plata(p.precio) + '</small></div>' + boton(p) + '</div>'; }).join('');
    });
  }

  function initAceite() {
    var sec = $('#aceite'), cv = $('#ace-lienzo'), movil = matchMedia('(max-width:860px)').matches, ult = 0;
    var seq = cuadros('assets/kia/' + (movil ? 'om' : 'o') + '/', 96, function () { dibujar(ult); });
    function dibujar(p) {
      var q = seq.en(sinMov ? 1 : p); if (!q) return; var g = lienzoDe(cv), W = cv.width, H = cv.height, e = Math.max(W / q.naturalWidth, H / q.naturalHeight);
      g.drawImage(q, (W - q.naturalWidth * e) / 2, (H - q.naturalHeight * e) / 2, q.naturalWidth * e, q.naturalHeight * e);
    }
    alDeslizar(sec, function (p) { ult = p; dibujar(p); }, function () { seq.cargar(); });
    $('#ver-aceites').addEventListener('click', function () { buscar('', 'automotriz'); E.grupo = 'Lubricantes'; pintarCatalogo(); });
  }

  function initCabecera() {
    var cab = $('#cab'), wa = $('#wa'), ult = 0;
    function ver() { var y = scrollY; cab.classList.toggle('solida', y > $('#inicio').offsetHeight - 270); wa.classList.toggle('oculto', y < innerHeight * .5 || (innerWidth <= 700 && y > ult)); ult = y; }
    addEventListener('scroll', ver, { passive: true }); ver();
    var m = $('.cab__menu'); m.addEventListener('click', function (e) { if (e.target.closest('a')) m.open = false; }); document.addEventListener('click', function (e) { if (!m.contains(e.target)) m.open = false; });
    $('#busca-portada').addEventListener('submit', function (e) { e.preventDefault(); buscar($('#q-portada').value); });
  }

  /* ───────── productos ───────── */
  function porCodigo(c) { return E.productos.filter(function (p) { return p.codigo === c; })[0]; }
  function tipo(p) { if (/broca/.test(norm(p.nombre)) && !/taladro/.test(norm(p.nombre))) return 'broca'; return window.ACS_ICONOS ? window.ACS_ICONOS.clave(p) : ''; }
  function foto(p) { if (p.img && /^https:\/\//.test(p.img)) return p.img; var t = tipo(p); return window.ACS_ICONOS && window.ACS_ICONOS.fotos.indexOf(t) > -1 ? 'assets/productos/' + t + '.jpg' : ''; }
  function imagen(p) { var f = foto(p); return f ? '<img src="' + esc(f) + '" alt="" loading="lazy" decoding="async" width="400" height="400">' : (window.ACS_ICONOS ? window.ACS_ICONOS.svg(p) : ''); }
  function stock(s) { return s <= 0 ? '<span class="st st--no">Sin stock</span>' : s <= 3 ? '<span class="st st--poco">Quedan ' + s + '</span>' : '<span class="st">' + (s > 20 ? 'Más de 20' : s) + ' en stock</span>'; }
  function boton(p) { return '<button class="mas" type="button" data-agregar="' + esc(p.codigo) + '"' + (p.stock > 0 ? '' : ' disabled') + ' aria-label="Agregar ' + esc(p.nombre) + '">' + (p.stock > 0 ? 'Agregar' : 'Agotado') + '</button>'; }
  function calza(p, palabras) { var h = norm([p.nombre, p.codigo, p.grupo, p.subgrupo].join(' ')); return palabras.every(function (w) { return h.indexOf(w) > -1 || (w.length > 4 && /s$/.test(w) && h.indexOf(w.replace(/e?s$/, '')) > -1); }); }
  function palabras(t) { return norm(t).split(/\s+/).filter(function (w) { return w && !/^(de|para|el|la|los|un|una|con|del)$/.test(w); }); }
  // sin filtros: primero lo que más se vende, alternando repuestos y ferretería
  function orden(p) { var i = (E.top[p.linea] || []).indexOf(p.codigo); return i < 0 ? 999 : i * 2 + (p.linea === 'ferreteria' ? 1 : 0); }
  function filtrados() {
    var w = palabras(E.texto);
    return E.productos.filter(function (p) { return (!E.linea || p.linea === E.linea) && (!E.grupo || p.grupo === E.grupo) && (!E.stock || p.stock > 0) && calza(p, w); })
      .sort(function (a, b) { return (b.stock > 0) - (a.stock > 0) || (E.linea || E.grupo || w.length ? a.nombre.localeCompare(b.nombre, 'es') : orden(a) - orden(b)); });
  }
  function pintarGrupos() {
    var g = {}; E.productos.forEach(function (p) { if (!E.linea || p.linea === E.linea) g[p.grupo] = 1; });
    $('#grupos').innerHTML = '<button type="button" data-grupo="" aria-pressed="' + !E.grupo + '">Todas</button>' + Object.keys(g).sort(function (a, b) { return a.localeCompare(b, 'es'); }).map(function (n) { return '<button type="button" data-grupo="' + esc(n) + '" aria-pressed="' + (E.grupo === n) + '">' + esc(n) + '</button>'; }).join('');
  }
  function pintarHoja() {
    var l = filtrados(), v = l.slice(0, E.mostrar);
    $('#hoja').innerHTML = v.map(function (p) { return '<article class="pz"><div class="pz__img">' + imagen(p) + '</div><h3>' + esc(p.nombre) + '</h3><p class="pz__cod">Cód. ' + esc(p.codigo) + '</p><div class="pz__pie"><div class="pz__pr">' + stock(p.stock) + plata(p.precio) + '</div>' + boton(p) + '</div></article>'; }).join('') ||
      '<p class="nada">No aparece «' + esc(E.texto || E.grupo) + '»' + (E.stock ? ' con stock' : '') + '. <a href="https://wa.me/' + CFG.WHATSAPP + '?text=' + encodeURIComponent('Hola AutoCarSur, busco: ' + (E.texto || E.grupo)) + '" target="_blank" rel="noopener">Pregúntanos por WhatsApp</a> si lo podemos pedir.</p>';
    $('#cuenta').textContent = l.length ? v.length + ' de ' + l.length + ' productos' : ''; $('#ver-mas').hidden = v.length >= l.length;
  }
  function pintarCatalogo() { $$('[data-linea]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-linea') === E.linea)); }); pintarGrupos(); pintarHoja(); }
  function buscar(t, linea) { E.texto = (t || '').trim(); E.linea = linea || ''; E.grupo = ''; E.mostrar = PASO; $('#buscar').value = E.texto; pintarCatalogo(); ir('#catalogo'); }
  function initCatalogo() {
    var t; $('#buscar').addEventListener('input', function (e) { clearTimeout(t); t = setTimeout(function () { E.texto = e.target.value.trim(); E.mostrar = PASO; pintarHoja(); }, 140); });
    $('#solo-stock').addEventListener('change', function (e) { E.stock = e.target.checked; pintarHoja(); });
    $('.lineas').addEventListener('click', function (e) { var b = e.target.closest('[data-linea]'); if (!b) return; E.linea = b.getAttribute('data-linea'); E.grupo = ''; E.mostrar = PASO; pintarCatalogo(); });
    $('#grupos').addEventListener('click', function (e) { var b = e.target.closest('[data-grupo]'); if (!b) return; E.grupo = b.getAttribute('data-grupo'); E.mostrar = PASO; $$('#grupos button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); pintarHoja(); });
    $('#ver-mas').addEventListener('click', function () { E.mostrar += PASO; pintarHoja(); });
    $$('[data-ir-linea]').forEach(function (b) { b.addEventListener('click', function () { buscar('', b.getAttribute('data-ir-linea')); }); });
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-agregar]'); if (!b || b.disabled) return; if (!agregar(b.getAttribute('data-agregar'), 1)) return;
      if (b.classList.contains('hta')) { b.classList.remove('cae'); void b.offsetWidth; b.classList.add('cae'); return; }
      b.classList.add('ok'); b.textContent = 'Listo'; clearTimeout(b._t); b._t = setTimeout(function () { b.classList.remove('ok'); b.textContent = 'Agregar'; }, 1300);
    });
  }

  /* ───────── tablero: luces testigo ───────── */
  var R = '#FF4A3D', A = '#FFB020';
  var LUCES = [
    { n: 'Aceite', c: R, t: 'Presión de aceite', q: 'Detente ahora', d: 'Para apenas sea seguro y apaga el motor. Andar sin presión de aceite puede fundirlo en minutos. Revisa el nivel antes de volver a partir.', b: [['Aceites'], ['Filtros de aceite']], s: '<path d="M4 25h8l6-5h10l5 6 11-5-9 14H15l-3-6H6z"/><path d="M45 28v3"/><path d="M19 20v-5h7"/>' },
    { n: 'Temperatura', c: R, t: 'Motor recalentado', q: 'Detente ahora', d: 'Para, apaga el motor y déjalo enfriar por lo menos media hora. Nunca abras el radiador caliente: el agua sale hirviendo.', b: [['Refrigerantes']], s: '<path d="M24 7v20"/><circle cx="24" cy="31" r="4.5"/><path d="M24 10h7M24 17h7M5 38c4-3 6-3 9 0s6 3 10 0 6-3 10 0 6 3 9 0"/>' },
    { n: 'Batería', c: R, t: 'La batería no carga', q: 'Ven directo', d: 'Puede ser la batería, el alternador o la correa. Apaga la radio y lo que no necesites, y no detengas el motor hasta llegar: quizás no vuelva a partir.', b: [['Baterías']], s: '<rect x="6" y="14" width="36" height="24" rx="2"/><path d="M12 14V9h7v5M29 14V9h7v5M12 26h8M28 26h8M32 22v8"/>' },
    { n: 'Frenos', c: R, t: 'Sistema de frenos', q: 'No sigas manejando', d: 'Primero mira si quedó puesto el freno de mano. Si la luz sigue, puede faltar líquido o haber una fuga: no muevas el auto hasta revisarlo.', b: [['Pastillas'], ['Líquidos']], s: '<circle cx="24" cy="24" r="12"/><path d="M24 17v9M24 30.5v.5M8 12a20 20 0 0 0 0 24M40 12a20 20 0 0 1 0 24"/>' },
    { n: 'Motor', c: A, t: 'Revisar motor', q: 'Pide un diagnóstico pronto', d: 'Si está fija, puedes llegar al taller con calma. Si parpadea, baja la velocidad y detente: el motor está fallando al encender y puede dañar el catalizador.', b: [['Bujías'], ['Filtros de aire']], s: '<path d="M10 20h6l4-5h12l4 5h4v14h-5l-3 4H19l-4-5h-5zM5 21v11M43 22v10M22 15v-5M17 10h11"/>' },
    { n: 'Neumáticos', c: A, t: 'Presión de neumáticos', q: 'Revisa hoy', d: 'Hay una rueda baja. Mide las cuatro en frío, y también la de repuesto. Con lluvia, un neumático gastado o desinflado frena mucho peor.', b: [['Neumáticos']], s: '<path d="M14 40c-9-9-9-22-2-32M34 40c9-9 9-22 2-32M12 40h24M18 40v3M24 40v3M30 40v3M24 15v12M24 32v.5"/>' },
    { n: 'Luces', c: A, t: 'Ampolleta quemada', q: 'Cámbiala hoy', d: 'Una luz exterior no está funcionando. Da la vuelta al auto con las luces encendidas y busca cuál es. Conviene cambiarlas de a pares.', b: [['Ampolletas'], ['LED']], s: '<path d="M24 7a12 12 0 0 0-7 21.5c2 1.5 2 3 2 5.5h10c0-2.5 0-4 2-5.5A12 12 0 0 0 24 7zM20 39h8M24 15v7M24 26.5v.5"/>' },
    { n: 'Parabrisas', c: A, t: 'Líquido limpiaparabrisas', q: 'Puedes seguir', d: 'Queda poco líquido. Aprovecha de pasar el dedo por la goma de las plumillas: si está dura o deja rayas, cámbialas antes del próximo temporal.', b: [['Plumillas']], s: '<path d="M4 30C12 16 36 16 44 30L34 40c-5-5-15-5-20 0zM24 24v-4M24 13c0-5-9-5-9 0M24 13c0-5 9-5 9 0M24 14v3"/>' }
  ];
  var A0 = -120, PASOANG = 240 / 7, sel = 7;
  function elegirLuz(i) {
    sel = i; var L = LUCES[i]; $('#aguja').style.transform = 'rotate(' + (A0 + i * PASOANG) + 'deg)';
    $$('.testigo').forEach(function (b, k) { b.setAttribute('aria-pressed', String(k === i)); }); $('#dial-nivel').textContent = L.n;
    var ps = []; L.b.forEach(function (g) { var x = E.productos.filter(function (p) { return p.linea === 'automotriz' && p.stock > 0 && (p.subgrupo === g[0] || p.grupo === g[0]); }).slice(0, L.b.length > 1 ? 1 : 2); ps = ps.concat(x); });
    var k = $('#lectura'); k.style.setProperty('--c', L.c);
    k.innerHTML = '<span class="lectura__q">' + L.q + '</span><h3>' + L.t + '</h3><p>' + L.d + '</p>' + ps.map(function (p) { return '<div class="fila">' + (foto(p) ? '<img src="' + esc(foto(p)) + '" alt="" width="64" height="64">' : '<span></span>') + '<div><b>' + esc(p.nombre) + '</b><small>' + plata(p.precio) + '</small></div>' + boton(p) + '</div>'; }).join('') +
      '<div class="lectura__pie"><button class="bt bt--rojo" type="button" id="luz-agenda">Agendar revisión</button><button class="bt bt--borde" type="button" id="luz-mas">Ver repuestos</button></div>';
    $('#luz-mas').onclick = function () { buscar(L.b[0][0], 'automotriz'); };
    $('#luz-agenda').onclick = function () { var s = $('#form-agenda').servicio; s.value = { Aceite: 'Cambio de aceite y filtros', Frenos: 'Pastillas y discos de freno', 'Batería': 'Batería y sistema eléctrico', Luces: 'Batería y sistema eléctrico' }[L.n] || 'Diagnóstico / otro'; ir('.reserva'); };
  }
  function initTablero() {
    var m = ''; for (var i = 0; i <= 56; i++) { var a = (A0 + i * 240 / 56) * Math.PI / 180, g = i % 8 === 0, r1 = 178, r2 = g ? 160 : 168; m += '<line class="' + (g ? 'g' : '') + (i < 28 ? ' r' : '') + '" x1="' + (300 + Math.sin(a) * r1).toFixed(1) + '" y1="' + (300 - Math.cos(a) * r1).toFixed(1) + '" x2="' + (300 + Math.sin(a) * r2).toFixed(1) + '" y2="' + (300 - Math.cos(a) * r2).toFixed(1) + '"/>'; }
    $('#dial-marcas').innerHTML = m; var dial = $('#dial');
    LUCES.forEach(function (L, i) { var a = (A0 + i * PASOANG) * Math.PI / 180, b = document.createElement('button'); b.type = 'button'; b.className = 'testigo'; b.style.cssText = 'left:' + (50 + Math.sin(a) * 39.5) + '%;top:' + (50 - Math.cos(a) * 39.5) + '%;--c:' + L.c; b.setAttribute('aria-label', L.t); b.title = L.t; b.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true">' + L.s + '</svg>'; b.onclick = function () { hecho = true; elegirLuz(i); }; dial.appendChild(b); });
    // Al llegar: chequeo de contacto, como en un auto real
    var hecho = quieto, ag = $('#aguja'); if (!hecho) ag.style.transform = 'rotate(' + A0 + 'deg)';
    new IntersectionObserver(function (es, io) { if (!es[0].isIntersecting) return; io.disconnect(); if (hecho) return; var ts = $$('.testigo'); ts.forEach(function (b) { b.classList.add('on'); }); ag.style.transform = 'rotate(120deg)';
      setTimeout(function () { ts.forEach(function (b) { b.classList.remove('on'); }); if (!hecho) ag.style.transform = 'rotate(' + A0 + 'deg)'; }, 1100); setTimeout(function () { if (!hecho) elegirLuz(sel); }, 1900); }, { threshold: .45 }).observe(dial);
  }

  /* ───────── muro ───────── */
  function pintarMuro() {
    var usados = {}, l = []; ['martillo', 'taladro', 'alicate', 'disco', 'huincha', 'broca', 'destornillador', 'cinta'].forEach(function (t) { var p = E.productos.filter(function (x) { return x.linea === 'ferreteria' && x.stock > 0 && tipo(x) === t && !/teflon/.test(norm(x.nombre)) && !usados[x.codigo]; })[0]; if (p && foto(p)) { usados[p.codigo] = 1; l.push(p); } });
    $('#muro').innerHTML = l.map(function (p) { return '<button type="button" class="hta" data-agregar="' + esc(p.codigo) + '" aria-label="Agregar ' + esc(p.nombre) + ' a la cotización"><span class="hta__f"><img src="' + esc(foto(p)) + '" alt="" loading="lazy" width="400" height="400"></span><span class="hta__t">' + esc(p.nombre) + '<b>' + plata(p.precio) + '</b></span></button>'; }).join('');
  }

  /* ───────── cotización ───────── */
  function guardar() { try { localStorage.setItem('acs_cot', JSON.stringify(E.cot)); } catch (e) {} }
  function agregar(c, n) {
    var p = porCodigo(c); if (!p) return false; var a = E.cot[c] || 0, x = Math.max(0, Math.min(a + n, p.stock));
    if (n > 0 && x === a) { aviso('No queda más stock de este producto'); return false; }
    if (x) E.cot[c] = x; else delete E.cot[c]; $('#cot-listo').hidden = true; guardar(); pintarCot();
    if (n > 0) { if (!$('#cot').open) aviso('Agregado a tu cotización'); var b = $('[data-cot-n]'); b.classList.add('salta'); setTimeout(function () { b.classList.remove('salta'); }, 300); } return true;
  }
  function items() { return Object.keys(E.cot).map(function (c) { var p = porCodigo(c); return p && { p: p, n: E.cot[c] }; }).filter(Boolean); }
  function pintarCot() {
    var l = items(), tot = 0, u = 0;
    $('#cot-items').innerHTML = l.map(function (i) { var s = i.p.precio * i.n, c = esc(i.p.codigo); tot += s; u += i.n; return '<li><b>' + esc(i.p.nombre) + '</b><span>' + plata(s) + '</span><div class="cant"><button type="button" data-c="' + c + '" data-n="-1" aria-label="Quitar uno">−</button><span>' + i.n + '</span><button type="button" data-c="' + c + '" data-n="1" aria-label="Agregar uno">+</button><button type="button" class="q" data-c="' + c + '" data-n="-9999">Quitar</button></div></li>'; }).join('');
    $('[data-cot-n]').textContent = u; var hay = l.length > 0, neto = Math.round(tot / 1.19); $('#cot-vacio').hidden = hay; $('#cot-totales').hidden = !hay; $('#form-cot').hidden = !hay || !$('#cot-listo').hidden;
    $('[data-neto]').textContent = plata(neto); $('[data-iva]').textContent = plata(tot - neto); $('[data-total]').textContent = plata(tot);
  }
  function validar(f) { var ok = true, primero; $$('[required]', f).forEach(function (el) { var v = el.value.trim(), b = el.type === 'tel' ? v.replace(/\D/g, '').length >= 8 : !!v; el.setAttribute('aria-invalid', String(!b)); if (!b) { ok = false; primero = primero || el; } }); if (primero) primero.focus(); return ok; }
  function msg(el, t, k) { el.textContent = t; el.className = el.className.replace(/ ?(error|ok)/g, '') + (k ? ' ' + k : ''); }
  function initCot() {
    try { E.cot = JSON.parse(localStorage.getItem('acs_cot') || '{}') || {}; } catch (e) {}
    var d = $('#cot'); $$('[data-abrir-cot]').forEach(function (b) { b.onclick = function () { pintarCot(); d.showModal(); }; }); $('[data-cerrar-cot]').onclick = function () { d.close(); };
    d.addEventListener('click', function (e) { if (e.target === d && e.offsetX < 0) d.close(); });
    $('#cot-items').addEventListener('click', function (e) { var b = e.target.closest('[data-c]'); if (b) agregar(b.getAttribute('data-c'), Number(b.getAttribute('data-n'))); });
    $('#form-cot').addEventListener('submit', function (e) {
      e.preventDefault(); var f = e.target, m = $('#cot-msg'); if (f.web.value) return; if (!validar(f)) { msg(m, 'Escribe tu nombre y un WhatsApp de al menos 8 dígitos.', 'error'); return; }
      var l = items(), dt = { nombre: f.nombre.value.trim(), telefono: f.telefono.value.trim(), local: f.local.value }, b = $('[type=submit]', f); b.disabled = true; b.textContent = 'Generando…'; msg(m, '');
      (DEMO ? Promise.resolve({ numero: 'DEMO-' + String(Date.now()).slice(-5) }) : apiPost(Object.assign({ accion: 'cotizar', items: l.map(function (i) { return { codigo: i.p.codigo, cantidad: i.n }; }) }, dt))).then(function (r) {
        if (r.items) r.items.forEach(function (x) { var p = porCodigo(x.codigo); if (p) p.precio = x.precio; }); var tot = 0;
        var t = 'Hola AutoCarSur, quiero confirmar la cotización ' + r.numero + ':\n' + l.map(function (i) { tot += i.p.precio * i.n; return '• ' + i.n + ' × ' + i.p.nombre + ' (' + i.p.codigo + ') ' + plata(i.p.precio * i.n); }).join('\n') + '\nTotal: ' + plata(tot) + '\nRetiro en: ' + dt.local + '\nNombre: ' + dt.nombre;
        $('[data-cot-numero]').textContent = r.numero; $('#cot-wa').href = 'https://wa.me/' + CFG.WHATSAPP + '?text=' + encodeURIComponent(t); $('#cot-listo').hidden = false; pintarCot(); $('#cot-wa').focus();
      }).catch(function (x) { msg(m, 'No se pudo generar: ' + x.message + '. Escríbenos por WhatsApp y la hacemos a mano.', 'error'); }).then(function () { b.disabled = false; b.textContent = 'Generar cotización'; });
    });
    $('#cot-pdf').onclick = function () { print(); }; $('#cot-nueva').onclick = function () { E.cot = {}; guardar(); $('#cot-listo').hidden = true; pintarCot(); };
  }

  /* ───────── odómetro y pauta ───────── */
  var PAUTA = [['Aceite y filtro', 10000], ['Filtro de aire', 20000], ['Filtro de cabina', 20000], ['Revisar pastillas de freno', 20000], ['Líquido de frenos', 40000], ['Bujías', 40000], ['Refrigerante', 60000], ['Revisar correa de distribución', 80000]], tocan = [];
  function initOdo() {
    var o = $('#odo'), d = ''; for (var i = 0; i < 10; i++) d += '<span>' + i + '</span>'; o.innerHTML = new Array(7).join('<div class="odo__d"><div>' + d + '</div></div>');
    $('#pauta').innerHTML = PAUTA.map(function (p) { return '<li><b>' + p[0] + '</b><span></span><i></i></li>'; }).join('');
    var li = $$('#pauta li'), dg = $$('.odo__d div', o), km = $('#km');
    function ver() {
      var k = Number(km.value); String(k).padStart(6, '0').split('').forEach(function (n, i) { dg[i].style.transform = 'translateY(-' + n * 10 + '%)'; }); tocan = [];
      PAUTA.forEach(function (p, i) { var r = k % p[1], f = r / p[1], falta = p[1] - r, ya = f >= .9 || (r <= p[1] * .05 && k >= p[1]); if (ya) tocan.push(p[0].toLowerCase()); li[i].classList.toggle('ya', ya); li[i].style.setProperty('--p', ya ? 1 : f); $('span', li[i]).textContent = ya ? 'Toca ahora' : 'Faltan ' + miles.format(falta) + ' km'; });
      km.setAttribute('aria-valuetext', miles.format(k) + ' kilómetros'); var t = $('#toca'); t.hidden = !tocan.length; t.textContent = 'Con ' + miles.format(k) + ' km te toca: ' + tocan.join(', ') + '. Lo incluimos en el mensaje de tu reserva.';
    }
    km.addEventListener('input', ver); ver();
  }

  /* ───────── agenda ───────── */
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function horasDemo(f) { var s = Number(f.replace(/-/g, '')) % 7; return { horas: ['09:30', '10:30', '11:30', '12:30', '15:00', '16:00', '17:00', '18:00'].map(function (h, i) { return { hora: h, libre: (i + s) % 3 !== 0 }; }) }; }
  function initAgenda() {
    var f = $('#form-agenda'), fe = $('#agenda-fecha'), caja = $('#agenda-horas'), m = $('#agenda-msg'), hora = '', hoy = new Date(), max = new Date(); max.setDate(max.getDate() + 30); fe.min = iso(hoy); fe.max = iso(max);
    function nota(t) { caja.innerHTML = '<p>' + t + '</p>'; }
    fe.addEventListener('change', function () {
      hora = ''; var v = fe.value; if (!v) return; if (new Date(v + 'T12:00:00').getDay() === 0) return nota('Los domingos el taller está cerrado. Elige otro día.'); nota('Buscando horas…');
      (DEMO ? Promise.resolve(horasDemo(v)) : apiGet('horas', { fecha: v })).then(function (r) { if (fe.value !== v) return; var n = new Date(), ah = String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0'), hs = (r.horas || []).filter(function (h) { return v !== iso(n) || h.hora > ah; });
        if (!hs.length) return nota('No quedan horas ese día. Prueba con el siguiente.'); caja.innerHTML = hs.map(function (h) { return '<button type="button" class="hora" role="radio" aria-checked="false" data-hora="' + esc(h.hora) + '"' + (h.libre ? '' : ' disabled') + '>' + esc(h.hora) + '</button>'; }).join(''); }).catch(function () { nota('No pudimos ver las horas. Escríbenos por WhatsApp.'); });
    });
    caja.addEventListener('click', function (e) { var b = e.target.closest('[data-hora]'); if (!b || b.disabled) return; hora = b.getAttribute('data-hora'); $$('.hora', caja).forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); }); });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); if (f.web.value) return; if (!validar(f)) return msg(m, 'Faltan los campos marcados en rojo.', 'error'); if (!hora) return msg(m, 'Elige una hora disponible.', 'error');
      var d = { accion: 'agendar', servicio: f.servicio.value, marca: f.marca.value, modelo: f.modelo.value.trim(), patente: f.patente.value.trim().toUpperCase(), fecha: fe.value, hora: hora, nombre: f.nombre.value.trim(), telefono: f.telefono.value.trim() }, b = $('[type=submit]', f); b.disabled = true; b.textContent = 'Reservando…';
      (DEMO ? Promise.resolve({ numero: 'DEMO-H' + String(Date.now()).slice(-4) }) : apiPost(d)).then(function (r) {
        var dia = new Date(d.fecha + 'T12:00:00').toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' });
        var w = 'Hola AutoCarSur, reservé la hora ' + r.numero + ' para ' + d.servicio + ' el ' + dia + ' a las ' + d.hora + ' (' + d.marca + ' ' + d.modelo + ').' + (tocan.length ? ' Kilometraje: ' + miles.format(Number($('#km').value)) + '. Me toca: ' + tocan.join(', ') + '.' : '');
        msg(m, '', 'ok'); m.innerHTML = 'Hora ' + esc(r.numero) + ' reservada para el ' + esc(dia) + ' a las ' + esc(d.hora) + '. <a href="https://wa.me/' + CFG.WHATSAPP + '?text=' + encodeURIComponent(w) + '" target="_blank" rel="noopener">Confirmar por WhatsApp</a>'; f.reset(); hora = ''; nota('Elige un día para ver las horas libres.');
      }).catch(function (x) { msg(m, 'No se pudo reservar: ' + x.message, 'error'); }).then(function () { b.disabled = false; b.textContent = 'Reservar hora'; });
    });
  }

  /* ───────── locales ───────── */
  function initLocales() {
    var p = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Santiago', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()), g = function (t) { return p.filter(function (x) { return x.type === t; })[0].value; };
    var dia = g('weekday'), h = g('hour') + ':' + g('minute'), ab = dia !== 'Sun' && h >= '09:30' && h < '19:30', b = $('[data-abierto]');
    b.textContent = ab ? 'Abierto ahora,' : 'Cerrado ahora.'; b.classList.toggle('cerrado', !ab); $('[data-abierto-sub]').textContent = ab ? 'hasta las 19:30. Atendemos de lunes a sábado desde las 09:30.' : 'Atendemos de lunes a sábado, de 09:30 a 19:30.';
    $$('[data-ver-mapa]').forEach(function (x) { x.onclick = function () { var c = $('.letrero__mapa', x.closest('.letrero')), d = x.getAttribute('data-ver-mapa'); if (!c.firstChild) c.innerHTML = '<iframe loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Mapa de ' + esc(d) + '" src="https://www.google.com/maps?q=' + encodeURIComponent(d) + '&output=embed"></iframe>'; c.hidden = !c.hidden; x.textContent = c.hidden ? 'Ver mapa' : 'Ocultar mapa'; }; });
  }

  function cargar() {
    if (DEMO) { E.productos = (window.ACS_DEMO || {}).productos || []; E.top = (window.ACS_DEMO || {}).masVendidos || {}; $('[data-estado-datos]').textContent = 'Hoy ves datos de ejemplo.'; return Promise.resolve(); }
    $('.demo').hidden = true;
    return apiGet('catalogo').then(function (j) { E.productos = j.productos || []; E.top = j.masVendidos || {}; }).catch(function () { $('#hoja').innerHTML = '<p class="nada">No pudimos cargar el catálogo. Escríbenos por WhatsApp y te cotizamos.</p>'; throw 0; });
  }
  safe(initPortada, 'portada'); safe(initAnatomia, 'anatomia'); safe(initAceite, 'aceite'); safe(initCabecera, 'cabecera'); safe(initTablero, 'tablero'); safe(initCatalogo, 'catalogo'); safe(initCot, 'cotizacion'); safe(initOdo, 'odometro'); safe(initAgenda, 'agenda'); safe(initLocales, 'locales');
  cargar().then(function () { safe(pintarEtapas, 'etapas'); safe(pintarCatalogo, 'hoja'); safe(pintarMuro, 'muro'); safe(pintarCot, 'cot'); safe(function () { elegirLuz(sel); }, 'luz'); if (!quieto) $('#aguja').style.transform = 'rotate(-120deg)'; }).catch(function () {});
})();
