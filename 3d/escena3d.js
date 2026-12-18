/* AutoCarSur 3D · escena del inicio.
   Automotriz: disco de freno perforado y ventilado con caliper rojo, girando sobre un pedestal.
   Ferretería: perno con hilo y tuerca de bronce, con golillas orbitando.
   La pieza "se dibuja sola" (aristas que avanzan) y luego aparece el metal.
   API: window.ACS_ESCENA.setLinea('automotriz'|'ferreteria'), .setTema('claro'|'oscuro'). */
(function () {
  'use strict';
  var canvas = document.getElementById('escena3d');
  if (!canvas || !window.THREE) return;
  var T = window.THREE;
  var movil = window.matchMedia('(max-width: 760px)').matches;
  var quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas: canvas, antialias: !movil, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { document.documentElement.classList.add('sin-3d'); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, movil ? 1.5 : 2));
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  var escena = new T.Scene();
  var camara = new T.PerspectiveCamera(30, 1, 0.1, 100);
  camara.position.set(0, 0.5, 10);

  /* ── Entorno de luz (estudio con softboxes), uno por línea, generado una vez ── */
  var entornos = {};
  function entorno(acento) {
    if (entornos[acento]) return entornos[acento];
    var s = new T.Scene();
    s.add(new T.Mesh(new T.BoxGeometry(30, 30, 30), new T.MeshBasicMaterial({ color: 0x0c0c0f, side: T.BackSide })));
    function caja(w, h, color, fuerza, x, y, z) {
      var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(fuerza), side: T.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
    }
    caja(10, 3, 0xffffff, 5, 0, 9, 3);        // luz cenital
    caja(3, 9, 0xffffff, 2.6, -9, 1, 4);      // lateral izquierda
    caja(3, 7, acento, 4.5, 9, 0, -1);        // lateral de color de la marca
    caja(12, 1.2, 0xffffff, 1.8, 0, -3, 9);   // rebote frontal bajo
    caja(6, 6, acento, 1.2, 0, 2, -10);       // fondo
    var pm = new T.PMREMGenerator(renderer);
    entornos[acento] = pm.fromScene(s, 0.035).texture;
    pm.dispose();
    return entornos[acento];
  }
  var luz = new T.DirectionalLight(0xffffff, 1.4);
  luz.position.set(-3, 6, 5);
  escena.add(luz);

  /* ── Materiales ── */
  var M = {
    acero: new T.MeshStandardMaterial({ color: 0xb9bdc5, metalness: 1, roughness: 0.3 }),
    pista: new T.MeshStandardMaterial({ color: 0x9da1a9, metalness: 1, roughness: 0.42 }),
    oscuro: new T.MeshStandardMaterial({ color: 0x3a3d44, metalness: 0.9, roughness: 0.45 }),
    rojo: new T.MeshPhysicalMaterial({ color: 0xd3302a, metalness: 0.25, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 }),
    bronce: new T.MeshStandardMaterial({ color: 0xd9a54a, metalness: 1, roughness: 0.24 }),
    zinc: new T.MeshStandardMaterial({ color: 0xc8ccd2, metalness: 1, roughness: 0.22 }),
    pedestal: new T.MeshStandardMaterial({ color: 0x1b1c20, metalness: 0.85, roughness: 0.35 }),
    blanco: new T.MeshBasicMaterial({ color: 0xffffff })
  };

  /* ── Utilidades de forma ── */
  function circulo(r, horario) { var p = new T.Path(); p.absarc(0, 0, r, 0, Math.PI * 2, !!horario); return p; }
  function agujero(forma, x, y, r) { var h = new T.Path(); h.absarc(x, y, r, 0, Math.PI * 2, true); forma.holes.push(h); }
  function extruir(forma, prof, bisel, seg) {
    var g = new T.ExtrudeGeometry(forma, { depth: prof, bevelEnabled: bisel > 0, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 2, curveSegments: seg || 48 });
    g.translate(0, 0, -prof / 2);
    return g;
  }

  /* ── Automotriz: disco de freno + caliper ── */
  function crearFreno() {
    var g = new T.Group(), rotor = new T.Group();
    var R = 1.55, RI = 0.8;
    var anillo = new T.Shape(); anillo.absarc(0, 0, R, 0, Math.PI * 2, false); anillo.holes.push(circulo(RI, true));
    for (var k = 0; k < 3; k++) {
      var rr = 0.97 + k * 0.19;
      for (var i = 0; i < 12; i++) { var a = (i / 12) * Math.PI * 2 + k * 0.17; agujero(anillo, Math.cos(a) * rr, Math.sin(a) * rr, 0.052); }
    }
    var gPlaca = extruir(anillo, 0.07, 0.012, movil ? 28 : 44);
    var pA = new T.Mesh(gPlaca, M.pista); pA.position.z = 0.11;
    var pB = new T.Mesh(gPlaca, M.pista); pB.position.z = -0.11;
    rotor.add(pA, pB);
    // aletas de ventilación entre las dos placas
    var gAleta = new T.BoxGeometry(0.7, 0.03, 0.16);
    for (var j = 0; j < 30; j++) {
      var b = (j / 30) * Math.PI * 2, al = new T.Mesh(gAleta, M.oscuro);
      al.position.set(Math.cos(b) * 1.18, Math.sin(b) * 1.18, 0); al.rotation.z = b + 0.35; rotor.add(al);
    }
    // campana central con 5 pernos
    var cara = new T.Shape(); cara.absarc(0, 0, RI + 0.02, 0, Math.PI * 2, false); cara.holes.push(circulo(0.3, true));
    for (var n = 0; n < 5; n++) { var c = (n / 5) * Math.PI * 2; agujero(cara, Math.cos(c) * 0.52, Math.sin(c) * 0.52, 0.075); }
    var tapa = new T.Mesh(extruir(cara, 0.08, 0.02, 40), M.acero); tapa.position.z = 0.48;
    var campana = new T.Mesh(new T.CylinderGeometry(RI, RI, 0.36, 64, 1, true), M.acero);
    campana.rotation.x = Math.PI / 2; campana.position.z = 0.3;
    rotor.add(tapa, campana);
    var gPerno = new T.CylinderGeometry(0.06, 0.06, 0.3, 16);
    for (var q = 0; q < 5; q++) {
      var d = (q / 5) * Math.PI * 2, pr = new T.Mesh(gPerno, M.zinc);
      pr.rotation.x = Math.PI / 2; pr.position.set(Math.cos(d) * 0.52, Math.sin(d) * 0.52, 0.6); rotor.add(pr);
    }
    g.add(rotor);
    // caliper: sector anular con bordes redondeados, abraza el disco arriba a la derecha
    var a0 = 0.25, a1 = 1.25, r0 = 1.08, r1 = 1.8;
    var cal = new T.Shape();
    cal.absarc(0, 0, r1, a0, a1, false);
    cal.absarc(Math.cos(a1) * (r0 + r1) / 2, Math.sin(a1) * (r0 + r1) / 2, (r1 - r0) / 2, a1, a1 + Math.PI, false);
    cal.absarc(0, 0, r0, a1, a0, true);
    cal.absarc(Math.cos(a0) * (r0 + r1) / 2, Math.sin(a0) * (r0 + r1) / 2, (r1 - r0) / 2, a0 + Math.PI, a0 + Math.PI * 2, false);
    var caliper = new T.Mesh(extruir(cal, 0.5, 0.08, 32), M.rojo);
    g.add(caliper);
    // franja blanca de marca sobre el caliper
    var fr = new T.Mesh(new T.TorusGeometry(1.44, 0.018, 8, 40, 0.62), M.blanco);
    fr.rotation.z = 0.43; fr.position.z = 0.34; g.add(fr);
    g.userData.giro = rotor;
    g.rotation.set(0.12, -0.55, 0);
    return g;
  }

  /* ── Ferretería: perno con hilo + tuerca de bronce + golillas ── */
  function hexagono(r) {
    var s = new T.Shape();
    for (var i = 0; i < 6; i++) { var a = (i / 6) * Math.PI * 2 + Math.PI / 6; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    s.closePath(); return s;
  }
  function crearPerno() {
    var g = new T.Group(), giro = new T.Group();
    // cabeza
    var cab = new T.Mesh(extruir(hexagono(0.62), 0.42, 0.06, 6), M.zinc);
    cab.rotation.x = Math.PI / 2; cab.position.y = 1.55; giro.add(cab);
    // vástago
    var vas = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 3.0, 40), M.acero); vas.position.y = 0.0; giro.add(vas);
    // hilo: hélice
    var puntos = [], vueltas = 15, alto = 2.3;
    for (var i = 0; i <= vueltas * 24; i++) { var t = i / (vueltas * 24), a = t * vueltas * Math.PI * 2; puntos.push(new T.Vector3(Math.cos(a) * 0.31, -1.45 + t * alto, Math.sin(a) * 0.31)); }
    var hilo = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(puntos), vueltas * (movil ? 16 : 28), 0.045, 6, false), M.acero);
    giro.add(hilo);
    // tuerca de bronce con agujero
    var tf = hexagono(0.72); tf.holes.push(circulo(0.34, true));
    var tuerca = new T.Mesh(extruir(tf, 0.5, 0.07, 32), M.bronce);
    tuerca.rotation.x = Math.PI / 2; tuerca.position.y = -0.35; giro.add(tuerca);
    // golillas orbitando
    var gf = new T.Shape(); gf.absarc(0, 0, 0.36, 0, Math.PI * 2, false); gf.holes.push(circulo(0.17, true));
    var gG = extruir(gf, 0.05, 0.015, 32), orbita = new T.Group();
    for (var k = 0; k < 3; k++) {
      var w = new T.Mesh(gG, k === 1 ? M.bronce : M.zinc), ang = (k / 3) * Math.PI * 2;
      w.position.set(Math.cos(ang) * 2.0, 0.4 * Math.sin(ang * 2), Math.sin(ang) * 2.0);
      w.rotation.set(ang, ang * 0.7, 0); orbita.add(w);
    }
    var cont = new T.Group(); cont.add(giro, orbita); cont.scale.setScalar(0.8); cont.position.y = 0.15; g.add(cont);
    g.userData.giro = giro; g.userData.orbita = orbita;
    g.rotation.set(0.15, 0, -0.32);
    return g;
  }

  /* ── Pedestal y sombra ── */
  var pedestal = new T.Group();
  var base = new T.Mesh(new T.CylinderGeometry(1.45, 1.65, 0.42, 64), M.pedestal);
  var aro = new T.Mesh(new T.TorusGeometry(1.46, 0.025, 10, 96), new T.MeshBasicMaterial({ color: 0xe2463f }));
  aro.rotation.x = Math.PI / 2; aro.position.y = 0.21;
  var sombraCv = document.createElement('canvas'); sombraCv.width = sombraCv.height = 128;
  var sx = sombraCv.getContext('2d'), gr = sx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 128, 128);
  var sombra = new T.Mesh(new T.PlaneGeometry(5, 5), new T.MeshBasicMaterial({ map: new T.CanvasTexture(sombraCv), transparent: true, depthWrite: false }));
  sombra.rotation.x = -Math.PI / 2; sombra.position.y = -0.22;
  // halo de luz sobre el pedestal
  var haloCv = document.createElement('canvas'); haloCv.width = haloCv.height = 128;
  var hx = haloCv.getContext('2d'), hg = hx.createRadialGradient(64, 64, 0, 64, 64, 64);
  hg.addColorStop(0, 'rgba(255,255,255,.9)'); hg.addColorStop(0.4, 'rgba(255,255,255,.25)'); hg.addColorStop(1, 'rgba(255,255,255,0)'); hx.fillStyle = hg; hx.fillRect(0, 0, 128, 128);
  var haloMat = new T.MeshBasicMaterial({ map: new T.CanvasTexture(haloCv), color: 0xe2463f, transparent: true, opacity: 0.3, depthWrite: false, blending: T.AdditiveBlending });
  var halo = new T.Mesh(new T.PlaneGeometry(4.2, 4.2), haloMat); halo.rotation.x = -Math.PI / 2; halo.position.y = 0.215;
  pedestal.add(sombra, base, aro, halo);
  pedestal.position.y = -2.05;

  /* ── Polvo / chispas ── */
  var nP = movil ? 90 : 220, pos = new Float32Array(nP * 3);
  for (var i = 0; i < nP; i++) { pos[i * 3] = (Math.random() - 0.5) * 9; pos[i * 3 + 1] = Math.random() * 6 - 2.5; pos[i * 3 + 2] = (Math.random() - 0.5) * 5; }
  var gPolvo = new T.BufferGeometry(); gPolvo.setAttribute('position', new T.BufferAttribute(pos, 3));
  var polvoMat = new T.PointsMaterial({ color: 0xe2463f, size: movil ? 0.035 : 0.028, transparent: true, opacity: 0.7, depthWrite: false, blending: T.AdditiveBlending });
  var polvo = new T.Points(gPolvo, polvoMat);

  var escenario = new T.Group();   // pedestal + pieza: se mueve según el diseño
  var flota = new T.Group();       // la pieza flotando
  escenario.add(pedestal, flota);
  escena.add(escenario, polvo);

  /* ── "Se dibuja sola": aristas que avanzan y luego aparece el metal ── */
  var piezas = { automotriz: null, ferreteria: null }, actual = null, linea = 'automotriz', tIntro = 0, saliendo = null;
  function prepararDibujo(grupo, color) {
    var lineas = [];
    grupo.traverse(function (o) {
      if (!o.isMesh) return;
      o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0;
      var aristas = new T.LineSegments(new T.EdgesGeometry(o.geometry, 30), new T.LineBasicMaterial({ color: color, transparent: true, opacity: 1 }));
      aristas.userData.total = aristas.geometry.attributes.position.count;
      aristas.geometry.setDrawRange(0, 0);
      o.add(aristas); lineas.push(aristas);
    });
    grupo.userData.lineas = lineas;
  }
  function pieza(l) {
    if (!piezas[l]) { piezas[l] = l === 'ferreteria' ? crearPerno() : crearFreno(); prepararDibujo(piezas[l], l === 'ferreteria' ? 0xf2a93b : 0xff5a4f); }
    return piezas[l];
  }
  function aplicarIntro(g, t) {
    var dib = Math.min(1, t / 1.5), solido = Math.min(1, Math.max(0, (t - 0.9) / 1.1)), fuera = Math.min(1, Math.max(0, (t - 1.9) / 0.8));
    g.userData.lineas.forEach(function (ln) {
      ln.geometry.setDrawRange(0, Math.floor(ln.userData.total * dib / 2) * 2);
      ln.material.opacity = 1 - fuera; ln.visible = fuera < 1;
    });
    g.traverse(function (o) {
      if (!o.isMesh) return;
      o.material.opacity = solido;
      var listo = solido >= 1; o.material.transparent = !listo; o.material.depthWrite = solido > 0.5;
    });
  }
  function setLinea(l) {
    l = l === 'ferreteria' ? 'ferreteria' : 'automotriz';
    if (l === linea && actual) return;
    linea = l;
    var acento = l === 'ferreteria' ? 0xf2a93b : 0xe2463f;
    escena.environment = entorno(acento);
    aro.material.color.setHex(acento); haloMat.color.setHex(acento); polvoMat.color.setHex(acento);
    if (actual) { saliendo = { g: actual, t: 0 }; }
    actual = pieza(l);
    actual.scale.setScalar(1); flota.add(actual);
    tIntro = quieto ? 3 : 0; aplicarIntro(actual, tIntro);
    pedir();
  }

  /* ── Tamaño y encuadre (escritorio: pieza a la derecha; celular: arriba al centro) ── */
  var ancho = 0, alto = 0, angosto = false;
  function medir() {
    var r = canvas.getBoundingClientRect();
    if (r.width === ancho && r.height === alto) return;
    ancho = r.width; alto = r.height;
    renderer.setSize(ancho, alto, false);
    camara.aspect = ancho / Math.max(alto, 1);
    angosto = camara.aspect < 0.95;
    if (angosto) { escenario.position.set(0, 1.45, 0); escenario.scale.setScalar(0.52); camara.fov = 36; }
    else { escenario.position.set(camara.aspect > 1.6 ? 2.35 : 1.7, 0.15, 0); escenario.scale.setScalar(camara.aspect > 1.6 ? 0.88 : 0.76); camara.fov = 30; }
    camara.updateProjectionMatrix();
    pedir();
  }
  window.addEventListener('resize', medir);

  /* ── Interacción: el puntero (o el giroscopio) inclina la pieza; el scroll la hace girar ── */
  var mx = 0, my = 0, tx = 0, ty = 0, scrollP = 0;
  window.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; tx = (e.clientX / window.innerWidth - 0.5) * 2; ty = (e.clientY / window.innerHeight - 0.5) * 2; pedir(); }, { passive: true });
  window.addEventListener('scroll', function () { scrollP = Math.min(1, window.scrollY / Math.max(1, alto)); pedir(); }, { passive: true });

  /* ── Bucle: se detiene cuando el inicio no se ve o la pestaña está oculta ── */
  var visible = true, corriendo = false, ultimo = 0, reloj = 0;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; pedir(); }).observe(canvas);
  document.addEventListener('visibilitychange', pedir);
  function pedir() { if (!corriendo && visible && !document.hidden) { corriendo = true; ultimo = performance.now(); requestAnimationFrame(cuadro); } }
  var saltar = false;
  function cuadro(ahora) {
    if (!visible || document.hidden) { corriendo = false; return; }
    var dt = Math.min(0.05, (ahora - ultimo) / 1000); ultimo = ahora;
    // En celular dibuja a ~30 cps para cuidar batería
    if (movil) { saltar = !saltar; if (saltar) { requestAnimationFrame(cuadro); return; } dt *= 2; }
    reloj += dt;
    if (actual && tIntro < 3) { tIntro += dt; aplicarIntro(actual, tIntro); }
    if (saliendo) {
      saliendo.t += dt * 2.4; var s = Math.max(0.001, 1 - saliendo.t);
      saliendo.g.scale.setScalar(s); saliendo.g.rotation.y += dt * 6;
      if (saliendo.t >= 1) { flota.remove(saliendo.g); saliendo.g.scale.setScalar(1); saliendo = null; }
    }
    mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
    var mov = quieto ? 0 : 1;
    flota.position.y = 0.25 + Math.sin(reloj * 1.3) * 0.12 * mov - scrollP * 0.6;
    flota.rotation.y = mx * 0.35 + scrollP * 1.6 + Math.sin(reloj * 0.4) * 0.25 * mov;
    flota.rotation.x = my * 0.18 + scrollP * 0.3;
    if (actual && actual.userData.giro) {
      if (linea === 'automotriz') actual.userData.giro.rotation.z -= dt * 0.9 * mov;
      else actual.userData.giro.rotation.y += dt * 0.6 * mov;
    }
    if (actual && actual.userData.orbita) actual.userData.orbita.rotation.y += dt * 0.5 * mov;
    polvo.rotation.y += dt * 0.03 * mov; polvo.position.y = (reloj * 0.08 * mov) % 1;
    camara.position.x = mx * 0.25; camara.position.y = 0.5 - my * 0.15;
    camara.lookAt(0, 0, 0);
    renderer.render(escena, camara);
    var animando = !quieto || tIntro < 3 || saliendo || Math.abs(tx - mx) > 0.001;
    if (animando) requestAnimationFrame(cuadro); else corriendo = false;
  }

  window.ACS_ESCENA = {
    setLinea: setLinea,
    setTema: function (t) { renderer.toneMappingExposure = t === 'claro' ? 1.15 : 1.05; M.pedestal.color.setHex(t === 'claro' ? 0x2a2c31 : 0x1b1c20); pedir(); }
  };
  medir();
  setLinea(document.body.getAttribute('data-linea') || 'automotriz');
  setTimeout(function () { canvas.classList.add('listo'); }, 60);
})();
