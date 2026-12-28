// Official product pages checked on 28 December 2026. Limits are published ceilings.
const source = {
  ku1: 'https://portal.kutxabank.es/cs/Satellite/kb/es/empresas/productos-1/financiacion-bienes-productivos/prestamo-inmueble-negocio/pys',
  ku0: 'https://portal.kutxabank.es/cs/Satellite/kb/es/empresas/nos_adaptamos_a_tu_empresa/importacion/leasing/pys',
  lk1: 'https://www.laboralkutxa.com/es/empresas/financiar-inversiones/',
  lk0: 'https://www.laboralkutxa.com/es/empresas/leasing/',
  cr0: 'https://www.cajaruraldenavarra.com/es/empresas-negocios/prestamo',
  cr1: 'https://www.cajaruraldenavarra.com/es/empresas-negocios/leasing-renting/leasing',
  cx1: 'https://www.caixabank.es/empresa/financiacion/prestamohipotecario_es.html',
  cx0: 'https://www.caixabank.es/empresa/financiacion/leasing_es.html',
  bb2: 'https://www.bbva.es/empresas/productos/financiacion/hipoteca-negocios-y-locales-comerciales.html',
  bb0: 'https://www.bbva.es/empresas/productos/financiacion/leasing.html',
  sa0: 'https://www.bancosantander.es/empresas/financiacion-avales/inversiones-proyectos-empresariales/leasing/mobiliario',
  sa1: 'https://www.bancosantander.es/empresas/financiacion-avales/inversiones-proyectos-empresariales/leasing',
  sb0: 'https://www.bancsabadell.com/bsnacional/es/empresas/financiacion/leasing/',
  bk0: 'https://www.bankinter.com/empresas/financiacion/leasing',
  bk1: 'https://www.bankinter.com/empresas/financiacion',
  bank0: 'https://elkargi.es/servicios/prestamo-inversion/',
  bank3: 'https://www.spri.eus/es/ayudas/aurrera/',
  bank7: 'https://elkargi.es/servicios/prestamos-aquisgran/',
  cap: 'https://portal.kutxabank.es/cs/Satellite/kb/es/empresas/financiacion-empresa/financiacion-circulante-para-tu-empresa',
  cash: 'https://www.bancosantander.es/empresas/financiacion-avales/para-tu-dia-dia/cobro-agil',
};

const productDate = '2026-12-28';
function fundingOptions(t) {
  const list = [];
  const add = (id, name, uses, title, terms, question, kind = 'bank') =>
    list.push({
      id,
      name,
      uses: uses.split(' '),
      title,
      terms,
      question,
      kind,
      url: source[id],
    });
  add(
    'ku1',
    'Kutxabank',
    'building',
    'Préstamo Inmueble',
    t(
      'Para pabellones, oficinas o locales productivos. Hipoteca de primer rango. El importe depende de la finalidad y de la tasación.',
      'Pabiloi, bulego edo lokal produktiboetarako. Lehen mailako hipoteka. Zenbatekoa helburuaren eta tasazioaren araberakoa da.',
    ),
    t(
      'Indiquen la aportación mínima, el coste de tasación y si admiten disposiciones por fases.',
      'Adierazi gutxieneko ekarpena, tasazioaren kostua eta fasekako erabilerak onartzen diren.',
    ),
  );
  add(
    'lk1',
    'LABORAL Kutxa',
    'investment plant building',
    t('Préstamos para inversiones', 'Inbertsioetarako maileguak'),
    t(
      'Inversión productiva, maquinaria y mejora del negocio. Atiende también a cooperativas y sociedades laborales.',
      'Inbertsio produktiboa, makineria eta negozioaren hobekuntza. Kooperatibak eta lan-sozietateak ere barne.',
    ),
    t(
      'Solicitamos un cuadro adaptado a la entrada en producción y detalle de garantías.',
      'Ekoizpenaren hasierara egokitutako taula eta bermeen xehetasuna eskatzen ditugu.',
    ),
  );
  add(
    'cr0',
    'Caja Rural de Navarra',
    'investment plant',
    'Préstamo Empresa',
    t(
      'Para activos productivos y mejora de instalaciones. Importe, plazo y calendario de pago sujetos al estudio de la inversión.',
      'Ekoizpen-aktiboetarako eta instalazioak hobetzeko. Zenbatekoa, epea eta ordainketak azterketaren arabera.',
    ),
    t(
      'Desglosen la parte financiable de instalaciones, obra y equipo y el coste del aval.',
      'Zehaztu instalazioen, obraren eta ekipoen finantza daitekeen zatia eta abalaren kostua.',
    ),
  );
  add(
    'bb2',
    'BBVA',
    'building',
    'Hipoteca Negocios',
    t(
      'Locales, oficinas o naves. La ficha publica hasta el 70 % de la tasación y hasta 24 meses de carencia de capital.',
      'Lokalak, bulegoak edo pabiloiak. Argitaratutako mugak tasazioaren % 70 eta kapitalaren 24 hilabeteko gabealdia dira.',
    ),
    t(
      'Confirmen el porcentaje aplicable a la tasación y el coste con y sin carencia.',
      'Baieztatu tasazioaren gaineko ehunekoa eta kostua, gabealdiarekin eta gabealdirik gabe.',
    ),
  );
  add(
    'cx1',
    'CaixaBank',
    'building',
    t('Crédito hipotecario', 'Hipoteka-kreditua'),
    t(
      'Oficinas y locales comerciales con garantía real. Hasta 15 años. Posible desembolso inicial o por disposiciones según finalidad.',
      'Bulego eta merkataritza-lokalak berme errealarekin. 15 urte arte. Ordainketa bakarra edo faseka, helburuaren arabera.',
    ),
    t(
      'Verifiquen que el uso del inmueble es admisible y detallen las condiciones de disposición.',
      'Egiaztatu higiezinaren erabilera onartzen den eta zehaztu baliatzeko baldintzak.',
    ),
  );
  add(
    'sa0',
    'Banco Santander',
    'plant',
    'Leasing mobiliario',
    t(
      'Hasta el 100 % del valor de adquisición del equipo. Arrendamiento con opción de compra.',
      'Ekipamenduaren erosketa-balioaren % 100 arte. Erosteko aukera duen errentamendua.',
    ),
    t(
      'Coticen la primera cuota, el IVA periódico, los seguros y el precio de la opción final.',
      'Adierazi lehen kuota, aldizkako BEZa, aseguruak eta amaierako aukeraren prezioa.',
    ),
  );
  add(
    'sb0',
    'Banco Sabadell',
    'plant building green',
    'Leasing',
    t(
      'Bienes muebles desde dos años e inmuebles desde diez. Incluye equipos de eficiencia y fotovoltaica. Posibilidad de adaptar cuotas a la estacionalidad.',
      'Ondasun higigarriak bi urtetik aurrera eta higiezinak hamarretik aurrera. Eraginkortasuna eta fotovoltaikoa. Kuotak sasoira egokitzeko aukera.',
    ),
    t(
      'Detallen la opción de compra y si aceptan cuotas estacionales para esta instalación.',
      'Zehaztu erosteko aukera eta instalazio honetarako sasoiko kuotak onartzen diren.',
    ),
  );
  add(
    'bk0',
    'Bankinter',
    'plant building',
    'Leasing',
    t(
      'Arrendamiento financiero con opción de compra. La entidad anuncia hasta el 100 % del bien. La titularidad inicial es del banco.',
      'Erosteko aukera duen finantza-errentamendua. Ondasunaren % 100 arte iragartzen da. Hasierako titulartasuna bankuarena da.',
    ),
    t(
      'Comparen el coste con un préstamo ordinario, incluyendo valor residual y cancelación.',
      'Konparatu mailegu arruntarekin hondar-balioa eta kitapena barne hartuta.',
    ),
  );
  add(
    'cap',
    'Kutxabank',
    'cash',
    t('Financiación de circulante', 'Zirkulatzailearen finantzaketa'),
    t(
      'Cuenta de crédito para desfases entre cobros y pagos. El límite se negocia según el ciclo de explotación.',
      'Kobrantzen eta ordainketen arteko tarteetarako kreditu-kontua. Muga ustiapen-zikloaren arabera negoziatzen da.',
    ),
    t(
      'Indiquen límite, coste dispuesto y no dispuesto, vencimiento y criterios de renovación.',
      'Adierazi muga, erabilitako eta erabili gabeko saldoaren kostua, epemuga eta berritzeko irizpideak.',
    ),
  );
  add(
    'cash',
    'Banco Santander',
    'cash',
    'Cobro Ágil',
    t(
      'Anticipo de facturas comerciales. Requiere derechos de cobro. No se presupone disponible para una empresa sin ventas.',
      'Merkataritza-fakturen aurrerakina. Kobratzeko eskubideak behar dira. Salmentarik gabeko enpresentzat egiaztatu behar da.',
    ),
    t(
      'Especifiquen facturas admisibles, porcentaje, comisiones y quién asume los impagos.',
      'Zehaztu onartutako fakturak, ehunekoa, komisioak eta ez-ordaintzeen arriskua.',
    ),
  );
  add(
    'bank0',
    'Elkargi',
    'building plant investment green',
    t('Préstamo Inversión', 'Inbertsio-mailegua'),
    t(
      'Pabellones, maquinaria e instalaciones. Hasta 2 M€, de 3 a 15 años y carencia de hasta 2 años. Solicita el coste completo del aval.',
      'Pabiloiak, makinak eta instalazioak. 2 M€ arte, 3-15 urte eta 2 urte arteko gabealdia. Eskatu abalaren kostu osoa.',
    ),
    t(
      'Confirmen aportación al capital social, comisiones de estudio y aval, reembolso y garantías exigidas.',
      'Baieztatu kapital sozialerako ekarpena, azterketa eta abal-komisioak, itzulketa eta eskatutako bermeak.',
    ),
    'sgr',
  );
  add(
    'bank3',
    'IVF · Elkargi · SPRI',
    'startup cash',
    'Aurrera',
    t(
      'Pymes industriales, de servicios conexos o TIC, con respaldo de un BIC y tres empleos en tres años. Hasta cinco años de antigüedad, siete en supuestos especiales. De 50.000 a 250.000 €, ampliable hasta 400.000 €. Cuotas trimestrales.',
      'Industria, lotutako zerbitzu edo IKT arloko ETEak, BIC baten babesarekin eta hiru lanpostu hiru urtean. Gehienez bost urteko antzinatasuna, zazpi kasu berezietan. 50.000-250.000 €, 400.000 € arte zabalgarria. Hiruhileko kuotak.',
    ),
    t(
      'Solicitamos contraste de requisitos con el BIC, disponibilidad de fondos y condiciones de la garantía.',
      'Eskatu BICarekin baldintzak, funtsen eskuragarritasuna eta bermea egiaztatzea.',
    ),
    'public',
  );
  return list;
}
function priorities(p, b) {
  const uses = new Set();
  if (p.financeUse && p.financeUse !== 'auto') uses.add(p.financeUse);
  else {
    if (b.property > 0 || p.location) uses.add('building');
    if (+p.equipment > 0 || ['industry', 'food', 'wine', 'workshop'].includes(p.activity))
      uses.add('plant');
    if (+p.construction > 0 || !uses.size) uses.add('investment');
    if (+p.buffer > 0) uses.add('cash');
    if (p.saving) uses.add('green');
    if (p.innovation && p.profile === 'small' && +p.ageMonths <= 84) uses.add('startup');
  }
  return [...uses];
}
function matchFunds(p, b, options) {
  const goals = priorities(p, b);
  return options
    .map((x) => {
      const flags = [];
      if (x.id === 'bank3') {
        if (
          p.profile !== 'small' ||
          p.ageMonths === '' ||
          +p.ageMonths > 84 ||
          !(p.innovation || p.activity === 'industry') ||
          +p.jobs < 3 ||
          (b.principal && (+b.principal < 50000 || +b.principal > 400000))
        )
          flags.push('startup');
      }
      if (x.id === 'cx1' && !['services', 'retail', 'office'].includes(p.activity))
        flags.push('office');
      if (x.id === 'bank0' && b.principal > 2000000) flags.push('limit');
      if (x.id === 'cash' && !+p.revenue) flags.push('invoices');
      if (['ku1', 'bb2', 'cx1'].includes(x.id) && p.kind === '0') flags.push('plot');
      const matches = x.uses.filter((y) => goals.includes(y));
      return { ...x, matches, flags, priority: matches.length > 0 && flags.length === 0 };
    })
    .sort(
      (a, b) => Number(b.priority) - Number(a.priority) || b.matches.length - a.matches.length,
    );
}
function paymentRoom(p, b) {
  if (!b.bank || !b.principal || p.funds === '' || p.existingService === '') return null;
  const multiple = +p.coverTarget || 1.25;
  const cash = Math.max(0, +p.funds / multiple - +p.existingService - b.bank.annual);
  const needed = b.bank.payment * 12;
  return { cash, needed, max: needed > 0 ? (cash * b.principal) / needed : 0, multiple };
}

export { productDate, fundingOptions, priorities, matchFunds, paymentRoom };
