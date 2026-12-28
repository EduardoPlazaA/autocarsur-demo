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
    // El scroll solo decide cuántas herramientas hay colgadas; el vuelo lo hace una transición CSS,
    // que corre pareja aunque la rueda o el dedo avancen a saltos.
    var seccion = document.getElementById('fer-inicio'), tbs = tabla.querySelectorAll('.tb'), guia = document.getElementById('tabla-guia');
    var listas = false, pedido = false;
    var colgar = function () {
      pedido = false; if (!listas) return;
      var r = seccion.getBoundingClientRect(), largo = r.height - innerHeight;
      var p = largo > 0 ? Math.min(1, Math.max(0, -r.top / largo)) : 1;
      var n = Math.min(tbs.length, 1 + Math.floor(p * tbs.length / .85));
      for (var i = 0; i < tbs.length; i++) tbs[i].classList.toggle('puesta', i < n);
      guia.textContent = n < tbs.length ? 'Desliza para colgar las herramientas' : 'Toca una herramienta para buscarla';
    };
    var mover = function () { if (!pedido) { pedido = true; requestAnimationFrame(colgar); } };
    addEventListener('scroll', mover, { passive: true }); addEventListener('resize', mover);
    var empezar = function () { if (listas) return; listas = true; colgar(); };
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
