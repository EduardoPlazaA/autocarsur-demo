/* AutoCarSur · escena 3D del inicio.
   Automotriz: el auto del logo AutoCarSur convertido en un modelo de alambre 3D (dos costados + travesaños),
   con ruedas que giran, la franja roja de la marca y la ruta corriendo bajo el auto.
   Ferretería: una tuerca y un perno de alambre girando. Cambia con window.ACS_ESCENA.setLinea(). */
(function () {
  'use strict';
  var canvas = document.getElementById('escena3d');
  if (!canvas || !window.THREE) return;
  var T = window.THREE;

  var renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { canvas.style.display = 'none'; return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = T.SRGBColorSpace;

  var escena = new T.Scene();
  escena.fog = new T.Fog(0x0B0B0C, 9, 22);
  var camara = new T.PerspectiveCamera(32, 1, 0.1, 100);
  camara.position.set(0, 1.4, 11);

  var BLANCO = new T.MeshBasicMaterial({ color: 0xECEDEF, transparent: true, opacity: 0.95 });
  var RUTA = new T.MeshBasicMaterial({ color: 0x2C2E34 });
  var LINEA_TUERCA = new T.LineBasicMaterial({ color: 0xECEDEF });
  var LINEA_PERNO = new T.LineBasicMaterial({ color: 0x8A8F99 });
  var GRIS = new T.MeshBasicMaterial({ color: 0x6B6F78, transparent: true, opacity: 0.8 });
  var ROJO = new T.MeshBasicMaterial({ color: 0xE2463F, transparent: true, opacity: 1 });
  var AMBAR = new T.MeshBasicMaterial({ color: 0xF2A93B, transparent: true, opacity: 1 });

  /* ── SVG del logo → curvas 3D (solo comandos absolutos M, L, H, C) ── */
  function px(x, y, z) { return new T.Vector3((x - 506) / 95, -(y - 400) / 95, z); }
  function curvasDesdeSvg(d, z) {
    var tok = d.match(/[MLHC]|-?[\d.]+/g), i = 0, cmd = '', x = 0, y = 0, sub = [], todas = [];
    function num() { return parseFloat(tok[i++]); }
    while (i < tok.length) {
      if (/[MLHC]/.test(tok[i])) cmd = tok[i++];
      if (cmd === 'M') { if (sub.length) todas.push(sub); sub = []; x = num(); y = num(); cmd = 'L'; continue; }
      if (cmd === 'L') { var nx = num(), ny = num(); sub.push(new T.LineCurve3(px(x, y, z), px(nx, ny, z))); x = nx; y = ny; }
      else if (cmd === 'H') { var hx = num(); sub.push(new T.LineCurve3(px(x, y, z), px(hx, y, z))); x = hx; }
      else if (cmd === 'C') {
        var a = num(), b = num(), c = num(), e = num(), f = num(), g = num();
        sub.push(new T.CubicBezierCurve3(px(x, y, z), px(a, b, z), px(c, e, z), px(f, g, z))); x = f; y = g;
      } else i++;
    }
    if (sub.length) todas.push(sub);
    return todas;
  }
  function tubo(curvas, radio, mat) {
    var g = new T.Group();
    curvas.forEach(function (lista) {
      var cp = new T.CurvePath(); lista.forEach(function (c) { cp.add(c); });
      g.add(new T.Mesh(new T.TubeGeometry(cp, Math.max(24, lista.length * 28), radio, 6, false), mat));
    });
    return g;
  }

  /* Trazos tomados del logo (assets/autocarsur-logo.svg) + piso y ruedas para darle volumen */
  var TRAZOS = [
    ['M132,422 C176,408.4 208,396.4 248,393.6 L324,391.6 C368,368 416,342 472,330 C540,318.8 632,319.6 704,339.6 C760,355.6 816,372.4 856,380.4 C878,384.4 880.8,394 878.4,402.8', BLANCO, 0.022],
    ['M354,392.4 C392,367.6 432,346 480,338 C552,330.8 624,334.8 680,344.4 L750.4,360.4 L754.4,366.8 L682.4,391.6', GRIS, 0.014],
    ['M650.4,342.8 L676.8,388.4', GRIS, 0.014],
    ['M877.6,398 L824,399.6 C801.6,401.2 801.6,419.6 824,420.4 L878.4,420.4 L878.4,398', ROJO, 0.016],
    ['M132,422 L138,452 L238,452 M346,452 L698,452 M806,452 L872,452 L880.8,428.4 L878.4,402.8', BLANCO, 0.02]
  ];
  var ANCHO = 0.95; // medio ancho del auto
  var auto = new T.Group();
  [-ANCHO, ANCHO].forEach(function (z) {
    TRAZOS.forEach(function (t) { auto.add(tubo(curvasDesdeSvg(t[0], z), t[2], t[1])); });
  });
  // Franja roja de la marca (línea de cintura), solo en el costado visible, con brillo
  var franja = tubo(curvasDesdeSvg('M344,394.8 L820,394.8', ANCHO + 0.002), 0.03, ROJO);
  auto.add(franja);
  // Travesaños entre costados: trompa, parabrisas, techo, luneta, zaga y piso
  [[132, 422], [248, 393.6], [472, 330], [704, 339.6], [856, 380.4], [878.4, 402.8], [138, 452], [872, 452]].forEach(function (p) {
    var c = new T.LineCurve3(px(p[0], p[1], -ANCHO), px(p[0], p[1], ANCHO));
    auto.add(new T.Mesh(new T.TubeGeometry(c, 2, 0.012, 6, false), GRIS));
  });
  // Ruedas: neumático (toro) + llanta de 5 rayos
  var ruedas = [];
  [[292, 452], [752, 452]].forEach(function (p) {
    [-ANCHO, ANCHO].forEach(function (z) {
      var r = new T.Group(); r.position.copy(px(p[0], p[1], z));
      r.add(new T.Mesh(new T.TorusGeometry(0.36, 0.04, 10, 48), BLANCO));
      r.add(new T.Mesh(new T.TorusGeometry(0.2, 0.014, 8, 32), GRIS));
      for (var k = 0; k < 5; k++) {
        var rayo = new T.Mesh(new T.BoxGeometry(0.025, 0.3, 0.02), GRIS);
        rayo.rotation.z = k * Math.PI * 2 / 5; rayo.position.set(Math.sin(-rayo.rotation.z) * 0.1, Math.cos(rayo.rotation.z) * 0.1, 0);
        r.add(rayo);
      }
      auto.add(r); ruedas.push(r);
    });
  });
  auto.position.y = -0.2;

  /* ── Ruta: líneas que pasan bajo el auto ── */
  var ruta = new T.Group();
  var marcasRuta = [];
  var geoMarca = new T.BoxGeometry(1.1, 0.01, 0.05);
  for (var i = 0; i < 14; i++) {
    [-2.2, 0, 2.2].forEach(function (z, j) {
      var m = new T.Mesh(geoMarca, j === 1 ? GRIS : RUTA);
      m.position.set(-12 + i * 2, -0.88, z); ruta.add(m); marcasRuta.push(m);
    });
  }
  // Estelas rojas de velocidad
  var estelas = [];
  for (var s = 0; s < 18; s++) {
    var largo = 0.6 + Math.random() * 1.8;
    var est = new T.Mesh(new T.BoxGeometry(largo, 0.012, 0.012), new T.MeshBasicMaterial({ color: s % 3 ? 0x6B6F78 : 0xC8312B, transparent: true, opacity: 0.35 + Math.random() * 0.4 }));
    est.position.set(-10 + Math.random() * 20, -0.5 + Math.random() * 3.6, -3 - Math.random() * 5);
    est.userData.v = 0.06 + Math.random() * 0.12;
    ruta.add(est); estelas.push(est);
  }

  var grupoAuto = new T.Group(); grupoAuto.add(auto); grupoAuto.add(ruta);
  escena.add(grupoAuto);

  /* ── Ferretería: tuerca hexagonal + perno ── */
  var grupoFerre = new T.Group();
  (function () {
    var hex = new T.Shape();
    for (var k = 0; k < 6; k++) { var a = k * Math.PI / 3 + Math.PI / 6; hex[k ? 'lineTo' : 'moveTo'](Math.cos(a) * 1.3, Math.sin(a) * 1.3); }
    var hueco = new T.Path(); hueco.absarc(0, 0, 0.6, 0, Math.PI * 2, true); hex.holes.push(hueco);
    var geo = new T.ExtrudeGeometry(hex, { depth: 0.9, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2, curveSegments: 40 });
    geo.center();
    var tuerca = new T.LineSegments(new T.EdgesGeometry(geo, 20), LINEA_TUERCA);
    // Rosca interior: hélice
    var pts = []; for (var t = 0; t <= 1; t += 0.005) { var ang = t * Math.PI * 2 * 5; pts.push(new T.Vector3(Math.cos(ang) * 0.6, Math.sin(ang) * 0.6, -0.45 + t * 0.9)); }
    var rosca = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 300, 0.018, 6, false), AMBAR);
    var nut = new T.Group(); nut.add(tuerca); nut.add(rosca); nut.position.set(-0.6, 0.6, 0);
    // Perno: cabeza hexagonal + vástago con hélice
    var cab = new T.CylinderGeometry(0.75, 0.75, 0.45, 6); var cabeza = new T.LineSegments(new T.EdgesGeometry(cab), LINEA_PERNO);
    var pts2 = []; for (var u = 0; u <= 1; u += 0.003) { var b = u * Math.PI * 2 * 14; pts2.push(new T.Vector3(Math.cos(b) * 0.36, -0.25 - u * 2.8, Math.sin(b) * 0.36)); }
    var vastago = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts2), 600, 0.016, 5, false), GRIS);
    var perno = new T.Group(); perno.add(cabeza); perno.add(vastago); perno.position.set(1.5, 0.9, -0.8); perno.rotation.z = -0.5;
    grupoFerre.add(nut); grupoFerre.add(perno);
    grupoFerre.userData = { nut: nut, perno: perno };
  })();
  grupoFerre.visible = false;
  escena.add(grupoFerre);

  /* ── Tamaño, posición según pantalla ── */
  function ajustar() {
    var w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camara.aspect = w / h; camara.updateProjectionMatrix();
    var movil = w < 700;
    // Ancho visible a la distancia del auto: el auto ocupa ~55 % (escritorio) o ~85 % (móvil) y se corre a la derecha
    var visW = 2 * Math.tan(camara.fov * Math.PI / 360) * camara.position.z * camara.aspect;
    var esc = Math.min(1.15, (movil ? 0.74 : 0.44) * visW / 7.2);
    grupoAuto.scale.setScalar(esc);
    grupoAuto.position.set(movil ? 0 : visW * 0.2, movil ? 0.5 : 0.55, 0);
    grupoFerre.position.set(movil ? 0 : visW * 0.24, movil ? 0.6 : 0.3, 0);
    grupoFerre.userData.esc = Math.min(1, esc * 1.1);
  }
  window.addEventListener('resize', ajustar);
  ajustar();

  /* ── Interacción: el mouse mueve levemente la cámara ── */
  var mx = 0, my = 0;
  window.addEventListener('pointermove', function (e) { mx = e.clientX / window.innerWidth - 0.5; my = e.clientY / window.innerHeight - 0.5; }, { passive: true });

  /* ── Cambio de línea con transición ── */
  var linea = 'automotriz', mezcla = 1; // 1 = automotriz visible
  function setLinea(l) { linea = l; }

  /* ── Tema claro / oscuro: las líneas pasan de blanco a grafito ── */
  var PALETAS = {
    oscuro: { fondo: 0x0B0B0C, linea: 0xECEDEF, gris: 0x6B6F78, ruta: 0x2C2E34, perno: 0x8A8F99, ambar: 0xF2A93B },
    claro:  { fondo: 0xF4F3F0, linea: 0x1C1D21, gris: 0x8A8F99, ruta: 0xD6D3CC, perno: 0x63676F, ambar: 0xB8700A }
  };
  function setTema(t) {
    var p = PALETAS[t] || PALETAS.oscuro;
    escena.fog.color.setHex(p.fondo);
    BLANCO.color.setHex(p.linea); LINEA_TUERCA.color.setHex(p.linea);
    GRIS.color.setHex(p.gris); RUTA.color.setHex(p.ruta); LINEA_PERNO.color.setHex(p.perno); AMBAR.color.setHex(p.ambar);
  }
  setTema(document.documentElement.getAttribute('data-tema') === 'claro' ? 'claro' : 'oscuro');

  /* ── Un solo bucle rAF; se pausa fuera de vista o con la pestaña oculta ── */
  var visible = true, t0 = performance.now();
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }, { threshold: 0 }).observe(canvas);
  var intro = 0;
  function cuadro(ahora) {
    requestAnimationFrame(cuadro);
    if (!visible || document.hidden) return;
    var t = (ahora - t0) / 1000;
    intro = Math.min(1, intro + 0.012);
    var obj = linea === 'automotriz' ? 1 : 0;
    mezcla += (obj - mezcla) * 0.08;
    grupoAuto.visible = mezcla > 0.02; grupoFerre.visible = mezcla < 0.98;
    var ea = 1 - Math.pow(1 - intro, 3);
    // Auto: entra desde la izquierda, gira en 3/4 y vibra levemente
    auto.position.x = (1 - ea) * -6 + (1 - mezcla) * -4;
    auto.rotation.y = -0.55 + Math.sin(t * 0.3) * 0.12 + mx * 0.4;
    auto.position.y = -0.2 + Math.sin(t * 9) * 0.006;
    ruta.rotation.y = auto.rotation.y;
    ruedas.forEach(function (r) { r.rotation.z += 0.09; });
    marcasRuta.forEach(function (m) { m.position.x += 0.12; if (m.position.x > 14) m.position.x -= 28; });
    estelas.forEach(function (e) { e.position.x += e.userData.v * 3; if (e.position.x > 11) e.position.x = -11; });
    [BLANCO, GRIS, ROJO].forEach(function (m) { m.opacity = (m === GRIS ? 0.8 : 1) * mezcla * ea; });
    ROJO.color.setHSL(0.006, 0.7, 0.5 + Math.sin(t * 2) * 0.06);
    // Ferretería
    var f = grupoFerre.userData, fm = 1 - mezcla;
    f.nut.rotation.set(0.5 + my * 0.3, t * 0.5 + mx * 0.6, 0.2);
    f.perno.rotation.y = -t * 0.8;
    grupoFerre.scale.setScalar((f.esc || 1) * (0.6 + fm * 0.4));
    AMBAR.opacity = fm;
    // Cámara
    camara.position.x += (mx * 0.8 - camara.position.x) * 0.04;
    camara.position.y += (1.4 - my * 0.6 - camara.position.y) * 0.04;
    camara.lookAt(0, 0.6, 0);
    renderer.render(escena, camara);
  }
  requestAnimationFrame(cuadro);

  window.ACS_ESCENA = { setLinea: setLinea, setTema: setTema };
})();
