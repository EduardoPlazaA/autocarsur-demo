/* Datos de EJEMPLO para ver el diseño sin conexión a Bicom. Precios y stock ficticios.
   Con API_URL configurada, la web usa el catálogo real de Bicom (/inventory/stock). */
window.ACS_DEMO = (function () {
  var A = 'automotriz', F = 'ferreteria';
  var p = [
    ['1893331161','Aceite Liqui Moly 5W30 Longtime High Tech 5 L','Lubricantes','Aceites',A,'UNIDAD',90000,6],
    ['1893189885','Aceite Federal Royal Synthetic 5W30 4 L','Lubricantes','Aceites',A,'UNIDAD',38500,14],
    ['101959532','Aceite Shell Helix HX7 SP 10W40 4 L','Lubricantes','Aceites',A,'UNIDAD',38500,0],
    ['567986446','Aceite Federal Super 20W50 1 L','Lubricantes','Aceites',A,'UNIDAD',7500,32],
    ['FA-1041','Filtro de aceite Toyota Yaris / Corolla','Filtros','Filtros de aceite',A,'UNIDAD',6900,11],
    ['FA-2210','Filtro de aceite Hyundai Accent / Kia Rio','Filtros','Filtros de aceite',A,'UNIDAD',6500,9],
    ['FAI-330','Filtro de aire Chevrolet Sail 1.4','Filtros','Filtros de aire',A,'UNIDAD',8900,4],
    ['FC-118','Filtro de cabina con carbón activado','Filtros','Filtros de cabina',A,'UNIDAD',9900,7],
    ['918810024','Ampolleta H7 Bosch 12V 55W','Iluminación','Ampolletas',A,'UNIDAD',9000,23],
    ['925501004','Ampolleta H4 Hella 12V 60/55W','Iluminación','Ampolletas',A,'UNIDAD',7500,18],
    ['LED-H4-6K','Kit LED H4 6000K (par)','Iluminación','LED',A,'PAR',24900,3],
    ['AM-D210','Amortiguador delantero Toyota Yaris / Corolla','Suspensión','Amortiguadores',A,'UNIDAD',42900,4],
    ['BJ-118','Bandeja inferior delantera Kia Rio','Suspensión','Bandejas',A,'UNIDAD',36900,2],
    ['SL-450','Silenciador trasero universal 2"','Escape','Silenciadores',A,'UNIDAD',29900,5],
    ['CT-200','Catalizador universal 2"','Escape','Catalizadores',A,'UNIDAD',89900,1],
    ['NE-1856515','Neumático 185/65 R15','Neumáticos','Neumáticos',A,'UNIDAD',54900,12],
    ['PF-KR17','Pastillas de freno delanteras Kia Rio 5','Frenos','Pastillas',A,'JUEGO',23900,6],
    ['AM-KR17','Amortiguador delantero Kia Rio 5','Suspensión','Amortiguadores',A,'UNIDAD',44900,3],
    ['PF-D550','Pastillas de freno delanteras Nissan V16','Frenos','Pastillas',A,'JUEGO',21900,5],
    ['PF-D612','Pastillas de freno delanteras Suzuki Swift','Frenos','Pastillas',A,'JUEGO',19900,2],
    ['LF-DOT4','Líquido de frenos DOT 4 500 ml','Frenos','Líquidos',A,'UNIDAD',5900,15],
    ['REF-G12','Refrigerante orgánico G12 1 L','Refrigeración','Refrigerantes',A,'UNIDAD',4900,27],
    ['BAT-60D','Batería 60 Ah borne derecho','Eléctrico','Baterías',A,'UNIDAD',79900,4],
    ['PLU-NGK4','Bujía NGK estándar (unidad)','Encendido','Bujías',A,'UNIDAD',3900,40],
    ['ESC-22','Plumilla limpiaparabrisas 22"','Accesorios','Plumillas',A,'UNIDAD',6900,12],
    ['AMB-PIN','Aromatizante pino','Accesorios','Cuidado del auto',A,'UNIDAD',1500,60],
    ['SHA-CERA','Shampoo con cera 1 L','Accesorios','Cuidado del auto',A,'UNIDAD',5500,0],
    ['C000005','Alicate universal 8"','Herramientas manuales','Alicates',F,'UNIDAD',6990,9],
    ['FL-DST-6','Juego de destornilladores 6 piezas','Herramientas manuales','Destornilladores',F,'JUEGO',8990,7],
    ['FL-MAR-16','Martillo carpintero 16 oz mango fibra','Herramientas manuales','Martillos',F,'UNIDAD',9990,5],
    ['FL-HCM-5','Huincha de medir 5 m','Medición','Huinchas',F,'UNIDAD',3990,21],
    ['FL-TAL-13','Taladro percutor 13 mm 650 W','Herramientas eléctricas','Taladros',F,'UNIDAD',39990,2],
    ['FL-BRO-SET','Set de brocas metal 13 piezas','Herramientas eléctricas','Brocas',F,'SET',7990,8],
    ['FL-DIS-115','Disco de corte metal 4½"','Abrasivos','Discos',F,'UNIDAD',990,120],
    ['FL-TOR-8','Tornillo volcanita 6x1¼" (100 un.)','Fijaciones','Tornillos',F,'CAJA',2990,35],
    ['FL-TAR-8','Tarugo plástico 8 mm (50 un.)','Fijaciones','Tarugos',F,'BOLSA',1990,28],
    ['FL-SIL-T','Silicona transparente 280 ml','Adhesivos y sellos','Siliconas',F,'UNIDAD',3490,17],
    ['FL-TEF','Cinta teflón 12 mm','Gasfitería','Cintas',F,'UNIDAD',590,80],
    ['FL-CAN-PVC','Cinta aisladora PVC 20 m','Electricidad','Cintas',F,'UNIDAD',990,44],
    ['FL-EXT-3','Alargador 3 tomas 3 m','Electricidad','Alargadores',F,'UNIDAD',5990,0],
    ['FL-GUA-NIT','Guantes de nitrilo talla L (par)','Seguridad','Guantes',F,'PAR',1990,50],
    ['FL-LEN-SEG','Lentes de seguridad claros','Seguridad','Lentes',F,'UNIDAD',2490,13],
    ['FL-CAN-5','Candado de bronce 40 mm','Cerrajería','Candados',F,'UNIDAD',6490,6]
  ];
  // Sin fotos propias en la demo: cada ficha usa la imagen referencial de su tipo.
  // Con datos reales, img viene de Bicom (img_one) o del catálogo del fabricante.
  var FOTOS = {};
  var productos = p.map(function (x, i) {
    return { id: i + 1, codigo: x[0], nombre: x[1], grupo: x[2], subgrupo: x[3], linea: x[4], unidad: x[5], precio: x[6], stock: x[7], img: FOTOS[x[0]] || '' };
  });
  return {
    productos: productos,
    masVendidos: {
      automotriz: ['567986446', 'FA-1041', '918810024', 'REF-G12', 'PLU-NGK4', '1893189885'],
      ferreteria: ['C000005', 'FL-DIS-115', 'FL-TOR-8', 'FL-HCM-5', 'FL-SIL-T', 'FL-GUA-NIT']
    }
  };
})();
