/* AutoCarSur 3D · efectos de interfaz: abierto/cerrado en vivo, inclinación 3D de tarjetas,
   carrusel 3D de más vendidos. Sin dependencias. */
(function () {
  'use strict';
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finoPuntero = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ── Abierto / cerrado según hora de Chile (lun–sáb 09:30–19:30) ── */
  function horaChile() {
    try {
      var p = new Intl.DateTimeFormat('es-CL', { timeZone: 'America/Santiago', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
      var o = {}; p.forEach(function (x) { o[x.type] = x.value; });
      var dias = { dom: 0, lun: 1, mar: 2, 'mié': 3, mie: 3, jue: 4, vie: 5, 'sáb': 6, sab: 6 };
      var d = dias[String(o.weekday).toLowerCase().replace('.', '')];
      return { dia: d == null ? new Date().getDay() : d, min: Number(o.hour) % 24 * 60 + Number(o.minute) };
    } catch (e) { var n = new Date(); return { dia: n.getDay(), min: n.getHours() * 60 + n.getMinutes() }; }
  }
  function estado() {
    var h = horaChile(), abre = 570, cierra = 1170, laboral = h.dia >= 1 && h.dia <= 6;
    if (laboral && h.min >= abre && h.min < cierra) {
      var resta = cierra - h.min;
      return { abierto: true, txt: 'Abierto ahora', sub: resta <= 60 ? 'Cierra en ' + resta + ' min' : 'Hasta las 19:30' };
    }
    var manana = laboral && h.min < abre ? 'hoy' : (h.dia === 6 || h.dia === 0 ? 'el lunes' : 'mañana');
    if (h.dia === 6 && h.min < abre) manana = 'hoy';
    return { abierto: false, txt: 'Cerrado ahora', sub: 'Abrimos ' + manana + ' a las 09:30' };
  }
  function pintarEstado() {
    var e = estado();
    $$('[data-estado-local]').forEach(function (c) { c.classList.toggle('abierto', e.abierto); });
    $$('[data-abierto-txt]').forEach(function (x) { x.textContent = e.txt; });
    $$('[data-abierto-sub]').forEach(function (x) { x.textContent = e.sub; });
    $$('[data-estado-pill]').forEach(function (x) { x.textContent = e.abierto ? 'Abierto' : 'Cerrado'; x.classList.toggle('abierto', e.abierto); });
  }
  pintarEstado(); setInterval(pintarEstado, 60000);

  /* ── Inclinación 3D al pasar el puntero (solo mouse/trackpad) ── */
  if (finoPuntero && !quieto) {
    var activo = null, raf = 0, px = 0, py = 0;
    document.addEventListener('pointermove', function (e) {
      var el = e.target.closest && e.target.closest('[data-tilt], .prod, .mv__item');
      if (activo && activo !== el) { activo.style.transform = ''; activo.classList.remove('inclinada'); }
      activo = el; if (!el) return;
      px = e.clientX; py = e.clientY;
      if (!raf) raf = requestAnimationFrame(function () {
        raf = 0; if (!activo) return;
        var r = activo.getBoundingClientRect(), x = (px - r.left) / r.width - 0.5, y = (py - r.top) / r.height - 0.5;
        var fuerza = activo.classList.contains('puerta') ? 10 : 8;
        activo.classList.add('inclinada');
        activo.style.transform = 'perspective(900px) rotateX(' + (-y * fuerza).toFixed(2) + 'deg) rotateY(' + (x * fuerza).toFixed(2) + 'deg) translateZ(0)';
        activo.style.setProperty('--luz-x', ((x + 0.5) * 100).toFixed(1) + '%');
        activo.style.setProperty('--luz-y', ((y + 0.5) * 100).toFixed(1) + '%');
      });
    }, { passive: true });
    document.addEventListener('pointerleave', function () { if (activo) { activo.style.transform = ''; activo.classList.remove('inclinada'); activo = null; } });
  }

  /* ── Carrusel 3D: las tarjetas giran según su distancia al centro ── */
  var lista = document.getElementById('mv-lista');
  function curvar() {
    if (!lista || quieto) return;
    var r = lista.getBoundingClientRect(), centro = r.left + r.width / 2;
    $$('.mv__item', lista).forEach(function (it) {
      var b = it.getBoundingClientRect(), d = (b.left + b.width / 2 - centro) / r.width;
      d = Math.max(-1, Math.min(1, d));
      it.style.setProperty('--giro', (d * -28).toFixed(2) + 'deg');
      it.style.setProperty('--hundir', (Math.abs(d) * -120).toFixed(0) + 'px');
      it.style.setProperty('--brillo', (1 - Math.abs(d) * 0.45).toFixed(2));
    });
  }
  if (lista) {
    var pend = 0;
    lista.addEventListener('scroll', function () { if (!pend) pend = requestAnimationFrame(function () { pend = 0; curvar(); }); }, { passive: true });
    window.addEventListener('resize', curvar);
    new MutationObserver(curvar).observe(lista, { childList: true });
    $$('[data-carrusel]').forEach(function (b) {
      b.addEventListener('click', function () {
        var it = lista.querySelector('.mv__item'); var paso = it ? it.getBoundingClientRect().width + 20 : 300;
        lista.scrollBy({ left: paso * Number(b.getAttribute('data-carrusel')), behavior: quieto ? 'auto' : 'smooth' });
      });
    });
    curvar();
  }

  /* ── Encabezado: se vuelve más sólido al bajar ── */
  var top = document.getElementById('top');
  function cab() { top.classList.toggle('solido', window.scrollY > 40); }
  window.addEventListener('scroll', cab, { passive: true }); cab();
})();
