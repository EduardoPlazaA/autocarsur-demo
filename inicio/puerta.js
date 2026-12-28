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
    var colgar = function () { tabla.classList.add('colgado'); };
    // espera las fotos para que ninguna herramienta llegue a medio cargar
    Promise.all([].map.call(tabla.querySelectorAll('img'), function (i) { return i.decode ? i.decode().catch(function () {}) : null; })).then(colgar);
    setTimeout(colgar, 2500);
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
