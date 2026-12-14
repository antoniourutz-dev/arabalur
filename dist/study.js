'use strict';
let deskBusy = false,
  deskLimit = 16;
async function loadStudy() {
  const files = [
    'incidencias',
    'terrain',
    'utilities',
    'refs',
    'kan',
    'demand',
    'consulta',
    'construccion',
  ];
  await Promise.all(
    files.map(async (k) => {
      try {
        deskData[k] = await loadJSON(geo(k));
      } catch {
        deskData[k] = null;
      }
    }),
  );
}
const dsB = (op, txt, ic = '', cl = 'txt') =>
  `<button type="button" class="${cl}" data-act="ds:${esc(op)}">${ic ? icon(ic, 17) : ''}${txt}</button>`;
const dsrc = (url, txt) =>
  /^https:\/\//.test(url)
    ? `<a href="${esc(url)}" ${newWindow} class="source3">${esc(txt)}${icon('external-link', 13)}</a>`
    : '';
const parcelName = (a) => esc(a.title) + ' · ' + esc(a.ref);
function warningBanner(a) {
  const alert = saleFlag(a);
  return alert
    ? `<div class="notice3">${esc(evidenceTxt(alert))} ${dsrc(alert.url, t('Comprobar aviso', 'Ikusi oharra'))}</div>`
    : '';
}
function studyEntry(a) {
  return (
    warningBanner(a) +
    (a.type === 0
      ? `<button data-act="ds:analyze:${esc(a.code)}" class="launch3">${icon('chart-no-axes-combined', 22)}<span>${t('Estudiar implantación', 'Aztertu ezarpena')}<small>${t('Suministros, maniobras, terreno y costes', 'Hornidurak, maniobrak, lurra eta kostuak')}</small></span>${icon('file-text', 17)}</button>`
      : `<details class="othernets"><summary>${t('Suministros del entorno', 'Inguruko hornidurak')}</summary>${keysNet
          .map((k) => {
            const f = deskData.utilities?.[a.park]?.[k];
            return `<p>${serviceName()[k]} · ${esc(evidenceTxt(f) || t('Sin dato', 'Daturik gabe'))} ${dsrc(f?.url, t('Fuente', 'Iturria'))}</p>`;
          })
          .join('')}</details>`)
  );
}
function input3(k, label, unit = '', min = 0, max = 1e9, obj = project) {
  return `<label class="input3">${label}<span><input name="${k}" inputmode="decimal" type="number" step="any" min="${min}" max="${max}" required value="${esc(obj[k])}">${unit ? `<i>${unit}</i>` : ''}</span></label>`;
}
const select3 = (k, label, options, cur = project[k]) =>
  `<label class="input3">${label}<select name="${k}">${Object.entries(options)
    .map(
      ([v, n]) =>
        `<option value="${esc(v)}" ${String(cur) === v ? 'selected' : ''}>${esc(n)}</option>`,
    )
    .join('')}</select></label>`;
const bool3 = (k, label) =>
  `<label class="check3"><input type="checkbox" name="${k}" ${project[k] ? 'checked' : ''}/>${label}</label>`;
const subtitle3 = (iconName, title) => `<h3>${icon(iconName)}${title}</h3>`;
const plans3 = () => ({
  balance: t('Equilibrio', 'Oreka'),
  cost: t('Menor inversión', 'Inbertsio txikiagoa'),
  access: t('Logística', 'Logistika'),
  services: t('Suministros', 'Hornidurak'),
  terrain: t('Terreno llano', 'Lur laua'),
});
const zero3 = () =>
  t('0 desactiva el requisito.', '0 jarrita, baldintza desaktibatzen da.');
const inputCost = () =>
  `<div class="grid3">${input3('land', t('Suelo', 'Lurra'), '€/m²')}${input3('build', t('Nave', 'Nabea'), '€/m²')}${input3('pave', t('Exteriores', 'Kanpoaldea'), '€/m²')}${input3('hook', t('Acometidas', 'Harguneak'), '€')}${input3('cut', t('Desmonte', 'Lur-erauzketa'), '€/m³')}${input3('fill', t('Relleno', 'Betelana'), '€/m³')}${input3('fees', t('Honorarios', 'Ordainsariak'), '%', 0, 100)}${input3('reserve', t('Imprevistos', 'Ezustekoak'), '%', 0, 100)}</div>`;
const scenarioNote = () =>
  t(
    'Los importes iniciales son ejemplos editables. Sustitúyelos por ofertas. Sin IVA, impuestos, licencias, maquinaria ni financiación.',
    'Hasierako kopuruak alda daitezkeen adibideak dira. Sartu eskaintzak. BEZa, zergak, lizentziak, makinak eta finantzaketa kanpo daude.',
  );
function read3(form, obj) {
  for (const el of form.elements)
    if (el.name && Object.hasOwn(obj, el.name))
      obj[el.name] =
        el.type === 'checkbox'
          ? el.checked
          : el.type === 'number' || el.name === 'node'
            ? Number(el.value)
            : el.value;
}
function briefForm() {
  const towns = [
    ...new Set(assets.filter((a) => a.type === 0).map((a) => a.city)),
  ].sort();
  return `<form id="brief3"><div class="formscroll">
 <div class="briefTop">${subtitle3('warehouse', t('Tu nave', 'Zure nabea'))}${dsB('simple', t('Otros inmuebles', 'Beste higiezinak'))}</div>
 <div class="grid3">${input3('w', t('Ancho', 'Zabalera'), 'm', 1, 1000)}${input3('l', t('Largo', 'Luzera'), 'm', 1, 1000)}${input3('h', t('Altura', 'Altuera'), 'm', 1, 100)}${input3('m', t('Margen por lado', 'Tartea aldeko'), 'm', 0, 100)}</div>
 ${subtitle3('plug-zap', t('Suministros mínimos', 'Gutxieneko hornidurak'))}
 <div class="grid3">${keysNet.map((k) => input3(k, serviceName()[k], serviceUnit[k])).join('')}</div>
 <small>${zero3()}</small>
 ${bool3('documented', t('Exigir evidencia de red o dato propio', 'Eskatu sarearen ebidentzia edo datu propioa'))}
 ${bool3('confirmed', t('Solo capacidades que he verificado', 'Nik egiaztatutako ahalmenak soilik'))}
 ${subtitle3('truck', t('Logística y terreno', 'Logistika eta lurra'))}
 <div class="grid3">${select3('vehicle', t('Vehículo', 'Ibilgailua'), vehicles())}${select3('node', t('Punto de interés', 'Interesgunea'), nodes())}
 ${input3('dist', t('Radio máximo', 'Gehieneko erradioa'), 'km', 0, 500)}${input3('grade', t('Pendiente máx.', 'Gehieneko malda'), '%', 0, 100)}
 ${input3('min', t('Parcela mínima', 'Gutxieneko lurra'), 'm²')}${select3('city', t('Municipio', 'Udalerria'), Object.fromEntries([['', t('Todos', 'Guztiak')], ...towns.map((x) => [x, town(x)])]))}</div>
 <small>${t('Radio en línea recta. ', 'Erradioa lerro zuzenean. ')}${zero3()}</small>
 ${bool3('mustTurn', t('Exigir giro sin interferencias en el ensayo', 'Eskatu talkarik gabeko bira proban'))}
 ${bool3('avoid', t('Excluir cruces de inundabilidad y suelos inventariados', 'Baztertu uholde-arriskua eta inbentariatutako lurrak'))}
 ${subtitle3('calculator', t('Inversión', 'Inbertsioa'))}
 ${input3('budget', t('Presupuesto máximo · 0 sin límite', 'Gehieneko aurrekontua · 0 mugarik gabe'), '€', 0, 1e12)}
 <details><summary>${t('Editar hipótesis de coste', 'Aldatu kostu-hipotesiak')}</summary>${inputCost()}</details>
 <p>${scenarioNote()}</p></div>
 <div class="formfoot">${dsB('reset', t('Restablecer', 'Berrezarri'))}<button class="primary" type="submit">${icon('search', 16)}${t('Evaluar parcelas', 'Aztertu lursailak')}</button></div></form>`;
}
function scoreLegend() {
  return `<details class="legend3"><summary>${t('Cómo se ordenan', 'Nola ordenatzen diren')}</summary>
 <p>${weightNames()
   .map((n, i) => n + ' ' + weights[project.sort][i])
   .join(' · ')}</p>
 <p>${t('Sobre 100 puntos. Coste mínimo de la selección dividido por el coste de cada opción, distancia lineal hasta el radio elegido o 50 km, pendiente del plano medio hasta el 10 % y giro sin interferencias. Redes según demanda, con medio crédito por documentación del entorno y crédito completo por capacidad suficiente aportada. Los criterios sin requisito reciben el mismo máximo para todos. En empate se priorizan menos cruces ambientales, menor coste y distancia.', '100 puntutik. Hautaketako kosturik txikiena aukera bakoitzaren kostuaz zatituta, distantzia zuzena aukeratutako erradioraino edo 50 km-ra, batez besteko planoaren malda % 10era arte eta oztoporik gabeko bira. Sareetan, puntu erdiak inguruko dokumentazioagatik eta guztiak emandako ahalmen nahikoagatik. Eskatu gabeko irizpideetan gehienekoa denentzat. Berdinketan, ingurumen-gainjartze gutxiago, kostu txikiagoa eta distantzia laburragoa lehenetsiko dira.')}</p>
 <p>${t('La búsqueda geométrica puede omitir soluciones. Confirma la disponibilidad, las redes y las condiciones urbanísticas antes de decidir.', 'Bilaketa geometrikoak aukera batzuk gal ditzake. Egiaztatu eskuragarritasuna, sareak eta hirigintza-baldintzak erabaki aurretik.')}</p></details>`;
}
function results3() {
  const good = goodRows(),
    bad = studyRows.filter((r) => r.reasons.length),
    rows = deskScope === 'good' ? good : bad;
  return `<div class="projSummary"><div><small>${t('PROYECTO INDUSTRIAL', 'INDUSTRIA PROIEKTUA')}</small><strong>${fmt(project.w)} × ${fmt(project.l)} m · ${area(project.w * project.l)}</strong></div>
 <div class="summaryCount"><strong>${good.length}<small> / ${studyRows.length}</small></strong><span>${t('preseleccionadas', 'aurrez hautatuta')}</span></div></div>
 <div class="resultTools"><div>${dsB('good', t('Candidatas', 'Hautagaiak') + ' ' + good.length, '', deskScope === 'good' ? 'sel' : '')}${dsB('bad', t('Excluidas', 'Baztertuak') + ' ' + bad.length, '', deskScope === 'bad' ? 'sel' : '')}</div>${select3('sort', t('Prioridad', 'Lehentasuna'), plans3())}</div>
 <div class="scroll3">
 <button type="button" class="lStart" data-act="lab:fromStudy">${icon('factory', 18)}${t('Optimizar fábrica a 20 años', 'Fabrika 20 urterako optimizatu')}</button>${energyDesk.launch('project')}
 <p class="note3">${deskScope === 'good' ? t('Costes de escenario sin IVA. Cada suministro debe confirmarse en parcela.', 'Agertokiaren kostuak BEZik gabe. Hornidura bakoitza lursailean egiaztatu behar da.') : t('Fuera de la selección actual. Abre una ficha para revisar los motivos.', 'Uneko hautaketatik kanpo. Ireki fitxa arrazoiak ikusteko.')}</p>
 ${rows
   .slice(0, deskLimit)
   .map(
     (
       r,
     ) => `<button class="result3" data-act="ds:analyze:${esc(r.a.code)}">${thumbnail(r.a)}
 <span class="resultBody"><strong>${parcelName(r.a)}</strong><small>${esc(town(r.a.city))} · ${area(r.a.area)}</small><span class="fig3">${r.v ? cash(r.cost?.total) : '—'} <i>·</i> ${km(r.distKm)} <i>·</i> ${r.d ? pct(r.d.grade) : '—'}</span><small class="${r.reasons.length ? 'red3' : ''}">${esc(reasonFor(r))}</small></span>
 ${r.score == null ? icon('circle-alert', 19) : `<span class="score3" style="--pct:${r.score}%" aria-label="${r.score} / 100"><b>${r.score}</b></span>`}</button>`,
   )
   .join('')}
 ${!rows.length ? `<div class="empty">${icon('list-filter', 27)}<h3>${t('Sin resultados', 'Emaitzarik gabe')}</h3>${deskScope === 'good' ? dsB('bad', t('Revisar exclusiones', 'Ikusi bazterketak')) : ''}</div>` : ''}
 ${rows.length > deskLimit ? dsB('more', t('Mostrar más', 'Erakutsi gehiago'), 'plus', 'more') : ''}</div>
 <div class="resultsFoot">${dsB('edit', t('Requisitos', 'Baldintzak'), 'sliders-horizontal', 'editMobile secondary')}${good.length ? dsB('map', t('Mapa', 'Mapa'), 'map', 'txt') : ''}${dsB('method', t('Criterios', 'Irizpideak'), 'info')}${dsB('export', t('Exportar CSV', 'Esportatu CSV'), 'download')}${good.length ? dsB('summaryPDF', t('Informe', 'Txostena'), 'file-down', 'primary') : ''}</div>`;
}
const risk3 = () =>
  Object.values(deskData).some((v) => !v)
    ? `<p class="notice3">${t('Faltan datos de referencia. Recarga antes de usar la selección.', 'Erreferentzia-datu batzuk falta dira. Kargatu berriz hautaketa erabili aurretik.')}</p>`
    : '';
function mapStudy() {
  close();
  resetSpot();
  selected = null;
  tab = 'study';
  oldView = null;
  document.body.classList.remove('full');
  mapMode(true);
  base = 'map';
  changeBase();
  render(false);
  flyRows(visible, 17);
}
function studyMapPanel() {
  const rows = goodRows();
  visible = rows.map((r) => r.a);
  $('#searchbar').innerHTML =
    '<div class="row">' +
    dsB('exitMap', t('Inventario', 'Inbentarioa'), 'map') +
    dsB('fromMap', t('Mi selección', 'Nire hautaketa'), 'list', 'secondary') +
    '</div><h2 class="mapTitle">' +
    rows.length +
    ' ' +
    t('candidatas', 'hautagai') +
    '</h2><p class="muted">' +
    area(project.w * project.l) +
    ' · ' +
    plans3()[project.sort] +
    ' · ' +
    t('Posición en la lista', 'Zerrendako posizioa') +
    '</p>';
  $('#sortbar').innerHTML = '';
  $('#bottom').innerHTML =
    dsB('new', t('Requisitos', 'Baldintzak'), 'sliders-horizontal') +
    dsB('export', t('Exportar CSV', 'Esportatu CSV'), 'download');
  if (!rows.length) {
    $('#results').innerHTML =
      '<div class="empty">' +
      icon('list-filter', 28) +
      '<h3>' +
      t('Sin candidatas', 'Hautagairik gabe') +
      '</h3>' +
      dsB(
        'reasons',
        t('Revisar exclusiones', 'Ikusi bazterketak'),
        'list',
        'secondary',
      ) +
      '</div>';
    return;
  }
  $('#results').innerHTML = rows
    .map(
      (r, i) =>
        `<button class="mapCandidate" id="r${assets.indexOf(r.a)}" data-act="ds:analyze:${esc(r.a.code)}"><b>${i + 1}</b>${thumbnail(r.a)}<span>${parcelName(r.a)}<small>${cash(r.cost?.total)} · ${r.score}/100</small></span></button>`,
    )
    .join('');
}
function deskMain(edit = false) {
  deskTab = 'brief';
  studyOne = null;
  modal(
    t('Mi proyecto', 'Nire proiektua'),
    `${risk3()}<div class="work3 ${edit ? 'editing' : ''}">${briefForm()}<section class="choice3">${results3()}</section></div>`,
    'study',
  );
  const form = $('#brief3');
  form.onsubmit = (e) => {
    e.preventDefault();
    read3(form, project);
    write('brief-v3', project);
    deskScope = 'good';
    deskLimit = 16;
    refresh3();
  };
  form.oninput = () => {
    form.classList.add('changed');
    $('.choice3').inert = true;
    $('.choice3').classList.add('stale');
  };
  wireSort();
}
function recomputeProject() {
  studyRows = rankProject(project);
  if (tab === 'study' && !selected && map) {
    const previous = visible
      .map((a) => a.code)
      .sort()
      .join(',');
    studyMapPanel();
    if (
      previous !==
      visible
        .map((a) => a.code)
        .sort()
        .join(',')
    )
      flyRows(visible, 17);
    drawMap();
    mobileButton();
  }
}
function wireSort() {
  const sel = $('.resultTools select');
  if (sel)
    sel.onchange = () => {
      project.sort = sel.value;
      write('brief-v3', project);
      recomputeProject();
      updateList3();
    };
}
function updateList3() {
  $('.choice3').innerHTML = results3();
  wireSort();
}
function refresh3(code = null, tab = 'summary', edit = false) {
  if (deskBusy) return;
  deskBusy = true;
  const needsWait = !studyRows.length || code === null;
  const render3 = () => {
    try {
      recomputeProject();
      if (code && studyRows.some((r) => r.a.code === code))
        openStudy(code, tab);
      else deskMain(edit);
    } finally {
      deskBusy = false;
    }
  };
  if (!needsWait) {
    render3();
    return;
  }
  modal(
    t('Mi proyecto', 'Nire proiektua'),
    `<div class="empty" role="status">${icon('warehouse', 30)}<h3>${t('Evaluando las parcelas…', 'Lursailak aztertzen…')}</h3>${t('Encaje, maniobra, redes y costes', 'Kokapena, maniobra, sareak eta kostuak')}</div>`,
    'working',
  );
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if ($('#modal').open && $('#modal').classList.contains('working'))
        render3();
      else deskBusy = false;
    }),
  );
}

const deskTabs = () => ({
  summary: [t('Resumen', 'Laburpena'), 'chart-no-axes-combined'],
  nets: [t('Suministros', 'Hornidurak'), 'plug-zap'],
  truck: [t('Maniobra', 'Maniobra'), 'truck'],
  ground: [t('Terreno', 'Lurra'), 'mountain'],
  cost: [t('Costes', 'Kostuak'), 'calculator'],
  report: [t('Informe', 'Txostena'), 'file-text'],
});
function openStudy(code, tab = 'summary') {
  const r = studyRows.find((o) => o.a.code === code);
  if (!r) return;
  studyOne = r;
  deskTab = tab;
  const a = r.a;
  const body = {
    summary: overview3,
    nets: nets3,
    truck: truck3,
    ground: ground3,
    cost: cost3,
    report: report3,
  }[tab](r);
  modal(
    parcelName(a),
    `<div class="navbar3">${dsB('list', t('Selección', 'Hautaketa'), 'list', 'back3')}<nav>${Object.entries(
      deskTabs(),
    )
      .map(([k, [name, ic]]) =>
        dsB('tab:' + k, name, ic, k === tab ? 'sel' : ''),
      )
      .join('')}</nav></div>
 <div class="section3">${risk3()}${body}</div>`,
    'study',
  );
  const nav = $('.navbar3 nav'),
    sel = nav.querySelector('.sel');
  nav.scrollLeft =
    sel.offsetLeft - nav.offsetLeft - (nav.clientWidth - sel.offsetWidth) / 2;
  if (tab === 'ground' && r.d) drawGround(r);
  if (tab === 'truck') wireTruck(r);
  if (tab === 'cost') wireCost(r);
  if (tab === 'nets') wireNets(r);
}
const stat3 = (name, num, op = '', ico = '') =>
  `<${op ? 'button data-act="ds:tab:' + op + '"' : 'div'} class="stat3"><span>${ico ? icon(ico, 16) : ''}${name}</span><b>${num}</b></${op ? 'button' : 'div'}>`;
const unfit = (r) =>
  r.reasons.length
    ? `<div class="notice3">${t('Excluida', 'Baztertuta')} · ${esc(reasonFor(r))}</div>`
    : '';
function overview3(r) {
  const { a, v } = r,
    restr = deskData.kan?.[a.code],
    col = parksInfo[a.park];
  return `<div class="split3"><div class="show3"><div class="drawing3">${v ? fitDrawing(r.plan, v, '3d', true) : thumbnail(a)}<span>GeoAraba · IGN / PNOA</span></div>
 <div class="buttons3">${dsB('detail', t('Ver ficha', 'Ikusi fitxa'), 'map', 'secondary')}${dsB('fit', t('Ajustar nave', 'Doitu nabea'), 'box', 'secondary')}${a.center ? streetLink(streetRef(a), 'txt') : ''}</div></div>
 <div class="read3">${warningBanner(a)}${unfit(r)}
 <div class="headline3"><div><strong>${esc(town(a.city))} · ${area(a.area)}</strong><small>${t('Nave', 'Nabea')} ${project.w} × ${project.l} × ${project.h} m · ${t('Margen', 'Tartea')} ${project.m} m</small></div>${r.score == null ? '' : `<span class="score3" style="--pct:${r.score}%"><b>${r.score}</b></span>`}</div>
 <div class="stats3">${stat3(t('Inversión estimada', 'Inbertsio zenbatetsia'), v ? cash(r.cost?.total) : '—', 'cost', 'calculator')}${stat3(t('Redes por verificar', 'Egiaztatzeko sareak'), r.pending.length + ' / ' + r.needs.length, 'nets', 'plug-zap')}${stat3(t('Pendiente media', 'Batez besteko malda'), r.d ? pct(r.d.grade) : '—', 'ground', 'mountain')}${stat3(t('Maniobra', 'Maniobra'), turnText(r), 'truck', 'truck')}</div>
 ${r.score == null ? '' : `<div class="scoreParts">${r.points.map((n, i) => `<div><span>${weightNames()[i]}</span><div><i style="width:${(n / weights[project.sort][i]) * 100}%"></i></div><b>${fmt(n)} / ${weights[project.sort][i]}</b></div>`).join('')}</div>${scoreLegend()}`}
 ${dl([[nodes()[project.node] + ' · ' + t('línea recta', 'lerro zuzena'), km(r.distKm)], [t('Ocupación propuesta', 'Proposatutako okupazioa'), v && a.area ? pct((100 * v.w * v.l) / a.area) : '—'], ...(col ? [[t('Ocupación del parque', 'Industrialdeko okupazioa'), col[4]]] : []), [t('Planeamiento', 'Plangintza'), landNames(a)], [t('Inundabilidad', 'Uholde-arriskua'), screening(a, 'flood')], [t('Suelos inventariados', 'Inbentariatutako lurrak'), screening(a, 'soil')]])}
 ${restr ? dsrc(restr.url, t('Ocupación máxima en ficha', 'Fitxako gehieneko okupazioa') + ' · ' + area(restr.footprint)) : ''}
 <p>${t('Estudio preliminar con costes de ejemplo. Verifica precio, disponibilidad y normativa. El inventario de suelos no acredita contaminación.', 'Aurretiazko azterketa, adibideko kostuekin. Egiaztatu prezioa, eskuragarritasuna eta araudia. Lurren inbentarioak ez du kutsadura egiaztatzen.')}</p>
 <div class="buttons3">${dsB('tab:report', t('Preparar informe', 'Prestatu txostena'), 'file-down', 'primary')}${dsB('mark', cmp.includes(a.code) ? t('Quitar de comparación', 'Kendu konparaziotik') : t('Comparar', 'Konparatu'), 'columns-2', 'secondary')}</div></div></div>`;
}
const gridNote = (a) => {
  const d = deskData.demand,
    count = d?.towns[a.city];
  return count
    ? t(
        'En el corte de i-DE del 03/12/2026, los ' +
          count +
          ' puntos publicados en este municipio figuraban con 0 MW firmes disponibles. No permite deducir la potencia de esta parcela. Solicita un estudio de conexión.',
        'i-DEren 2026/12/03ko datuetan udalerri honetako ' +
          count +
          ' puntuek 0 MW irmo zituzten eskuragarri. Horrek ez du lursail honen potentzia zehazten. Eskatu konexio-azterketa.',
      )
    : t(
        'Se requiere consulta a la distribuidora sobre potencia, ampliaciones y plazos.',
        'Galdetu banatzaileari potentzia, handitze eta epeei buruz.',
      );
};
function queryMail(r) {
  const a = r.a,
    email = deskData.consulta?.[a.seller]?.email || 'info@aad.eus';
  const txt =
    t(
      'Buenos días,\n\nSolicito la disponibilidad actual, el precio y las condiciones urbanísticas de ',
      'Egun on,\n\nHigiezin honen eskuragarritasuna, prezioa eta hirigintza-baldintzak jakin nahi nituzke. ',
    ) +
    a.title +
    ' · ' +
    a.ref +
    ' (' +
    a.code +
    ').\n' +
    t('Nave prevista', 'Aurreikusitako nabea') +
    ' ' +
    [project.w, project.l, project.h].join(' × ') +
    ' m.\n' +
    t(
      'Necesitamos confirmar por escrito punto de conexión, capacidad, coste y plazo de alta para estas necesidades.',
      'Konexio-puntua, ahalmena, kostua eta alta-epea idatziz egiaztatu behar ditugu.',
    ) +
    '\n' +
    r.needs
      .map(
        (n) =>
          '• ' + serviceName()[n.k] + ' ' + fmt(n.qty) + ' ' + serviceUnit[n.k],
      )
      .join('\n') +
    '\n' +
    (r.turn
      ? t('Acceso para ', 'Sarbidea ') + vehicles()[project.vehicle] + '\n'
      : '') +
    '\n' +
    t('Muchas gracias.', 'Eskerrik asko.');
  return `<a class="secondary" href="mailto:${esc(email)}?subject=${encodeURIComponent(t('Consulta', 'Kontsulta') + ' · ' + a.ref)}&body=${encodeURIComponent(txt)}">${icon('mail', 16)}${t('Preparar consulta', 'Prestatu kontsulta')} · ${esc(a.seller)}</a>`;
}
function nets3(r) {
  return `<div class="wide3"><div class="intro3"><div>${subtitle3('plug-zap', t('Capacidad y acometidas', 'Ahalmena eta harguneak'))}<p>${t('La red de un polígono no garantiza un alta. Registra aquí la respuesta del operador para contrastarla con tu demanda. Los datos se guardan en este navegador.', 'Industrialdeko sareak ez du alta bermatzen. Erregistratu operadorearen erantzuna zure eskaerarekin alderatzeko. Datuak nabigatzaile honetan gordetzen dira.')}</p></div>${queryMail(r)}</div>
 ${energyDesk.launch(r.a.code)}${typeof redIndustrial !== 'undefined' ? redIndustrial.near(r.a) : ''}
 <div class="netcards">${r.nets
   .map(
     (
       n,
     ) => `<article><div class="row"><strong>${icon(serviceIcon[n.k])}${serviceName()[n.k]}</strong><b class="chip3 ${n.blocked ? 'bad' : n.known ? 'pos' : ''}">${statusNet(n.state)}</b></div>
 <div class="want3">${n.required ? fmt(n.qty) + ' ' + serviceUnit[n.k] : t('No solicitado', 'Eskatu gabe')}${n.user ? ' · ' + t('Respuesta', 'Erantzuna') + ' ' + fmt(n.user.qty) + ' ' + serviceUnit[n.k] : ''}</div>
 <p>${esc(evidenceTxt(n.fact) || t('Sin evidencia específica en las fuentes revisadas.', 'Aztertutako iturrietan ez dago datu zehatzik.'))} ${dsrc(n.fact?.url, t('Fuente', 'Iturria'))}</p>
 ${n.user ? `<p>${esc(n.user.source)} · ${esc(n.user.date)}</p>` : ''}
 <details><summary>${t('Registrar respuesta', 'Erregistratu erantzuna')}</summary>
 <form data-record="${n.k}"><label>${t('Capacidad', 'Ahalmena')} (${serviceUnit[n.k]})<input type="number" step="any" min="0" max="1000000000" required name="qty" value="${n.user?.qty ?? ''}"></label>
 <label>${t('Fuente o expediente', 'Iturria edo espedientea')}<input type="text" name="source" required maxlength="100" pattern=".*\\S.*" value="${esc(n.user?.source || '')}"></label><label>${t('Fecha', 'Data')}<input type="date" name="date" required value="${esc(n.user?.date || new Date().toISOString().slice(0, 10))}" max="${new Date().toISOString().slice(0, 10)}"></label>
 <button class="primary">${t('Guardar', 'Gorde')}</button>${n.user ? dsB('delnet:' + n.k, t('Borrar respuesta', 'Ezabatu erantzuna')) : ''}</form></details>
 </article>`,
   )
   .join('')}</div>
 <p class="notice3">${gridNote(r.a)} ${dsrc(deskData.demand?.url, 'i-DE · PDF')}</p>
 ${dsrc(fiberSource, t('Consultar la cobertura de banda ancha por parcela', 'Kontsultatu banda zabalaren estaldura lursailez lursail'))}<p>${t('Referencia catastral', 'Katastro-erreferentzia')} · ${esc(r.a.check?.cad.map((x) => x[0]).join(', ') || '—')}</p></div>`;
}
function wireNets(r) {
  $$('form[data-record]').forEach(
    (form) =>
      (form.onsubmit = (e) => {
        e.preventDefault();
        const record = Object.fromEntries(new FormData(form));
        record.qty = Number(record.qty);
        (verifications[r.a.code] ??= {})[form.dataset.record] = record;
        write('confirm-v3', verifications);
        refresh3(r.a.code, 'nets');
      }),
  );
}
function truck3(r) {
  const turn = r.turn;
  return `<div class="split3"><div class="show3"><div class="drawing3" id="vehiclePlan">${turn?.frames ? truckGraphic(r) : thumbnail(r.a)}<span>GeoAraba · IGN / PNOA</span></div>
 ${turn?.frames ? `<div class="player3"><button id="runTurn" class="quiet" aria-label="${t('Reproducir maniobra', 'Erreproduzitu maniobra')}">${icon('play')}</button><input type="range" id="progress3" min="0" max="100" value="100" aria-label="${t('Recorrido', 'Ibilbidea')}"></div>` : ''}
 <div class="buttons3">${streetLink(streetRef(r.a), 'txt')}${dsB('fit', t('Mover nave', 'Mugitu nabea'), 'warehouse')}</div></div>
 <div class="read3">${subtitle3('truck', t('Entrada y giro de 90°', 'Sarrera eta 90°-ko bira'))}
 <div class="banner3 ${turn?.ok ? 'ok' : ''}">${!r.v ? t('Ajusta primero la nave', 'Doitu lehenik nabea') : turnText(r)}</div>
 <form id="truckForm">${select3('vehicle', t('Vehículo de referencia', 'Erreferentziako ibilgailua'), vehicles())}<div class="grid3">${input3('radius', t('Radio del eje', 'Ardatzaren erradioa'), 'm', 8, 30)}${input3('gate', t('Ancho de portón', 'Atariaren zabalera'), 'm', 2, 30)}</div>
 <button class="secondary">${t('Probar acceso automático', 'Probatu sarbide automatikoa')}</button></form>
 ${
   turn?.frames
     ? `<div id="entryOptions">${select3(
         'edge',
         t('Lado del portón', 'Atariaren aldea'),
         gateOptions(r.a, r.plan, project).map(
           (e, i) => i + 1 + ' · ' + fmt(e.len) + ' m',
         ),
         turn.ix,
       )}
 <label class="input3">${t('Centro desde la esquina', 'Erdigunea izkinatik')} · ${fmt(turn.along)} m<input id="gateOffset" type="range" min="${project.gate / 2}" max="${turn.len - project.gate / 2}" step=".1" value="${turn.along}"></label>
 ${select3('side', t('Sentido', 'Noranzkoa'), { 1: t('Derecha', 'Eskuinera'), '-1': t('Izquierda', 'Ezkerrera') }, turn.side)}</div>`
     : ''
 }
 <p>${t('Amarillo, portón propuesto y punto de calle si existe. Azul, barrido. Naranja, interferencia. Prueba orientativa con entrada perpendicular y giro hacia delante. Comprueba el acceso desde la vía, los obstáculos y la trayectoria con el vehículo real.', 'Horia, proposatutako ataria eta kaleko puntua, badago. Urdina, ibilbideak hartutako eremua. Laranja, talka. Sarrera perpendikularra eta aurrerantz egindako bira. Egiaztatu bideko sarbidea, oztopoak eta ibilbidea benetako ibilgailuarekin.')}</p>
 <small>${t('El vehículo, el radio y la anchura se aplican al proyecto completo.', 'Ibilgailua, erradioa eta zabalera proiektu osoari aplikatzen zaizkio.')}</small></div></div>`;
}
function wireTruck(r) {
  const turn = r.turn,
    k = r.a.code;
  $('#truckForm').onsubmit = (e) => {
    e.preventDefault();
    read3(e.target, project);
    write('brief-v3', project);
    routeEdits = {};
    refresh3(k, 'truck');
  };
  if (!turn?.frames) return;
  $('#entryOptions').onchange = (e) => {
    const ix = +$('#entryOptions select[name=edge]').value;
    routeEdits[k] = {
      ix,
      along:
        ix === turn.ix
          ? +$('#gateOffset').value
          : gateOptions(r.a, r.plan, project)[ix].len / 2,
      side: +$('#entryOptions select[name=side]').value,
    };
    refresh3(k, 'truck');
  };
  const range = $('#progress3'),
    run = $('#runTurn'),
    base = $('#vehiclePlan svg');
  let timer = 0;
  const paintTurn = () => {
    const full = truckGraphic(r, +range.value / 100);
    const doc = new DOMParser().parseFromString(full, 'image/svg+xml');
    base.lastElementChild.replaceWith(
      document.importNode(doc.documentElement.lastElementChild, true),
    );
  };
  const stop = () => {
    clearInterval(timer);
    timer = 0;
    run.innerHTML = icon('play');
  };
  range.oninput = () => {
    stop();
    paintTurn();
  };
  run.onclick = () => {
    if (timer) return stop();
    if (+range.value >= 100) range.value = 0;
    run.innerHTML = icon('pause');
    timer = setInterval(() => {
      if (!range.isConnected || !$('#modal').open) return stop();
      range.value = +range.value + 2;
      paintTurn();
      if (+range.value === 100) stop();
    }, 70);
  };
}

const terrainCaution = () =>
  t(
    'MDT de geoEuskadi, malla de 1 m. La pendiente se estima ajustando un plano a toda la parcela. La explanación horizontal ignora tierras vegetales, taludes, compactación y transporte. Se necesita levantamiento topográfico.',
    'geoEuskadiko lur-eredua, 1 m-ko sarea. Malda kalkulatzeko plano bat doitu zaio lursail osoari. Berdinketa horizontalak ez ditu barne hartzen landare-lurra, ezpondak, trinkotzea eta garraioa. Topografia behar da.',
  );
function ground3(r) {
  const { d, earth } = r;
  if (!d)
    return `<div class="empty">${t('Sin modelo del terreno para este contorno.', 'Ez dago muga hauetarako lur-eredurik.')}</div>`;
  return `<div class="split3"><div class="show3"><div class="drawing3 elevation"><canvas id="elev" style="width:${(90 * d.w) / Math.max(d.w, d.h)}%" width="${d.w}" height="${d.h}" aria-label="${t('Plano de desmontes y rellenos', 'Lur-erauzketen eta betelanen planoa')}"></canvas><i>↑ N</i><span>geoEuskadi · MDT 1 m</span></div>
 <div class="topokey"><span>${t('Relleno', 'Betelana')}</span><i></i><span>${t('Desmonte', 'Lur-erauzketa')}</span></div></div>
 <div class="read3">${subtitle3('mountain', t('Explanación de la parcela', 'Lursaila berdintzea'))}
 <div class="stats3">${stat3(t('Pendiente del plano', 'Planoaren malda'), pct(d.grade))}${stat3(t('Desnivel', 'Desnibela'), fmt(d.hi - d.lo) + ' m')}</div>
 <p>${t('Cotas del terreno', 'Lurraren kotak')} · ${fmt(d.lo)} – ${fmt(d.hi)} m</p>
 <label class="turnSlider">${t('Cota objetivo', 'Helburuko kota')} <b id="zLabel"></b><input type="range" min="${Math.floor((d.lo - d.avg) * 100) / 100}" max="${Math.ceil((d.hi - d.avg) * 100) / 100}" step=".01" id="z" value="${earth.offset}"></label>
 <div id="levels3" aria-live="polite"></div><div class="buttons3">${dsB('zero', t('Equilibrar tierras', 'Orekatu lurrak'), 'scale', 'secondary')}${dsB('level', t('Aplicar cota', 'Aplikatu kota'), 'check', 'primary')}</div>
 <p>${terrainCaution()} ${dsrc(geoSource, t('Fuente', 'Iturria'))}</p></div></div>`;
}
const gridCache = new Map();
async function drawGround(r) {
  const d = r.d,
    canvas = $('#elev'),
    z = $('#z'),
    out = $('#levels3'),
    title = $('#zLabel');
  let grid = gridCache.get(d.id);
  const paint = () => {
    const val = Number(z.value),
      earth = workLevels(d, val);
    title.textContent = fmt(earth.z) + ' m';
    out.innerHTML = dl([
      [t('Desmonte', 'Lur-erauzketa'), fmt(earth.cut) + ' m³'],
      [t('Relleno', 'Betelana'), fmt(earth.fill) + ' m³'],
      [
        t('Balance · corte menos relleno', 'Balantzea · erauzia ken betelana'),
        fmt(earth.cut - earth.fill) + ' m³',
      ],
      [
        t('Coste de tierras', 'Lur-mugimenduaren kostua'),
        cash(earth.cut * project.cut + earth.fill * project.fill),
      ],
    ]);
    if (!grid) return;
    const ctx = canvas.getContext('2d'),
      img = ctx.createImageData(d.w, d.h),
      pixels = img.data;
    const max = Math.max(d.hi - d.avg, d.avg - d.lo, 0.1);
    for (let i = 0; i < grid.length; i++) {
      if (grid[i] === -32768) continue;
      const delta = grid[i] / 100 - val,
        c = delta > 0 ? [202, 77, 22] : [16, 112, 162],
        intensity = Math.min(1, Math.sqrt(Math.abs(delta) / max));
      for (let k = 0; k < 3; k++)
        pixels[i * 4 + k] = 242 * (1 - intensity) + c[k] * intensity;
      pixels[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  };
  z.oninput = paint;
  paint();
  if (!grid)
    try {
      const res = await fetch('geo/elev/' + d.id + '.bin');
      if (!res.ok) throw Error();
      const data = await res.arrayBuffer();
      if (data.byteLength !== 2 * d.w * d.h) throw Error();
      grid = new Int16Array(data);
      gridCache.set(d.id, grid);
      if (canvas.isConnected) paint();
    } catch {
      canvas.replaceWith(
        document.createTextNode(
          t('Mapa no disponible', 'Mapa ez dago erabilgarri'),
        ),
      );
    }
}
function priceBars(r, p, preview = false) {
  if (!r.cost || !r.v)
    return `<p class="notice3">${t('Falta encaje o información para estimar la inversión.', 'Ez dago kokapenik edo inbertsioa kalkulatzeko daturik.')}</p>`;
  const items = costLines(r, p);
  return `<div class="priceTotal"><small>${t('Inversión con reserva · sin IVA', 'Inbertsioa erreserbarekin · BEZik gabe')}</small><strong>${cash(r.cost.total)}</strong><small>${p.budget ? t('Margen hasta presupuesto', 'Aurrekonturainoko tartea') + ' · ' + cash(p.budget - r.cost.total) : t('Antes de imprevistos', 'Ezustekoen aurretik') + ' · ' + cash(r.cost.base)}</small></div>
 <div class="colorbar">${items.map(([name, amt], i) => `<i title="${name} · ${cash(amt)}" style="background:var(--b${i});width:${(amt / Math.max(1, r.cost.total)) * 100}%"></i>`).join('')}</div>
 ${items.map(([name, amt, how], i) => `<div class="priceRow"><b style="background:var(--b${i})"></b><span>${name}<small>${how}</small></span><strong>${cash(amt)}</strong></div>`).join('')}
 <p>${t('Si la obra de nave varía un 10 %, el total oscila entre ', 'Nabearen obra % 10 aldatuz gero, kostu osoaren tartea ')}${cash(estimate(r.a, { ...p, build: p.build * 0.9 }, r.earth, preview).total)} – ${cash(estimate(r.a, { ...p, build: p.build * 1.1 }, r.earth, preview).total)}.</p>`;
}
function cost3(r) {
  const ref = deskData.refs?.[r.a.code] || deskData.refs?.[r.a.park],
    pgou = deskData.construccion;
  return `<div class="split3 cost3"><div class="read3 price3" id="priceResult">${priceBars(r, project)}</div><div class="read3">
 ${subtitle3('calculator', t('Hipótesis del proyecto', 'Proiektuaren hipotesiak'))}
 <form id="costForm">${inputCost()}
 ${input3('budget', t('Presupuesto · 0 sin límite', 'Aurrekontua · 0 mugarik gabe'), '€', 0, 1e12)}
 <label class="input3">${t('Precio específico de esta parcela', 'Lursail honen prezio zehatza')}<span><input type="number" step="any" min="0" max="10000000" id="override" value="${verifications[r.a.code]?.plotRate ?? ''}" placeholder="${t('Usar precio general', 'Prezio orokorra')}"><i>€/m²</i></span></label>
 <button class="primary">${t('Guardar y recalcular', 'Gorde eta birkalkulatu')}</button></form>
 <p>${scenarioNote()}</p>
 ${ref ? `<p><b>${fmt(ref.min)} €/m²</b> · ${esc(evidenceTxt(ref))} ${dsrc(ref.url, 'GILSA')}</p>` : ''}
 ${pgou && r.a.city === 'Vitoria-Gasteiz' ? `<p>${t('Referencia de planeamiento de 2025 para uso productivo, 365 €/m² de ejecución material, antes de gastos y honorarios.', '2025eko plangintza-erreferentzia produkzio-erabilerarako, 365 €/m² gauzatze materialagatik, gastu eta ordainsarien aurretik.')} ${dsrc(pgou.url, 'PGOU · II')}</p>` : ''}
 </div></div>`;
}
function wireCost(r) {
  const form = $('#costForm');
  const edited = () => {
    const p = { ...project };
    read3(form, p);
    return p;
  };
  const override = () =>
    $('#override').value === '' ? null : +$('#override').value;
  form.oninput = () => {
    if (!form.checkValidity()) return;
    const p = edited();
    p.land = override() ?? p.land;
    const c = estimate(r.a, p, r.earth, true);
    $('#priceResult').innerHTML = priceBars({ ...r, cost: c }, p, true);
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    project = edited();
    project.edited = true;
    write('brief-v3', project);
    (verifications[r.a.code] ??= {}).plotRate = override();
    write('confirm-v3', verifications);
    refresh3(r.a.code, 'cost');
  };
}
function report3(r) {
  const rows = goodRows()
    .filter((x) => x.a !== r.a)
    .slice(0, 3);
  return `<div class="wide3">${unfit(r)}<div class="intro3"><div>${subtitle3('clipboard-check', t('Viabilidad preliminar', 'Aurretiazko bideragarritasuna'))}<p>${t('Informe con criterios, costes, fuentes y verificaciones pendientes.', 'Irizpideak, kostuak, iturriak eta egiteko dauden egiaztapenak jasotzen dituen txostena.')}</p></div>${dsB('pdf', t('Descargar PDF', 'Deskargatu PDFa'), 'file-down', 'primary')}</div>
 <div class="stats3 reportStats">${stat3(t('Puntuación', 'Puntuazioa'), r.score === null ? '—' : r.score + ' / 100')}${stat3(t('Inversión de escenario', 'Agertokiaren inbertsioa'), r.v ? cash(r.cost?.total) : '—')}${stat3(t('Redes pendientes', 'Egiaztatzeko sareak'), r.pending.length + ' / ' + r.needs.length)}</div>
 ${subtitle3('clipboard-check', t('Antes de decidir', 'Erabaki aurretik'))}
 <ul>${checkList(r)
   .map((x) => '<li>' + esc(x) + '</li>')
   .join('')}</ul>
 <div class="buttons3">${queryMail(r)}${dsB('export', t('Matriz completa CSV', 'Matrize osoa CSV'), 'download', 'secondary')}</div>
 ${rows.length ? subtitle3('warehouse', t('Otras candidatas', 'Beste hautagai batzuk')) : ''}
 ${rows.map((x) => dsB('analyze:' + x.a.code, parcelName(x.a) + ' · ' + cash(x.cost?.total) + ' · ' + x.score + '/100', '', 'otherRow')).join('')}</div>`;
}
function exportStudy() {
  const fields = [
    t('Referencia', 'Erreferentzia'),
    t('Polígono', 'Industrialdea'),
    t('Municipio', 'Udalerria'),
    'm²',
    t('Puntos', 'Puntuak'),
    t('Motivo', 'Arrazoia'),
    'km · ' + nodes()[project.node],
    t('Pendiente %', 'Malda %'),
    t('Cota m', 'Kota m'),
    t('Corte m³', 'Erauzia m³'),
    t('Relleno m³', 'Betelana m³'),
    t('Coste €', 'Kostua €'),
    ...Object.values(serviceName()),
    t('Maniobra', 'Maniobra'),
    t('Fuente', 'Iturria'),
  ];
  const rows = studyRows.map((r) => [
    r.a.ref,
    r.a.title,
    town(r.a.city),
    r.a.area,
    r.score,
    reasonFor(r),
    Number(r.distKm.toFixed(2)),
    r.d?.grade,
    r.earth?.z,
    r.earth?.cut,
    r.earth?.fill,
    r.v && r.cost ? Math.round(r.cost.total) : '',
    ...r.nets.map((n) => statusNet(n.state)),
    turnText(r),
    r.a.url,
  ]);
  const str = [fields, ...rows]
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            (typeof v === 'number'
              ? String(v).replace('.', ',')
              : String(v ?? '')
                  .replace(/^([=+@-])/, "'$1")
                  .replaceAll('"', '""')) +
            '"',
        )
        .join(';'),
    )
    .join('\r\n');
  const link = document.createElement('a');
  link.download = 'ArabaLur-proyecto.csv';
  link.href = URL.createObjectURL(
    new Blob(['\ufeff' + str], { type: 'text/csv;charset=utf-8' }),
  );
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
}
function command3(op) {
  const [k, ...rest] = op.split(':'),
    v = rest.join(':'),
    r = studyOne,
    code = r?.a.code;
  switch (k) {
    case 'new':
      deskScope = 'good';
      refresh3(null, 'summary', true);
      break;
    case 'simple':
      filter('project');
      break;
    case 'reset':
      project = initialBrief();
      write('brief-v3', project);
      routeEdits = {};
      levelEdits = {};
      footEdits = {};
      deskScope = 'good';
      refresh3(null, 'summary', true);
      break;
    case 'list':
      deskMain();
      break;
    case 'map':
      mapStudy();
      break;
    case 'reasons':
      deskScope = 'bad';
      deskMain();
      break;
    case 'fromMap':
      if (studyRows.length) deskMain();
      else refresh3();
      break;
    case 'exitMap':
      tab = 'all';
      mapMode(false);
      render();
      break;
    case 'edit':
      $('.work3').classList.add('editing');
      break;
    case 'good':
    case 'bad':
      deskScope = k;
      deskLimit = 16;
      updateList3();
      break;
    case 'more': {
      const pos = $('.scroll3').scrollTop;
      deskLimit += 20;
      updateList3();
      $('.scroll3').scrollTop = pos;
      break;
    }
    case 'analyze':
      if (studyRows.some((o) => o.a === get(v))) openStudy(v);
      else refresh3(v);
      break;
    case 'tab':
      openStudy(code, v);
      break;
    case 'detail':
      openDetail(code);
      break;
    case 'mark':
      toggleCompare(code);
      openStudy(code);
      break;
    case 'fit':
      openDetail(code);
      beginFit(
        r.v
          ? { ...r.v }
          : {
              w: project.w,
              l: project.l,
              m: project.m,
              h: project.h,
              angle: 0,
              x: 0,
              y: 0,
            },
      );
      break;
    case 'fromFit': {
      const { a, plan, v } = trial;
      if (!geometryFits(plan, v)) return;
      for (let key of ['w', 'l', 'm', 'h']) project[key] = v[key];
      footEdits[a.code] = { tag: [v.w, v.l, v.m].join(','), v: { ...v } };
      write('brief-v3', project);
      studyRows = [];
      refresh3(a.code, 'truck');
      break;
    }
    case 'delnet':
      delete verifications[code][v];
      write('confirm-v3', verifications);
      refresh3(code, 'nets');
      break;
    case 'zero':
      $('#z').value = '0';
      $('#z').oninput();
      break;
    case 'level':
      levelEdits[code] = +$('#z').value;
      refresh3(code, 'cost');
      break;
    case 'method':
      modal(
        t('Criterios de selección', 'Hautaketa-irizpideak'),
        scoreLegend().replace('<details', '<details open') +
          '<p class="muted">' +
          scenarioNote() +
          '</p>',
        '',
        dsB('list', t('Volver', 'Itzuli'), 'list', 'secondary'),
      );
      break;
    case 'export':
      exportStudy();
      break;
    case 'summaryPDF':
      createReport(goodRows()[0]);
      break;
    case 'pdf':
      createReport(r);
      break;
  }
}
