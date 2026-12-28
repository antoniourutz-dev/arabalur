import { taxState } from './tax.mjs';
const urlLaw = 'https://www.boe.es/buscar/act.php?id=BOE-A-2022-951';
const tariffs =
  'https://www.vitoria-gasteiz.org/docs/wb021/contenidosEstaticos/adjuntos/es/59/86/105986.pdf';
const bots = 'https://www.araba.eus/botha/Boletines/2026/145/2026_145_';
const modeName = (t, k) =>
  ({
    C: t('Licencia de actividad clasificada', 'Jarduera sailkaturako lizentzia'),
    D: t(
      'Comunicación previa de actividad clasificada',
      'Jarduera sailkatuaren aurretiazko jakinarazpena',
    ),
    AB: t('Revisión ambiental autonómica', 'Autonomia-erkidegoko ingurumen-azterketa'),
    X: t('Faltan datos para determinar la vía', 'Bidea zehazteko datuak falta dira'),
  })[k];
const has = (x) => x !== '' && x != null && Number.isFinite(+x);
const industrial = (p) => ['industry', 'food', 'wine', 'workshop'].includes(p.activity);
function regime(p) {
  if (p.environment === 'ab') return 'AB';
  if (['industry', 'food', 'wine'].includes(p.activity)) return 'C';
  if (p.activity === 'workshop') {
    if (p.paint === 'yes' || (+p.mechanical >= 25 && +p.floorArea > 300)) return 'C';
    if (p.paint !== 'no' || !(has(p.mechanical) && +p.floorArea > 0)) return 'X';
    return 'D';
  }
  if (['log', 'retail'].includes(p.activity)) {
    if (!has(p.hazard) || (p.soilType === 'ask' && +p.hazard > 500 && +p.hazard <= 1000))
      return 'X';
    return +p.hazard > (p.soilType === 'res' ? 500 : 1000) ? 'C' : 'D';
  }
  return p.activity === 'office' ? 'D' : 'X';
}
function laws(p, t) {
  const type = regime(p),
    items = [],
    add = (name, text, url = urlLaw) => items.push({ name, text, url });
  add(
    t('Antes de reservar', 'Erreserbatu aurretik'),
    t(
      'Solicita compatibilidad urbanística del uso, edificabilidad y accesos. Comprueba primero si las capacidades, el proceso o los residuos encajan en el anexo I.A o I.B y si procede evaluación ambiental.',
      'Eskatu erabileraren hirigintza-bateragarritasuna, eraikigarritasuna eta sarbideak. Egiaztatu lehenik gaitasuna, prozesua edo hondakinak I.A edo I.B eranskinetan sartzen diren eta ingurumen-ebaluazioa behar den.',
    ),
  );
  let reason = {
    workshop: t(
      'Taller con tratamientos superficiales o pintura a pistola, o con al menos 25 kW instalados sin alumbrado y más de 300 m² de producción, apunta a I.C. En los demás talleres, revisar I.D.2.',
      'Gainazaleko tratamendua edo pistola bidezko pintura badago edo, argiteria gabe, gutxienez 25 kW eta ekoizpenerako 300 m² baino gehiago badira, I.C aztertu. Gainerako lantegietan I.D.2 egiaztatu.',
    ),
    log: t(
      'Almacén o comercio de productos tóxicos, peligrosos o inflamables. Umbral I.C.7 superior a 500 kg en suelo urbano residencial y a 1.000 kg en el resto. Revisar además combustibles y otras instalaciones.',
      'Produktu toxiko, arriskutsu edo sukoien biltegia edo merkataritza. I.C.7 muga 500 kg-tik gora bizitegiko hiri-lurzoruan eta 1.000 kg-tik gora gainerakoetan. Aztertu erregaiak eta gainerako instalazioak ere.',
    ),
    office: t(
      'Oficinas en I.D.6. Verifica si hay instalaciones complementarias o usos distintos.',
      'Bulegoak I.D.6 atalean. Egiaztatu instalazio osagarriak eta bestelako erabilerak.',
    ),
  };
  reason.retail = reason.log;
  add(
    modeName(t, type),
    (reason[p.activity] ||
      (industrial(p)
        ? t(
            'Industria general, anexo I.C.4. Si se trata de un obrador selecciona Taller u obrador.',
            'Industria orokorra, I.C.4 eranskina. Lantegia edo obradorea bada, hautatu dagokion aukera.',
          )
        : t(
            'Define la operación y la capacidad con el ayuntamiento.',
            'Zehaztu eragiketa eta gaitasuna udalarekin.',
          ))) +
      ' ' +
      {
        C: t(
          'Si procede esta vía, presenta proyecto técnico. El art. 53 fija cuatro meses para resolver y notificar desde la solicitud, con silencio desestimatorio. No incluye obras. Al terminar, comunica el inicio con certificación técnica (art. 54).',
          'Bide hau badagokio, aurkeztu proiektu teknikoa. 53. artikuluak lau hilabete ematen ditu eskaeratik ebazteko eta jakinarazteko, isiltasuna ezeslea da. Obrak aparte. Amaitzean aurkeztu hasierako jakinarazpena ziurtagiri teknikoarekin (54. art.).',
        ),
        D: t(
          'Prepara proyecto o memoria ambiental y certificado técnico. Comunica cuando el local esté habilitado y cuente con los títulos previos exigibles. Arts. 56 a 58.',
          'Prestatu proiektua edo ingurumen-memoria eta ziurtagiri teknikoa. Jakinarazi lokala prestatuta dagoenean eta behar diren aurretiazko baimenak eskuratuta. 56.-58. art.',
        ),
        AB: t(
          'Estudia con el órgano ambiental vasco la autorización integrada o única. No se aplica automáticamente el plazo municipal.',
          'Aztertu baimen integratua edo bakarra EAEko ingurumen-organoarekin. Udal-epea ez da automatikoki aplikatzen.',
        ),
        X: t(
          'Completa el perfil. Una actividad genérica o un CNAE aislado no bastan para fijar el trámite.',
          'Osatu profila. Jarduera generikoa edo EJSN bakarrik ez da nahikoa izapidea zehazteko.',
        ),
      }[type],
  );
  if (p.purpose === 'expand')
    add(
      t('Ampliación de una actividad existente', 'Lehendik dagoen jarduera handitzea'),
      t(
        'Adjunta el título actual y un cuadro antes y después con superficie, capacidad, potencia, vertidos y emisiones. Pide criterio de modificación sustancial antes de ejecutar.',
        'Erantsi egungo baimena eta azalera, gaitasuna, potentzia, isurketak eta emisioak alderatzeko taula. Eskatu funtsezko aldaketari buruzko irizpidea egin aurretik.',
      ),
    );
  if (industrial(p) || p.activity === 'log')
    add(
      t('Incendios industriales · RD 164/2025', 'Industriako suteak · 164/2025 ED'),
      t(
        'Pide al técnico justificar ámbito, configuración, carga de fuego, sectorización, evacuación, medios de protección y régimen transitorio antes de cerrar el diseño.',
        'Diseinua itxi aurretik eskatu teknikariari aplikazio-eremua, konfigurazioa, su-karga, sektorizazioa, ebakuazioa, babesak eta araubide iragankorra justifikatzeko.',
      ),
      'https://www.boe.es/buscar/act.php?id=BOE-A-2025-7190',
    );
  if (p.food || ['food', 'wine'].includes(p.activity))
    add(
      'REACAV · RGSEAA',
      t(
        'Describe alimentos, origen animal, procesos, cámaras y canal de venta. Determina con Salud si hace falta autorización sanitaria previa o comunicación e inscripción. Prepara autocontrol y trazabilidad.',
        'Deskribatu elikagaiak, animalia-jatorria, prozesuak, ganberak eta salmenta-kanala. Zehaztu Osasunarekin aurretiko baimena edo jakinarazpena eta inskripzioa behar diren. Prestatu autokontrola eta trazabilitatea.',
      ),
      'https://www.euskadi.eus/registro/registro-de-establecimientos-alimentarios/web01-tramite/es/',
    );
  if (p.discharge || p.pollution || p.chemicals || +p.hazard > 0)
    add(
      t('Condiciones del proceso', 'Prozesuaren baldintzak'),
      t(
        'Documenta caudales, destino de los vertidos, focos, ruido y residuos. Con sustancias peligrosas, aporta fichas de seguridad e inventario máximo. Verifica permisos sectoriales y almacenamiento.',
        'Zehaztu emariak, isurketen helmuga, fokuak, zarata eta hondakinak. Substantzia arriskutsuekin erantsi segurtasun-fitxak eta gehieneko inbentarioa. Egiaztatu baimen sektorialak eta biltegiratzea.',
      ),
    );
  return items;
}
function fees(p, code = p.location) {
  const type = regime(p),
    local = code === p.location && (code ? p.siteTown : p.town) === '01059',
    area = Number(p.premises),
    base = Number(p.pem);
  let activity = null,
    icio = null,
    permit = null,
    first = null;
  const tx = taxState(p),
    next = tx.year === 2027;
  if (code === p.location && p.works && base > 0 && tx.icio != null)
    icio = (base * tx.icio) / 100;
  if (local) {
    if (area > 0 && p.soilType === 'industrial' && p.activity !== 'retail') {
      const factor = 1 + Math.min(10, Math.max(0, Math.ceil((area - 1000) / 1000))) / 10;
      if (type === 'C')
        activity = next
          ? area <= 100
            ? 1459.63
            : area <= 500
              ? 2919.13
              : 3666.53 * factor
          : area <= 100
            ? 1417.12
            : area <= 500
              ? 2834.1
              : 3559.74 * factor;
      if (type === 'D')
        activity = next
          ? area <= 75
            ? 395.15
            : area <= 100
              ? 1040.09
              : area <= 500
                ? 1248.11
                : 1456.15 * factor
          : area <= 75
            ? 383.64
            : area <= 100
              ? 1009.79
              : area <= 500
                ? 1211.75
                : 1413.74 * factor;
    }
    if (p.works && base > 0) {
      if (['major', 'minor'].includes(p.workKind))
        permit = Math.max(
          next ? 19.23 : 18.67,
          base * (p.workKind === 'major' ? (next ? 0.0024 : 0.0023) : 0.0011),
        );
      if (p.firstUse && +p.finalWorks > 0)
        first = Math.max(next ? 19.23 : 18.67, +p.finalWorks * 0.00017);
    }
  }
  const cents = (n) => (n === null ? null : Math.round((n + Number.EPSILON) * 100) / 100);
  const values = [icio, permit, first, activity].map(cents);
  return {
    type,
    local,
    values,
    total: cents(values.reduce((a, b) => a + (b || 0), 0)),
    known: values.filter((x) => x != null).length,
  };
}
function shiftMonth(date, delta) {
  if (!date || !Number.isInteger(delta)) return '';
  const v = new Date(date + 'T12:00:00Z');
  if (!Number.isFinite(+v)) return '';
  const d = v.getUTCDate();
  v.setUTCDate(1);
  v.setUTCMonth(v.getUTCMonth() + delta);
  const last = new Date(Date.UTC(v.getUTCFullYear(), v.getUTCMonth() + 1, 0)).getUTCDate();
  v.setUTCDate(Math.min(last, d));
  return v.toISOString().slice(0, 10);
}
function milestones(p, t) {
  const complete = ['tech', 'permit', 'build', 'supply', 'launch'].every(
    (k) => has(p[k]) && Number.isInteger(+p[k]) && +p[k] >= 0,
  );
  if (!complete || !p.target) return [];
  const commissioning = +p.launch + (+p.delay || 0),
    facility = +p.build + +p.permit,
    long = Math.max(+p.supply, facility);
  return [
    [t('Empezar proyecto técnico', 'Hasi proiektu teknikoa'), commissioning + long + +p.tech],
    [
      t(
        'Solicitar suministros y permisos previos',
        'Hornidurak eta aurretiko baimenak eskatu',
      ),
      commissioning + long,
    ],
    [t('Iniciar obras con permisos', 'Hasi obrak baimenekin'), commissioning + +p.build],
    [
      t('Comprobar instalaciones y certificados', 'Egiaztatu instalazioak eta ziurtagiriak'),
      commissioning,
    ],
    [t('Apertura objetivo', 'Irekiera-helburua'), 0],
  ]
    .filter((_, i) => i !== 2 || p.works || +p.build)
    .map(([label, n]) => [label, shiftMonth(p.target, -n)]);
}

const sourceLinks = {
  6: 'https://www.euskadi.eus/ayuda_subvencion/2027/investigacion_ssl_-2027/web01-ejeduki/es/',
  105: 'https://www.euskadi.eus/ayuda_subvencion/2026/eguzki-hotz-programa-de-ayudas-a-la-generacion-electrica-para-autoconsumo-y-la-electrificacion-de-los-consumos-termicos-mediante-energias-renovables/web01-a2energi/es/',
  154: 'https://www.lanbide.euskadi.eus/ayuda_subvencion/2026/concm-2026/weblan01-content/es/',
  194: 'https://www.lanbide.euskadi.eus/ayuda_subvencion/2026/cuots-2026/weblan01-content/es/',
  202: 'https://www.lanbide.euskadi.eus/ayuda_subvencion/2026/discp-2026/weblan01-content/es/',
  214: 'https://www.euskadi.eus/ayuda_subvencion/2026/eve-programa-de-ayudas-a-actuaciones-en-eficiencia-energetica-en-la-industria/web01-a2energi/es/',
  235: 'https://www.emakunde.euskadi.eus/ayuda_subvencion/2026/enp-2027/webema01-contentemakunde/es/',
  321: 'https://www.lanbide.euskadi.eus/ayuda_subvencion/2026/hezibi-empresa/weblan01-content/es/',
  359: 'https://www.euskadi.eus/ayuda_subvencion/2026/isv-inversion-2027/web01-a2nekaza/es/',
  361: 'https://www.euskadi.eus/ayuda_subvencion/2026/isv-promocion/web01-a2elikin/es/',
  429: 'https://www.lanbide.euskadi.eus/ayuda_subvencion/2026/morrokotudak-c/weblan01-content/es/',
};

function scenario(p, kind) {
  if (kind === 359) {
    const rate = { sme: 0.4, medium: 0.2, other: 0.1 }[p.isvBand];
    return typeof rate === 'number' && +p.isvEligible > 0
      ? Math.round(rate * p.isvEligible * 100) / 100
      : null;
  }
  if (kind === 214 && +p.eveTep > 0) return Math.round(p.eveTep * 4500 * 100) / 100;
  if (kind !== 'innova' && kind !== 'create') return null;

  if (
    !has(p.ruleScore) ||
    !has(p.ruleBase) ||
    +p.ruleBase <= 0 ||
    +p.ruleScore > 100 ||
    +p.ruleScore < 0
  )
    return null;
  const points = +p.ruleScore,
    base = +p.ruleBase;
  let rate, ceiling;
  if (points < 50) return 0;
  if (kind === 'innova') {
    rate = points >= 80 ? 0.4 : 0.3;
    ceiling = points >= 80 ? 45000 : points < 55 ? 12000 : 35000;
    if (!has(p.staff) || +p.staff < 2) ceiling = Math.min(ceiling, 15000);
  } else if (kind === 'create') {
    rate = points >= 80 ? 0.8 : points >= 70 ? 0.7 : 0.6;
    ceiling =
      points >= 80
        ? 80000
        : points >= 70
          ? 40000
          : points >= 65
            ? 30000
            : points >= 60
              ? 20000
              : points >= 51
                ? 10000
                : 6000;
  } else return null;
  const amount = Math.min(rate * base, ceiling);
  return amount >= 1500 ? Math.round(amount * 100) / 100 : 0;
}
function programs(p, t, today) {
  const l = [],
    add = (id, name, from, to, yes, excluded, why, docs, url) =>
      l.push({
        id,
        name,
        from,
        to,
        why,
        docs,
        url: url || sourceLinks[id],
        excluded: !!excluded,
        relevant: !!yes,
        period:
          to && to < today
            ? 'closed'
            : from && today < from
              ? 'soon'
              : from && to
                ? 'window'
                : 'review',
        amount: !excluded ? scenario(p, id) : null,
      });
  const isNew = p.purpose !== 'expand',
    industry = industrial(p),
    hire = +p.jobs > 0 || p.hiring,
    rd = p.innovation,
    energy = p.saving,
    wine = p.activity === 'wine' || /^11\.?02/.test(p.cnae);
  const previous =
    p.prior === 'no' || (has(p.fteTarget) && (+p.fteTarget < 1 || +p.fteTarget > 10));
  const tooYoung = has(p.ageMonths) && +p.ageMonths < 12;
  const dfa = bots + '03539_C.pdf';
  add(
    'create',
    t('Emprender en Álava · Creación 2027', 'Araban Ekiten · Sorrera 2027'),
    '2027-01-01',
    '2027-03-01',
    isNew,
    p.onlySales,
    p.onlySales
      ? t(
          'La delegación se dedica exclusivamente a venta o distribución. Art. 5.2.',
          'Ordezkaritzak salmenta edo banaketa baino ez du egiten. 5.2 art.',
        )
      : t(
          'Para nuevas unidades o implantaciones desde fuera con personal adscrito. Las empresas locales en lanzamiento tienen condiciones de antigüedad y diferenciación. Sin suelo, edificios, obras ni vehículos. Del 60 al 80 % según puntuación, con topes del art. 7.',
          'Unitate berriak edo kanpotik etorritako langiledun ezarpenak. Abiarazten ari diren tokiko enpresek antzinatasun eta bereizgarritasun baldintzak dituzte. Lurra, eraikinak, obrak eta ibilgailuak kanpo. % 60tik 80ra, 7. art.',
        ),
    t(
      'Memoria, gastos desglosados, previsión de resultados de dos años y ofertas para gastos superiores a 10.000 €. Revisa el art. 9 para tu forma jurídica.',
      'Memoria, gastuen banakapena, bi urteko emaitzen aurreikuspena eta 10.000 € baino gehiagoko gastuetarako eskaintzak. Egiaztatu 9. art.',
    ),
    dfa,
  );
  add(
    'grow',
    t('Emprender en Álava · Consolidación 2027', 'Araban Ekiten · Sendotzea 2027'),
    '2027-01-01',
    '2027-03-01',
    !isNew || p.prior === 'yes',
    previous || p.onlySales,
    t(
      'Exige haber obtenido la línea de creación en alguno de los cuatro ejercicios anteriores y entre 1 y 10 empleos equivalentes en Álava al concederse. Hasta el 50 %, tope general de 20.000 € según baremo. Excluye delegaciones solo comerciales.',
      'Aurreko lau ekitaldietan sorrera-lerroa jaso izana eta Araban 1-10 lanaldi osoko enplegu baliokide izatea eskatzen du. % 50era arte, gehienez 20.000 € baremoaren arabera. Merkataritza hutseko ordezkaritzak kanpo.',
    ),
    t(
      'Resolución anterior, plantilla equivalente, memoria y ofertas. Ventana de gasto del 1 de enero al 15 de diciembre de 2027.',
      'Aurreko ebazpena, plantilla baliokidea, memoria eta eskaintzak. Gastuak 2027/01/01etik 12/15era.',
    ),
    dfa,
  );
  add(
    'innova',
    'Álava Innova – Descarboniza 2027',
    '2027-01-01',
    '2027-03-19',
    rd || energy || industry,
    tooYoung,
    (tooYoung
      ? t(
          'Con la antigüedad indicada faltaría un año completo al solicitar. ',
          'Adierazitako antzinatasunarekin ez da urtebete betetzen. ',
        )
      : '') +
      (p.profile === 'self'
        ? t(
            'Autónomos con domicilio fiscal en Álava y un año de alta en el IAE correspondiente. ',
            'Autonomoek zerga-egoitza Araban eta urtebete behar dute dagokion JEZen. ',
          )
        : t(
            'Empresa con domicilio social y fiscal o centro en Álava y un año de antigüedad. ',
            'Egoitza soziala eta fiskala edo lantokia Araban dituen eta urtebete daraman enpresa. ',
          )) +
      t(
        'Innovación o transición ecológica. Los servicios externos pueden alcanzar el 30 o 40 %. Obras e instalaciones auxiliares excluidas.',
        'Berrikuntza edo trantsizio ekologikoa. Kanpoko zerbitzuetarako % 30 edo 40. Obrak eta instalazio osagarriak kanpo.',
      ),
    t(
      'Memoria técnica, resultados medibles, presupuestos y otras ayudas. Para cada gasto externo de 15.000 € o más reúne tres ofertas y motiva la selección.',
      'Memoria teknikoa, emaitza neurgarriak, aurrekontuak eta bestelako laguntzak. 15.000 €-tik gorako edo kopuru horretako kanpoko gastu bakoitzerako hiru eskaintza eta hautuaren azalpena.',
    ),
    bots + '03537_C.pdf',
  );

  add(
    6,
    t(
      'OSALAN · Investigación en seguridad y salud laboral 2027',
      'OSALAN · Laneko segurtasun eta osasuneko ikerketa 2027',
    ),
    '2026-12-17',
    '2027-01-18',
    rd,
    p.profile === 'self',
    t(
      'Para personas jurídicas con un proyecto de investigación en prevención de riesgos laborales. Una compra ordinaria de equipos no demuestra un proyecto investigador.',
      'Laneko arriskuen prebentzioan ikerketa-proiektua duten pertsona juridikoentzat. Ekipamenduak erostea ez da berez ikerketa.',
    ),
    t(
      'Constitución, equipo investigador, hipótesis, plan de trabajo, presupuesto e informes de seguimiento y final. Acredita las obligaciones tributarias y sociales.',
      'Eraketa, ikerketa-taldea, hipotesia, lan-plana, aurrekontua eta jarraipeneko eta amaierako txostenak. Egiaztatu zerga eta gizarte betebeharrak.',
    ),
  );
  add(
    105,
    t(
      'EVE · EGUZKI HOTZ · Autoconsumo y calor renovable',
      'EEE · EGUZKI HOTZ · Autokontsumoa eta bero berriztagarria',
    ),
    '2026-11-05',
    '2028-09-29',
    energy,
    false,
    t(
      'Generación para autoconsumo o electrificación mediante bombas de calor. Verifica tecnología, titular y sector. La división 47 del CNAE 2025 tiene condiciones específicas para pequeñas empresas de comercio minorista. Comprueba el crédito disponible.',
      'Autokontsumorako sorkuntza edo bero-ponpen bidezko elektrifikazioa. Egiaztatu teknologia, titularra eta sektorea. 2025eko EJSNko 47. dibisioak baldintza bereziak ditu txikizkako enpresa txikientzat. Egiaztatu funtsak.',
    ),
    t(
      'Consumos y suministro, potencia en kW, esquema, emplazamiento, presupuesto desglosado y ficha del equipo.',
      'Kontsumoak eta hornidura, potentzia kW-tan, eskema, kokapena, aurrekontu xehatua eta ekipamenduaren fitxa.',
    ),
  );
  add(
    154,
    t(
      'Lanbide · Sustituciones por conciliación',
      'Lanbide · Kontziliazioagatiko ordezkapenak',
    ),
    '',
    '',
    hire,
    false,
    t(
      'Sustituciones por excedencia o reducción de jornada para cuidados. El plazo individual es de tres meses desde el fin del contrato o del periodo semestral o restante solicitado.',
      'Zaintzagatiko eszedentzia edo lanaldi murrizketarako ordezkapenak. Hiru hilabeteko epea kontratua, sei hileko aldia edo eskatutako gainerako aldia bukatzen denetik.',
    ),
    t(
      'Contrato de sustitución, justificante de excedencia o reducción y cálculo del periodo solicitado.',
      'Ordezkapen-kontratua, eszedentziaren edo murrizketaren egiaztagiria eta eskatutako aldiaren kalkulua.',
    ),
  );
  add(
    361,
    t(
      'ISV · Promoción de vino en terceros países',
      'ISV · Ardoaren sustapena hirugarren herrialdeetan',
    ),
    '2026-09-10',
    '2026-12-31',
    wine,
    false,
    t(
      'Promoción extracomunitaria del 1 de marzo al 31 de diciembre de 2027. Hasta el 50 % del gasto admisible. Comprueba los productos, el mercado y los avisos previos a cada acción.',
      'EBtik kanpoko sustapena 2027ko martxoaren 1etik abenduaren 31ra. Gastu hautagarriaren % 50era arte. Egiaztatu produktuak, merkatua eta aldez aurreko jakinarazpenak.',
    ),
    t(
      'País, público objetivo, plan por acciones, presupuestos, calendario e indicadores de alcance.',
      'Herrialdea, hartzaileak, ekintza-plana, aurrekontuak, egutegia eta irismen-adierazleak.',
    ),
  );
  add(
    429,
    t('Lanbide · Morrokotudak · Contratación', 'Lanbide · Morrokotudak · Kontratazioa'),
    '2026-06-05',
    '2027-09-30',
    hire,
    false,
    t(
      'Empresas que contratan alumnado del programa en ámbitos masculinizados o feminizados de Euskadi. Comprueba el salario mínimo por titulación, el plazo del contrato y el crédito restante.',
      'Euskadiko eremu maskulinizatu edo feminizatuetan programako ikasleak kontratatzen dituzten enpresentzat. Egiaztatu titulazioaren araberako gutxieneko soldata, kontratuaren epea eta funtsak.',
    ),
    t(
      'Vinculación a la formación, contrato, puesto, titulación y retribución bruta anual equivalente a jornada completa.',
      'Prestakuntzarekiko lotura, kontratua, lanpostua, titulazioa eta lanaldi osoko urteko ordainsari gordina.',
    ),
  );

  add(
    214,
    t('EVE · Eficiencia energética industrial', 'EEE · Industria-eraginkortasun energetikoa'),
    '2026-05-19',
    '2027-06-30',
    industry || energy,
    p.profile === 'self' || (+p.eveTep > 0 && +p.eveSupport > p.eveTep * 4500),
    t(
      'Personas jurídicas industriales en Euskadi. Verifica CNAE 2025 y fondos antes del pedido. En actuaciones 1 a 5, superar 4.500 € de ayuda por tep anual ahorrada excluye la actuación. El límite calculado no es una subvención prevista.',
      'Euskadiko industriako pertsona juridikoak. Egiaztatu 2025eko EJSN eta funtsak eskaera egin aurretik. 1-5 jarduketetan urtean aurreztutako tep bakoitzeko 4.500 € gaindituz gero, jarduketa kanpoan geratzen da. Muga ez da aurreikusitako dirulaguntza.',
    ),
    t(
      'Facturas energéticas, balance antes y después, ahorro calculado, memoria y ofertas.',
      'Energia-fakturak, aurreko eta ondorengo balantzea, aurrezpen-kalkulua, memoria eta eskaintzak.',
    ),
    'https://www.eve.eus/programa-de-ayudas/programa-de-ayudas-a-actuaciones-en-eficiencia-energetica-en-la-industria/',
  );
  add(
    359,
    t('ISV · Inversión vitivinícola 2027', 'ISV · Ardogintzako inbertsioa 2027'),
    '2026-12-17',
    '2027-01-31',
    wine,
    false,
    t(
      'Tipo base del 40, 20 o 10 % según dimensión y grupo. Transformación, infraestructuras o comercialización de vino. Verifica operador, producto, moderación de costes y situación de las inversiones.',
      'Oinarrizko tasa % 40, % 20 edo % 10, tamaina eta taldearen arabera. Ardoa eraldatzea, azpiegiturak edo merkaturatzea. Egiaztatu operadorea, produktua, kostuak eta inbertsioen egoera.',
    ),
    t(
      'Proyecto, registros vitivinícolas, viabilidad financiera, permisos, planos y ofertas comparables.',
      'Proiektua, ardogintzako erregistroak, finantza-bideragarritasuna, baimenak, planoak eta eskaintza konparagarriak.',
    ),
  );
  add(
    235,
    'Emakunde · 2027',
    '2026-11-27',
    '2027-01-13',
    hire || +p.staff > 0,
    false,
    t(
      'Diagnóstico, plan, formación o implantación de medidas de igualdad mediante consultoría homologada. Comprueba el régimen de minimis.',
      'Berdintasun-diagnostikoa, plana, prestakuntza edo neurriak aholkularitza homologatuarekin. Egiaztatu minimis araubidea.',
    ),
    t(
      'Plantilla, alcance del servicio, oferta homologada y declaración de ayudas.',
      'Plantilla, zerbitzuaren irismena, eskaintza homologatua eta laguntzen aitorpena.',
    ),
  );
  add(
    321,
    'Lanbide · HEZIBI 2026',
    '2026-01-01',
    '2026-12-31',
    hire,
    false,
    t(
      'Formación en alternancia para jóvenes. Comprueba el contrato, el centro formativo y el plazo individual.',
      'Gazteentzako txandakako prestakuntza. Egiaztatu kontratua, ikastetxea eta norberaren epea.',
    ),
    t(
      'Contrato, programa formativo, tutoría y acreditación del centro.',
      'Kontratua, prestakuntza-programa, tutoretza eta ikastetxearen egiaztagiria.',
    ),
  );
  add(
    194,
    t(
      'Lanbide · Cuotas tras el pago único',
      'Lanbide · Ordainketa bakarraren ondorengo kuotak',
    ),
    '',
    '',
    p.profile === 'self',
    false,
    t(
      'Solo para personas perceptoras de la prestación capitalizada. Comprueba el calendario de solicitud de tus cuotas con Lanbide.',
      'Prestazioa kapitalizatu dutenentzat. Egiaztatu kuotak eskatzeko egutegia Lanbiderekin.',
    ),
    t(
      'Resolución del pago único, alta y justificantes de cotización.',
      'Ordainketa bakarraren ebazpena, alta eta kotizazio-frogagiriak.',
    ),
  );
  add(
    202,
    t('Lanbide · Empleo y discapacidad', 'Lanbide · Enplegua eta desgaitasuna'),
    '',
    '',
    hire,
    false,
    t(
      'Empleo en mercado ordinario. La modalidad del contrato y el perfil condicionan la ayuda. Verifica el plazo ligado a la contratación.',
      'Enplegu arrunta. Kontratuak eta profilak baldintzatzen dute laguntza. Begiratu kontratazioari lotutako epea.',
    ),
    t(
      'Prepara contrato, jornada, fecha de alta y documentación exigida por Lanbide por canal seguro.',
      'Prestatu kontratua, lanaldia, alta-data eta Lanbidek eskatutako dokumentazioa bide segurutik.',
    ),
  );
  add(
    'ports',
    'Puertos 4.0 · BDNS 951267',
    '',
    '',
    p.activity === 'log' && rd,
    false,
    t(
      'Innovación portuaria en fase precomercial. La logística general por sí sola no acredita encaje. Verifica la publicación y el cómputo de plazo.',
      'Portuko berrikuntza merkaturatu aurretik. Logistika hutsa ez da nahikoa. Egiaztatu argitalpena eta epea.',
    ),
    t(
      'Reto portuario, demostrador, socio de pruebas, costes e hitos técnicos.',
      'Portuko erronka, erakuslea, proba-bazkidea, kostuak eta mugarri teknikoak.',
    ),
    'https://www.infosubvenciones.es/bdnstrans/GE/es/convocatoria/951267',
  );
  add(
    'iee',
    t('Electricidad industrial · BDNS 950673', 'Industria-argindarra · BDNS 950673'),
    '',
    '',
    industry && +p.usage > 0,
    false,
    t(
      'Beneficio fiscal del ejercicio 2026. Revisa si la compra o el consumo eléctrico supone al menos el 5 % del valor de producción y las demás condiciones del art. 98.1.f.',
      '2026ko onura fiskala. Egiaztatu gastu elektrikoa produkzio-balioaren % 5era iristen den eta 98.1.f artikuluko gainerako baldintzak.',
    ),
    t(
      'Facturas y cálculo contable del valor de producción. Confirma los requisitos con Hacienda antes de presupuestar el ahorro.',
      'Fakturak eta produkzio-balioaren kontabilitate-kalkulua. Egiaztatu Ogasunarekin aurrezpena kalkulatu aurretik.',
    ),
    'https://www.boe.es/buscar/act.php?id=BOE-A-1992-28741#a98',
  );
  return l.sort(
    (a, b) =>
      Number(a.excluded) - Number(b.excluded) ||
      Number(a.period === 'closed') - Number(b.period === 'closed') ||
      Number(b.relevant) - Number(a.relevant) ||
      (a.to || 'z').localeCompare(b.to || 'z'),
  );
}

export {
  modeName,
  regime,
  fees,
  laws,
  shiftMonth,
  milestones,
  programs,
  scenario,
  tariffs,
  urlLaw,
  has,
};
