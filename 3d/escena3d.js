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
  renderer.localClippingEnabled = true;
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
  function pinturaSuave(c) { return new T.MeshPhysicalMaterial({ color: c, metalness: 0.25, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3 }); }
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
    pedestal: new T.MeshStandardMaterial({ color: 0x1b1c20, metalness: 0.85, roughness: 0.35,  })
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

  /* ═════════ AUTOS REALES SIN MARCA + TREN MECÁNICO ═════════
     Carrocería: modelos glTF con licencia CC BY (créditos en el pie), con logos y letras de marca borrados.
     Debajo va un tren mecánico generado en código (0 KB): chasis, motor con poleas, frenos, suspensión,
     semiejes y escape. Despiece por etapas: 1) la carrocería sube y se vuelve translúcida (rayos X),
     2) las ruedas salen girando y dejan ver disco + caliper, 3) el motor sube y se resaltan escape y suspensión.
     Cada auto (~1,1–1,6 MB comprimido) se baja recién cuando se va a mostrar; el siguiente se precarga después. */
  var LARGO_AUTO = 4.3;
  var MODELOS = {
    sedan: { url: 'assets/autos/sedan.glb', pintura: /^Carro_Pintura$/, color: 0xb3121b, ruedas: /Pneu|Roda/, frenos: /Freio/, vidrio: /^Carro_Vidros$/, faro: /Refletor_Farol/, cola: /Vidros_Vermelhos|Lanterna/ },
    furgon: { url: 'assets/autos/furgon.glb', pintura: /handleSG/, color: 0xe9ecef, ruedas: /tire|rim1/, frenos: /brakedisc5/, vidrio: /windshield/, faro: /sidelamp|headlight/, cola: /backlight/ },
    hatch: { url: 'assets/autos/hatch.glb', pintura: /^body$/, color: 0x1d4f9c, ruedas: /^rims$|tire/, frenos: /brakes/, vidrio: /^glass$|d_glass/, faro: /^lights$/, cola: /r_lights|r_glass/ }
  };
  // Materiales del tren mecánico (cada parte resaltable tiene el suyo, para iluminarla sola)
  var MT = {
    chasis: new T.MeshStandardMaterial({ color: 0x2a2d33, metalness: 0.75, roughness: 0.45 }),
    motor: new T.MeshStandardMaterial({ color: 0x8d939c, metalness: 0.9, roughness: 0.32 }),
    tapa: new T.MeshPhysicalMaterial({ color: 0xc4231c, metalness: 0.4, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 }),
    negro: new T.MeshStandardMaterial({ color: 0x18191c, metalness: 0.3, roughness: 0.6 }),
    radiador: new T.MeshStandardMaterial({ color: 0x6f757e, metalness: 0.8, roughness: 0.4 }),
    polea: new T.MeshStandardMaterial({ color: 0xd2d6dc, metalness: 1, roughness: 0.2 }),
    correa: new T.MeshStandardMaterial({ color: 0x111214, metalness: 0, roughness: 0.8 }),
    disco: new T.MeshStandardMaterial({ color: 0xb9bdc5, metalness: 1, roughness: 0.28 }),
    caliper: new T.MeshPhysicalMaterial({ color: 0xd3302a, metalness: 0.25, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }),
    resorte: new T.MeshStandardMaterial({ color: 0xe2463f, metalness: 0.6, roughness: 0.35 }),
    amort: new T.MeshStandardMaterial({ color: 0xe4e7ec, metalness: 1, roughness: 0.15 }),
    bandeja: new T.MeshStandardMaterial({ color: 0x3a3e46, metalness: 0.7, roughness: 0.45 }),
    eje: new T.MeshStandardMaterial({ color: 0x9ba1aa, metalness: 1, roughness: 0.3 }),
    escape: new T.MeshStandardMaterial({ color: 0x8a8f97, metalness: 1, roughness: 0.35 }),
    cromo: new T.MeshStandardMaterial({ color: 0xeef0f3, metalness: 1, roughness: 0.1 })
  };
  var ZONAS = {
    motor: [MT.motor, MT.tapa, MT.radiador, MT.polea, MT.negro],
    frenos: [MT.disco, MT.caliper],
    suspension: [MT.resorte, MT.amort, MT.bandeja, MT.eje],
    escape: [MT.escape, MT.cromo]
  };
  var acentoHex = 0xe2463f;

  var esperandoLoader = null, hdri = null, pidiendoHdri = false;
  function conLoader(cb) {
    if (T.GLTFLoader) return cb();
    if (esperandoLoader) return esperandoLoader.push(cb);
    esperandoLoader = [cb];
    var s = document.createElement('script'); s.src = 'lib/gltf-loader.min.js?v=3d4';
    s.onload = function () { var l = esperandoLoader; esperandoLoader = null; l.forEach(function (f) { f(); }); };
    document.head.appendChild(s);
  }
  // Luz de estudio real (HDRI CC0 de Poly Haven, 512 px, ~110 KB) para los reflejos de pintura, discos y cromados
  function pedirHdri() {
    if (hdri || pidiendoHdri) return; pidiendoHdri = true;
    conLoader(function () {
      new T.EXRLoader().load('assets/hdri/estudio.exr', function (tex) {
        tex.mapping = T.EquirectangularReflectionMapping;
        var pm = new T.PMREMGenerator(renderer); hdri = pm.fromEquirectangular(tex).texture; pm.dispose(); tex.dispose();
        if (linea === 'automotriz') { escena.environment = hdri; pedir(); }
      });
    });
  }
  function aFloat(attr, mat, esNormal) {
    var n = attr.count, tam = attr.itemSize, out = new Float32Array(n * tam), v = new T.Vector3();
    for (var i = 0; i < n; i++) {
      if (tam === 3 && mat) { v.fromBufferAttribute(attr, i); if (esNormal) v.applyMatrix3(mat).normalize(); else v.applyMatrix4(mat); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; }
      else { out[i * tam] = attr.getX(i); if (tam > 1) out[i * tam + 1] = attr.getY(i); if (tam > 2) out[i * tam + 2] = attr.getZ(i); }
    }
    return new T.BufferAttribute(out, tam);
  }
  function crearAuto(tipo) {
    var D = MODELOS[tipo], auto = new T.Group();
    auto.userData = { tipo: 'auto', glb: true, listo: false, escala: 0.86, rotY: 0 };
    pedirHdri();
    conLoader(function () {
      var l = new T.GLTFLoader(); l.setMeshoptDecoder(T.MeshoptDecoder);
      l.load(D.url, function (gltf) { armarAuto(auto, gltf.scene, D); }, undefined, function () { auto.userData.error = true; });
    });
    return auto;
  }

  /* ── Piezas del tren mecánico (coordenadas del modelo: x = ancho, y = alto, z = largo, adelante = +z) ── */
  function tubo(pts, r, mat, cerrado) {
    var curva = new T.CatmullRomCurve3(pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); }), !!cerrado);
    return new T.Mesh(new T.TubeGeometry(curva, movil ? 24 : 48, r, movil ? 6 : 10, !!cerrado), mat);
  }
  function cilX(r, largo, mat, seg) { var m = cil(r, r, largo, seg || 28, mat); m.rotation.z = Math.PI / 2; return m; }
  function cilZ(r, largo, mat, seg) { var m = cil(r, r, largo, seg || 28, mat); m.rotation.x = Math.PI / 2; return m; }
  function discoVentilado(r) {
    var g = new T.Group(), cara = new T.Shape(); cara.absarc(0, 0, r, 0, Math.PI * 2, false);
    agujero(cara, 0, 0, r * 0.34);
    var n = movil ? 6 : 12; for (var i = 0; i < n; i++) { var a = (i / n) * Math.PI * 2; agujero(cara, Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66, r * 0.045); }
    var geo = extruir(cara, 0.014, 0.003, movil ? 24 : 40);
    var a1 = new T.Mesh(geo, MT.disco), a2 = new T.Mesh(geo, MT.disco); a1.position.z = 0.022; a2.position.z = -0.022; g.add(a1, a2);
    var aletas = cil(r * 0.97, r * 0.97, 0.03, 36, MT.eje); aletas.rotation.x = Math.PI / 2; aletas.scale.set(1, 1, 1); g.add(aletas);
    var maza = cil(r * 0.32, r * 0.32, 0.09, 24, MT.eje); maza.rotation.x = Math.PI / 2; maza.position.z = 0.04; g.add(maza);
    g.rotation.y = Math.PI / 2; // el disco queda mirando hacia el costado (eje x)
    return g;
  }
  function crearTren(dim) {
    var t = { grupo: new T.Group(), motor: new T.Group(), poleas: [], frenos: [], susp: [], ejes: [], anclas: {} };
    var xw = dim.xw, rw = dim.rw, zf = dim.zf, zr = dim.zr, W = dim.W;
    var g = t.grupo, yC = rw * 0.78;
    // Chasis: largueros, travesaños y subchasis delantero (une todo, nada flota)
    var xl = xw * 0.5, largo = (zf - zr) + 1.0, zc = (zf + zr) / 2 + 0.05;
    [-1, 1].forEach(function (s) { g.add(caja(0.09, 0.11, largo, MT.chasis, s * xl, yC, zc)); });
    [zr, (zf + zr) / 2, zf - 0.05, zf + 0.55].forEach(function (z) { g.add(caja(xl * 2 + 0.09, 0.08, 0.09, MT.chasis, 0, yC, z)); });
    g.add(caja(xl * 2 + 0.5, 0.06, 0.5, MT.chasis, 0, yC - 0.04, zf));
    // Motor delantero
    var M0 = t.motor; M0.position.set(0, rw + 0.06, zf - 0.02); g.add(M0);
    M0.add(caja(0.5, 0.38, 0.46, MT.motor, 0, 0.19, 0));
    M0.add(caja(0.42, 0.1, 0.4, MT.motor, 0, -0.04, 0));                       // cárter
    var tapa = new T.Mesh(new T.CapsuleGeometry(0.06, 0.34, 4, 12), MT.tapa); tapa.rotation.x = Math.PI / 2; tapa.scale.set(3.2, 1, 1); tapa.position.set(0, 0.42, 0); M0.add(tapa);
    for (var i = 0; i < 4; i++) {                                               // múltiple de admisión
      M0.add(tubo([[0.2, 0.36, -0.15 + i * 0.1], [0.32, 0.4, -0.15 + i * 0.1], [0.36, 0.5, -0.12 + i * 0.08]], 0.025, MT.polea));
    }
    var plenum = cilZ(0.06, 0.38, MT.polea); plenum.position.set(0.36, 0.52, 0); M0.add(plenum);
    var filtro = cil(0.16, 0.16, 0.12, 32, MT.negro); filtro.position.set(-0.16, 0.56, -0.08); M0.add(filtro);
    M0.add(tubo([[-0.16, 0.56, 0.05], [-0.05, 0.6, 0.15], [0.3, 0.55, 0.2]], 0.035, MT.negro));
    var rad = caja(W * 0.56, 0.38, 0.05, MT.radiador, 0, 0.2, 0.46); M0.add(rad);
    for (var k = 0; k < 9; k++) M0.add(caja(W * 0.54, 0.008, 0.055, MT.polea, 0, 0.04 + k * 0.04, 0.46));
    var ventilador = cilZ(0.15, 0.03, MT.negro, 6); ventilador.position.set(0, 0.2, 0.4); M0.add(ventilador); t.poleas.push(ventilador);
    // Poleas y correa en el costado del motor (giran)
    var lado = -0.27, P = [[0, 0.05, 0.1, 0.09], [0, 0.32, 0.16, 0.06], [0, 0.2, -0.1, 0.07], [0, 0.4, -0.05, 0.05]];
    P.forEach(function (p) { var pl = cilX(p[3], 0.04, MT.polea, 24); pl.position.set(lado, p[1], p[2]); M0.add(pl); t.poleas.push(pl); });
    M0.add(tubo([[lado, -0.05, 0.12], [lado, 0.1, 0.2], [lado, 0.36, 0.22], [lado, 0.46, -0.04], [lado, 0.27, -0.17], [lado, 0.05, -0.02]], 0.012, MT.correa, true));
    t.anclas.motor = { o: M0, v: new T.Vector3(0, 0.62, 0) }; M0.userData.y0 = M0.position.y;
    // Por rueda: disco ventilado + caliper rojo, amortiguador con resorte, bandeja y semieje (delanteros)
    dim.ruedas.forEach(function (c) {
      var s = c.x > 0 ? 1 : -1, delantera = c.z > 0, xd = c.x - s * 0.16;
      var fr = new T.Group(); fr.position.set(xd, c.y, c.z);
      fr.add(discoVentilado(rw * 0.72));
      var cal = caja(0.09, 0.2, 0.13, MT.caliper, s * 0.01, rw * 0.5, delantera ? -rw * 0.32 : rw * 0.32); cal.rotation.x = delantera ? 0.6 : -0.6; fr.add(cal);
      g.add(fr); t.frenos.push(fr);
      var su = new T.Group(); su.position.set(c.x - s * 0.33, c.y, c.z); g.add(su);
      var amort = cil(0.03, 0.03, 0.55, 16, MT.amort); amort.position.y = 0.3; su.add(amort);
      var cuerpo = cil(0.045, 0.045, 0.26, 16, MT.negro); cuerpo.position.y = 0.13; su.add(cuerpo);
      var res = new T.Mesh(helice(0.085, 0.42, 6, 0.016, 10), MT.resorte); res.position.y = 0.1; su.add(res);
      var tope = cil(0.1, 0.1, 0.025, 24, MT.amort); tope.position.y = 0.53; su.add(tope);
      var band = new T.Mesh(extruir(poligono([[0, 0.02], [0, -0.02], [xl - Math.abs(xd) + 0.18, -0.2], [xl - Math.abs(xd) + 0.18, 0.2]]), 0.03, 0.006, 4), MT.bandeja);
      band.rotation.x = Math.PI / 2; band.scale.x = -s; band.position.set(xd - s * 0.04, c.y - 0.07, c.z); g.add(band);
      if (delantera) { var eje = cilX(0.026, Math.abs(xd) - 0.2, MT.eje, 12); eje.position.set((xd + s * 0.2) / 2, c.y, c.z); g.add(eje); }
      su.userData = { lado: s }; t.susp.push(su);
      if (delantera && s < 0) t.anclas.frenos = { o: g, v: new T.Vector3(xd, c.y + rw * 0.75, c.z) };
      if (!delantera && s > 0) { t.anclas.suspension = { o: su, v: new T.Vector3(0, 0.58, 0) }; t.anclas.ruedas = { o: null, v: new T.Vector3(c.x, c.y + rw, c.z) }; }
    });
    if (dim.traccionTrasera) { /* (no aplica a estos tres modelos) */ }
    // Línea de escape: bajada → catalizador → tubo intermedio → silenciador trasero cromado
    var yE = rw * 0.42, xe = 0.16;
    g.add(tubo([[-0.18, rw + 0.2, zf - 0.06], [-0.05, rw - 0.02, zf - 0.22], [xe, yE, zf - 0.45], [xe, yE, zf - 0.6]], 0.03, MT.escape));
    var cat = new T.Mesh(new T.CapsuleGeometry(0.075, 0.3, 4, 16), MT.escape); cat.rotation.x = Math.PI / 2; cat.position.set(xe, yE, zf - 0.82); g.add(cat);
    g.add(tubo([[xe, yE, zf - 1.05], [xe, yE, zr + 0.6], [xe + 0.05, yE + 0.04, zr + 0.1], [0.1, yE + 0.06, zr - 0.25]], 0.028, MT.escape));
    var sil = cilX(0.13, 0.62, MT.cromo, 32); sil.scale.set(1, 1, 0.8); sil.position.set(0, yE + 0.08, zr - 0.42); g.add(sil);
    var cola = cilZ(0.035, 0.32, MT.cromo, 16); cola.position.set(0.24, yE + 0.04, zr - 0.62); g.add(cola);
    t.anclas.escape = { o: g, v: new T.Vector3(0, yE + 0.25, zr - 0.42) };
    // Sombras de contacto bajo cada rueda y bajo el auto
    var tx = texturaRadial([[0, 'rgba(0,0,0,.85)'], [0.5, 'rgba(0,0,0,.35)'], [1, 'rgba(0,0,0,0)']]);
    var som = new T.Mesh(new T.PlaneGeometry(W * 1.15, LARGO_AUTO * 1.05), new T.MeshBasicMaterial({ map: tx, transparent: true, opacity: 0.55, depthWrite: false }));
    som.rotation.x = -Math.PI / 2; som.position.y = 0.004; g.add(som);
    t.sombras = dim.ruedas.map(function (c) {
      var m = new T.Mesh(new T.PlaneGeometry(0.42, 0.75), new T.MeshBasicMaterial({ map: tx, transparent: true, opacity: 0.9, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(c.x, 0.006, c.z); m.userData.x0 = c.x; g.add(m); return m;
    });
    return t;
  }

  function armarAuto(auto, raiz, D) {
    raiz.updateMatrixWorld(true);
    var piezas = [], caja3 = new T.Box3(), nm = new T.Matrix3();
    raiz.traverse(function (o) {
      if (!o.isMesh) return;
      if (D.frenos.test(o.material.name || '')) return; // los frenos del modelo se reemplazan por los del tren mecánico
      var g = new T.BufferGeometry();
      g.setAttribute('position', aFloat(o.geometry.attributes.position, o.matrixWorld, false));
      if (o.geometry.attributes.normal) g.setAttribute('normal', aFloat(o.geometry.attributes.normal, nm.getNormalMatrix(o.matrixWorld), true));
      if (o.geometry.attributes.uv) g.setAttribute('uv', aFloat(o.geometry.attributes.uv));
      if (o.geometry.index) g.setIndex(new T.BufferAttribute(new Uint32Array(o.geometry.index.array), 1));
      g.computeBoundingBox(); caja3.union(g.boundingBox);
      piezas.push({ g: g, mat: o.material });
    });
    var tam = caja3.getSize(new T.Vector3()), s = LARGO_AUTO / tam.z, cx = (caja3.min.x + caja3.max.x) / 2, cz = (caja3.min.z + caja3.max.z) / 2, y0 = caja3.min.y;
    var H = tam.y * s, W = tam.x * s;
    var base = new T.Group(); base.rotation.y = Math.PI / 2; // el modelo mira a +z; la escena usa +x
    var carro = new T.Group(); base.add(carro);
    var pint = pinturaSuave(D.color), ruedasQ = {}, matsCarro = [];
    function registrar(m) { if (matsCarro.indexOf(m) < 0) { matsCarro.push(m); m.userData.op0 = m.transparent ? m.opacity : 1; m.userData.tr0 = m.transparent; } }
    piezas.forEach(function (p) {
      var pos = p.g.attributes.position.array;
      for (var i = 0; i < pos.length; i += 3) { pos[i] = (pos[i] - cx) * s; pos[i + 1] = (pos[i + 1] - y0) * s; pos[i + 2] = (pos[i + 2] - cz) * s; }
      p.g.boundingBox = null; p.g.boundingSphere = null;
      var nom = p.mat.name || '', mat = p.mat, faro = 0;
      if (D.pintura.test(nom)) mat = pint;
      else if (D.vidrio.test(nom)) mat = M.vidrio.clone();
      else {
        if (/cromado|chrome|silver|rim|roda/i.test(nom)) { mat.metalness = 0.9; mat.roughness = 0.3; }
        if (D.faro.test(nom)) { faro = 1; mat.emissive = new T.Color(0xfff3dd); }
        else if (D.cola.test(nom)) { faro = 2; mat.emissive = new T.Color(0xff2a1f); }
      }
      if (!D.ruedas.test(nom) || !p.g.index) { registrar(mat); var m = new T.Mesh(p.g, mat); m.userData.faro = faro; carro.add(m); return; }
      // Ruedas: los triángulos bajos se separan en 4 (una por rueda); el resto queda en la carrocería
      var idx = p.g.index.array, grupos = { resto: [] };
      for (var t = 0; t < idx.length; t += 3) {
        var a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
        var x = pos[a] + pos[b] + pos[c], y = (pos[a + 1] + pos[b + 1] + pos[c + 1]) / 3, z = pos[a + 2] + pos[b + 2] + pos[c + 2];
        var k = y < H * 0.42 ? (x > 0 ? 'd' : 'i') + (z > 0 ? 'a' : 't') : 'resto';
        (grupos[k] = grupos[k] || []).push(idx[t], idx[t + 1], idx[t + 2]);
      }
      var matR = mat.clone(); // la rueda no se vuelve translúcida con la carrocería
      Object.keys(grupos).forEach(function (k) {
        if (!grupos[k].length) return;
        var g2 = new T.BufferGeometry();
        Object.keys(p.g.attributes).forEach(function (n) { g2.setAttribute(n, p.g.attributes[n]); });
        g2.setIndex(new T.BufferAttribute(new Uint32Array(grupos[k]), 1));
        if (k === 'resto') { registrar(mat); carro.add(new T.Mesh(g2, mat)); return; }
        var q = (ruedasQ[k] = ruedasQ[k] || { mallas: [], caja: new T.Box3() }), v = new T.Vector3();
        q.mallas.push(new T.Mesh(g2, matR));
        grupos[k].forEach(function (ix) { q.caja.expandByPoint(v.fromArray(pos, ix * 3)); });
      });
    });
    var ruedas = [], centros = [];
    Object.keys(ruedasQ).forEach(function (k) {
      var q = ruedasQ[k], c = q.caja.getCenter(new T.Vector3()), piv = new T.Group(), gira = new T.Group();
      piv.position.copy(c); piv.add(gira);
      q.mallas.forEach(function (m) { m.position.copy(c).negate(); gira.add(m); });
      piv.userData = { x0: c.x, lado: c.x > 0 ? 1 : -1, gira: gira };
      base.add(piv); ruedas.push(piv); centros.push(c);
    });
    var del = centros.filter(function (c) { return c.z > 0; }), tra = centros.filter(function (c) { return c.z <= 0; });
    var prom = function (l, k) { return l.reduce(function (a, c) { return a + c[k]; }, 0) / Math.max(1, l.length); };
    var rw = prom(centros, 'y');
    var tren = crearTren({ xw: prom(centros.map(function (c) { return { x: Math.abs(c.x) }; }), 'x'), rw: rw, zf: prom(del, 'z'), zr: prom(tra, 'z'), W: W, ruedas: centros });
    base.add(tren.grupo);
    auto.add(base);
    var u = auto.userData;
    ruedas.forEach(function (r) { if (r.userData.x0 > 0 && r.position.z <= 0) tren.anclas.ruedas = { o: r, v: new T.Vector3(0, rw * 1.05, 0) }; });
    u.carro = carro; u.ruedas = ruedas; u.tren = tren; u.mats = matsCarro; u.alto = H; u.base = base; u.listo = true;
    if (actual === auto) { tIntro = quieto ? 3 : 0; tLocal = 0; aplicarIntro(auto, tIntro); pedir(); }
    precargarSiguiente();
  }
  function precargarSiguiente() {
    if (linea !== 'automotriz') return;
    var lista = CATALOGO.automotriz;
    for (var k = 0; k < lista.length; k++) { var c = cache['automotriz' + k]; if (!c) { obtener('automotriz', k); return; } if (!c.userData.listo && !c.userData.error) return; }
  }
  // Opacidad de la carrocería (1 = sólida, baja = rayos X)
  function opacidadCarro(u, op) {
    u.mats.forEach(function (m) {
      var o = Math.min(m.userData.op0, op), tr = m.userData.tr0 || o < 0.999;
      if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
      m.opacity = o; if (!m.userData.tr0) m.depthWrite = o > 0.99;
    });
  }
  function introAuto(g, t) {
    var u = g.userData; if (!u.listo) return;
    var p = quieto ? 1 : suave(0, 1.4, t);
    opacidadCarro(u, 0.12 + 0.88 * p);
  }

  /* ── Coreografía: 3 etapas (sA carrocería, sB ruedas/frenos, sC motor/escape/suspensión) ── */
  var etapas = { a: 0, b: 0, c: 0 }, modoAuto = true, despiece = false, pausado = false, foco = null;
  function etapasObjetivo(lt) {
    if (!modoAuto) return { a: despiece ? 1 : 0, b: despiece ? 1 : 0, c: despiece ? 1 : 0 };
    return {
      a: suave(2.0, 3.2, lt) * (1 - suave(10.6, 11.8, lt)),
      b: suave(3.4, 4.6, lt) * (1 - suave(10.0, 11.0, lt)),
      c: suave(4.8, 6.0, lt) * (1 - suave(9.4, 10.4, lt))
    };
  }
  function animarAuto(g, lt, dt, mov) {
    var u = g.userData; if (!u.listo) return;
    var obj = quieto ? { a: despiece ? 1 : 0, b: despiece ? 1 : 0, c: despiece ? 1 : 0 } : etapasObjetivo(lt);
    var k = modoAuto ? 1 : Math.min(1, dt * 3.5);
    etapas.a += (obj.a - etapas.a) * k; etapas.b += (obj.b - etapas.b) * k; etapas.c += (obj.c - etapas.c) * k;
    var a = etapas.a, b = etapas.b, c = etapas.c, tr = u.tren;
    // 1) carrocería sube y pasa a rayos X
    u.carro.position.y = a * 0.75;
    if (tIntro >= 1.4 || quieto) opacidadCarro(u, 1 - a * 0.84);
    // 2) ruedas salen girando suave y dejan ver disco + caliper; sus sombras las siguen
    u.ruedas.forEach(function (r, i) {
      r.position.x = r.userData.x0 + r.userData.lado * b * 0.5;
      r.userData.gira.rotation.x += dt * 1.2 * b * mov;
      if (tr.sombras[i]) tr.sombras[i].position.x = r.position.x;
    });
    // 3) motor sube; escape y suspensión se resaltan
    tr.motor.position.y = tr.motor.userData.y0 + c * 0.42;
    tr.susp.forEach(function (s) { s.scale.y = 1 + c * 0.18; });
    tr.poleas.forEach(function (p, i) { if (i === 0) p.rotation.z += dt * 9 * mov; else p.rotation.x += dt * (7 + i) * mov; });
    var pulso = 0.5 + 0.5 * Math.sin(reloj * 3);
    resaltar('motor', foco === 'motor' ? 0.9 : c * 0.25 + a * 0.12);
    resaltar('frenos', foco === 'frenos' || foco === 'ruedas' ? 0.9 : b * 0.3 * pulso);
    resaltar('suspension', foco === 'suspension' ? 0.9 : c * 0.35 * pulso);
    resaltar('escape', foco === 'escape' ? 0.9 : c * 0.35 * pulso);
    brilloFaro = 0.3 + a * 1.6; brilloCola = 0.4 + a * 1.2;
  }
  function resaltar(zona, f) {
    ZONAS[zona].forEach(function (m) { m.emissive.setHex(acentoHex); m.emissiveIntensity = f; });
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
  var DURACION = { automotriz: 13, ferreteria: 6.5 };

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
    if (g.userData.glb) { introAuto(g, t); return; }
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
    etapas.a = etapas.b = etapas.c = 0; ponerFoco(null);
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
    escena.environment = l === 'automotriz' && hdri ? hdri : entorno(acento);
    ponerFoco(null); pintarControles();
    M.pedestal.envMapIntensity = l === 'automotriz' ? 0.12 : 1; M.pedestal.roughness = l === 'automotriz' ? 0.55 : 0.35;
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
  window.addEventListener('scroll', function () { scrollP = Math.min(1, window.scrollY / Math.max(1, alto)); if (foco && scrollP > 0.55) ponerFoco(null); pedir(); }, { passive: true });

  /* ── Interacción automotriz: puntos clicables, enfoque de cámara, controles y arrastre ── */
  var hero = canvas.parentNode;
  var INFO = {
    motor: { t: 'Motor', d: 'Filtros, aceites, bujías, correas y refrigeración.', grupos: ['Motor', 'Filtros', 'Lubricantes', 'Encendido', 'Refrigeración'], q: 'filtro' },
    frenos: { t: 'Frenos', d: 'Pastillas, discos, calipers y líquido de frenos.', grupos: ['Frenos'], q: 'freno' },
    suspension: { t: 'Suspensión', d: 'Amortiguadores, resortes, bandejas y rótulas.', grupos: ['Suspensión', 'Suspension'], q: 'amortiguador' },
    escape: { t: 'Escape', d: 'Silenciadores, catalizadores, flexibles y abrazaderas.', grupos: ['Escape'], q: 'silenciador' },
    ruedas: { t: 'Ruedas', d: 'Neumáticos, llantas, pernos y válvulas.', grupos: ['Neumáticos', 'Ruedas', 'Llantas'], q: 'neumático' }
  };
  var capa = document.createElement('div'); capa.className = 'hotspots'; capa.setAttribute('aria-label', 'Partes del auto');
  var botonesHs = {};
  Object.keys(INFO).forEach(function (z) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'hotspot'; b.setAttribute('data-zona', z);
    b.innerHTML = '<i aria-hidden="true"></i><span></span>'; b.querySelector('span').textContent = INFO[z].t;
    capa.appendChild(b); botonesHs[z] = b;
  });
  var panel = document.createElement('div'); panel.className = 'foco-panel vidrio'; panel.hidden = true;
  panel.innerHTML = '<span class="foco-panel__eti">Repuestos para</span><b class="foco-panel__tit"></b><p class="foco-panel__txt"></p>' +
    '<div class="foco-panel__acc"><button type="button" class="btn btn--acento" data-foco-ver>Ver en el catálogo</button><button type="button" class="btn btn--vidrio" data-foco-volver>Volver</button></div>';
  var ctrl = document.createElement('div'); ctrl.className = 'auto-ctrl vidrio';
  ctrl.innerHTML = '<button type="button" data-ctrl="pausa"></button><button type="button" data-ctrl="despiece"></button><span class="auto-ctrl__ayuda">Arrastra para girar</span>';
  hero.appendChild(capa); document.body.appendChild(panel); hero.appendChild(ctrl);
  function pintarControles() {
    ctrl.hidden = linea !== 'automotriz'; capa.hidden = linea !== 'automotriz';
    var bp = ctrl.querySelector('[data-ctrl="pausa"]'), bd = ctrl.querySelector('[data-ctrl="despiece"]');
    bp.textContent = pausado ? '▶ Seguir' : '❚❚ Pausar'; bp.setAttribute('aria-pressed', String(pausado));
    bd.textContent = (modoAuto ? etapas.a > 0.5 : despiece) ? 'Armar' : 'Despiece'; bd.setAttribute('aria-pressed', String(!modoAuto && despiece));
  }
  function ponerFoco(z) {
    foco = z || null;
    hero.classList.toggle('con-foco', !!foco);
    Object.keys(botonesHs).forEach(function (k) { botonesHs[k].classList.toggle('activo', k === foco); });
    if (!foco) { panel.hidden = true; pedir(); return; }
    modoAuto = false; despiece = true; pausado = true;
    panel.querySelector('.foco-panel__tit').textContent = INFO[foco].t;
    panel.querySelector('.foco-panel__txt').textContent = INFO[foco].d;
    panel.querySelector('[data-foco-ver]').textContent = 'Ver repuestos de ' + INFO[foco].t.toLowerCase();
    panel.hidden = false; pintarControles(); pedir();
  }
  function filtrarCatalogo(z) {
    var inf = INFO[z], buscar = document.getElementById('buscar'), chip = null;
    var chips = Array.prototype.slice.call(document.querySelectorAll('#chips [data-grupo]'));
    inf.grupos.some(function (g) { chip = chips.filter(function (c) { return c.getAttribute('data-grupo').toLowerCase() === g.toLowerCase(); })[0]; return !!chip; });
    if (buscar) { buscar.value = chip ? '' : inf.q; buscar.dispatchEvent(new Event('input', { bubbles: true })); }
    if (chip) chip.click(); else if (chips[0]) chips[0].click();
    var cat = document.getElementById('catalogo'); if (cat) cat.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth' });
  }
  capa.addEventListener('click', function (e) { var b = e.target.closest('[data-zona]'); if (b) ponerFoco(b.getAttribute('data-zona') === foco ? null : b.getAttribute('data-zona')); });
  panel.addEventListener('click', function (e) {
    if (e.target.closest('[data-foco-ver]')) filtrarCatalogo(foco);
    if (e.target.closest('[data-foco-volver]')) ponerFoco(null);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && foco) ponerFoco(null); });
  ctrl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ctrl]'); if (!b) return;
    if (b.getAttribute('data-ctrl') === 'pausa') {
      pausado = !pausado;
      if (!pausado) { ponerFoco(null); modoAuto = true; tLocal = Math.min(tLocal, 2); }
    } else {
      var abierto = modoAuto ? etapas.a > 0.5 : despiece;
      modoAuto = false; despiece = !abierto; pausado = true; if (!despiece) ponerFoco(null);
    }
    pintarControles(); pedir();
  });
  // Arrastrar para girar (en celular solo horizontal: el scroll vertical sigue funcionando)
  var arrastre = null, giroUser = 0, inclUser = 0;
  hero.addEventListener('pointerdown', function (e) {
    if (linea !== 'automotriz' || e.button > 0 || e.target.closest('a,button,input,select,textarea,.hero__texto,.flot,.pieza-info,.foco-panel')) return;
    arrastre = { x: e.clientX, y: e.clientY, g: giroUser, i: inclUser, tipo: e.pointerType };
  });
  window.addEventListener('pointermove', function (e) {
    if (!arrastre) return;
    giroUser = arrastre.g + (e.clientX - arrastre.x) * 0.009;
    if (arrastre.tipo === 'mouse') inclUser = Math.max(-0.25, Math.min(0.3, arrastre.i + (e.clientY - arrastre.y) * 0.004));
    pedir();
  }, { passive: true });
  window.addEventListener('pointerup', function () { arrastre = null; });
  window.addEventListener('pointercancel', function () { arrastre = null; });
  // Posición en pantalla de cada punto clicable
  var vA = new T.Vector3(), vB = new T.Vector3(), camLook = new T.Vector3(), zoomK = 0;
  function anclaMundo(z, out) {
    var a = actual && actual.userData.tren && actual.userData.tren.anclas[z]; if (!a) return null;
    (a.o || actual.userData.base).updateWorldMatrix(true, false);
    return (a.o || actual.userData.base).localToWorld(out.copy(a.v));
  }
  function moverHotspots() {
    var mostrar = linea === 'automotriz' && actual && actual.userData.listo && (etapas.a > 0.55 || foco) && tIntro >= 1.4;
    capa.classList.toggle('visible', !!mostrar);
    if (!mostrar) return;
    Object.keys(botonesHs).forEach(function (z) {
      if (!anclaMundo(z, vA)) { botonesHs[z].hidden = true; return; }
      vA.project(camara); botonesHs[z].hidden = vA.z > 1;
      botonesHs[z].style.transform = 'translate(' + ((vA.x + 1) / 2 * ancho).toFixed(1) + 'px,' + ((1 - vA.y) / 2 * alto).toFixed(1) + 'px)';
    });
  }
  // Cámara: enfoque suave a la zona elegida
  function moverCamara(dt) {
    zoomK += ((foco ? 1 : 0) - zoomK) * Math.min(1, dt * 3);
    var bx = mx * 0.25, by = 0.5 - my * 0.15, bz = 10;
    if (foco) anclaMundo(foco, vB);
    if (zoomK < 0.001) { camara.position.set(bx, by, bz); camLook.set(0, 0, 0); camara.lookAt(camLook); return false; }
    var d = angosto ? 7 : 5.4;
    camara.position.set(bx + (vB.x + 0.0 - bx) * zoomK, by + (vB.y + d * 0.28 - by) * zoomK, bz + (vB.z + d - bz) * zoomK);
    camLook.set(vB.x * zoomK, vB.y * zoomK, vB.z * zoomK); camara.lookAt(camLook);
    return Math.abs((foco ? 1 : 0) - zoomK) > 0.002;
  }

  /* ── Bucle: se detiene cuando el inicio no se ve o la pestaña está oculta ── */
  var visible = true, corriendo = false, ultimo = 0, reloj = 0, saltar = false, pedY = -2.05, pedS = 1, giroAuto = 0;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; pedir(); }).observe(canvas);
  document.addEventListener('visibilitychange', pedir);
  function pedir() { if (!corriendo && visible && !document.hidden) { corriendo = true; ultimo = performance.now(); requestAnimationFrame(cuadro); } }
  function cuadro(ahora) {
    if (!visible || document.hidden) { corriendo = false; return; }
    var dt = Math.min(0.05, (ahora - ultimo) / 1000); ultimo = ahora;
    if (movil) { saltar = !saltar; if (saltar) { requestAnimationFrame(cuadro); return; } dt *= 2; }
    reloj += dt; if (!(pausado && linea === 'automotriz')) tLocal += dt;
    var mov = quieto ? 0 : 1, esAuto = linea === 'automotriz';
    if (actual && tIntro < 3) { tIntro += dt; aplicarIntro(actual, tIntro); }
    if (saliendo) {
      saliendo.t += dt * 2.6;
      saliendo.g.scale.setScalar(Math.max(0.001, 1 - saliendo.t) * saliendo.g.userData.escala); saliendo.g.rotation.y += dt * 5;
      if (saliendo.t >= 1) terminarSalida();
    }
    if (actual && actualDef) actualDef.anim(actual, tLocal, dt, mov);
    if (!quieto && tLocal > DURACION[linea] && !(linea === 'automotriz' && (pausado || !modoAuto || foco || arrastre))) mostrar(indice + 1);

    // pedestal: más ancho y más alto para los autos (tornamesa)
    pedY += ((esAuto ? -1.45 : -2.05) - pedY) * 0.08; pedS += ((esAuto ? 1.5 : 1) - pedS) * 0.08;
    pedestal.position.y = pedY; pedestal.scale.set(pedS, 1, pedS);
    flota.scale.setScalar(angosto && esAuto ? 1.12 : 1);
    mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
    if (esAuto) {
      if (!pausado && !foco && !arrastre) giroAuto += dt * 0.32 * mov;
      flota.position.y = pedY + 0.21 - scrollP * 0.6;
      flota.rotation.y = -0.6 + giroAuto + giroUser + mx * 0.3 * (1 - zoomK);
      flota.rotation.x = 0.05 + inclUser + my * 0.08 * (1 - zoomK);
    } else {
      flota.position.y = 0.25 + Math.sin(reloj * 1.3) * 0.12 * mov - scrollP * 0.6;
      flota.rotation.y = mx * 0.35 + scrollP * 1.6 + Math.sin(reloj * 0.4) * 0.25 * mov;
      flota.rotation.x = my * 0.18 + scrollP * 0.3;
    }
    if (actual && actual.userData.tipo === 'auto') actual.traverse(function (o) { if (o.userData.faro === 1) o.material.emissiveIntensity = brilloFaro; else if (o.userData.faro === 2) o.material.emissiveIntensity = brilloCola; });
    polvo.rotation.y += dt * 0.03 * mov; polvo.position.y = (reloj * 0.08 * mov) % 1;
    var camMov = moverCamara(dt);
    renderer.render(escena, camara);
    moverHotspots();
    if (linea === 'automotriz' && modoAuto && (reloj % 0.5) < dt) pintarControles();
    var animando = !quieto || tIntro < 3 || saliendo || camMov || arrastre || Math.abs(tx - mx) > 0.001 || (linea === 'automotriz' && Math.abs(etapas.a - (despiece ? 1 : 0)) > 0.002);
    if (animando) requestAnimationFrame(cuadro); else corriendo = false;
  }

  window.ACS_ESCENA = {
    setLinea: setLinea,
    ir: function (k) { mostrar(k); },
    estado: function () { return { listo: !!actual && actual.userData.listo !== false, t: tLocal }; },
    setTema: function (t) { renderer.toneMappingExposure = t === 'claro' ? 1.15 : 1.05; M.pedestal.color.setHex(t === 'claro' ? 0x2a2c31 : 0x1b1c20); pedir(); }
  };
  medir();
  setLinea(document.body.getAttribute('data-linea') || 'automotriz');
  setTimeout(function () { canvas.classList.add('listo'); }, 60);
})();
