/* AutoCarSur · portada «Parabrisas»
   Escena nocturna en 3D vista a través de un vidrio mojado: gotas que refractan, vaho que vuelve
   y plumillas que limpian. Se compila con esbuild a lib/parabrisas.min.js (ver fuente/LEEME.md). */
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const RUIDO = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }`;

/* Mira de la escena a través del vidrio: compartida por el vidrio y por las gotas grandes. */
const MIRAR = `
uniform sampler2D tEscena,tBorrosa,tTexto; uniform float uAsp;
vec3 tono(vec3 c){ c=1.-exp(-c*1.5); c=pow(c,vec3(1./2.2)); return c*mix(.52,1.,smoothstep(0.,.42,max(c.r,max(c.g,c.b)))); }
vec3 conTexto(vec3 c, vec2 uv){ vec4 t=texture2D(tTexto,uv); return mix(c,t.rgb/max(t.a,.001),t.a); }
vec3 porGota(vec2 uv, vec2 n, float g){
  vec2 q=uv-vec2(n.x/uAsp,n.y)*.30; q=clamp(q,.01,.99);
  vec3 c=tono(mix(texture2D(tEscena,q).rgb,texture2D(tBorrosa,q).rgb,.35)*1.25);
  c=mix(c,conTexto(c,uv-vec2(n.x/uAsp,n.y)*.026),.85);
  float luz=pow(max(0.,dot(normalize(vec3(n,.75)),normalize(vec3(-.45,.75,.5)))),18.);
  float borde=smoothstep(.55,1.,length(n));
  return c*(1.-borde*.55)+luz*.32*vec3(.88,.92,1.);
}`;

export function crear(canvas, op) {
  const movil = op.movil;
  const R = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!op.captura });
  if (!R.capabilities.isWebGL2) throw new Error('sin WebGL2');
  R.autoClear = false; R.outputColorSpace = T.LinearSRGBColorSpace;
  const HF = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false };
  const rtEsc = new T.WebGLRenderTarget(4, 4, Object.assign({}, HF, { depthBuffer: true, samples: movil ? 0 : 4 }));
  const rtA = new T.WebGLRenderTarget(4, 4, HF), rtB = new T.WebGLRenderTarget(4, 4, HF);
  let est0 = new T.WebGLRenderTarget(4, 4, HF), est1 = new T.WebGLRenderTarget(4, 4, HF);

  /* ───────── mundo ───────── */
  const mundo = new T.Scene(), NIEBLA = new T.Color(0x0d1217);
  mundo.fog = new T.FogExp2(NIEBLA, 0.017);
  const cam = new T.PerspectiveCamera(42, 1.7, 0.1, 400);
  const real = new T.Group(), espejo = new T.Group(); espejo.scale.y = -1; mundo.add(real, espejo);

  const matCielo = new T.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: { uHor: { value: .5 }, uAsp: { value: 1.7 }, uT: { value: 0 }, uVx: { value: .3 } }, vertexShader: VS,
    fragmentShader: `varying vec2 vUv; uniform float uHor,uAsp,uT,uVx; ${RUIDO}
    void main(){ float y=vUv.y-uHor; float x=(vUv.x-.5)*uAsp;
      vec3 c=mix(vec3(.030,.043,.058),vec3(.003,.004,.006),smoothstep(-.02,.42,y));
      float n=vn(vec2(x*3.+uT*.02,y*9.))*.6+vn(vec2(x*7.-uT*.03,y*20.))*.4;
      c+=vec3(.020,.026,.034)*n*smoothstep(.5,.0,y);
      float d=abs(x-uVx); float cono=.235*exp(-d*3.1)-.012*smoothstep(.04,.0,d)+(vn(vec2(x*26.,1.))-.5)*.008;
      float m=smoothstep(.003,-.003,y-cono);
      float q=x-uVx; float surco=vn(vec2(q/(.05+max(0.,.25-y))*9.,y*7.))*.65+vn(vec2(q/(.05+max(0.,.25-y))*24.,y*19.))*.35; float nieve=smoothstep(.10,.155,y+(surco-.5)*.13)*(.55+.55*surco);
      float lado=smoothstep(.10,-.10,x-uVx);
      vec3 roca=vec3(.010,.014,.019)+vec3(.012,.015,.02)*(1.-smoothstep(0.,.1,y));
      vec3 nv=mix(vec3(.026,.034,.046),vec3(.098,.112,.132),lado);
      c=mix(c,mix(roca,nv,nieve),m);
      gl_FragColor=vec4(c,1.); }`
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), matCielo); quad.frustumCulled = false;
  const plano = new T.Scene(); plano.add(quad); const camP = new T.Camera();

  // Pavimento mojado: deja pasar el reflejo que está debajo
  const matPiso = new T.ShaderMaterial({
    transparent: true, uniforms: { uD: { value: 0 }, uN: { value: NIEBLA }, uFreno: { value: 0 }, uAutoZ: { value: -10 } },
    vertexShader: 'varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vP; uniform float uD,uFreno,uAutoZ; uniform vec3 uN; ${RUIDO}
    void main(){ float z=vP.z-uD, x=vP.x; float ax=abs(x+1.75);
      float poza=vn(vec2(x*.7,z*.16))*.65+vn(vec2(x*2.3,z*.5))*.35;
      float grano=h21(floor(vec2(x*34.,z*34.)));
      vec3 c=vec3(.008,.0095,.011)*(.7+.6*grano);
      float foco=exp(-pow((x-.1)/2.5,2.))*smoothstep(-1.,-6.,vP.z)*exp((vP.z+6.)/15.);
      float pista=step(ax,5.2);
      float a=mix(.93,.42,smoothstep(.34,.72,poza))*pista+(1.-pista)*.97;
      c+=vec3(.95,.97,1.)*foco*(.022+.035*grano*(1.-poza));
      float eje=smoothstep(.09,.06,abs(x+1.75))*step(fract(z/9.),.42);
      float orilla=smoothstep(.09,.06,abs(ax-3.55));
      float raya=max(eje,orilla)*(.55+.45*vn(vec2(x*20.,z*5.)));
      c=mix(c,vec3(.10,.105,.11)+vec3(.9)*foco*.55,raya*.85); a=max(a,raya*.8);
      c+=vec3(.75,.045,.03)*(.05+.22*uFreno)*exp(-pow((x-.05)/1.5,2.))*exp(-abs(vP.z-uAutoZ-3.2)*.55)*(.5+poza);
      float f=1.-exp(-pow(.017*-vP.z,2.)); c=mix(c,uN*.6,f*.9);
      gl_FragColor=vec4(c,a); }`
  });
  const piso = new T.Mesh(new T.PlaneGeometry(70, 220), matPiso); piso.rotation.x = -Math.PI / 2; piso.position.z = -100; piso.renderOrder = 2; mundo.add(piso);

  // Alerces a la orilla del camino
  function texAlerce(sem) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 384; const g = c.getContext('2d');
    let s = sem; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#fff'; g.fillRect(61, 40, 6, 344);
    for (let y = 8; y < 340; y += 5) {
      const w = (5 + Math.pow(y / 340, .8) * 50) * (.5 + rnd() * .62);
      for (const l of [-1, 1]) { const e = w * (.65 + rnd() * .5); g.beginPath(); g.moveTo(64, y - 4); g.quadraticCurveTo(64 + l * e * .6, y + 2, 64 + l * e, y + 13 + rnd() * 9); g.quadraticCurveTo(64 + l * e * .45, y + 12, 64, y + 14); g.fill(); }
    }
    const t = new T.CanvasTexture(c); t.minFilter = T.LinearMipmapLinearFilter; return t;
  }
  const arboles = []; const LARGO = 132, dummy = new T.Object3D();
  [7919, 104729].forEach((sem, k) => {
    const m = new T.MeshBasicMaterial({ color: k ? 0x0a1012 : 0x0e1618, alphaMap: texAlerce(sem), alphaTest: .45, side: T.DoubleSide });
    const n = movil ? 34 : 54, im = new T.InstancedMesh(new T.PlaneGeometry(1, 1), m, n), datos = [];
    for (let i = 0; i < n; i++) { const l = i % 2 ? 1 : -1, alto = 7 + ((i * 37 + k * 11) % 17) * .55; datos.push({ x: -1.75 + l * (8.2 + ((i * 53 + k * 7) % 23) * .62), z: -(i / n) * LARGO - k * 1.7, h: alto, w: alto * .34 }); }
    im.frustumCulled = false; real.add(im); arboles.push({ im, datos });
  });

  // Luces: un solo sprite radial
  const cBr = document.createElement('canvas'); cBr.width = cBr.height = 128; { const g = cBr.getContext('2d'), d = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 20; i++) { const x = i / 20; d.addColorStop(x, `rgba(255,255,255,${(Math.exp(-x * x * 130) * .8 + .2 * Math.exp(-x * 7) * (1 - x) * (1 - x)).toFixed(4)})`); } g.fillStyle = d; g.fillRect(0, 0, 128, 128); }
  const tBr = new T.CanvasTexture(cBr);
  const todas = [];
  function luz(color, fuerza, tam, encima) {
    const mk = f => new T.SpriteMaterial({ map: tBr, color: new T.Color(color).multiplyScalar(f), blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false, depthTest: !encima });
    const a = new T.Sprite(mk(fuerza)), b = new T.Sprite(mk(fuerza * .55));
    a.renderOrder = 3; b.renderOrder = 1; a.scale.setScalar(tam); real.add(a); mundo.add(b);
    const L = { a, b, color: new T.Color(color), pon(x, y, z, f) {
      a.position.set(x, y, z); b.position.set(x, -y * 1.15, z); b.scale.set(tam * .75, tam * 1.1 + y * 1.25, 1);
      const v = f * Math.min(1, 1.4 * Math.exp(z * .011)); a.material.color.copy(L.color).multiplyScalar(v); b.material.color.copy(L.color).multiplyScalar(v * .5); } };
    todas.push(L); return L;
  }
  const postes = []; const matPoste = new T.MeshBasicMaterial({ color: 0x0b0e11 });
  for (let i = 0; i < 8; i++) {
    const g = new T.Group(), l = i % 2 ? 1 : -1;
    const p = new T.Mesh(new T.CylinderGeometry(.05, .08, 6.4, 6), matPoste); p.position.y = 3.2; g.add(p);
    const b = new T.Mesh(new T.BoxGeometry(1.7, .05, .05), matPoste); b.position.set(-l * .8, 6.4, 0); g.add(b);
    real.add(g); postes.push({ g, l, z: -i * 17, luz: luz(0xdfe9ff, 5, 3.4) });
  }
  const contra = [luz(0xf4f7ff, 8, 2.6, true), luz(0xf4f7ff, 8, 2.6, true)], lejos = [0, 1, 2, 3].map(() => luz(0xff2412, 3, .9));
  const cola = [luz(0xff1a0c, 4, 1.9), luz(0xff1a0c, 4, 1.9)];

  mundo.add(new T.HemisphereLight(0x8fa6c4, 0x0a0a0a, .55));
  const focos = new T.SpotLight(0xf2f6ff, 95, 45, .62, .8, 1.7); focos.position.set(0, .7, -1); focos.target.position.set(0, .5, -12); mundo.add(focos, focos.target);
  const pasaluz = new T.PointLight(0xdfe9ff, 60, 26, 1.6); mundo.add(pasaluz);

  // Auto de adelante (modelo CC BY 4.0, sin marca)
  const auto = new T.Group(), autoE = new T.Group(); real.add(auto); espejo.add(autoE);
  let colaP = [[-.68, .95, 2.2], [.68, .95, 2.2]], rojos = [];
  const ld = new GLTFLoader(); ld.setMeshoptDecoder(MeshoptDecoder);
  let autoListo = false;
  ld.load(op.auto, g => {
    const o = g.scene; const bx = new T.Box3().setFromObject(o), s = bx.getSize(new T.Vector3()), k = 4.5 / Math.max(s.x, s.z);
    o.scale.multiplyScalar(k); o.rotation.y = Math.PI; o.updateMatrixWorld(true);
    const b2 = new T.Box3().setFromObject(o), c = b2.getCenter(new T.Vector3()); o.position.set(-c.x, -b2.min.y, -c.z); o.updateMatrixWorld(true);
    const bc = new T.Box3();
    o.traverse(m => { if (!m.isMesh) return; const n = m.material.name; m.material = m.material.clone(); const q = m.material;
      if (/^Carro_Pintura$/.test(n)) { q.color.set(0x8e1016); q.metalness = .25; q.roughness = .32; }
      else if (/Vidros_Vermelhos|Metal_Vermelho/.test(n)) { q.emissive = new T.Color(0xff1408); q.emissiveIntensity = 1; q.metalness = 0; rojos.push(q); if (/Vidros/.test(n)) bc.expandByObject(m); }
      else if (/^Carro_Vidros$/.test(n)) { q.color.set(0x020304); q.opacity = .92; q.transparent = true; q.roughness = .1; }
      else { q.metalness = Math.min(q.metalness, .3); if (!/Pneu/.test(n)) q.color.multiplyScalar(/Roda|Cromado/.test(n) ? .5 : .28); } });
    if (!bc.isEmpty()) { const y = bc.min.y * .35 + bc.max.y * .65; colaP = [[bc.min.x * .86, y, b2.max.z - c.z - .02], [bc.max.x * .86, y, b2.max.z - c.z - .02]]; }
    o.updateMatrixWorld(true);
    { const cp = document.createElement('canvas'); cp.width = 512; cp.height = 170; const g2 = cp.getContext('2d'); g2.fillStyle = '#e9ebee'; g2.fillRect(0, 0, 512, 170); g2.strokeStyle = '#111'; g2.lineWidth = 7; g2.strokeRect(9, 9, 494, 152); g2.fillStyle = '#111'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.font = '84px "Archivo Expandida", Arial'; g2.fillText('AUTO·SUR', 256, 90, 450);
      const tp = new T.CanvasTexture(cp); tp.colorSpace = T.SRGBColorSpace; tp.anisotropy = 4; const pl = new T.Mesh(new T.PlaneGeometry(.40, .133), new T.MeshStandardMaterial({ map: tp, roughness: .6, emissive: 0xffffff, emissiveMap: tp, emissiveIntensity: .10 }));
      const ray = new T.Raycaster(new T.Vector3(0, op.patenteY, 6), new T.Vector3(0, 0, -1)), hit = ray.intersectObject(o, true)[0]; pl.position.set(0, op.patenteY, (hit ? hit.point.z : 2.2) + .03); auto.add(pl); autoE.add(pl.clone()); }
    auto.add(o); autoE.add(o.clone()); autoListo = true; op.alCargarAuto && op.alCargarAuto();
  }, undefined, () => {});

  /* ───────── vidrio ───────── */
  const matBlur = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, d: { value: new T.Vector2() } }, vertexShader: VS,
    fragmentShader: `varying vec2 vUv; uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,vUv).rgb*.1964; 
      c+=(texture2D(t,vUv+d*1.41).rgb+texture2D(t,vUv-d*1.41).rgb)*.2969; c+=(texture2D(t,vUv+d*3.29).rgb+texture2D(t,vUv-d*3.29).rgb)*.0945;
      c+=(texture2D(t,vUv+d*5.18).rgb+texture2D(t,vUv-d*5.18).rgb)*.0104; gl_FragColor=vec4(c,1.);}` });
  const uBrazos = { uP: { value: [new T.Vector4(), new T.Vector4()] }, uN: { value: 2 }, uT0: { value: 0 }, uT1: { value: 0 } };
  const matEst = new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VS, uniforms: Object.assign({ t: { value: null }, uAsp: { value: 1.7 }, uDec: { value: .01 }, uM0: { value: new T.Vector2(-9, -9) }, uM1: { value: new T.Vector2(-9, -9) }, uMr: { value: .04 }, uIni: { value: 1 } }, uBrazos),
    fragmentShader: `varying vec2 vUv; uniform sampler2D t; uniform float uAsp,uDec,uT0,uT1,uMr,uIni; uniform int uN; uniform vec4 uP[2]; uniform vec2 uM0,uM1; ${RUIDO}
    float cap(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,s=b-a; return length(q-s*clamp(dot(q,s)/max(dot(s,s),1e-6),0.,1.)); }
    void main(){ if(uIni>.5){ gl_FragColor=vec4(0.); return; }
      vec4 e=texture2D(t,vUv); vec2 p=vec2(vUv.x*uAsp,vUv.y); e.a=max(0.,e.a-uDec*(.6+.8*vn(p*5.)));
      float lo=min(uT0,uT1),hi=max(uT0,uT1);
      if(hi-lo>.0005) for(int i=0;i<2;i++){ if(i>=uN) break; vec2 d=p-uP[i].xy; float r=length(d),a=atan(d.y,d.x);
        if(r>uP[i].z&&r<uP[i].w&&a>lo-.012&&a<hi+.012){ float hilo=smoothstep(.72,.98,vn(vec2(r*150.,float(i)*9.))); e=vec4(0.,0.,0.,1.-hilo*.45); } }
      float m=cap(p,uM0,uM1)+(vn(p*38.)-.5)*.012; if(m<uMr) e=vec4(0.,0.,0.,max(e.a,smoothstep(uMr,uMr*.6,m)));
      gl_FragColor=e; }` });

  // gotitas que se quedan pegadas (se estampan en el estado del vidrio)
  const NG = 130, geoG = new T.InstancedBufferGeometry(); geoG.index = quad.geometry.index; geoG.setAttribute('position', quad.geometry.attributes.position); geoG.setAttribute('uv', quad.geometry.attributes.uv);
  const aG = new T.InstancedBufferAttribute(new Float32Array(NG * 4), 4); aG.setUsage(T.DynamicDrawUsage); geoG.setAttribute('aG', aG);
  const VG = 'attribute vec4 aG; uniform float uAsp; varying vec2 vQ; varying vec2 vC; varying float vS; void main(){ vQ=position.xy; vS=aG.w; vec2 s=vec2(aG.z/uAsp,aG.z*aG.w); vC=vec2(aG.x/uAsp,aG.y); gl_Position=vec4((vC+position.xy*s*1.12)*2.-1.,0.,1.); }';
  const FORMA = `float r=length(q); float ang=atan(q.y,q.x); float bor=1.-.10*sin(ang*2.+sem*20.)-.06*sin(ang*3.+sem*51.);`;
  const matG = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uAsp: matEst.uniforms.uAsp }, vertexShader: VG,
    fragmentShader: `varying vec2 vQ,vC; varying float vS; void main(){ vec2 q=vQ*1.12; float sem=fract(vC.x*91.7+vC.y*37.1); ${FORMA} r/=bor; if(r>1.) discard; gl_FragColor=vec4(q/bor*(.35+.65*r),1.-r*r*.4,1.); }` });
  const mG = new T.Mesh(geoG, matG); mG.frustumCulled = false; const esG = new T.Scene(); esG.add(mG);

  // gotas grandes que corren
  const NB = movil ? 60 : 130, geoB = geoG.clone(); const aB = new T.InstancedBufferAttribute(new Float32Array(NB * 4), 4); aB.setUsage(T.DynamicDrawUsage); geoB.setAttribute('aG', aB);
  const uMirar = { tEscena: { value: rtEsc.texture }, tBorrosa: { value: rtB.texture }, tTexto: { value: null }, uAsp: matEst.uniforms.uAsp };
  const matB = new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, uniforms: uMirar, vertexShader: VG,
    fragmentShader: `varying vec2 vQ,vC; varying float vS; ${MIRAR} void main(){ vec2 q=vQ*1.12; float sem=.3; float af=mix(1.,.62+.38*smoothstep(1.,-.4,q.y),clamp((vS-1.)*2.,0.,1.)); q.x/=af; float r=length(q); if(r>1.) discard;
      gl_FragColor=vec4(porGota(gl_FragCoord.xy/uRes,q*(.3+.7*r),1.),smoothstep(1.,.88,r)); }`.replace('uniform sampler2D', 'uniform vec2 uRes; uniform sampler2D') });
  uMirar.uRes = { value: new T.Vector2(1, 1) }; matB.uniforms = uMirar;
  const mB = new T.Mesh(geoB, matB); mB.frustumCulled = false; const esB = new T.Scene(); esB.add(mB);

  const matFin = new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VS, uniforms: Object.assign({ tEst: { value: null }, uBajo: { value: 0 } }, uMirar, uBrazos),
    fragmentShader: `varying vec2 vUv; uniform sampler2D tEst; uniform float uT1,uBajo; uniform int uN; uniform vec4 uP[2]; ${MIRAR} ${RUIDO}
    float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,s=b-a; return length(q-s*clamp(dot(q,s)/dot(s,s),0.,1.)); }
    void main(){ vec4 e=texture2D(tEst,vUv); vec3 col;
      if(e.b>.02) col=porGota(vUv,e.rg,e.b);
      else { float v=1.-smoothstep(0.,.8,e.a); vec3 s=texture2D(tEscena,vUv).rgb,b=texture2D(tBorrosa,vUv).rgb;
        b=b*1.05+vec3(.0085,.0105,.013)*(.8+.4*vn(vUv*vec2(uAsp,1.)*7.)); col=conTexto(tono(mix(s,b,v)),vUv); }
      gl_FragColor=vec4(col,1.); }` });
  // brazos de plumilla, sobre las gotas
  const matBrazo = new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, vertexShader: VS, uniforms: Object.assign({ uAsp: matEst.uniforms.uAsp }, uBrazos),
    fragmentShader: `varying vec2 vUv; uniform float uAsp,uT1; uniform int uN; uniform vec4 uP[2];
    float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,s=b-a; return length(q-s*clamp(dot(q,s)/dot(s,s),0.,1.)); }
    void main(){ vec2 p=vec2(vUv.x*uAsp,vUv.y); float a=0.; vec3 c=vec3(.012); 
      for(int i=0;i<2;i++){ if(i>=uN) break; vec2 o=uP[i].xy,d=vec2(cos(uT1),sin(uT1)),n=vec2(-d.y,d.x); float L=uP[i].w,r0=uP[i].z; float mid=(r0+L)*.5;
        float hoja=seg(p,o+d*r0,o+d*L), brazo=seg(p,o-n*.012,o+d*mid-n*.010), puente=seg(p,o+d*(mid-.13)-n*.007,o+d*(mid+.13)-n*.007);
        float k=max(smoothstep(.0045,.003,hoja),max(smoothstep(.0085,.007,brazo),smoothstep(.0075,.006,puente))); a=max(a,k);
        c+=vec3(.16,.17,.19)*smoothstep(.003,.0,abs(brazo-.004))*step(brazo,.0085); }
      if(a<.01) discard; gl_FragColor=vec4(c,a); }` });

  /* ───────── simulación ───────── */
  let W = 1, H = 1, asp = 1.7, dist = 0, t = 0, modo = 1, reloj = -0.9, ang0 = .02, ang = .02, ini = true, sig = 0;
  const gotas = []; const rnd = Math.random;
  const nueva = g => { g.x = rnd() * asp; g.y = .02 + rnd() * 1.02; g.r = (.004 + Math.pow(rnd(), 2.4) * .012) * (movil ? .72 : 1); g.v = 0; g.e = 1; g.viva = rnd() < .75; g.u = .009 + rnd() * .006; g.c = rnd() * .0016; g.f = rnd() * 9; return g; };
  for (let i = 0; i < NB; i++) gotas.push(nueva({}));
  const CICLO = { 0: null, 1: { barrido: 1.35, pausa: 3.4 }, 2: { barrido: 1.3, pausa: .15 }, 3: { barrido: .78, pausa: 0 } };
  const TOPE = () => movil ? 2.72 : 1.78;
  const mueve = { x: -9, y: -9, px: -9, py: -9, t: 0 };

  function angulo(dt) {
    const c = CICLO[modo]; ang0 = ang;
    if (!c && ang <= .021) return;
    const k = c || CICLO[2]; reloj += dt; const tot = k.barrido + k.pausa;
    if (reloj > tot) reloj = c ? 0 : -1e9;
    const f = Math.max(0, Math.min(1, reloj / k.barrido)); ang = .02 + (TOPE() - .02) * (.5 - .5 * Math.cos(f * Math.PI * 2));
    if (!c && f >= 1) { ang = .02; reloj = -.05; }
  }
  function barrido(x, y) { const lo = Math.min(ang0, ang), hi = Math.max(ang0, ang); if (hi - lo < .0005) return false;
    for (let i = 0; i < uBrazos.uN.value; i++) { const P = uBrazos.uP.value[i], dx = x - P.x, dy = y - P.y, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx); if (r > P.z && r < P.w && a > lo - .03 && a < hi + .03) return true; } return false; }

  function mundoPaso(dt) {
    dist += dt * 15.5; const D = dist;
    matPiso.uniforms.uD.value = D % 900; matCielo.uniforms.uT.value = t;
    arboles.forEach(({ im, datos }) => { datos.forEach((d, i) => { const z = ((d.z + D) % LARGO + LARGO) % LARGO - LARGO + 4; dummy.position.set(d.x, d.h / 2 - .3, z); dummy.scale.set(d.w, d.h, 1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); }); im.instanceMatrix.needsUpdate = true; });
    let cerca = -99, cl = 1;
    postes.forEach(p => { const z = ((p.z + D) % 136 + 136) % 136 - 132; p.g.position.set(-1.75 + p.l * 5.9, 0, z); p.luz.pon(-1.75 + p.l * 4.3, 6.3, z, z > -1 ? 0 : 5); if (z < -6 && z > cerca) { cerca = z; cl = p.l; } });
    pasaluz.position.set(-1.75 + cl * 4.3, 6, cerca); pasaluz.intensity = 60;
    const pz = -120 + ((t * 30) % 230); contra.forEach((l, i) => l.pon(-3.6 + i * 1.3, .72, pz, pz > -5 ? 0 : 5));
    lejos.forEach((l, i) => l.pon(-.45 + (i % 2) * 1.1 + (i > 1 ? .2 : 0), .9, (i > 1 ? -62 : -38) + Math.sin(t * .23 + i) * 3, 2.4));
    const fr = Math.max(0, Math.min(1, Math.sin(t * .62 - 1.2) * 6 - 4.6)); mundoPaso.f = (mundoPaso.f || 0) + (fr - (mundoPaso.f || 0)) * Math.min(1, dt * 9); const F = mundoPaso.f;
    const zA = (movil ? -11.4 : -9.7) + Math.sin(t * .31) * .7 + F * .5, xA = op.autoX() + Math.sin(t * .43) * .13, yA = Math.sin(t * 7.1) * .006;
    auto.position.set(xA, yA, zA); autoE.position.copy(auto.position); auto.rotation.x = -F * .008;
    matPiso.uniforms.uAutoZ.value = zA; matPiso.uniforms.uFreno.value = F;
    rojos.forEach(q => q.emissiveIntensity = .8 + F * 3.2);
    colaP.forEach((c, i) => cola[i].pon(xA + c[0], c[1] + yA, zA + c[2] + .05, autoListo ? 1.7 + F * 5 : 0));
    cam.position.y = 1.32 + Math.sin(t * 8.3) * .003 + Math.sin(t * 2.1) * .006;
  }
  function gotasPaso(dt) {
    const b = aG.array; let n = Math.min(NG, Math.floor((sig += dt * (movil ? 230 : 620) * (modo === 3 ? 1.5 : 1)))); sig -= n; let k = 0;
    for (let i = 0; i < n && k < NG; i++, k++) { const r = (.0011 + Math.pow(rnd(), 3) * .0052) * (movil ? .8 : 1); b.set([rnd() * asp, rnd(), r, .9 + rnd() * .3], k * 4); }
    const c = aB.array;
    gotas.forEach((g, i) => {
      g.r += g.c * dt; if (g.viva && g.r > g.u) { g.v += (.05 + g.r * 26 - g.v) * dt * (1.2 + Math.sin(t * 3 + g.f) * 1.1); }
      if (g.v > .004) { const dy = Math.max(0, g.v) * dt; g.y -= dy; g.x += Math.sin(g.y * 34 + g.f) * dy * .16; g.r -= dy * .0062; g.e += (1.28 + Math.min(.5, g.v * 1.2) - g.e) * dt * 5;
        if (k < NG && rnd() < dt * 26) { b.set([g.x + (rnd() - .5) * g.r, g.y + g.r * 1.6, g.r * (.16 + rnd() * .28), 1.1], k * 4); k++; } }
      if (g.y < -.05 || g.r < .003 || barrido(g.x, g.y)) { nueva(g); g.r *= .55; }
      c.set([g.x, g.y, g.r, g.e], i * 4);
    });
    geoG.instanceCount = k; aG.needsUpdate = aB.needsUpdate = true;
  }
  const pasa = (m, rt) => { quad.material = m; R.setRenderTarget(rt); R.render(plano, camP); };

  function cuadro(dt) {
    dt = Math.min(dt, .05); t += dt; mundoPaso(dt); angulo(dt); gotasPaso(dt);
    pasa(matCielo, rtEsc); R.clearDepth(); R.render(mundo, cam);
    const bl = matBlur.uniforms; bl.t.value = rtEsc.texture; bl.d.value.set(1.1 / rtA.width, 0); pasa(matBlur, rtA);
    for (let i = 0; i < 3; i++) { const e = 1 + i * .75; bl.t.value = rtA.texture; bl.d.value.set(0, e / rtA.height); pasa(matBlur, rtB); bl.t.value = rtB.texture; bl.d.value.set(e / rtA.width, 0); pasa(matBlur, rtA); }
    bl.t.value = rtA.texture; bl.d.value.set(0, .6 / rtA.height); pasa(matBlur, rtB);
    const u = matEst.uniforms; u.t.value = est0.texture; u.uT0.value = ang0; u.uT1.value = ang; u.uDec.value = dt / (movil ? 9 : 8); u.uIni.value = ini ? 1 : 0;
    u.uM0.value.set(mueve.px, mueve.py); u.uM1.value.set(mueve.x, mueve.y); mueve.px = mueve.x; mueve.py = mueve.y;
    pasa(matEst, est1); if (ini) { ini = false; }
    R.render(esG, camP); const s = est0; est0 = est1; est1 = s;
    matFin.uniforms.tEst.value = est0.texture; pasa(matFin, null); R.render(esB, camP); pasa(matBrazo, null);
  }
  function tamano(w, h, dpr) {
    W = w; H = h; asp = w / h; R.setPixelRatio(dpr); R.setSize(w, h, false); const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    const e = movil ? .75 : .85; rtEsc.setSize(Math.round(pw * e), Math.round(ph * e)); const q = Math.round(150 * asp); rtA.setSize(q, 150); rtB.setSize(q, 150);
    est0.setSize(pw, ph); est1.setSize(pw, ph); ini = true; uMirar.uRes.value.set(pw, ph);
    matEst.uniforms.uAsp.value = asp; matCielo.uniforms.uAsp.value = asp; matCielo.uniforms.uVx.value = op.volcanX(asp);
    cam.aspect = asp; cam.fov = movil ? 54 : 40; cam.position.set(0, 1.32, 0); const hor = op.horizonte(); cam.rotation.x = Math.atan((.5 - hor) * 2 * Math.tan(cam.fov * Math.PI / 360)); cam.updateProjectionMatrix(); cam.projectionMatrix.elements[8] = -(2 * op.fuga() - 1); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); matCielo.uniforms.uHor.value = hor;
    if (movil) { uBrazos.uN.value = 1; uBrazos.uP.value[0].set(asp * .5, -.13, .16, 1.06); }
    else { uBrazos.uN.value = 2; uBrazos.uP.value[0].set(asp * .085, -.10, .16, 1.10); uBrazos.uP.value[1].set(asp * .56, -.10, .16, 1.02); }
    gotas.forEach(nueva);
  }
  return {
    cuadro, tamano, gl: R.getContext(),
    texto(c) { const x = new T.CanvasTexture(c); x.premultiplyAlpha = true; x.minFilter = T.LinearFilter; x.generateMipmaps = false; if (uMirar.tTexto.value) uMirar.tTexto.value.dispose(); uMirar.tTexto.value = x; },
    modo(m) { modo = m; if (m && (ang <= .021)) reloj = -.02; },
    get autoZ() { return auto.position.z; },
    limpiar() { if (ang <= .021) reloj = 0; },
    puntero(x, y, nuevo) { x *= asp; if (nuevo) { mueve.px = x; mueve.py = y; } mueve.x = x; mueve.y = y; },
    sinPuntero() { mueve.x = mueve.y = mueve.px = mueve.py = -9; }
  };
}
