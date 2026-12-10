/* AutoCarSur · web pública — lógica de la página (IIFE, sin módulos).
   Datos: API Apps Script (config.js › API_URL) que lee Bicom solo con GET. Sin API_URL: modo demostración. */
(function () {
  'use strict';
  var CFG = window.ACS_CONFIG || {};
  var DEMO = !CFG.API_URL;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function safe(fn, nombre) { try { fn(); } catch (e) { console.error('[AutoCarSur] ' + nombre, e); } }
  var clp = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 });
  function plata(n) { return clp.format(Math.round(n || 0)); }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(txt) { var t = $('#toast'); t.textContent = txt; t.classList.add('ver'); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('ver'); }, 2200); }

  var estado = { linea: 'automotriz', productos: [], masVendidos: {}, grupo: '', texto: '', soloStock: true, mostrar: 24, cot: {} };

  /* ═════════ API ═════════ */
  function apiGet(accion, params) {
    var q = new URLSearchParams(Object.assign({ accion: accion }, params || {}));
    return fetch(CFG.API_URL + '?' + q.toString(), { method: 'GET' }).then(function (r) { return r.json(); }).then(function (j) { if (!j.ok) throw new Error(j.error || 'Error'); return j; });
  }
  function apiPost(cuerpo) {
    // text/plain evita la consulta previa CORS que Apps Script no responde
    return fetch(CFG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(cuerpo) })
      .then(function (r) { return r.json(); }).then(function (j) { if (!j.ok) throw new Error(j.error || 'Error'); return j; });
  }

  function cargarDatos() {
    if (DEMO) {
      var d = window.ACS_DEMO || { productos: [], masVendidos: {} };
      estado.productos = d.productos; estado.masVendidos = d.masVendidos;
      $('[data-estado-datos]').textContent = 'Modo demostración: datos de ejemplo';
      return Promise.resolve();
    }
    return apiGet('catalogo').then(function (j) {
      estado.productos = j.productos || []; estado.masVendidos = j.masVendidos || {};
      if (j.actualizado) $('[data-estado-datos]').textContent = 'Stock actualizado ' + new Date(j.actualizado).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
    }).catch(function (e) {
      console.warn(e);
      $('#grilla').innerHTML = '<p class="grilla__vacio">No pudimos cargar el catálogo en este momento. Escríbenos por WhatsApp y te cotizamos al tiro.</p>';
    });
  }

  /* ═════════ Línea: Automotriz / Ferretería ═════════ */
  function initLinea() {
    var guardada = null;
    try { guardada = localStorage.getItem('acs_linea'); } catch (e) {}
    var porUrl = (location.hash.match(/linea=(automotriz|ferreteria)/) || [])[1];
    var portal = $('#portal');
    if (porUrl || guardada) aplicarLinea(porUrl || guardada, false);
    else { portal.hidden = false; document.documentElement.style.overflow = 'hidden'; $('.portal__lado', portal).focus({ preventScroll: true }); }
    $$('[data-elegir]').forEach(function (b) {
      b.addEventListener('click', function () {
        var desdePortal = !!b.closest('#portal');
        aplicarLinea(b.getAttribute('data-elegir'), true);
        if (desdePortal) cerrarPortal();
      });
    });
  }
  function cerrarPortal() {
    var portal = $('#portal');
    if (window.gsap) window.gsap.to(portal, { opacity: 0, duration: 0.45, ease: 'power2.out', onComplete: function () { portal.hidden = true; portal.style.opacity = ''; } });
    else portal.hidden = true;
    document.documentElement.style.overflow = '';
    introHero();
  }
  function aplicarLinea(l, guardar) {
    if (l !== 'ferreteria') l = 'automotriz';
    estado.linea = l; estado.grupo = ''; estado.mostrar = 24;
    document.body.setAttribute('data-linea', l);
    $$('.linea-switch [data-elegir]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-elegir') === l)); });
    if (window.ACS_ESCENA) window.ACS_ESCENA.setLinea(l);
    var wa = $('#wa-flotante');
    wa.href = 'https://wa.me/' + CFG.WHATSAPP + '?text=' + encodeURIComponent('Hola AutoCarSur, tengo una consulta de ' + (l === 'ferreteria' ? 'ferretería' : 'repuestos') + '.');
    if (guardar) { try { localStorage.setItem('acs_linea', l); } catch (e) {} }
    if (estado.productos.length) { pintarChips(); pintarCatalogo(); pintarMasVendidos(); }
  }

  /* ═════════ Más vendidos ═════════ */
  function porCodigo(c) { for (var i = 0; i < estado.productos.length; i++) if (estado.productos[i].codigo === c) return estado.productos[i]; return null; }
  function stockHtml(s) {
    if (s <= 0) return '<span class="stock stock--no">Sin stock</span>';
    if (s <= 3) return '<span class="stock stock--poco">Quedan ' + s + '</span>';
    return '<span class="stock stock--ok">' + (s > 20 ? '+20' : s) + ' disponibles</span>';
  }
  /* Imagen del producto: 1) foto propia del producto (Bicom img_one o catálogo del fabricante),
     2) imagen referencial por tipo (assets/productos/<tipo>.jpg, si existe), 3) ilustración de línea. */
  function imagenHtml(p, clase) {
    var I = window.ACS_ICONOS, tipo = I ? I.clave(p) : '';
    var dibujo = I ? I.svg(p) : '';
    var ref = '<span class="pimg__ref">Imagen referencial</span>';
    if (p.img && /^https:\/\//.test(p.img))
      return '<div class="pimg pimg--foto ' + clase + '" data-dibujo="' + esc(tipo) + '"><img src="' + esc(p.img) + '" alt="' + esc(p.nombre) + '" loading="lazy" decoding="async"></div>';
    if (I && I.fotos.indexOf(tipo) > -1)
      return '<div class="pimg pimg--foto ' + clase + '" data-dibujo="' + esc(tipo) + '"><img src="assets/productos/' + tipo + '.jpg" alt="" loading="lazy" decoding="async">' + ref + '</div>';
    return '<div class="pimg pimg--dibujo ' + clase + '">' + dibujo + ref + '</div>';
  }
  // Si una foto no carga, se cambia por la ilustración.
  document.addEventListener('error', function (e) {
    var img = e.target; if (!img || img.tagName !== 'IMG') return;
    var caja = img.closest('.pimg--foto'); if (!caja || !window.ACS_ICONOS) return;
    var p = porCodigo(caja.closest('[data-cod]') ? caja.closest('[data-cod]').getAttribute('data-cod') : '');
    caja.className = caja.className.replace('pimg--foto', 'pimg--dibujo');
    caja.innerHTML = (p ? window.ACS_ICONOS.svg(p) : '') + '<span class="pimg__ref">Imagen referencial</span>';
  }, true);
  function botonAgregar(p) {
    return '<button class="agregar" type="button" data-agregar="' + esc(p.codigo) + '"' + (p.stock > 0 ? '' : ' disabled') + '>' + (p.stock > 0 ? 'Agregar' : 'Sin stock') + '</button>';
  }
  function pintarMasVendidos() {
    var cods = (estado.masVendidos[estado.linea] || []).slice(0, 6);
    var lista = cods.map(porCodigo).filter(Boolean);
    if (!lista.length) return;
    $('#mv-lista').innerHTML = lista.map(function (p, i) {
      return '<li class="mv__item" data-cod="' + esc(p.codigo) + '"><span class="mv__pos" aria-hidden="true">' + (i + 1) + '</span>' + imagenHtml(p, 'pimg--mv') +
        '<span class="mv__cat">' + esc(p.grupo) + '</span><h3 class="mv__nombre">' + esc(p.nombre) + '</h3>' + stockHtml(p.stock) +
        '<div class="mv__pie"><span class="precio">' + plata(p.precio) + '</span>' + botonAgregar(p) + '</div></li>';
    }).join('');
  }

  /* ═════════ Catálogo ═════════ */
  function productosLinea() { return estado.productos.filter(function (p) { return p.linea === estado.linea; }); }
  function pintarChips() {
    var grupos = {};
    productosLinea().forEach(function (p) { grupos[p.grupo] = (grupos[p.grupo] || 0) + 1; });
    var nombres = Object.keys(grupos).sort();
    $('#chips').innerHTML = '<button class="chip" type="button" data-grupo="" aria-pressed="' + (!estado.grupo) + '">Todo</button>' +
      nombres.map(function (g) { return '<button class="chip" type="button" data-grupo="' + esc(g) + '" aria-pressed="' + (estado.grupo === g) + '">' + esc(g) + '</button>'; }).join('');
  }
  function filtrados() {
    var palabras = norm(estado.texto).split(/\s+/).filter(Boolean);
    return productosLinea().filter(function (p) {
      if (estado.grupo && p.grupo !== estado.grupo) return false;
      if (estado.soloStock && p.stock <= 0) return false;
      if (!palabras.length) return true;
      var h = norm(p.nombre + ' ' + p.codigo + ' ' + p.grupo + ' ' + (p.subgrupo || ''));
      return palabras.every(function (w) { return h.indexOf(w) > -1; });
    }).sort(function (a, b) { return (b.stock > 0) - (a.stock > 0) || a.nombre.localeCompare(b.nombre, 'es'); });
  }
  function pintarCatalogo() {
    var lista = filtrados(), vis = lista.slice(0, estado.mostrar);
    var g = $('#grilla');
    g.innerHTML = vis.length ? vis.map(function (p, i) {
      return '<article class="prod" data-cod="' + esc(p.codigo) + '" style="animation-delay:' + Math.min(i, 12) * 30 + 'ms">' + imagenHtml(p, 'pimg--prod') +
        '<div class="prod__cab"><span>' + esc(p.subgrupo || p.grupo) + '</span>' + stockHtml(p.stock) + '</div>' +
        '<h3>' + esc(p.nombre) + '</h3><span class="prod__cod">Cód. ' + esc(p.codigo) + (p.unidad ? ' · ' + esc(p.unidad.toLowerCase()) : '') + '</span>' +
        '<div class="prod__pie"><span class="precio">' + plata(p.precio) + '</span>' + botonAgregar(p) + '</div></article>';
    }).join('') : '<p class="grilla__vacio">No encontramos «' + esc(estado.texto) + '». Prueba con otra palabra o pregúntanos por WhatsApp: muchas veces lo tenemos por pedido.</p>';
    $('#grilla-cuenta').textContent = lista.length ? 'Mostrando ' + vis.length + ' de ' + lista.length + ' productos' : '';
    $('#ver-mas').hidden = vis.length >= lista.length;
    var total = productosLinea().filter(function (p) { return p.stock > 0; }).length;
    $('[data-total-productos]').textContent = total > 0 ? total : '+500';
  }
  function initCatalogo() {
    $('#grilla').innerHTML = new Array(8).join('<div class="esqueleto"></div>');
    var t;
    $('#buscar').addEventListener('input', function (e) { clearTimeout(t); t = setTimeout(function () { estado.texto = e.target.value; estado.mostrar = 24; pintarCatalogo(); }, 160); });
    $('#solo-stock').addEventListener('change', function (e) { estado.soloStock = e.target.checked; estado.mostrar = 24; pintarCatalogo(); });
    $('#chips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-grupo]'); if (!b) return;
      estado.grupo = b.getAttribute('data-grupo'); estado.mostrar = 24;
      $$('#chips .chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c === b)); });
      pintarCatalogo();
    });
    $('#ver-mas').addEventListener('click', function () { estado.mostrar += 24; pintarCatalogo(); });
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-agregar]'); if (!b || b.disabled) return;
      agregar(b.getAttribute('data-agregar'), 1);
      b.classList.add('ok'); b.textContent = '✓ Agregado';
      setTimeout(function () { b.classList.remove('ok'); b.textContent = 'Agregar'; }, 1400);
    });
  }

  /* ═════════ Cotización ═════════ */
  function guardarCot() { try { localStorage.setItem('acs_cot', JSON.stringify(estado.cot)); } catch (e) {} }
  function leerCot() { try { estado.cot = JSON.parse(localStorage.getItem('acs_cot') || '{}') || {}; } catch (e) { estado.cot = {}; } }
  function agregar(cod, n) {
    var p = porCodigo(cod); if (!p) return;
    var actual = estado.cot[cod] || 0, nuevo = Math.max(0, Math.min(actual + n, p.stock));
    if (n > 0 && nuevo === actual) { toast('No hay más stock de este producto'); return; }
    if (nuevo) estado.cot[cod] = nuevo; else delete estado.cot[cod];
    guardarCot(); pintarCot();
    if (n > 0) { toast('Agregado a tu cotización'); var c = $('[data-cot-n]'); c.classList.add('salta'); setTimeout(function () { c.classList.remove('salta'); }, 300); }
  }
  function itemsCot() {
    return Object.keys(estado.cot).map(function (c) { var p = porCodigo(c); return p ? { p: p, n: estado.cot[c] } : null; }).filter(Boolean);
  }
  function pintarCot() {
    var items = itemsCot(), total = 0, unidades = 0;
    $('#cot-items').innerHTML = items.map(function (it) {
      var sub = it.p.precio * it.n; total += sub; unidades += it.n;
      return '<li class="cot__item"><b>' + esc(it.p.nombre) + '</b><span class="sub">' + plata(sub) + '</span>' +
        '<div class="cant"><button type="button" data-mas="' + esc(it.p.codigo) + '" data-n="-1" aria-label="Quitar uno">−</button><span>' + it.n + '</span><button type="button" data-mas="' + esc(it.p.codigo) + '" data-n="1" aria-label="Agregar uno">+</button></div>' +
        '<button class="cot__quitar" type="button" data-mas="' + esc(it.p.codigo) + '" data-n="-999">Quitar</button></li>';
    }).join('');
    $('[data-cot-n]').textContent = unidades;
    var hay = items.length > 0;
    $('#cot-vacio').hidden = hay; $('#cot-totales').hidden = !hay;
    if (!$('#cot-listo').hidden) return;
    $('#form-cot').hidden = !hay;
    var neto = Math.round(total / 1.19);
    $('[data-neto]').textContent = plata(neto); $('[data-iva]').textContent = plata(total - neto); $('[data-total]').textContent = plata(total);
  }
  function validar(form) {
    var ok = true;
    $$('[required]', form).forEach(function (el) {
      var v = el.value.trim(), bien = !!v;
      if (el.type === 'tel') bien = v.replace(/\D/g, '').length >= 8;
      el.setAttribute('aria-invalid', String(!bien)); if (!bien) ok = false;
    });
    return ok;
  }
  function msg(el, txt, tipo) { el.textContent = txt; el.className = 'form__msg ' + (tipo || ''); }
  function textoWhatsApp(numero, items, datos) {
    var total = 0;
    var lineas = items.map(function (it) { total += it.p.precio * it.n; return '• ' + it.n + ' × ' + it.p.nombre + ' (' + it.p.codigo + ') ' + plata(it.p.precio * it.n); });
    return 'Hola AutoCarSur, quiero confirmar la cotización ' + numero + ':\n' + lineas.join('\n') + '\nTotal: ' + plata(total) + '\nRetiro en: ' + datos.local + '\nNombre: ' + datos.nombre;
  }
  function initCot() {
    leerCot();
    var dlg = $('#cot');
    $$('[data-abrir-cot]').forEach(function (b) { b.addEventListener('click', function () { pintarCot(); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }); });
    $('[data-cerrar-cot]').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    $('#cot-items').addEventListener('click', function (e) { var b = e.target.closest('[data-mas]'); if (b) agregar(b.getAttribute('data-mas'), Number(b.getAttribute('data-n'))); });
    $('#form-cot').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target, m = $('#cot-msg');
      if (f.web.value) return; // trampa para robots
      if (!validar(f)) { msg(m, 'Revisa tu nombre y un WhatsApp válido.', 'error'); return; }
      var items = itemsCot(); if (!items.length) return;
      var datos = { nombre: f.nombre.value.trim(), telefono: f.telefono.value.trim(), local: f.local.value };
      var btn = $('button[type="submit"]', f); btn.disabled = true; btn.textContent = 'Generando…'; msg(m, '');
      var envio = DEMO
        ? Promise.resolve({ numero: 'DEMO-' + String(Date.now()).slice(-5) })
        : apiPost({ accion: 'cotizar', nombre: datos.nombre, telefono: datos.telefono, local: datos.local, items: items.map(function (it) { return { codigo: it.p.codigo, cantidad: it.n }; }) });
      envio.then(function (r) {
        $('[data-cot-numero]').textContent = r.numero;
        $('#cot-wa').href = 'https://wa.me/' + CFG.WHATSAPP + '?text=' + encodeURIComponent(textoWhatsApp(r.numero, items, datos));
        f.hidden = true; $('#cot-listo').hidden = false;
        if (r.items) { r.items.forEach(function (x) { var p = porCodigo(x.codigo); if (p) p.precio = x.precio; }); }
      }).catch(function (err) {
        msg(m, 'No se pudo generar: ' + err.message + '. Puedes enviarla igual por WhatsApp.', 'error');
      }).then(function () { btn.disabled = false; btn.textContent = 'Generar cotización'; });
    });
    $('#cot-pdf').addEventListener('click', function () { window.print(); });
    $('#cot-nueva').addEventListener('click', function () { estado.cot = {}; guardarCot(); $('#cot-listo').hidden = true; pintarCot(); });
    pintarCot();
  }

  /* ═════════ Agenda del taller ═════════ */
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function horasDemo(fecha) {
    var base = ['09:30', '10:30', '11:30', '12:30', '15:00', '16:00', '17:00', '18:00'];
    var semilla = Number(fecha.replace(/-/g, '')) % 7;
    return { horas: base.map(function (h, i) { return { hora: h, libre: (i + semilla) % 3 !== 0 }; }) };
  }
  function initAgenda() {
    var form = $('#form-agenda'); if (!form) return;
    var fecha = $('#agenda-fecha'), caja = $('#agenda-horas'), m = $('#agenda-msg'), elegida = '';
    var hoy = new Date(), max = new Date(); max.setDate(max.getDate() + 30);
    fecha.min = iso(hoy); fecha.max = iso(max);
    fecha.addEventListener('change', function () {
      elegida = '';
      var d = new Date(fecha.value + 'T12:00:00');
      if (!fecha.value) return;
      if (d.getDay() === 0) { caja.innerHTML = '<p class="horas__vacio">Los domingos el taller está cerrado. Elige otro día.</p>'; return; }
      caja.innerHTML = '<p class="horas__vacio">Buscando horas libres…</p>';
      (DEMO ? Promise.resolve(horasDemo(fecha.value)) : apiGet('horas', { fecha: fecha.value })).then(function (r) {
        var ahora = new Date();
        var hs = (r.horas || []).filter(function (h) { return fecha.value !== iso(ahora) || h.hora > String(ahora.getHours()).padStart(2, '0') + ':' + String(ahora.getMinutes()).padStart(2, '0'); });
        caja.innerHTML = hs.length ? hs.map(function (h) { return '<button type="button" class="hora" role="radio" aria-checked="false" data-hora="' + h.hora + '"' + (h.libre ? '' : ' disabled') + '>' + h.hora + '</button>'; }).join('') : '<p class="horas__vacio">No quedan horas ese día.</p>';
      }).catch(function () { caja.innerHTML = '<p class="horas__vacio">No pudimos ver las horas. Escríbenos por WhatsApp.</p>'; });
    });
    caja.addEventListener('click', function (e) {
      var b = e.target.closest('[data-hora]'); if (!b || b.disabled) return;
      elegida = b.getAttribute('data-hora');
      $$('.hora', caja).forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.web.value) return;
      if (!validar(form)) { msg(m, 'Completa los campos marcados.', 'error'); return; }
      if (!elegida) { msg(m, 'Elige una hora disponible.', 'error'); return; }
      var d = { accion: 'agendar', servicio: form.servicio.value, marca: form.marca.value, modelo: form.modelo.value.trim(), patente: form.patente.value.trim().toUpperCase(), fecha: fecha.value, hora: elegida, nombre: form.nombre.value.trim(), telefono: form.telefono.value.trim() };
      var btn = $('button[type="submit"]', form); btn.disabled = true; btn.textContent = 'Reservando…';
      (DEMO ? Promise.resolve({ numero: 'DEMO-H' + String(Date.now()).slice(-4) }) : apiPost(d)).then(function (r) {
        var fechaTxt = new Date(d.fecha + 'T12:00:00').toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' });
        var wa = 'https://wa.me/' + CFG.WHATSAPP + '?text=' + encodeURIComponent('Hola AutoCarSur, reservé la hora ' + r.numero + ' para ' + d.servicio + ' el ' + fechaTxt + ' a las ' + d.hora + ' (' + d.marca + ' ' + d.modelo + ').');
        m.innerHTML = '✓ Hora reservada (' + esc(r.numero) + ') para el ' + esc(fechaTxt) + ' a las ' + esc(d.hora) + '. <a href="' + wa + '" target="_blank" rel="noopener">Confirmar por WhatsApp</a>';
        m.className = 'form__msg ok';
        form.reset(); caja.innerHTML = '<p class="horas__vacio">Elige un día para ver las horas libres.</p>'; elegida = '';
      }).catch(function (err) { msg(m, 'No se pudo reservar: ' + err.message, 'error'); })
        .then(function () { btn.disabled = false; btn.textContent = 'Reservar hora'; });
    });
  }

  /* ═════════ Mapas (se cargan al acercarse) ═════════ */
  function initMapas() {
    var cajas = $$('[data-mapa]');
    function cargar(c) {
      if (c.querySelector('iframe')) return;
      c.innerHTML = '<iframe loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Mapa de ' + esc(c.getAttribute('data-mapa')) + '" src="https://www.google.com/maps?q=' + encodeURIComponent(c.getAttribute('data-mapa')) + '&output=embed"></iframe>';
    }
    if (!('IntersectionObserver' in window)) { cajas.forEach(cargar); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { cargar(e.target); io.unobserve(e.target); } }); }, { rootMargin: '400px' });
    cajas.forEach(function (c) { io.observe(c); });
  }

  /* ═════════ Revelado al hacer scroll ═════════ */
  function initReveal() {
    var els = $$('.seccion__cab, .mv, .filtros, .cotizador__grid > *, .taller__grid > *, .local, .faq details');
    els.forEach(function (el) { el.classList.add('reveal'); });
    if (!('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('visto'); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } }); }, { threshold: 0.05 });
    els.forEach(function (el) { io.observe(el); });
    setTimeout(function () { els.forEach(function (el) { el.classList.add('visto'); }); }, 6000); // red de seguridad
  }

  /* ═════════ Modo claro / oscuro ═════════ */
  function initTema() {
    var raiz = document.documentElement, btn = $('#btn-tema'), meta = $('meta[name="theme-color"]');
    function aplicar(t, animar) {
      if (animar) { raiz.classList.add('cambiando-tema'); setTimeout(function () { raiz.classList.remove('cambiando-tema'); }, 400); }
      raiz.setAttribute('data-tema', t);
      btn.setAttribute('aria-label', t === 'claro' ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro');
      meta.setAttribute('content', t === 'claro' ? '#F4F3F0' : '#0B0B0C');
      if (window.ACS_ESCENA && window.ACS_ESCENA.setTema) window.ACS_ESCENA.setTema(t);
    }
    aplicar(raiz.getAttribute('data-tema') === 'claro' ? 'claro' : 'oscuro', false);
    btn.addEventListener('click', function () {
      var t = raiz.getAttribute('data-tema') === 'claro' ? 'oscuro' : 'claro';
      try { localStorage.setItem('acs_tema', t); } catch (e) {}
      aplicar(t, true);
    });
    // Si la persona nunca eligió, sigue al sistema cuando este cambia
    if (window.matchMedia) {
      var mq = matchMedia('(prefers-color-scheme: light)'), seguir = function (e) {
        var g = null; try { g = localStorage.getItem('acs_tema'); } catch (x) {}
        if (!g) aplicar(e.matches ? 'claro' : 'oscuro', true);
      };
      if (mq.addEventListener) mq.addEventListener('change', seguir);
    }
  }

  var introHecha = false;
  function introHero() {
    if (introHecha || !window.gsap) return; introHecha = true;
    window.gsap.from('.hero__texto > *', { y: 30, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.09, clearProps: 'all' });
  }

  function iniciar() {
    safe(initTema, 'tema');
    safe(initLinea, 'linea');
    safe(initCatalogo, 'catalogo');
    safe(initCot, 'cotizacion');
    safe(initAgenda, 'agenda');
    safe(initMapas, 'mapas');
    safe(initReveal, 'reveal');
    if ($('#portal').hidden) safe(introHero, 'intro');
    cargarDatos().then(function () { safe(function () { pintarChips(); pintarCatalogo(); pintarMasVendidos(); pintarCot(); }, 'pintar'); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
