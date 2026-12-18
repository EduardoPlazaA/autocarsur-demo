/* AutoCarSur — ilustraciones de línea por tipo de producto.
   Se muestran cuando el producto no tiene foto en Bicom (campo img_one).
   Son dibujos propios (sin marcas) y usan currentColor, así siguen el modo claro/oscuro. */
window.ACS_ICONOS = (function () {
  var D = {
    bidon: '<path d="M44 22h22l4 8h6a6 6 0 0 1 6 6v34a4 4 0 0 1-4 4H40a4 4 0 0 1-4-4V34z"/><path d="M48 14h14v8H48z"/><path d="M70 30l10-6"/><path d="M44 48h28M44 56h20"/>',
    botella: '<path d="M52 10h16v8H52z"/><path d="M50 18h20l6 12v40a4 4 0 0 1-4 4H48a4 4 0 0 1-4-4V30z"/><path d="M44 42h32M44 60h32"/>',
    filtro: '<rect x="38" y="16" width="44" height="54" rx="6"/><path d="M38 26h44M38 60h44"/><path d="M46 26v34M54 26v34M62 26v34M70 26v34M78 26v34" stroke-width="1.6"/><ellipse cx="60" cy="16" rx="10" ry="3"/>',
    ampolleta: '<path d="M60 10c-13 0-22 9-22 21 0 8 4 13 8 17 3 3 4 6 4 9h20c0-3 1-6 4-9 4-4 8-9 8-17 0-12-9-21-22-21z"/><path d="M50 57h20v6H50zM52 63h16v6H52z"/><path d="M56 69h8v5h-8z"/><path d="M53 36c2 6 12 6 14 0M60 40v17" stroke-width="1.6"/>',
    freno: '<circle cx="54" cy="42" r="28"/><circle cx="54" cy="42" r="9"/><circle cx="54" cy="24" r="2"/><circle cx="70" cy="47" r="2"/><circle cx="43" cy="56" r="2"/><circle cx="38" cy="35" r="2"/><path d="M76 20c10 6 14 16 12 28l-10 2c1-9-2-16-8-21z"/>',
    bateria: '<rect x="26" y="24" width="68" height="44" rx="4"/><path d="M36 24v-8h12v8M72 24v-8h12v8"/><path d="M38 40h10M43 35v10M72 40h10"/><path d="M26 54h68" stroke-width="1.6"/>',
    bujia: '<path d="M16 40h10M26 34h14v12H26z"/><path d="M40 32h18l4 4v8l-4 4H40z"/><path d="M62 36h8v8h-8z"/><path d="M70 34h26v12H70z"/><path d="M75 34v12M80 34v12M85 34v12M90 34v12" stroke-width="1.6"/><path d="M96 40h8"/>',
    plumilla: '<path d="M18 66C34 34 70 18 104 22"/><path d="M22 60C38 32 70 20 100 26" stroke-width="1.6"/><path d="M58 30l6 12h0l-22 30"/><circle cx="42" cy="72" r="3"/>',
    auto: '<path d="M14 54h8c2-7 14-7 16 0h44c2-7 14-7 16 0h8v-8c0-4-3-6-7-7l-14-3-12-10c-3-2-6-3-10-3H44c-4 0-7 2-10 5l-8 9-8 2c-3 1-4 3-4 6z"/><circle cx="30" cy="56" r="7"/><circle cx="90" cy="56" r="7"/><path d="M38 36h46"/>',
    alicate: '<path d="M44 14l14 26M76 14L62 40"/><circle cx="60" cy="42" r="4"/><path d="M58 46L40 72c-2 3-6 2-6-2l10-26M62 46l18 26c2 3 6 2 6-2L76 44"/>',
    destornillador: '<rect x="14" y="32" width="36" height="16" rx="7"/><path d="M22 32v16M30 32v16M38 32v16" stroke-width="1.6"/><path d="M50 37h42v6H50z"/><path d="M92 37l10 3-10 3"/>',
    martillo: '<path d="M30 18h40l6 6v10H30z"/><path d="M30 22c-8 0-12 4-14 10h14"/><path d="M50 34h10v42H50z"/><path d="M50 62h10M50 68h10" stroke-width="1.6"/>',
    huincha: '<rect x="22" y="18" width="52" height="52" rx="12"/><circle cx="48" cy="44" r="12"/><path d="M74 58h34v8H74"/><path d="M84 58v4M92 58v4M100 58v4" stroke-width="1.6"/>',
    taladro: '<path d="M22 22h56a8 8 0 0 1 8 8v4a8 8 0 0 1-8 8H48l-6 30H28l4-30h-10z"/><path d="M86 28h8v8h-8zM94 30h16v4H94z"/><path d="M28 64h14" stroke-width="1.6"/>',
    broca: '<path d="M14 36h40v8H14z"/><path d="M54 36l40 0 12 4-12 4H54"/><path d="M60 36l6 8M70 36l6 8M80 36l6 8" stroke-width="1.6"/>',
    disco: '<circle cx="60" cy="42" r="30"/><circle cx="60" cy="42" r="8"/><circle cx="60" cy="42" r="22" stroke-width="1.6" stroke-dasharray="4 5"/>',
    tornillo: '<path d="M38 20h28l4 6H34z"/><path d="M44 26h16v40l-8 10-8-10z"/><path d="M44 34l16 4M44 42l16 4M44 50l16 4M44 58l16 4" stroke-width="1.6"/><path d="M80 30h12l-2 40h-8z"/><path d="M82 40h8M82 50h8M82 60h8" stroke-width="1.6"/>',
    silicona: '<path d="M22 30h58v20H22z"/><path d="M80 34l20 4-20 4"/><path d="M14 34h8v12h-8z"/><path d="M30 30v20M70 30v20" stroke-width="1.6"/>',
    cinta: '<circle cx="50" cy="40" r="26"/><circle cx="50" cy="40" r="11"/><path d="M76 40v26h30"/>',
    enchufe: '<rect x="20" y="28" width="40" height="28" rx="8"/><path d="M60 36h14M60 48h14"/><path d="M20 42H10"/><path d="M80 28h28v28H80z"/><circle cx="94" cy="42" r="6"/>',
    guante: '<path d="M42 74V40l-8-12c-2-4 3-7 6-4l6 8V14c0-4 6-4 6 0v20-24c0-4 6-4 6 0v24-20c0-4 6-4 6 0v20-14c0-4 6-4 6 0v34c0 10-4 16-8 20v6z"/><path d="M42 68h32" stroke-width="1.6"/>',
    lentes: '<path d="M14 34h92"/><path d="M20 34c0 14 6 20 16 20s16-6 18-16M66 38c2 10 8 16 18 16s16-6 16-20"/><path d="M54 38c4-4 8-4 12 0"/>',
    candado: '<path d="M42 38V26a18 18 0 0 1 36 0v12"/><rect x="34" y="38" width="52" height="36" rx="6"/><circle cx="60" cy="52" r="4"/><path d="M60 56v8"/>',
    tuerca: '<path d="M60 12l26 15v30L60 72 34 57V27z"/><circle cx="60" cy="42" r="12"/>'
  };
  // El orden importa: lo más específico primero.
  var REGLAS = [
    [/plumilla|limpiaparabrisas/, 'plumilla'], [/filtro/, 'filtro'], [/liquido|refrigerante|aditivo|shampoo|aromatizante|cera|limpia/, 'botella'], [/aceite|lubricante|grasa/, 'bidon'],
    [/ampolleta|led|foco|faro|iluminacion/, 'ampolleta'], [/pastilla|freno|disco de freno|balata/, 'freno'], [/bateria/, 'bateria'],
    [/bujia|encendido/, 'bujia'],
    [/alicate|tenaza/, 'alicate'], [/destornillador/, 'destornillador'], [/martillo|combo/, 'martillo'], [/huincha|medicion|nivel/, 'huincha'],
    [/taladro|esmeril|herramientas electricas/, 'taladro'], [/broca/, 'broca'], [/disco|abrasivo|lija/, 'disco'],
    [/tornillo|tarugo|perno|clavo|fijacion/, 'tornillo'], [/silicona|adhesivo|sello/, 'silicona'], [/cinta|teflon/, 'cinta'],
    [/alargador|enchufe|electricidad|interruptor/, 'enchufe'], [/guante/, 'guante'], [/lente|seguridad/, 'lentes'], [/candado|cerradura|cerrajeria/, 'candado']
  ];
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function clave(p) {
    var t = norm(p.nombre + ' ' + (p.subgrupo || '') + ' ' + (p.grupo || ''));
    for (var i = 0; i < REGLAS.length; i++) if (REGLAS[i][0].test(t)) return REGLAS[i][1];
    return p.linea === 'ferreteria' ? 'tuerca' : 'auto';
  }
  function svg(p) {
    return '<svg viewBox="0 0 120 84" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + D[clave(p)] + '</svg>';
  }
  // Tipos que tienen imagen referencial en assets/productos/<tipo>.jpg (generada o con licencia libre).
  // Lámina generada con IA (Gemini) el 10-dic-2026; original en _fuentes/lamina-productos.png.
  var fotos = ['bidon','botella','filtro','ampolleta','freno','bateria','bujia','plumilla','auto','alicate','destornillador','martillo',
    'huincha','taladro','broca','disco','tornillo','silicona','cinta','enchufe','guante','lentes','candado','tuerca'];
  return { svg: svg, clave: clave, fotos: fotos };
})();
