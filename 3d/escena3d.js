/* AutoCarSur 3D · escena del inicio.
   Automotriz: 3 autos genéricos de segmento medio (sedán, furgón, hatchback), sin marcas ni logos,
   sobre una tornamesa; cada uno muestra sus piezas: la carrocería se levanta, las ruedas se abren
   y quedan a la vista discos, calipers y resortes.
   Ferretería: 5 herramientas que se van turnando (martillo, llave, destornillador, taladro, perno y tuerca),
   cada una con su propia animación.
   Cada pieza "se dibuja sola" (aristas que avanzan) y luego aparece el material. Todo es geometría
   generada en código: no descarga modelos 3D (0 KB extra).
   API: window.ACS_ESCENA.setLinea('automotriz'|'ferreteria'), .setTema('claro'|'oscuro'), .ir(indice). */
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
  document.documentElement.classList.add('con-3d');

  var escena = new T.Scene();
  var camara = new T.PerspectiveCamera(30, 1, 0.1, 100);
  camara.position.set(0, 0.5, 10);

  /* ── Entorno de luz (estudio con softboxes), uno por línea ── */
  var entornos = {};
  function entorno(acento) {
    if (entornos[acento]) return entornos[acento];
    var s = new T.Scene();
    s.add(new T.Mesh(new T.BoxGeometry(30, 30, 30), new T.MeshBasicMaterial({ color: 0x0c0c0f, side: T.BackSide })));
    function panel(w, h, color, fuerza, x, y, z) {
      var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(fuerza), side: T.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
    }
    panel(10, 3, 0xffffff, 5, 0, 9, 3);
    panel(3, 9, 0xffffff, 2.6, -9, 1, 4);
    panel(3, 7, acento, 4.5, 9, 0, -1);
    panel(12, 1.2, 0xffffff, 1.8, 0, -3, 9);
    panel(6, 6, acento, 1.2, 0, 2, -10);
    var pm = new T.PMREMGenerator(renderer);
    entornos[acento] = pm.fromScene(s, 0.035).texture;
    pm.dispose();
    return entornos[acento];
  }
  var luz = new T.DirectionalLight(0xffffff, 1.4);
  luz.position.set(-3, 6, 5);
  escena.add(luz);

  /* ── Materiales ── */
  function pintura(c) { return new T.MeshPhysicalMaterial({ color: c, metalness: 0.45, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06 }); }
  var M = {
    acero: new T.MeshStandardMaterial({ color: 0xb9bdc5, metalness: 1, roughness: 0.3 }),
    pista: new T.MeshStandardMaterial({ color: 0x9da1a9, metalness: 1, roughness: 0.42 }),
    oscuro: new T.MeshStandardMaterial({ color: 0x2c2e34, metalness: 0.8, roughness: 0.5 }),
    goma: new T.MeshStandardMaterial({ color: 0x141416, metalness: 0, roughness: 0.85 }),
    rojo: new T.MeshPhysicalMaterial({ color: 0xd3302a, metalness: 0.25, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 }),
    ambar: new T.MeshPhysicalMaterial({ color: 0xf2a020, metalness: 0.1, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }),
    bronce: new T.MeshStandardMaterial({ color: 0xd9a54a, metalness: 1, roughness: 0.24 }),
    zinc: new T.MeshStandardMaterial({ color: 0xc8ccd2, metalness: 1, roughness: 0.2 }),
    cromo: new T.MeshStandardMaterial({ color: 0xe4e7ec, metalness: 1, roughness: 0.12 }),
    vidrio: new T.MeshPhysicalMaterial({ color: 0x0a0c11, metalness: 0.3, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02 }),
    faro: new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3dd, emissiveIntensity: 0.3, metalness: 0.2, roughness: 0.2 }),
    cola: new T.MeshStandardMaterial({ color: 0x5a0d0b, emissive: 0xff2a1f, emissiveIntensity: 0.4, roughness: 0.3 }),
    resorte: new T.MeshStandardMaterial({ color: 0xe2463f, metalness: 0.6, roughness: 0.35 }),
    pedestal: new T.MeshStandardMaterial({ color: 0x1b1c20, metalness: 0.85, roughness: 0.35 })
  };
  var brilloFaro = 0.3, brilloCola = 0.4;

  /* ── Utilidades ── */
  function circulo(r, horario) { var p = new T.Path(); p.absarc(0, 0, r, 0, Math.PI * 2, !!horario); return p; }
  function agujero(forma, x, y, r) { var h = new T.Path(); h.absarc(x, y, r, 0, Math.PI * 2, true); forma.holes.push(h); }
  function extruir(forma, prof, bisel, seg) {
    var g = new T.ExtrudeGeometry(forma, { depth: prof, bevelEnabled: bisel > 0, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 2, curveSegments: seg || 32 });
    g.translate(0, 0, -prof / 2);
    return g;
  }
  function poligono(pts) { var s = new T.Shape(); pts.forEach(function (p, i) { if (i) s.lineTo(p[0], p[1]); else s.moveTo(p[0], p[1]); }); s.closePath(); return s; }
  function caja(w, h, d, mat, x, y, z) { var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x || 0, y || 0, z || 0); return m; }
  function cil(r1, r2, h, seg, mat) { return new T.Mesh(new T.CylinderGeometry(r1, r2, h, seg), mat); }
  function helice(r, alto, vueltas, grosor, segPorVuelta) {
    var pts = [];
    for (var i = 0; i <= vueltas * 24; i++) { var t = i / (vueltas * 24), a = t * vueltas * Math.PI * 2; pts.push(new T.Vector3(Math.cos(a) * r, t * alto, Math.sin(a) * r)); }
    return new T.TubeGeometry(new T.CatmullRomCurve3(pts), Math.round(vueltas * (segPorVuelta || (movil ? 14 : 24))), grosor, 6, false);
  }
  function hexagono(r) { var p = []; for (var i = 0; i < 6; i++) { var a = (i / 6) * Math.PI * 2 + Math.PI / 6; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return poligono(p); }
  function estrella(cx, r1, r2, n) { var p = new T.Path(); for (var i = 0; i < n * 2; i++) { var a = (i / (n * 2)) * Math.PI * 2, r = i % 2 ? r2 : r1; if (i) p.lineTo(cx + Math.cos(a) * r, Math.sin(a) * r); else p.moveTo(cx + Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); return p; }
  function suave(a, b, t) { var x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); }

  /* ═════════ AUTOS GENÉRICOS (sin marcas) ═════════ */
  // Perfil lateral (x = largo, adelante es +x; y = alto). {arco: x} recorta el paso de rueda.
  var R_RUEDA = 0.36, R_ARCO = 0.45;
  function perfil(pts) {
    var s = new T.Shape(), primero = true;
    pts.forEach(function (p) {
      if (p.arco !== undefined) { s.absarc(p.arco, R_RUEDA, R_ARCO, Math.PI, 0, true); return; }
      if (primero) { s.moveTo(p[0], p[1]); primero = false; } else s.lineTo(p[0], p[1]);
    });
    s.closePath(); return s;
  }
  var TIPOS = {
    sedan: {
      color: 0xc8231c, ruedas: [-1.28, 1.3], ancho: 1.7,
      bajo: [[-2.15, 0.34], { arco: -1.28 }, { arco: 1.3 }, [2.17, 0.34], [2.22, 0.58], [2.12, 0.74], [1.05, 0.84], [-1.55, 0.88], [-2.08, 0.86], [-2.2, 0.6]],
      vidrio: [[1.08, 0.83], [0.28, 1.3], [-0.8, 1.33], [-1.62, 0.87]],
      techo: [0.22, -0.78, 1.33], pilar: -0.22, faroY: 0.64
    },
    furgon: {
      color: 0xf1f1ee, ruedas: [-1.45, 1.3], ancho: 1.74,
      bajo: [[-2.1, 0.34], { arco: -1.45 }, { arco: 1.3 }, [1.98, 0.34], [2.05, 0.6], [1.95, 0.84], [1.25, 0.99], [-2.1, 1.0]],
      vidrio: [[1.27, 0.98], [0.55, 1.64], [-0.22, 1.66], [-0.22, 0.98]],
      carga: [[-0.2, 0.98], [-0.2, 1.72], [-2.02, 1.72], [-2.12, 1.6], [-2.12, 0.98]],
      techo: [0.5, -0.22, 1.67], pilar: null, faroY: 0.7, puerta: -0.75
    },
    hatch: {
      color: 0x1f3d73, ruedas: [-1.25, 1.25], ancho: 1.68,
      bajo: [[-2.0, 0.34], { arco: -1.25 }, { arco: 1.25 }, [2.02, 0.34], [2.08, 0.56], [2.0, 0.7], [0.95, 0.83], [-1.85, 0.88], [-2.05, 0.7]],
      vidrio: [[0.97, 0.82], [0.2, 1.3], [-1.25, 1.32], [-1.9, 0.87]],
      techo: [0.14, -1.22, 1.32], pilar: -0.38, faroY: 0.62
    }
  };
  function crearRueda() {
    var r = new T.Group(), gira = new T.Group();
    var llanta = cil(R_RUEDA, R_RUEDA, 0.28, 32, M.goma); llanta.rotation.x = Math.PI / 2; gira.add(llanta);
    var cara = new T.Shape(); cara.absarc(0, 0, 0.25, 0, Math.PI * 2, false);
    for (var i = 0; i < 5; i++) { var a = (i / 5) * Math.PI * 2; agujero(cara, Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.06); }
    var aro = new T.Mesh(extruir(cara, 0.04, 0.01, 20), M.cromo); aro.position.z = 0.13; gira.add(aro);
    var disco = cil(0.2, 0.2, 0.03, 28, M.pista); disco.rotation.x = Math.PI / 2; disco.position.z = 0.06; gira.add(disco);
    r.add(gira);
    var caliper = caja(0.1, 0.16, 0.09, M.rojo, 0.13, 0.08, 0.06); caliper.rotation.z = -0.6; r.add(caliper);
    r.userData.gira = gira;
    return r;
  }
  function crearAuto(tipo) {
    var D = TIPOS[tipo], auto = new T.Group(), carro = new T.Group(), pint = pintura(D.color), w = D.ancho;
    carro.add(new T.Mesh(extruir(perfil(D.bajo), w - 0.12, 0.06, 24), pint));
    carro.add(new T.Mesh(extruir(poligono(D.vidrio), w - 0.24, 0.03, 8), M.vidrio));
    if (D.carga) carro.add(new T.Mesh(extruir(poligono(D.carga), w - 0.12, 0.05, 8), pint));
    var t = D.techo; carro.add(caja(t[0] - t[1], 0.05, w - 0.2, pint, (t[0] + t[1]) / 2, t[2], 0));
    if (D.pilar !== null) carro.add(caja(0.09, 0.44, w - 0.2, pint, D.pilar, 1.08, 0));
    if (D.puerta) {
      carro.add(caja(0.015, 0.62, w + 0.005, M.oscuro, D.puerta, 0.98, 0));
      carro.add(caja(1.6, 0.03, 0.04, M.oscuro, -1.1, 1.75, 0.55)); carro.add(caja(1.6, 0.03, 0.04, M.oscuro, -1.1, 1.75, -0.55));
    }
    var xf = D.bajo[3][0], xr = D.bajo[0][0];
    [-1, 1].forEach(function (s) {
      carro.add(caja(0.06, 0.12, 0.36, M.faro, xf + 0.02, D.faroY, s * (w / 2 - 0.3)));
      carro.add(caja(0.06, 0.1, 0.32, M.cola, xr - 0.04, D.faroY + 0.08, s * (w / 2 - 0.28)));
    });
    carro.add(caja(0.05, 0.12, w * 0.45, M.oscuro, xf + 0.01, D.faroY - 0.14, 0));
    auto.add(carro);
    var ruedas = [], resortes = [], gRes = helice(0.11, 1, 5, 0.022, 10);
    D.ruedas.forEach(function (x) {
      [-1, 1].forEach(function (s) {
        var r = crearRueda(); r.position.set(x, R_RUEDA, s * (w / 2 - 0.05)); if (s < 0) r.rotation.y = Math.PI;
        r.userData.z0 = r.position.z; r.userData.lado = s; auto.add(r); ruedas.push(r);
        var re = new T.Mesh(gRes, M.resorte); re.position.set(x, R_RUEDA, s * (w / 2 - 0.32)); re.userData.lado = s; auto.add(re); resortes.push(re);
      });
    });
    auto.userData = { tipo: 'auto', carro: carro, ruedas: ruedas, resortes: resortes, escala: 0.92 };
    return auto;
  }
  function animarAuto(g, lt, dt, mov) {
    var u = g.userData, e = quieto ? 0 : suave(2.6, 3.6, lt) * (1 - suave(6.6, 7.6, lt));
    u.carro.position.y = e * 0.62;
    u.ruedas.forEach(function (r) {
      r.position.z = r.userData.z0 + r.userData.lado * e * 0.5;
      r.userData.gira.rotation.z -= dt * 3.2 * mov * (1 - e * 0.7);
    });
    u.resortes.forEach(function (re) { re.scale.y = 0.42 + e * 0.62; re.position.z = re.userData.lado * (0.53 + e * 0.12); });
    brilloFaro = 0.3 + e * 2.2; brilloCola = 0.4 + e * 1.6;
  }

  /* ═════════ HERRAMIENTAS ═════════ */
  function crearMartillo() {
    var g = new T.Group(), mazo = new T.Group();
    var mango = cil(0.1, 0.12, 2.5, 20, M.ambar); mango.position.y = 1.25; mazo.add(mango);
    var puno = cil(0.15, 0.16, 0.95, 20, M.goma); puno.position.y = 0.5; mazo.add(puno);
    var cab = new T.Shape();
    cab.moveTo(0.8, 0.18); cab.lineTo(0.8, -0.18); cab.lineTo(0.52, -0.2); cab.lineTo(0.22, -0.15); cab.lineTo(-0.2, -0.15);
    cab.quadraticCurveTo(-0.6, -0.12, -1.0, 0.16); cab.lineTo(-0.94, 0.24); cab.quadraticCurveTo(-0.58, 0.08, -0.2, 0.22);
    cab.lineTo(0.22, 0.22); cab.lineTo(0.52, 0.2); cab.closePath();
    var cabeza = new T.Mesh(extruir(cab, 0.32, 0.04, 16), M.acero); cabeza.position.y = 2.55; mazo.add(cabeza);
    var cara = cil(0.2, 0.2, 0.08, 24, M.cromo); cara.rotation.z = Math.PI / 2; cara.position.set(0.83, 2.55, 0); mazo.add(cara);
    mazo.position.y = -1.45; g.add(mazo);
    g.userData = { tipo: 'martillo', mazo: mazo, escala: 1 };
    g.position.x = -0.35; g.rotation.y = -0.35;
    return g;
  }
  function animarMartillo(g, lt, dt, mov) {
    var u = g.userData, c = (lt % 1.7) / 1.7, ang;
    if (!mov) { u.mazo.rotation.z = -0.2; return; }
    if (c < 0.55) ang = -0.1 + 0.45 * suave(0, 0.55, c);           // toma impulso
    else if (c < 0.66) ang = 0.35 - 1.05 * suave(0.55, 0.66, c);   // golpe
    else ang = -0.7 + 0.6 * suave(0.7, 1, c);                      // vuelve
    u.mazo.rotation.z = ang;
  }
  function crearLlave() {
    var g = new T.Group(), llave = new T.Group(), a = Math.asin(0.15 / 0.44), c = 1.4;
    var s = new T.Shape();
    s.moveTo(-c + Math.cos(a) * 0.44, Math.sin(a) * 0.44);
    s.absarc(-c, 0, 0.44, a, Math.PI * 2 - a, false);
    s.absarc(c, 0, 0.44, Math.PI + a, Math.PI - a, false);
    s.closePath();
    s.holes.push(estrella(-c, 0.25, 0.21, 6), estrella(c, 0.25, 0.21, 6));
    var cuerpo = new T.Mesh(extruir(s, 0.14, 0.035, 36), M.cromo);
    cuerpo.position.x = c; llave.add(cuerpo);   // el pivote queda en el ojo izquierdo
    g.add(llave);
    var tf = hexagono(0.2); tf.holes.push(circulo(0.1, true));
    g.add(new T.Mesh(extruir(tf, 0.3, 0.02, 6), M.bronce));
    var perno = cil(0.1, 0.1, 0.9, 16, M.acero); perno.rotation.x = Math.PI / 2; perno.position.z = -0.3; g.add(perno);
    g.userData = { tipo: 'llave', llave: llave, tuerca: g.children[1], escala: 1 };
    llave.scale.setScalar(0.8); g.rotation.set(0.3, -0.45, 0); g.position.set(-0.85, -0.55, 0);
    return g;
  }
  function animarLlave(g, lt, dt, mov) {
    // como se usa de verdad: aprieta 60° y vuelve; la tuerca solo avanza al apretar
    var u = g.userData, c = lt % 1.6, ida = mov ? suave(0, 0.7, c) * (1 - suave(0.9, 1.5, c)) : 0.3;
    u.llave.rotation.z = 0.35 + ida * 1.05;
    u.tuerca.rotation.z = Math.floor(lt / 1.6) * (Math.PI / 3) + (c < 0.9 ? ida * Math.PI / 3 : Math.PI / 3);
  }
  function crearDestornillador() {
    var g = new T.Group(), gira = new T.Group();
    var perfilM = [[0, 0], [0.2, 0], [0.27, 0.1], [0.29, 0.85], [0.24, 1.05], [0.13, 1.2], [0.13, 1.34], [0, 1.36]].map(function (p) { return new T.Vector2(p[0], p[1]); });
    var mango = new T.Mesh(new T.LatheGeometry(perfilM, movil ? 20 : 32), M.ambar); mango.position.y = 0.55; gira.add(mango);
    for (var i = 0; i < 6; i++) { var a = (i / 6) * Math.PI * 2; gira.add(caja(0.05, 0.7, 0.05, M.goma, Math.cos(a) * 0.28, 1.05, Math.sin(a) * 0.28)); }
    var vastago = cil(0.06, 0.06, 1.7, 14, M.cromo); vastago.position.y = -0.3; gira.add(vastago);
    var punta = new T.Mesh(new T.ConeGeometry(0.065, 0.22, 4), M.cromo); punta.rotation.x = Math.PI; punta.position.y = -1.26; gira.add(punta);
    g.add(gira);
    var tornillo = new T.Group(), cabT = cil(0.2, 0.12, 0.08, 20, M.zinc), cuerpoT = cil(0.07, 0.03, 0.6, 12, M.zinc), hilo = new T.Mesh(helice(0.075, 0.5, 6, 0.018, 10), M.zinc);
    cuerpoT.position.y = -0.34; hilo.position.y = -0.6;
    tornillo.add(cabT, cuerpoT, hilo); tornillo.position.y = -1.42; g.add(tornillo);
    g.userData = { tipo: 'destornillador', gira: gira, tornillo: tornillo, escala: 1 };
    g.rotation.z = -0.35; g.position.y = 0.3;
    return g;
  }
  function animarDestornillador(g, lt, dt, mov) {
    var u = g.userData, baja = mov ? ((lt % 4) / 4) * 0.5 : 0;
    u.gira.rotation.y -= dt * 4 * mov; u.tornillo.rotation.y = u.gira.rotation.y;
    u.gira.position.y = -baja; u.tornillo.position.y = -1.42 - baja;
  }
  function crearTaladro() {
    var g = new T.Group(), cuerpo = new T.Group();
    var s = poligono([[-0.95, 0.4], [0.62, 0.4], [0.8, 0.3], [0.8, -0.2], [-0.05, -0.2], [-0.15, -1.1], [0.25, -1.16], [0.25, -1.5], [-0.98, -1.5], [-0.98, -1.18], [-0.62, -1.12], [-0.55, -0.22], [-0.95, -0.08]]);
    cuerpo.add(new T.Mesh(extruir(s, 0.5, 0.08, 8), M.ambar));
    cuerpo.add(caja(1.28, 0.36, 0.64, M.goma, -0.36, -1.33, 0));
    cuerpo.add(caja(0.16, 0.22, 0.3, M.goma, -0.02, -0.42, 0));
    for (var i = 0; i < 4; i++) cuerpo.add(caja(0.04, 0.3, 0.6, M.goma, -0.75 + i * 0.1, 0.12, 0));
    var giro = new T.Group();
    var mandril = cil(0.17, 0.13, 0.42, 24, M.oscuro); mandril.rotation.z = Math.PI / 2; mandril.position.x = 0.21; giro.add(mandril);
    var broca = cil(0.045, 0.045, 1.0, 10, M.cromo); broca.rotation.z = Math.PI / 2; broca.position.x = 0.9; giro.add(broca);
    var espiral = new T.Mesh(helice(0.055, 0.85, 7, 0.02, 10), M.cromo); espiral.rotation.z = -Math.PI / 2; espiral.position.x = 0.55; giro.add(espiral);
    var p = new T.Mesh(new T.ConeGeometry(0.06, 0.14, 10), M.cromo); p.rotation.z = -Math.PI / 2; p.position.x = 1.45; giro.add(p);
    giro.position.set(0.8, 0.1, 0); cuerpo.add(giro);
    cuerpo.position.set(-0.3, 0.45, 0); g.add(cuerpo);
    g.userData = { tipo: 'taladro', cuerpo: cuerpo, giro: giro, escala: 1 };
    g.rotation.y = -0.75;
    return g;
  }
  function animarTaladro(g, lt, dt, mov) {
    var u = g.userData, activo = mov && (lt % 3) > 1.2;
    u.giro.rotation.x += dt * (activo ? 28 : 1.5) * mov;
    u.cuerpo.position.y = 0.45 + (activo ? Math.sin(lt * 90) * 0.008 : 0);
  }
  function crearPerno() {
    var g = new T.Group(), giro = new T.Group();
    var cab = new T.Mesh(extruir(hexagono(0.62), 0.42, 0.06, 6), M.zinc);
    cab.rotation.x = Math.PI / 2; cab.position.y = 1.55; giro.add(cab);
    giro.add(cil(0.3, 0.3, 3.0, 40, M.acero));
    var hilo = new T.Mesh(helice(0.31, 2.3, 15, 0.045), M.acero); hilo.position.y = -1.45; giro.add(hilo);
    var tf = hexagono(0.72); tf.holes.push(circulo(0.34, true));
    var tuerca = new T.Mesh(extruir(tf, 0.5, 0.07, 32), M.bronce); tuerca.rotation.x = Math.PI / 2;
    var gf = new T.Shape(); gf.absarc(0, 0, 0.36, 0, Math.PI * 2, false); gf.holes.push(circulo(0.17, true));
    var gG = extruir(gf, 0.05, 0.015, 32), orbita = new T.Group();
    for (var k = 0; k < 3; k++) {
      var w = new T.Mesh(gG, k === 1 ? M.bronce : M.zinc), ang = (k / 3) * Math.PI * 2;
      w.position.set(Math.cos(ang) * 2.0, 0.4 * Math.sin(ang * 2), Math.sin(ang) * 2.0); w.rotation.set(ang, ang * 0.7, 0); orbita.add(w);
    }
    var cont = new T.Group(); cont.add(giro, tuerca, orbita); cont.scale.setScalar(0.8); cont.position.y = 0.15; g.add(cont);
    g.userData = { tipo: 'perno', giro: giro, tuerca: tuerca, orbita: orbita, escala: 1 };
    g.rotation.set(0.15, 0, -0.32);
    return g;
  }
  function animarPerno(g, lt, dt, mov) {
    var u = g.userData, f = mov ? (Math.sin(lt * 0.9) + 1) / 2 : 0.5;
    u.tuerca.position.y = -1.0 + f * 1.6; u.tuerca.rotation.z = f * 12;
    u.giro.rotation.y += dt * 0.3 * mov; u.orbita.rotation.y += dt * 0.5 * mov;
  }

  var CATALOGO = {
    automotriz: [
      { crear: function () { return crearAuto('sedan'); }, anim: animarAuto, nombre: 'Sedán mediano', det: 'Frenos, discos y suspensión' },
      { crear: function () { return crearAuto('furgon'); }, anim: animarAuto, nombre: 'Furgón utilitario', det: 'Repuestos para el auto de trabajo' },
      { crear: function () { return crearAuto('hatch'); }, anim: animarAuto, nombre: 'Hatchback compacto', det: 'Mantención para el día a día' }
    ],
    ferreteria: [
      { crear: crearMartillo, anim: animarMartillo, nombre: 'Martillo', det: 'Herramientas manuales' },
      { crear: crearLlave, anim: animarLlave, nombre: 'Llave punta corona', det: 'Llaves y dados' },
      { crear: crearDestornillador, anim: animarDestornillador, nombre: 'Destornillador', det: 'Paletas, cruz y puntas' },
      { crear: crearTaladro, anim: animarTaladro, nombre: 'Taladro percutor', det: 'Herramientas eléctricas' },
      { crear: crearPerno, anim: animarPerno, nombre: 'Perno y tuerca', det: 'Fijaciones' }
    ]
  };
  var DURACION = { automotriz: 9, ferreteria: 6.5 };

  /* ── Pedestal, sombra y halo ── */
  var pedestal = new T.Group();
  var base = new T.Mesh(new T.CylinderGeometry(1.45, 1.65, 0.42, 64), M.pedestal);
  var aro = new T.Mesh(new T.TorusGeometry(1.46, 0.025, 10, 96), new T.MeshBasicMaterial({ color: 0xe2463f }));
  aro.rotation.x = Math.PI / 2; aro.position.y = 0.21;
  function texturaRadial(paradas) {
    var cv = document.createElement('canvas'); cv.width = cv.height = 128;
    var x = cv.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    paradas.forEach(function (p) { gr.addColorStop(p[0], p[1]); }); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    return new T.CanvasTexture(cv);
  }
  var sombra = new T.Mesh(new T.PlaneGeometry(5, 5), new T.MeshBasicMaterial({ map: texturaRadial([[0, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false }));
  sombra.rotation.x = -Math.PI / 2; sombra.position.y = -0.22;
  var haloMat = new T.MeshBasicMaterial({ map: texturaRadial([[0, 'rgba(255,255,255,.9)'], [0.4, 'rgba(255,255,255,.25)'], [1, 'rgba(255,255,255,0)']]), color: 0xe2463f, transparent: true, opacity: 0.3, depthWrite: false, blending: T.AdditiveBlending });
  var halo = new T.Mesh(new T.PlaneGeometry(4.2, 4.2), haloMat); halo.rotation.x = -Math.PI / 2; halo.position.y = 0.215;
  pedestal.add(sombra, base, aro, halo);
  pedestal.position.y = -2.05;

  /* ── Polvo / chispas ── */
  var nP = movil ? 90 : 220, pos = new Float32Array(nP * 3);
  for (var i = 0; i < nP; i++) { pos[i * 3] = (Math.random() - 0.5) * 9; pos[i * 3 + 1] = Math.random() * 6 - 2.5; pos[i * 3 + 2] = (Math.random() - 0.5) * 5; }
  var gPolvo = new T.BufferGeometry(); gPolvo.setAttribute('position', new T.BufferAttribute(pos, 3));
  var polvoMat = new T.PointsMaterial({ color: 0xe2463f, size: movil ? 0.035 : 0.028, transparent: true, opacity: 0.7, depthWrite: false, blending: T.AdditiveBlending });
  var polvo = new T.Points(gPolvo, polvoMat);

  var escenario = new T.Group(), flota = new T.Group();
  escenario.add(pedestal, flota);
  escena.add(escenario, polvo);

  /* ── "Se dibuja sola" ── */
  function prepararDibujo(grupo, color) {
    var lineas = [];
    grupo.traverse(function (o) {
      if (!o.isMesh) return;
      var orig = o.material;
      o.material = orig.clone(); o.material.transparent = true; o.material.opacity = 0;
      if (orig === M.faro) o.userData.faro = 1; else if (orig === M.cola) o.userData.faro = 2;
      var aristas = new T.LineSegments(new T.EdgesGeometry(o.geometry, 30), new T.LineBasicMaterial({ color: color, transparent: true, opacity: 1 }));
      aristas.userData.total = aristas.geometry.attributes.position.count;
      aristas.geometry.setDrawRange(0, 0);
      o.add(aristas); lineas.push(aristas);
    });
    grupo.userData.lineas = lineas;
  }
  function aplicarIntro(g, t) {
    var dib = Math.min(1, t / 1.4), solido = Math.min(1, Math.max(0, (t - 0.8) / 1.0)), fuera = Math.min(1, Math.max(0, (t - 1.7) / 0.7));
    g.userData.lineas.forEach(function (ln) {
      ln.geometry.setDrawRange(0, Math.floor(ln.userData.total * dib / 2) * 2);
      ln.material.opacity = 1 - fuera; ln.visible = fuera < 1;
    });
    g.traverse(function (o) {
      if (!o.isMesh) return;
      o.material.opacity = solido; o.material.transparent = solido < 1; o.material.depthWrite = solido > 0.5;
    });
  }

  /* ── Estado: línea, pieza actual y rotación automática ── */
  var linea = '', indice = 0, actual = null, actualDef = null, tIntro = 0, tLocal = 0, saliendo = null, cache = {};
  function obtener(l, k) {
    var clave = l + k;
    if (!cache[clave]) {
      var g = CATALOGO[l][k].crear();
      prepararDibujo(g, l === 'ferreteria' ? 0xf2a93b : 0xff5a4f);
      g.scale.setScalar(g.userData.escala); g.userData.rotY = g.rotation.y;
      cache[clave] = g;
    }
    return cache[clave];
  }
  var infoCaja = document.querySelector('.pieza-info'), infoNombre = document.querySelector('[data-pieza-nombre]'), infoDet = document.querySelector('[data-pieza-det]'), infoPuntos = document.querySelector('[data-pieza-puntos]');
  function pintarInfo() {
    var def = CATALOGO[linea][indice];
    if (infoNombre) infoNombre.textContent = def.nombre;
    if (infoDet) infoDet.textContent = def.det;
    if (infoPuntos) {
      infoPuntos.innerHTML = '';
      CATALOGO[linea].forEach(function (d, k) {
        var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-pieza-ir', k); b.setAttribute('aria-label', 'Ver ' + d.nombre);
        if (k === indice) b.setAttribute('aria-current', 'true');
        infoPuntos.appendChild(b);
      });
    }
    if (infoCaja) { infoCaja.classList.remove('cambia'); void infoCaja.offsetWidth; infoCaja.classList.add('cambia'); }
  }
  if (infoPuntos) infoPuntos.addEventListener('click', function (e) { var b = e.target.closest('[data-pieza-ir]'); if (b) mostrar(Number(b.getAttribute('data-pieza-ir'))); });

  function mostrar(k) {
    var lista = CATALOGO[linea]; k = ((k % lista.length) + lista.length) % lista.length;
    var nueva = obtener(linea, k);
    if (actual && actual !== nueva) {
      if (saliendo) terminarSalida();
      saliendo = { g: actual, t: 0 };
    }
    indice = k; actual = nueva; actualDef = lista[k];
    actual.scale.setScalar(actual.userData.escala); actual.rotation.y = actual.userData.rotY;
    if (actual.parent !== flota) flota.add(actual);
    tIntro = quieto ? 3 : 0; tLocal = 0; aplicarIntro(actual, tIntro);
    pintarInfo(); pedir();
  }
  function terminarSalida() {
    var g = saliendo.g; flota.remove(g); g.scale.setScalar(g.userData.escala); g.rotation.y = g.userData.rotY; saliendo = null;
  }
  function setLinea(l) {
    l = l === 'ferreteria' ? 'ferreteria' : 'automotriz';
    if (l === linea && actual) return;
    linea = l;
    var acento = l === 'ferreteria' ? 0xf2a93b : 0xe2463f;
    escena.environment = entorno(acento);
    aro.material.color.setHex(acento); haloMat.color.setHex(acento); polvoMat.color.setHex(acento);
    mostrar(0);
  }

  /* ── Tamaño y encuadre ── */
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

  var mx = 0, my = 0, tx = 0, ty = 0, scrollP = 0;
  window.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; tx = (e.clientX / window.innerWidth - 0.5) * 2; ty = (e.clientY / window.innerHeight - 0.5) * 2; pedir(); }, { passive: true });
  window.addEventListener('scroll', function () { scrollP = Math.min(1, window.scrollY / Math.max(1, alto)); pedir(); }, { passive: true });

  /* ── Bucle: se detiene cuando el inicio no se ve o la pestaña está oculta ── */
  var visible = true, corriendo = false, ultimo = 0, reloj = 0, saltar = false, pedY = -2.05, pedS = 1, giroAuto = 0;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; pedir(); }).observe(canvas);
  document.addEventListener('visibilitychange', pedir);
  function pedir() { if (!corriendo && visible && !document.hidden) { corriendo = true; ultimo = performance.now(); requestAnimationFrame(cuadro); } }
  function cuadro(ahora) {
    if (!visible || document.hidden) { corriendo = false; return; }
    var dt = Math.min(0.05, (ahora - ultimo) / 1000); ultimo = ahora;
    if (movil) { saltar = !saltar; if (saltar) { requestAnimationFrame(cuadro); return; } dt *= 2; }
    reloj += dt; tLocal += dt;
    var mov = quieto ? 0 : 1, esAuto = linea === 'automotriz';
    if (actual && tIntro < 3) { tIntro += dt; aplicarIntro(actual, tIntro); }
    if (saliendo) {
      saliendo.t += dt * 2.6;
      saliendo.g.scale.setScalar(Math.max(0.001, 1 - saliendo.t) * saliendo.g.userData.escala); saliendo.g.rotation.y += dt * 5;
      if (saliendo.t >= 1) terminarSalida();
    }
    if (actual && actualDef) actualDef.anim(actual, tLocal, dt, mov);
    if (!quieto && tLocal > DURACION[linea]) mostrar(indice + 1);

    // pedestal: más ancho y más alto para los autos (tornamesa)
    pedY += ((esAuto ? -1.45 : -2.05) - pedY) * 0.08; pedS += ((esAuto ? 1.5 : 1) - pedS) * 0.08;
    pedestal.position.y = pedY; pedestal.scale.set(pedS, 1, pedS);
    flota.scale.setScalar(angosto && esAuto ? 0.8 : 1);
    mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
    if (esAuto) {
      giroAuto += dt * 0.32 * mov;
      flota.position.y = pedY + 0.21 - scrollP * 0.6;
      flota.rotation.y = -0.6 + giroAuto + mx * 0.3;
      flota.rotation.x = 0.05 + my * 0.08;
    } else {
      flota.position.y = 0.25 + Math.sin(reloj * 1.3) * 0.12 * mov - scrollP * 0.6;
      flota.rotation.y = mx * 0.35 + scrollP * 1.6 + Math.sin(reloj * 0.4) * 0.25 * mov;
      flota.rotation.x = my * 0.18 + scrollP * 0.3;
    }
    if (actual && actual.userData.tipo === 'auto') actual.traverse(function (o) { if (o.userData.faro === 1) o.material.emissiveIntensity = brilloFaro; else if (o.userData.faro === 2) o.material.emissiveIntensity = brilloCola; });
    polvo.rotation.y += dt * 0.03 * mov; polvo.position.y = (reloj * 0.08 * mov) % 1;
    camara.position.x = mx * 0.25; camara.position.y = 0.5 - my * 0.15;
    camara.lookAt(0, 0, 0);
    renderer.render(escena, camara);
    var animando = !quieto || tIntro < 3 || saliendo || Math.abs(tx - mx) > 0.001;
    if (animando) requestAnimationFrame(cuadro); else corriendo = false;
  }

  window.ACS_ESCENA = {
    setLinea: setLinea,
    ir: function (k) { mostrar(k); },
    setTema: function (t) { renderer.toneMappingExposure = t === 'claro' ? 1.15 : 1.05; M.pedestal.color.setHex(t === 'claro' ? 0x2a2c31 : 0x1b1c20); pedir(); }
  };
  medir();
  setLinea(document.body.getAttribute('data-linea') || 'automotriz');
  setTimeout(function () { canvas.classList.add('listo'); }, 60);
})();
