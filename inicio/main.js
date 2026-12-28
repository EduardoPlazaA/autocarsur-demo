/* AutoCarSur · versión «Kia». La lógica de catálogo, cotización y agenda usa la misma API que las versiones anteriores. */
(function () {
  'use strict';
  var CFG = window.ACS_CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function safe(fn, n) { try { fn(); } catch (e) { console.error('[AutoCarSur] ' + n, e); } }
  var miles = new Intl.NumberFormat('es-CL', { useGrouping: 'always' });
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function aviso(t) { var a = $('#aviso'); a.textContent = t; a.classList.add('ver'); clearTimeout(aviso.t); aviso.t = setTimeout(function () { a.classList.remove('ver'); }, 2200); }
  function ir(sel) { $(sel).scrollIntoView({ behavior: quieto ? 'auto' : 'smooth' }); }
  var PASO = 12;
  var E = { productos: [], top: {}, linea: '', grupo: '', texto: '', mostrar: PASO, cot: {} };

  /* ───────── portada: video de lluvia ───────── */
  var ahorro = !!(navigator.connection && navigator.connection.saveData), sinMov = quieto || ahorro;
  function initPortada() {
    var v = $('#video'); if (!v || sinMov) return;
    v.muted = true; v.src = 'assets/kia/lluvia.mp4?v=6';
    new IntersectionObserver(function (es) { if (es[es.length - 1].isIntersecting) { var p = v.play(); if (p) p.catch(function () {}); } else v.pause(); }).observe(v);
  }

  /* ───────── anatomía ─────────
     El scroll solo elige la etapa. El movimiento lo hacen una transición CSS y el video, que corren a
     la velocidad de la pantalla en vez de saltar con la rueda o el dedo.
     Coordenadas sobre la imagen desarmada a 2200 px de ancho: centro x, centro y, ancho visible */
  var FOCOS = [[760, 820, 1300], [1120, 880, 1150], [1260, 800, 1200], [1240, 730, 1350], [1450, 860, 1450]];
  var TOMA = [1110, 655, 1560], FINAL = [1180, 690, 1500];
  function initAnatomia() {
    var sec = $('#anatomia'), escena = $('#ana-escena'), caja = $('#ana-caja'), foco = $('#ana-foco'), foto = $('#ana-foto'), v = $('#ana-video'),
      etapas = $$('.etapa'), movil = matchMedia('(max-width:860px)'), activa = -1, pend = false;
    function encuadrar(e) {
      var W = escena.clientWidth, H = escena.clientHeight, t = e >= 5 ? FINAL : FOCOS[e] || TOMA, an = t[2] * (movil.matches ? .85 : 1),
        k = Math.min(W / an, H / (an * .66));
      caja.style.transform = 'translate(' + (W / 2 - t[0] * k) + 'px,' + (H / 2 - t[1] * k) + 'px) scale(' + k + ')';
    }
    function quieto_final() { caja.classList.remove('video'); foto.src = 'assets/kia/armado.webp?v=4'; }
    function armar() {
      if (sinMov) { quieto_final(); return; }
      try { v.currentTime = 1.2; } catch (e) {}
      var p = v.play(); if (p) p.catch(function () { if (activa === 5) quieto_final(); });
    }
    function desarmar() { v.pause(); caja.classList.remove('video'); if (foto.getAttribute('src').indexOf('armado') > -1) foto.src = 'assets/kia/despiece.webp?v=4'; }
    function ver() {
      pend = false;
      var r = sec.getBoundingClientRect(), t = r.height - innerHeight, p = Math.max(0, Math.min(1, -r.top / t));
      var e = p >= .7 ? 5 : Math.min(4, Math.floor(p / .7 * 5));
      $('#ana-barra').style.transform = 'scaleX(' + p + ')';
      if (e === activa) return;
      var antes = activa; activa = e; encuadrar(e); foco.classList.toggle('on', e < 5 && !sinMov);
      if (e === 5) armar(); else if (antes === 5) desarmar();
      etapas.forEach(function (el, k) { el.classList.toggle('on', k === e); el.inert = k !== e; });
    }
    function pedir() { if (!pend) { pend = true; requestAnimationFrame(ver); } }
    v.addEventListener('playing', function () { if (activa === 5) caja.classList.add('video'); });
    new IntersectionObserver(function (es, io) {
      if (!es[0].isIntersecting) return; io.disconnect();
      if (!sinMov && !v.getAttribute('src')) { v.muted = true; v.preload = 'auto'; v.src = 'assets/kia/armado.mp4?v=5'; if (activa === 5) armar(); }
    }, { rootMargin: '150% 0px' }).observe(sec);
    addEventListener('scroll', pedir, { passive: true });
    addEventListener('resize', function () { encuadrar(activa); });
    ver();
  }
  var GRUPOS = { Motor: ['Filtros de aceite', 'Bujías'], Frenos: ['Pastillas', 'Líquidos'], 'Suspensión': ['Amortiguadores', 'Bandejas'], Escape: ['Silenciadores'], Ruedas: ['Neumáticos'] };
  function pintarEtapas() {
    $$('.etapa__prod').forEach(function (el) {
      var l = []; GRUPOS[el.getAttribute('data-grupos')].forEach(function (g) {
        var x = E.productos.filter(function (p) { return p.linea === 'automotriz' && p.subgrupo === g; });
        x.sort(function (a, b) { return /kia rio/.test(norm(b.nombre)) - /kia rio/.test(norm(a.nombre)); }); if (x[0]) l.push(x[0]);
      });
      var g = el.getAttribute('data-grupos');
      el.innerHTML = l.map(function (p) { return '<div class="fila"><div><b>' + esc(p.nombre) + '</b><small>Consulta el precio</small></div>' + boton(p) + '</div>'; }).join('') ||
        '<a class="bt bt--borde" target="_blank" rel="noopener" href="https://wa.me/' + CFG.WHATSAPP + '?text=' + encodeURIComponent('Hola AutoCarSur, busco un repuesto de ' + g.toLowerCase() + '.') + '">Preguntar por WhatsApp</a>';
    });
  }

  function initAceite() {
    var v = $('#ace-video');
    if (!sinMov) new IntersectionObserver(function (es) {
      var x = es[es.length - 1];
      if (x.intersectionRatio >= .35) { if (!v.getAttribute('src')) { v.muted = true; v.src = 'assets/kia/aceite.mp4?v=7'; } if (!v.ended) { var p = v.play(); if (p) p.catch(function () {}); } }
      else if (!x.isIntersecting && v.getAttribute('src')) { v.pause(); try { v.currentTime = 0; } catch (e) {} }
    }, { threshold: [0, .35] }).observe(v);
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
  function boton(p) { return '<button class="mas" type="button" data-agregar="' + esc(p.codigo) + '" aria-label="Agregar ' + esc(p.nombre) + '">Agregar</button>'; }
  function calza(p, palabras) { var h = norm([p.nombre, p.codigo, p.grupo, p.subgrupo].join(' ')); return palabras.every(function (w) { return h.indexOf(w) > -1 || (w.length > 4 && /s$/.test(w) && h.indexOf(w.replace(/e?s$/, '')) > -1); }); }
  function palabras(t) { return norm(t).split(/\s+/).filter(function (w) { return w && !/^(de|para|el|la|los|un|una|con|del)$/.test(w); }); }
  // sin filtros: primero lo que más se vende, alternando repuestos y ferretería
  function orden(p) { var i = (E.top[p.linea] || []).indexOf(p.codigo); return i < 0 ? 999 : i * 2 + (p.linea === 'ferreteria' ? 1 : 0); }
  function filtrados() {
    var w = palabras(E.texto);
    return E.productos.filter(function (p) { return (!E.linea || p.linea === E.linea) && (!E.grupo || p.grupo === E.grupo) && calza(p, w); })
      .sort(function (a, b) { return (E.linea || E.grupo || w.length ? a.nombre.localeCompare(b.nombre, 'es') : orden(a) - orden(b)); });
  }
  function pintarGrupos() {
    var g = {}; E.productos.forEach(function (p) { if (!E.linea || p.linea === E.linea) g[p.grupo] = 1; });
    $('#grupos').innerHTML = '<button type="button" data-grupo="" aria-pressed="' + !E.grupo + '">Todas</button>' + Object.keys(g).sort(function (a, b) { return a.localeCompare(b, 'es'); }).map(function (n) { return '<button type="button" data-grupo="' + esc(n) + '" aria-pressed="' + (E.grupo === n) + '">' + esc(n) + '</button>'; }).join('');
  }
  function pintarHoja() {
    var l = filtrados(), v = l.slice(0, E.mostrar);
    $('#hoja').innerHTML = v.map(function (p) { return '<article class="pz"><div class="pz__img">' + imagen(p) + '</div><h3>' + esc(p.nombre) + '</h3><p class="pz__cod">Cód. ' + esc(p.codigo) + '</p><div class="pz__pie"><div class="pz__pr"><span class="st">Consulta el precio</span></div>' + boton(p) + '</div></article>'; }).join('') ||
      '<p class="nada">No aparece «' + esc(E.texto || E.grupo) + '»' + '. <a href="https://wa.me/' + CFG.WHATSAPP + '?text=' + encodeURIComponent('Hola AutoCarSur, busco: ' + (E.texto || E.grupo)) + '" target="_blank" rel="noopener">Pregúntanos por WhatsApp</a> si lo podemos pedir.</p>';
    $('#cuenta').textContent = l.length ? v.length + ' de ' + l.length + ' productos' : ''; $('#ver-mas').hidden = v.length >= l.length;
  }
  function pintarCatalogo() { $$('[data-linea]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-linea') === E.linea)); }); pintarGrupos(); pintarHoja(); }
  function buscar(t, linea) { E.texto = (t || '').trim(); E.linea = linea || document.documentElement.getAttribute('data-linea-mundo') || ''; E.grupo = ''; E.mostrar = PASO; $('#buscar').value = E.texto; pintarCatalogo(); ir('#catalogo'); }
  function initCatalogo() {
    var t; $('#buscar').addEventListener('input', function (e) { clearTimeout(t); t = setTimeout(function () { E.texto = e.target.value.trim(); E.mostrar = PASO; pintarHoja(); }, 140); });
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
    var ps = []; L.b.forEach(function (g) { var x = E.productos.filter(function (p) { return p.linea === 'automotriz' && (p.subgrupo === g[0] || p.grupo === g[0]); }).slice(0, L.b.length > 1 ? 1 : 2); ps = ps.concat(x); });
    var k = $('#lectura'); k.style.setProperty('--c', L.c);
    k.innerHTML = '<span class="lectura__q">' + L.q + '</span><h3>' + L.t + '</h3><p>' + L.d + '</p>' + ps.map(function (p) { return '<div class="fila">' + (foto(p) ? '<img src="' + esc(foto(p)) + '" alt="" width="64" height="64">' : '<span></span>') + '<div><b>' + esc(p.nombre) + '</b><small>Consulta el precio</small></div>' + boton(p) + '</div>'; }).join('') +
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
    var usados = {}, l = []; ['martillo', 'taladro', 'alicate', 'disco', 'huincha', 'broca', 'destornillador', 'cinta'].forEach(function (t) { var p = E.productos.filter(function (x) { return x.linea === 'ferreteria' && tipo(x) === t && !/teflon/.test(norm(x.nombre)) && !usados[x.codigo]; })[0]; if (p && foto(p)) { usados[p.codigo] = 1; l.push(p); } });
    $('#muro').innerHTML = l.map(function (p) { return '<button type="button" class="hta" data-agregar="' + esc(p.codigo) + '" aria-label="Agregar ' + esc(p.nombre) + ' a la cotización"><span class="hta__f"><img src="' + esc(foto(p)) + '" alt="" loading="lazy" width="400" height="400"></span><span class="hta__t">' + esc(p.nombre) + '</span></button>'; }).join('');
  }

  /* ───────── cotización ───────── */
  function guardar() { try { localStorage.setItem('acs_cot', JSON.stringify(E.cot)); } catch (e) {} }
  function agregar(c, n) {
    var p = porCodigo(c); if (!p) return false; var a = E.cot[c] || 0, x = Math.max(0, Math.min(a + n, 99));
    if (n > 0 && x === a) { aviso('Para cantidades grandes, escríbenos por WhatsApp'); return false; }
    if (x) E.cot[c] = x; else delete E.cot[c]; $('#cot-listo').hidden = true; guardar(); pintarCot();
    if (n > 0) { if (!$('#cot').open) aviso('Agregado a tu cotización'); var b = $('[data-cot-n]'); b.classList.add('salta'); setTimeout(function () { b.classList.remove('salta'); }, 300); } return true;
  }
  function items() { return Object.keys(E.cot).map(function (c) { var p = porCodigo(c); return p && { p: p, n: E.cot[c] }; }).filter(Boolean); }
  function pintarCot() {
    var l = items(), u = 0;
    $('#cot-items').innerHTML = l.map(function (i) { var c = esc(i.p.codigo); u += i.n; return '<li><b>' + esc(i.p.nombre) + '</b><span></span><div class="cant"><button type="button" data-c="' + c + '" data-n="-1" aria-label="Quitar uno">−</button><span>' + i.n + '</span><button type="button" data-c="' + c + '" data-n="1" aria-label="Agregar uno">+</button><button type="button" class="q" data-c="' + c + '" data-n="-9999">Quitar</button></div></li>'; }).join('');
    $('[data-cot-n]').textContent = u; var hay = l.length > 0; $('#cot-vacio').hidden = hay; $('#form-cot').hidden = !hay || !$('#cot-listo').hidden;
    // la ferretería se vende y se retira solo en Violeta Parra
    var fer = l.some(function (i) { return i.p.linea === 'ferreteria'; }), sel = $('#form-cot').local;
    sel.options[1].disabled = fer; if (fer) sel.selectedIndex = 0; $('#cot-ferre').hidden = !fer;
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
      var t = 'Hola AutoCarSur, quiero saber precio y disponibilidad:\n' + items().map(function (i) { return '• ' + i.n + ' × ' + i.p.nombre + ' (' + i.p.codigo + ')'; }).join('\n') + '\nRetiro en: ' + f.local.value + '\nNombre: ' + f.nombre.value.trim() + '\nTeléfono: ' + f.telefono.value.trim();
      msg(m, ''); $('#cot-wa').href = 'https://wa.me/' + CFG.WHATSAPP + '?text=' + encodeURIComponent(t); $('#cot-listo').hidden = false; pintarCot(); $('#cot-wa').focus();
    });
    $('#cot-nueva').onclick = function () { E.cot = {}; guardar(); $('#cot-listo').hidden = true; pintarCot(); };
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
  function horas(f) { var sab = new Date(f + 'T12:00:00').getDay() === 6; return ['09:30', '10:30', '11:30', '12:30', '15:00', '16:00', '17:00', '18:00'].filter(function (h) { return !sab || h >= '10:00'; }); }
  function initAgenda() {
    var f = $('#form-agenda'), fe = $('#agenda-fecha'), caja = $('#agenda-horas'), m = $('#agenda-msg'), hora = '', hoy = new Date(), max = new Date(); max.setDate(max.getDate() + 30); fe.min = iso(hoy); fe.max = iso(max);
    function nota(t) { caja.innerHTML = '<p>' + t + '</p>'; }
    fe.addEventListener('change', function () {
      hora = ''; var v = fe.value; if (!v) return; if (new Date(v + 'T12:00:00').getDay() === 0) return nota('Los domingos el taller está cerrado. Elige otro día.'); if (FERIADOS.indexOf(v) > -1) return nota('Ese día es feriado. Elige otro día o pregúntanos por WhatsApp.'); var n = new Date(), ah = String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0'), hs = horas(v).filter(function (h) { return v !== iso(n) || h > ah; });
      if (!hs.length) return nota('Ya es tarde para ese día. Prueba con el siguiente.');
      caja.innerHTML = hs.map(function (h) { return '<button type="button" class="hora" role="radio" aria-checked="false" data-hora="' + h + '">' + h + '</button>'; }).join('');
    });
    caja.addEventListener('click', function (e) { var b = e.target.closest('[data-hora]'); if (!b || b.disabled) return; hora = b.getAttribute('data-hora'); $$('.hora', caja).forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); }); });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); if (f.web.value) return; if (!validar(f)) return msg(m, 'Faltan los campos marcados en rojo.', 'error'); if (!hora) return msg(m, 'Elige un horario.', 'error');
      var dia = new Date(fe.value + 'T12:00:00').toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' }), pat = f.patente.value.trim().toUpperCase();
      var w = 'Hola AutoCarSur, quiero pedir hora para ' + f.servicio.value + ' el ' + dia + ' a las ' + hora + ' (' + f.marca.value + ' ' + f.modelo.value.trim() + (pat ? ', patente ' + pat : '') + '). Nombre: ' + f.nombre.value.trim() + '. Teléfono: ' + f.telefono.value.trim() + '.' + (tocan.length ? ' Kilometraje: ' + miles.format(Number($('#km').value)) + '. Me toca: ' + tocan.join(', ') + '.' : '');
      var u = 'https://wa.me/' + CFG.WHATSAPP + '?text=' + encodeURIComponent(w);
      msg(m, '', 'ok'); m.innerHTML = 'Falta un paso: <a href="' + u + '" target="_blank" rel="noopener">envía tu solicitud por WhatsApp</a> y te confirmamos la hora.';
      window.open(u, '_blank', 'noopener');
    });
  }

  /* ───────── locales ───────── */
  // Feriados nacionales 2027: hoja Feriados de la app, cotejada con el calendario publicado. Agregar 2028 antes de diciembre de 2027.
  var FERIADOS = ['2027-01-01', '2027-03-26', '2027-03-27', '2027-05-01', '2027-05-21', '2027-06-21', '2027-06-28', '2027-07-16', '2027-08-15', '2027-09-17', '2027-09-18', '2027-09-19', '2027-10-11', '2027-10-31', '2027-11-01', '2027-12-08', '2027-12-25'];
  function initLocales() {
    // horario por local: [lunes a viernes, sábado, domingo]; hora de Chile. No contempla feriados.
    var HORARIO = { vp: [['09:00', '19:30'], ['10:00', '18:30'], ['10:30', '17:00']], gm: [['09:30', '19:30'], ['10:00', '18:30'], null] };
    function estado() {
      var p = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Santiago', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()), g = function (t) { return p.filter(function (x) { return x.type === t; })[0].value; };
      var hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(new Date()), feriado = FERIADOS.indexOf(hoy) > -1;
      var dia = g('weekday'), h = g('hour') + ':' + g('minute'), k = dia === 'Sat' ? 1 : dia === 'Sun' ? 2 : 0;
      $$('[data-local]').forEach(function (el) {
        var t = HORARIO[el.getAttribute('data-local')][k], ab = !!t && h >= t[0] && h < t[1];
        el.textContent = ab ? 'Abierto ahora, hasta las ' + t[1] : t && h < t[0] ? 'Cerrado ahora, abre a las ' + t[0] : 'Cerrado ahora'; el.classList.toggle('cerrado', !ab); el.hidden = false;
        // en feriado no se promete nada según el horario normal
        if (feriado) { el.textContent = 'Hoy es feriado: revisa nuestro Instagram'; el.classList.add('cerrado'); }
      });
    }
    estado(); setInterval(estado, 60000);
    $$('[data-ver-mapa]').forEach(function (x) { x.onclick = function () { var c = $('.letrero__mapa', x.closest('.letrero')), d = x.getAttribute('data-ver-mapa'); if (!c.firstChild) c.innerHTML = '<iframe loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Mapa de ' + esc(d) + '" src="https://www.google.com/maps?q=' + encodeURIComponent(d) + '&output=embed"></iframe>'; c.hidden = !c.hidden; x.textContent = c.hidden ? 'Ver mapa' : 'Ocultar mapa'; }; });
  }

  function cargar() { E.productos = (window.ACS_CATALOGO || {}).productos || []; E.top = (window.ACS_CATALOGO || {}).masVendidos || {}; return Promise.resolve(); }
  safe(initPortada, 'portada'); safe(initAnatomia, 'anatomia'); safe(initAceite, 'aceite'); safe(initCabecera, 'cabecera'); safe(initTablero, 'tablero'); safe(initCatalogo, 'catalogo'); safe(initCot, 'cotizacion'); safe(initOdo, 'odometro'); safe(initAgenda, 'agenda'); safe(initLocales, 'locales');
  cargar().then(function () { safe(pintarEtapas, 'etapas'); safe(pintarCatalogo, 'hoja'); safe(pintarMuro, 'muro'); safe(pintarCot, 'cot'); safe(function () { elegirLuz(sel); }, 'luz'); if (!quieto) $('#aguja').style.transform = 'rotate(-120deg)'; }).catch(function () {});
})();
