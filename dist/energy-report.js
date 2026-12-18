'use strict';
async function energyReport(bundle) {
  try {
    if (!pdfLib)
      pdfLib = new Promise((res, rej) => {
        const tag = document.createElement('script');
        tag.src = 'vendor/jspdf.umd.min.js';
        tag.onload = res;
        tag.onerror = rej;
        document.head.append(tag);
      });
    await pdfLib;
    const doc = buildEnergyPDF(window.jspdf.jsPDF, bundle);
    doc.save('ArabaLur-' + bundle.p.mw + 'MW.pdf');
  } catch (e) {
    pdfLib = null;
    throw e;
  }
}
function buildEnergyPDF(
  PDF,
  { p, rows, caption, load, foot, textStatus, desc },
) {
  const doc = new PDF({ unit: 'mm', format: 'a4', compress: true });
  doc.setProperties({ title: 'ArabaLur · ' + p.mw + ' MW' });
  const green = '#105443',
    ink = '#143a32',
    muted = '#485f58',
    tint = '#eaf4ee',
    amber = '#925111';
  const clean = (s) =>
    String(s ?? '')
      .replace(/[–—]/g, '-')
      .replace(/≥/g, '>=')
      .replace(/[^\u0020-\u00ff€]/g, ' ');
  const txt = (
    s,
    x,
    y,
    sz = 10,
    bold = false,
    col = ink,
    w = 178,
    max = 2,
    align = 'left',
  ) => {
    doc
      .setFont('helvetica', bold ? 'bold' : 'normal')
      .setFontSize(sz)
      .setTextColor(col);
    const lines = doc.splitTextToSize(clean(s), w);
    if (lines.length > max) {
      lines.length = max;
      lines[max - 1] = lines[max - 1].slice(0, -3) + '...';
    }
    doc.text(lines, x, y, { align, lineHeightFactor: 1.2 });
  };
  const box = (x, y, w, h, fill = tint) =>
    doc.setFillColor(fill).roundedRect(x, y, w, h, 2, 2, 'F');
  const number = (v, u = '') => (Number.isFinite(v) ? fmt(v) + ' ' + u : '—');
  const euro = (v) => (Number.isFinite(v) ? cash(v) : t('Pendiente', 'Zain'));
  const head = (i, name) => {
    if (i) doc.addPage();
    doc.setFillColor(green).rect(0, 0, 210, 29, 'F');
    txt('ArabaLur', 15, 18, 18, true, '#ffffff');
    txt(
      t('VIABILIDAD ENERGÉTICA', 'ENERGIA-BIDERAGARRITASUNA'),
      195,
      17,
      10,
      true,
      '#dcffe9',
      120,
      1,
      'right',
    );
    txt(name, 15, 42, 16, true, ink, 180, 1);
    txt(
      number(p.mw, 'MW') +
        '   /   ' +
        caption +
        '   /   ' +
        number(load.total, 'MWh') +
        '   /   ' +
        number(p.years, t('años', 'urte')),
      15,
      51,
      10,
      true,
      green,
    );
    doc.setDrawColor('#dce5de').line(15, 278, 195, 278);
    txt(
      'ArabaLur   /   ' +
        new Date().toLocaleDateString(eu ? 'eu-ES' : 'es-ES') +
        '   /   ' +
        t('Evaluación preliminar', 'Aurretiko azterketa'),
      15,
      286,
      9,
      false,
      muted,
    );
    txt(
      i + 1 + ' / ' + (rows.length + 1),
      195,
      286,
      9,
      true,
      green,
      28,
      1,
      'right',
    );
  };
  function table(data, x, y, w) {
    for (const [j, [label, value]] of data.entries()) {
      if (!(j % 2)) box(x, y - 5, w, 8, '#f3f7f5');
      txt(label, x + 2, y, 8.4, false, muted, w * 0.57, 1);
      txt(value, x + w - 2, y, 8.6, true, ink, w * 0.42, 1, 'right');
      y += 8;
    }
  }
  head(0, t('Comparación de parcelas', 'Lursailen alderaketa'));
  box(15, 59, 180, 20, '#fff5df');
  txt(
    t(
      'CNMC indica el máximo de demanda de la estación más cercana. Puede diferir de la referencia de costes. La proximidad no acredita suministro.',
      'CNMCk hurbileneko estazioaren gehieneko eskari-marjina erakusten du. Kostuen erreferentzia desberdina izan daiteke. Gertutasunak ez du hornidura bermatzen.',
    ),
    19,
    67,
    9.5,
    true,
    amber,
    170,
    2,
  );
  const labels = [
    t('Parcela', 'Lursaila'),
    t('Referencia cartográfica', 'Mapako erreferentzia'),
    t('Cobertura FV', 'FV estaldura'),
    t('Coste parcial', 'Kostu partziala'),
  ];
  labels.forEach((s, i) =>
    txt(
      s,
      [16, 79, 127, 195][i],
      90,
      9,
      true,
      green,
      55,
      1,
      i === 3 ? 'right' : 'left',
    ),
  );
  rows.forEach((x, i) => {
    const y = 100 + i * 18;
    if (!(i % 2)) box(15, y - 6, 180, 16, '#f3f7f5');
    txt(x.a.title + ' · ' + x.a.ref, 17, y, 9.3, true, ink, 58, 1);
    txt(
      x.excluded || x.missing
        ? t('Revisar exclusión', 'Aztertu bazterketa')
        : textStatus(x.status),
      17,
      y + 6,
      8.2,
      false,
      muted,
      58,
      1,
    );
    txt(
      (x.station?.name || '—') + (x.station?.star ? ' 0*' : ''),
      79,
      y,
      9,
      true,
      ink,
      45,
      1,
    );
    txt(
      number(x.station ? Math.round(x.station.distance) : null, 'm'),
      79,
      y + 6,
      8.3,
      false,
      muted,
    );
    txt(number(x.bal?.share, '%'), 127, y, 9, true);
    txt(number(x.bal?.self, 'MWh'), 127, y + 6, 8, false, muted, 29, 1);
    txt(
      x.cost == null ? '—' : euro(x.cost),
      193,
      y,
      9.2,
      true,
      green,
      39,
      1,
      'right',
    );
  });
  txt(
    t('Hipótesis del escenario', 'Agertokiaren hipotesiak'),
    15,
    178,
    12,
    true,
    green,
  );
  table(
    [
      [t('Obra de línea', 'Linearen obra'), number(p.lineRate, '€/km')],
      [t('Factor de recorrido', 'Ibilbide-faktorea'), number(p.detour, '×')],
      [t('Compra de energía', 'Energia-erosketa'), number(p.price, '€/MWh')],
      [t('Coste FV', 'FV kostua'), number(p.pvRate, '€/kWp')],
    ],
    15,
    190,
    88,
  );
  table(
    [
      [t('Cubierta útil', 'Estalki erabilgarria'), number(p.cover, '%')],
      [t('Paneles', 'Panelak'), number(p.density, 'Wp/m²')],
      [
        t('Mantenimiento anual', 'Urteko mantentzea'),
        number(p.maintenance, '€/kWp'),
      ],
      [
        t('Cubierta', 'Estalkia'),
        p.roof === 'design'
          ? t('Proyecto', 'Proiektua')
          : t('Ampliación', 'Handitzea'),
      ],
    ],
    107,
    190,
    88,
  );
  txt(foot, 15, 228, 9, true, amber, 180, 2);
  txt(
    t(
      'Coste parcial = inversión comparable más compra y mantenimiento durante el horizonte elegido. Hipótesis constantes, sin término fijo, financiación, impuestos ni ingresos por excedentes. La inversión excluye el inmueble. Consulta al gestor y sustituye los importes de ejemplo por presupuestos.',
      'Kostu partziala = inbertsio alderagarria gehi erosketa eta mantentzea aukeratutako epean. Hipotesi konstanteak. Termino finkoa, finantzaketa, zergak, soberakinen diru-sarrerak eta higiezina kanpo. Galdetu kudeatzaileari eta eskatu aurrekontuak.',
    ),
    15,
    241,
    9,
    false,
    muted,
    178,
    4,
  );
  txt(
    'BTA5 · 2025  /  PVGIS — © Unión Europea, JRC  /  AAD · GeoAraba',
    15,
    267,
    9,
    true,
    green,
  );
  doc.link(15, 262, 34, 7, { url: deskData.demand.url });
  rows.forEach((x, i) => {
    head(i + 1, x.a.title + ' · ' + x.a.ref);
    txt(
      town(x.a.city) + '   /   ' + area(x.a.area) + '   /   ' + x.a.code,
      15,
      59,
      9,
      false,
      muted,
    );
    box(15, 65, 180, 22, '#fff5df');
    txt(
      textStatus(x.status) + ' · ' + desc(x),
      19,
      73,
      9.6,
      true,
      amber,
      170,
      3,
    );
    txt(
      t('Conexión y costes', 'Konexioa eta kostuak'),
      15,
      98,
      11,
      true,
      green,
    );
    txt(t('Balance anual', 'Urteko balantzea'), 107, 98, 11, true, green);
    table(
      [
        ['Mapa', x.station?.name || '—'],
        [
          t('Distancia en planta', 'Planoko distantzia'),
          number(x.station?.distance, 'm'),
        ],
        [
          t('Firme máx. publicada', 'Argitaratutako max.'),
          Number.isFinite(x.station?.firm)
            ? number(x.station.firm, 'MW')
            : t('Sin dato', 'Daturik gabe'),
        ],
        [
          t('Respuesta registrada', 'Erantzuna'),
          number(x.record ? x.record.qty / 1000 : null, 'MW'),
        ],
        [t('Longitud de estudio', 'Ikerketa-luzera'), number(x.length, 'km')],
        [t('Obra de línea', 'Linearen obra'), euro(x.line)],
        [t('Equipos y posición', 'Ekipoak eta posizioa'), euro(x.plant)],
        [t('Refuerzo', 'Indartzea'), euro(x.reinforce)],
        [t('Inversión FV', 'FV inbertsioa'), euro(x.pv)],
        [t('Inversión comparable', 'Inbertsio alderagarria'), euro(x.capex)],
        [t('Coste parcial', 'Kostu partziala'), euro(x.cost)],
        [
          t('Con equipos y refuerzo', 'Ekipoak eta indartzea'),
          euro(x.fullCost),
        ],
      ],
      15,
      109,
      88,
    );
    table(
      [
        [
          t('Cubierta de cálculo', 'Kalkulurako estalkia'),
          number(x.area, 'm²'),
        ],
        [t('Campo FV', 'FV eremua'), number(x.kWp, 'kWp')],
        [
          t('Rendimiento zonal', 'Eremuko etekina'),
          number(x.sun?.annual, 'kWh/kWp'),
        ],
        [t('Producción', 'Ekoizpena'), number(x.bal?.prod, 'MWh')],
        [t('Uso directo', 'Erabilera zuzena'), number(x.bal?.self, 'MWh')],
        [t('Excedentes', 'Soberakinak'), number(x.bal?.exports, 'MWh')],
        [t('Demanda cubierta', 'Eskari estalia'), number(x.bal?.share, '%')],
        [t('Energía de red', 'Sareko energia'), number(x.bal?.imports, 'MWh')],
        [t('Compra anual', 'Urteko erosketa'), euro(x.purchased)],
        [t('Ahorro neto FV', 'FV aurrezki garbia'), euro(x.saving)],
        [
          t('Retorno simple FV', 'Itzulera sinplea'),
          number(x.roi, t('años', 'urte')),
        ],
        [t('Potencia solicitada', 'Eskatutako potentzia'), number(p.mw, 'MW')],
      ],
      107,
      109,
      88,
    );
    txt(foot, 15, 210, 9, true, amber, 180, 2);
    txt(
      t(
        'Producción solar estimada por polígono, sin sombras de edificios. Perfiles de 2023 ajustados a los promedios mensuales 2005–2023. Orientación sur, 15°, pérdidas del 14 %. El consumo directo se calcula hora a hora sin batería. No reduce los MW solicitados.',
        'Eguzki-ekoizpena industrialdeka, eraikinen itzalik gabe. 2023ko profilak 2005–2023ko hileko batezbestekoetara doituta. Hegoaldera 15°, % 14ko galerak. Erabilera zuzena orduz ordu kalkulatzen da, bateriarik gabe. Eskatutako MW-ak ez dira murrizten.',
      ),
      15,
      225,
      9,
      false,
      muted,
      178,
      4,
    );
    if (typeof demandContext !== 'undefined') {
      txt(
        'CNMC · ' + demandContext.line(x.a),
        15,
        242,
        8.6,
        true,
        green,
        180,
        1,
      );
    }
    if (x.record)
      txt(
        t('Dato propio', 'Zure datua') +
          ' · ' +
          x.record.date +
          ' · ' +
          x.record.source,
        15,
        249,
        9,
        true,
        muted,
        178,
        2,
      );
    if (x.station) {
      txt('Cartografía · ' + x.station.id, 15, 267, 9, true, green);
      doc.link(15, 262, 55, 7, {
        url: deskData.demand.url,
      });
    }
    if (x.sun) {
      txt('PVGIS · ' + x.a.title, 91, 267, 9, true, green);
      doc.link(91, 262, 90, 7, { url: x.sun.url });
    }
  });
  return doc;
}
