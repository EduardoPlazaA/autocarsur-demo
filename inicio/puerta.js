/* Inicio: repuestos o ferretería. La vista se elige con ?ver= (ver el script del <head>). */
(function () {
  'use strict';
  var d = document.documentElement, mundo = d.getAttribute('data-mundo'), linea = d.getAttribute('data-linea-mundo');
  var act = document.querySelector('.mundos [data-va="' + mundo + '"]'); if (act) act.setAttribute('aria-current', 'page');
  if (!linea) return;
  var b = document.querySelector('.lineas [data-linea="' + linea + '"]'); if (b) b.click();
  var f = document.getElementById('busca-ferre');
  if (linea === 'ferreteria') {
    var tabla = document.getElementById('tabla');
    // La posición de cada herramienta sale del scroll: si el dedo se detiene, la herramienta queda
    // donde va, y al subir se devuelve. El suavizado dura una fracción de segundo, solo para la rueda.
    var seccion = document.getElementById('fer-inicio'), tbs = tabla.querySelectorAll('.tb'), guia = document.getElementById('tabla-guia');
    var listas = false, cuadro = 0, meta = 0, va = 0;
    var quieto = matchMedia('(prefers-reduced-motion: reduce)');
    var pintar = function () {
      for (var i = 0; i < tbs.length; i++) {
        var t = quieto.matches ? 1 : Math.min(1, Math.max(0, va - i)), falta = Math.pow(1 - t, 2), s = tbs[i].style, lado = i % 2 ? 1 : -1;
        s.transform = falta ? 'translate(' + (45 * lado * falta) + 'vw,' + (-30 * falta) + 'vh) rotate(' + (52 * lado * falta) + 'deg) scale(' + (1 + .5 * falta) + ')' : 'none';
        s.opacity = Math.min(1, t * 3); s.visibility = t > 0 ? 'visible' : 'hidden'; s.pointerEvents = t === 1 ? 'auto' : 'none';
      }
      guia.textContent = va >= tbs.length || quieto.matches ? 'Toca una herramienta para buscarla' : 'Desliza para colgar las herramientas';
    };
    var paso = function () {
      va += (meta - va) * .35; if (Math.abs(meta - va) < .004) va = meta;
      pintar(); cuadro = va === meta ? 0 : requestAnimationFrame(paso);
    };
    var medir = function () {
      var r = seccion.getBoundingClientRect(), largo = r.height - innerHeight;
      var p = largo > 0 ? Math.min(1, Math.max(0, -r.top / largo)) : 1;
      meta = Math.min(tbs.length, p * tbs.length / .85);
    };
    var mover = function () { if (!listas) return; medir(); if (!cuadro) cuadro = requestAnimationFrame(paso); };
    addEventListener('scroll', mover, { passive: true }); addEventListener('resize', mover);
    var empezar = function () { if (listas) return; listas = true; medir(); va = meta; pintar(); };
    // espera las fotos para que ninguna herramienta llegue a medio cargar
    Promise.all([].map.call(tbs, function (b) { var i = b.querySelector('img'); return i.decode ? i.decode().catch(function () {}) : null; })).then(empezar);
    setTimeout(empezar, 2500);
    tabla.addEventListener('click', function (e) {
      var t = e.target.closest('[data-busca]'); if (!t) return;
      document.getElementById('q-ferre').value = t.getAttribute('data-busca'); f.requestSubmit();
    });
  }
  f.addEventListener('submit', function (e) {
    e.preventDefault(); var q = document.getElementById('buscar'); q.value = document.getElementById('q-ferre').value;
    q.dispatchEvent(new Event('input')); document.getElementById('catalogo').scrollIntoView();
  });
})();
