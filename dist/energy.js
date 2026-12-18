'use strict';
const energyDesk = (() => {
  const M = energyModel;
  let p = { ...M.defaults(), ...read('energy5', {}) },
    overrides = read('energy-plots5', {}),
    actual = null,
    grid,
    sun,
    meta,
    load,
    result;
  let view = 'list',
    focusCode = '',
    picks = read('energy-picks5', []),
    scope = 'good',
    order = 'cost',
    needle = '',
    renderKey = 0,
    previous = '',
    scroll = 0;
  const shifts = () => ({
    continuous: t('Continuo · 24/7', 'Etengabe · 24/7'),
    day: t('Diurno · L–V 08–16', 'Egunez · Al–Or 08–16'),
    double: t('Dos turnos · L–V 06–22', 'Bi txanda · Al–Or 06–22'),
    night: t('Nocturno · L–V 22–06', 'Gauez · Al–Or 22–06'),
  });
  const title = () => t('Viabilidad energética', 'Energia-bideragarritasuna');

  const num = (v, u = '', d = 2) =>
    Number.isFinite(v) ? fmt(+v.toFixed(d)) + (u ? ' ' + u : '') : '—';
  const money = (v) => (Number.isFinite(v) ? cash(v) : '—');
  const short = (v) =>
    v >= 1e6
      ? new Intl.NumberFormat(eu ? 'eu-ES' : 'es-ES', {
          maximumFractionDigits: 3,
          minimumFractionDigits: 2,
        }).format(v / 1e6) + ' M€'
      : money(v);
  const energy = (v) => num(v, 'MWh');
  const compact = (v) => (v >= 1000 ? num(v / 1000, 'GWh') : energy(v));
  const distance = (v) => (v >= 1000 ? num(v / 1000, 'km') : num(v, 'm', 0));
  const missing = () => t('Sin valorar', 'Baloratu gabe');
  const textStatus = (s) =>
    ({
      enough: t('Dato propio suficiente', 'Zure datua nahikoa'),
      short: t('Potencia insuficiente', 'Potentzia eskasa'),
      absent: t('Sin red', 'Sarerik ez'),
      unknown: t('Sin dato', 'Daturik gabe'),
      published: t('Consultar margen', 'Galdetu marjina'),
      star: t('Consultar refuerzo', 'Galdetu indartzea'),
      study: t('Solicitar estudio', 'Eskatu azterketa'),
    })[s];
  const launch = (key) =>
    `<button type="button" class="eLaunch" data-act="energy:${esc(key)}">${icon('zap', 18)}<span>${key === 'compare' ? t('Comparar energía de las parcelas', 'Alderatu lursailen energia') : t('Evaluar viabilidad energética', 'Aztertu energia-bideragarritasuna')}</span>${icon('chevron-right', 16)}</button>`;
  const B = (act, txt, ic = '', cl = '') =>
    `<button type="button" data-e="${esc(act)}" class="${cl}">${ic ? icon(ic, 16) : ''}${txt}</button>`;
  const select = (key, opt, cur, aria) =>
    `<select aria-label="${esc(aria)}" name="${key}">${Object.entries(opt)
      .map(
        ([v, n]) =>
          `<option value="${esc(v)}" ${String(cur) === v ? 'selected' : ''}>${esc(n)}</option>`,
      )
      .join('')}</select>`;
  const field = (key, label, unit, min, max, optional = false, obj = p) =>
    `<label class="eField">${label}<span><input aria-label="${esc(label)}" name="${key}" type="number" step="${key === 'years' ? '1' : 'any'}" inputmode="decimal" min="${min}" max="${max}" ${optional ? '' : 'required'} value="${esc(obj[key] ?? '')}" ${optional ? 'placeholder="—"' : ''}><i>${unit}</i></span></label>`;
  const info = (ic, txt) =>
    `<div class="eAdvisory">${icon(ic, 17)}<span>${txt}</span></div>`;
  const getRow = (k) => result?.rows.find((x) => x.a.code === k);
  const chosenRows = () => picks.map(getRow).filter(Boolean);
  const good = () => result.rows.filter((x) => !x.excluded && !x.missing);
  const filtered = () =>
    result.rows
      .filter((x) =>
        scope === 'good'
          ? !x.excluded && !x.missing
          : scope === 'out'
            ? x.excluded || x.missing
            : scope === 'star'
              ? demandContext.at(x.a)?.zero === 1 && !x.excluded && !x.missing
              : scope === 'verified'
                ? x.status === 'enough' && !x.excluded && !x.missing
                : true,
      )
      .filter(
        (x) =>
          !needle ||
          norm(
            [
              x.a.code,
              x.a.park,
              x.a.ref,
              x.a.title,
              x.a.city,
              x.station?.name,
              demandContext.at(x.a)?.name,
            ].join(' '),
          ).includes(norm(needle)),
      )
      .sort((a, b) =>
        order === 'solar'
          ? (b.bal?.self ?? -1) - (a.bal?.self ?? -1)
          : order === 'line'
            ? (a.line ?? Infinity) - (b.line ?? Infinity)
            : order === 'capex'
              ? (a.capex ?? Infinity) - (b.capex ?? Infinity)
              : 0,
      );
  const caption = () =>
    actual
      ? t('Curva propia · 8.760 h', 'Zure kurba · 8.760 h')
      : shifts()[p.shift] + ' · ' + pct(p.use);
  const costNote = () =>
    [
      !result.includePlant
        ? t('equipos y posición', 'ekipoak eta posizioa')
        : '',
      !result.includeReinforce ? t('refuerzo', 'indartzea') : '',
    ]
      .filter(Boolean)
      .join(' · ');
  const footNote = () =>
    t('Coste parcial sin IVA.', 'Kostu partziala BEZik gabe.') +
    (costNote()
      ? ' ' +
        t('Fuera de la comparación', 'Alderaketatik kanpo') +
        ' · ' +
        costNote() +
        '.'
      : '') +
    ' ' +
    t(
      'La distancia no garantiza acceso.',
      'Distantziak ez du sarbidea bermatzen.',
    );
  const desc = (x) =>
    x.r.reasons.length
      ? x.r.reasons.join(' · ')
      : x.missing
        ? t(
            'Faltan datos de geometría, red o sol.',
            'Geometria-, sare- edo eguzki-datuak falta dira.',
          )
        : x.status === 'enough'
          ? t(
              'La respuesta registrada cubre la potencia solicitada. Comprueba su vigencia.',
              'Erregistratutako erantzuna nahikoa da. Egiaztatu indarrean dagoela.',
            )
          : x.status === 'star'
            ? t(
                'Hay un punto 0* cercano. Pregunta por la potencia que permitiría el refuerzo, su coste y el plazo.',
                '0* puntu bat dago inguruan. Galdetu indartzeak ekarriko dituen potentzia, kostua eta epea.',
              )
            : t(
                'Solicita al gestor un punto de conexión y un estudio individual de acceso.',
                'Eskatu konexio-puntua eta banakako sarbide-azterketa kudeatzaileari.',
              );
  async function open(key = '', url = null) {
    returnComparison = false;
    const token = ++renderKey;
    if (
      !actual &&
      !url &&
      !key &&
      !read('energy5', null) &&
      project.power >= 1000 &&
      project.power <= 1000000
    )
      p.mw = project.power / 1000;
    const direct =
      key === 'compare'
        ? chosen()
            .filter((a) => a.type === 0)
            .map((a) => a.code)
        : [];
    if (direct.length >= 2) picks = direct;
    if (
      (key === 'project' || (key && $('.study[open]'))) &&
      project.power >= 1 &&
      project.power <= 1e6
    ) {
      p.mw = project.power / 1000;
      if (actual && actual.peak > project.power) actual = null;
    }
    if (
      url &&
      Number(url.get('mw')) >= 0.001 &&
      Number(url.get('mw')) <= 1000
    ) {
      p.mw = +url.get('mw');
      actual = null;
    }
    focusCode = get(key)?.type === 0 ? key : '';
    view = direct.length >= 2 ? 'compare' : focusCode ? 'detail' : 'list';
    previous = 'list';
    scope = 'good';
    needle = '';
    scroll = 0;
    modal(
      title(),
      `<div role="status" class="empty">${icon('sun', 28)}${t('Cruzando parcelas, red y producción solar…', 'Lursailak, sarea eta eguzki-ekoizpena gurutzatzen…')}</div>`,
      'working',
    );
    try {
      const [sites, sMeta, bytes] = await Promise.all([
        redIndustrial.forEnergy(),
        meta || loadJSON(geo('solar')),
        sun
          ? null
          : fetch('geo/solar-hourly.bin').then((r) => {
              if (!r.ok) throw Error('solar');
              return r.arrayBuffer();
            }),
        demandContext.load(),
      ]);
      if (
        token !== renderKey ||
        !$('#modal').open ||
        !$('#modal').classList.contains('working')
      )
        return;
      grid = sites;
      meta = sMeta;
      if (!sun) sun = M.prepareSolar(meta, bytes);
      if (
        !grid.around ||
        !deskData.incidencias ||
        !deskData.kan ||
        !deskData.demand ||
        !deskData.utilities ||
        !deskData.terrain
      )
        throw Error('data');
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      if (
        token !== renderKey ||
        !$('#modal').open ||
        !$('#modal').classList.contains('working')
      )
        return;
      calculate();
      picks = picks.filter(getRow).slice(0, 4);
      mount();
    } catch (e) {
      console.error(e);
      modal(
        title(),
        `<p>${t('No se pudo analizar la red y la producción solar. Revisa la conexión y vuelve a intentarlo.', 'Ezin izan dira sarea eta eguzki-ekoizpena aztertu. Egiaztatu konexioa eta saiatu berriz.')}</p><button class="primary" data-act="energy">${t('Reintentar', 'Saiatu berriz')}</button>`,
      );
    }
  }
  function localOffer(code) {
    const active = overrides[code] || {},
      id = active.station;
    const ans = active.quotes?.[id]?.[p.mw];
    return {
      station: id,
      node: id,
      mw: ans ? p.mw : null,
      length: active.lengths?.[id],
      ...ans,
    };
  }
  function calculate() {
    load = M.loadShape(p, actual?.vals);
    const rows = rankProject({
      ...project,
      power: p.mw * 1000,
      vehicle: project.mustTurn ? project.vehicle : 'none',
    });
    result = M.rank(
      rows.map((r) =>
        M.make(
          r,
          p,
          load,
          sun,
          grid,
          localOffer(r.a.code),
          deskData.kan[r.a.code],
        ),
      ),
      p,
    );
  }
  function scenario() {
    return `<form id="eInputs">
 <div class="eFlex"><h3>${t('Demanda de la planta', 'Instalazioaren eskaria')}</h3>${B('reset', icon('rotate-ccw', 16) + '<span class="eSr">' + t('Restablecer escenario', 'Berrezarri agertokia') + '</span>')}</div>
 <div class="ePreset">${M.presets.map((m) => `<button type="button" data-e="mw:${m}" aria-pressed="${m === p.mw}">${m}<small>MW</small></button>`).join('')}</div>
 ${field('mw', t('Potencia solicitada', 'Eskatutako potentzia'), 'MW', actual ? actual.peak / 1000 : 0.001, 1000)}
 ${
   actual
     ? `<div class="eUploaded">${icon('chart-no-axes-combined', 18)}${caption()}<b>${num(actual.peak, 'kW')}</b>${B('removeCurve', t('Quitar curva', 'Kendu kurba'))}</div>`
     : `<label class="eField">${t('Horario de actividad', 'Lan-ordutegia')}${select('shift', shifts(), p.shift, t('Horario de actividad', 'Lan-ordutegia'))}</label>
 ${field('use', t('Carga durante el turno', 'Txandako karga'), '%', 0.01, 100)}`
 }
 <details><summary>${icon('chart-no-axes-combined')}${t('Curva horaria propia', 'Zure orduko kurba')}</summary>
 <p>${t('8.760 valores en kW, de enero a diciembre de 2023 en UTC. Se procesan solo en esta pestaña.', '8.760 balio kW-tan, 2023ko urtarriletik abendura UTCn. Fitxa honetan soilik prozesatuko dira.')}</p>
 ${B('template', t('Descargar ejemplo', 'Deskargatu adibidea'), 'download', 'eLink')}
 <label class="eUpload">${t('Importar CSV', 'Inportatu CSV')}<input type="file" id="eFile" accept=".csv,text/csv,text/plain"></label><p id="eErr" role="alert"></p></details>
 <div class="eAnnual"><span>${t('Consumo anual', 'Urteko kontsumoa')}</span><strong id="eUse">${compact(load.total)}</strong></div>
 <details><summary>${icon('sun')}${t('Cubierta y autoconsumo', 'Estalkia eta autokontsumoa')}</summary>
 <label class="eField">${t('Superficie de referencia', 'Erreferentziazko azalera')}${select('roof', { design: t('Nave del proyecto', 'Proiektuko nabea'), extend: t('Ensayar ampliación', 'Probatu handitzea') }, p.roof, t('Superficie de referencia', 'Erreferentziazko azalera'))}</label>
 <p>${t('La ampliación ensaya una nave mayor sin mover su centro ni su orientación, hasta el 50 % de la parcela o el límite conocido. Solo afecta al cálculo solar.', 'Handitzeak kokapena eta orientazioa mantentzen ditu, lursailaren % 50era edo muga ezagunera arte. Eguzki-kalkuluari soilik eragiten dio.')}</p>
 ${field('cover', t('Cubierta útil', 'Estalki erabilgarria'), '%', 0, 100)}
 ${field('density', t('Densidad de paneles', 'Panelen dentsitatea'), 'Wp/m²', 1, 400)}
 ${field('pvRate', t('Instalación FV', 'FV instalazioa'), '€/kWp', 0, 20000)}
 ${field('maintenance', t('Mantenimiento anual', 'Urteko mantentzea'), '€/kWp', 0, 1000)}</details>
 <details><summary>${icon('plug-zap')}${t('Conexión y refuerzos', 'Konexioa eta indartzea')}</summary>
 <p>${t('Ejemplos editables. Deja en blanco las partidas sin presupuesto.', 'Adibide editagarriak. Utzi hutsik aurrekonturik gabeko partidak.')}</p>
 ${field('detour', t('Factor de recorrido', 'Ibilbide-faktorea'), '×', 1, 10)}
 ${field('lineRate', t('Obra de línea', 'Linearen obra'), '€/km', 0, 100000000)}
 ${field('plant', t('Equipos y posición', 'Ekipoak eta posizioa'), '€', 0, 1e10, true)}
 ${field('reinforce', t('Previsión de refuerzo', 'Indartzeko aurreikuspena'), '€', 0, 1e10, true)}
 <p>${t('Puedes sustituir estos importes en cada ficha.', 'Kopuruak fitxa bakoitzean ordezka ditzakezu.')}</p></details>
 <details><summary>${icon('calculator')}${t('Compra de energía', 'Energia-erosketa')}</summary>
 ${field('price', t('Precio variable', 'Prezio aldakorra'), '€/MWh', 0, 10000)}
 ${field('years', t('Horizonte', 'Epea'), t('años', 'urte'), 1, 35)}
 <p>${t('Precio constante. Sin retribución de excedentes ni término de potencia.', 'Prezio konstantea. Soberakinak eta potentzia-terminoa kanpo.')}</p></details>
 <div class="eProject"><strong>${icon('warehouse', 16)}${t('Mi proyecto', 'Nire proiektua')}</strong><span>${num(project.w)} × ${num(project.l)} m · ${num(project.power, 'kW')}</span>
 <p>${t('Se respetan sus requisitos, excepto la potencia del escenario.', 'Baldintzak errespetatzen dira, agertokiko potentzia izan ezik.')}</p>
 ${B('apply', t('Usar estos MW en mi proyecto', 'Erabili MW hauek proiektuan'), 'target', 'eLink')}
 ${B('project', t('Editar requisitos', 'Aldatu baldintzak'), 'settings-2', 'eLink')}</div>
 <p class="eInvalid" role="alert" hidden>${t('Revisa los valores del escenario.', 'Berrikusi agertokiaren balioak.')}</p>
 <button type="submit" class="primary eMobile">${t('Ver resultados', 'Ikusi emaitzak')}</button></form>`;
  }
  function mount() {
    modal(
      title(),
      `<div class="eWorkspace"><aside id="eLeft">${scenario()}</aside><div id="ePane"><div id="eTools"></div><div id="eTip" role="status"></div><section id="eBody" aria-live="polite"></section></div></div>`,
      'energy5',
    );
    const d = $('#modal');
    $('#modalTitle').insertAdjacentHTML('afterbegin', icon('zap', 21));
    $('#modalTitle').insertAdjacentHTML(
      'afterend',
      `<div class="eHeadTools">${B('method', t('Método y fuentes', 'Metodoa eta iturriak'), 'info', 'eMethod') + B('csv', 'CSV', 'download', 'secondary') + B('pdf', t('Informe PDF', 'PDF txostena'), 'file-down', 'primary')}</div>`,
    );
    d.querySelector('.inside').onclick = dispatch;
    d.querySelector('.eHeadTools').onclick = dispatch;
    wireForm();
    paint();
  }
  function wireForm() {
    const form = $('#eInputs');
    form.onsubmit = (e) => {
      e.preventDefault();
      if (readForm()) $('#modal').classList.remove('editing5');
    };
    form.oninput = (e) => {
      if (e.target.type === 'file') return;
      readForm();
    };
    form.querySelector('#eFile').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        if (file.size > 2e6) throw Error('length');
        const curve = M.loadCSV(await file.text());
        if (!form.isConnected) return;
        actual = curve;
        p.mw = Math.max(p.mw, Math.ceil(curve.peak) / 1000);
        remake();
      } catch (err) {
        $('#eErr').textContent = t(
          'CSV no válido. Usa la plantilla en UTC o una sola columna kW con 8.760 valores no negativos.',
          'CSV baliogabea. Erabili UTC txantiloia edo kW zutabe bakarra, 8.760 balio ez-negatiborekin.',
        );
        e.target.value = '';
      }
    };
  }
  function readForm() {
    const f = $('#eInputs'),
      bad = !f.checkValidity();
    $('#ePane').inert = bad;
    $('#ePane').classList.toggle('eStale', bad);
    $('.eInvalid').hidden = !bad;
    $$('.eHeadTools button').forEach((el) => (el.disabled = bad));
    if (bad) return false;
    for (const el of f.elements)
      if (el.name && Object.hasOwn(p, el.name))
        p[el.name] =
          el.type === 'number' && el.value !== '' ? Number(el.value) : el.value;
    write('energy5', p);
    calculate();
    $$('.ePreset button').forEach((el) =>
      el.setAttribute('aria-pressed', el.dataset.e === 'mw:' + p.mw),
    );
    $('#eUse').textContent = compact(load.total);
    paint(true);
    return true;
  }
  function remake() {
    const top = $('#eLeft').scrollTop,
      opened = $$('#eInputs details').map((el) => el.open);
    $('#eLeft').innerHTML = scenario();
    $$('#eInputs details').forEach((el, i) => (el.open = opened[i]));
    $('#eLeft').scrollTop = top;
    wireForm();
    readForm();
  }
  function comparisonSeed() {
    if (view === 'detail') {
      const seed = [...new Set([focusCode, ...picks])];
      if (seed.length < 2) {
        const next = good().find((x) => x.a.code !== focusCode);
        if (next) seed.push(next.a.code);
      }
      return seed.slice(0, 4);
    }
    return picks.length
      ? picks
      : filtered()
          .filter((x) => !x.missing && !x.excluded)
          .slice(0, 3)
          .map((x) => x.a.code);
  }
  function compareButton() {
    const seed = comparisonSeed();
    if (seed.length < 2)
      return picks.length === 1
        ? B('clear', t('Desmarcar · 1', 'Kendu · 1'), 'x', 'eLink')
        : '';
    return B(
      'compare',
      (!picks.length && view === 'list'
        ? t('Comparar primeras', 'Alderatu lehenengoak')
        : t('Comparar', 'Konparatu')) +
        ' · ' +
        seed.length,
      'columns-2',
      'eCompare',
    );
  }
  function paint(keep = false) {
    const el = $('#eBody'),
      prev = el.scrollTop;
    $('#eTip').textContent = '';
    const list = view === 'list',
      one = view === 'detail',
      com = view === 'compare';
    const selectBtn = compareButton();
    $('#eTools').innerHTML =
      `<div class="eToolbar">${B('edit', num(p.mw, 'MW'), 'sliders-horizontal', 'eMobile secondary')}
 ${list ? `<strong>${t('Selección de parcelas', 'Lursailen hautaketa')}</strong>` : B('back', t('Volver', 'Itzuli'), 'chevron-left', 'eLink')}<span class="eSpacer"></span>
 ${!list && !com ? B('list', t('Resultados', 'Emaitzak'), 'list', 'eLink') : ''}
 <span id="eSel">${!com && view !== 'method' ? selectBtn : ''}</span>${B('method', icon('info', 17) + '<span class="eSr">' + t('Método', 'Metodoa') + '</span>', '', 'eMobile')}</div>`;
    el.innerHTML = list
      ? `<div class="lEntry"><button class="lStart" data-act="lab:fromEnergy">${icon('factory', 18)}${t('Optimizar fábrica a 20 años', 'Fabrika 20 urterako optimizatu')}</button><button class="lText" data-act="lab:balance">${icon('chart-area', 17)}${t('Balance eléctrico', 'Balantze elektrikoa')}</button></div>` +
        listing()
      : one
        ? `<button type="button" class="lStart" data-act="lab:fromEnergy:${esc(focusCode)}">${icon('factory', 18)}${t('Optimizar esta implantación', 'Ezarpen hau optimizatu')}</button>` +
          detail(getRow(focusCode))
        : com
          ? comparison()
          : method();
    el.scrollTop = keep ? prev : list ? scroll : 0;
    if (list) wireList();
    if (one) wireDetail();
    const canReport = reportRows().length > 0;
    $('.eHeadTools [data-e="pdf"]').disabled = !canReport;
    $('.eHeadTools [data-e="csv"]').disabled = !(list
      ? filtered().length
      : canReport);
  }
  function smartSummary() {
    const eligible = good(),
      enough = eligible.filter((x) => x.status === 'enough').length;
    return `<div class="eStats">
 <div>${icon('warehouse', 19)}<span>${t('Preselección', 'Aurrez hautatuta')}</span><b>${eligible.length}<small> / ${result.rows.length}</small></b></div>
 <div>${icon('plug-zap', 19)}<span>${t('Respuesta ≥ ', 'Erantzuna ≥ ') + num(p.mw, 'MW') + '¹'}</span><b>${enough}<small>${t('parcelas', 'lursail')}</small></b></div>
 <div>${icon('utility-pole', 19)}<span>${t('Datos del gestor', 'Kudeatzailearen datuak')}</span><b>${t('Consultar', 'Kontsultatu')}</b></div></div>
 ${info('circle-alert', t('¹ Solo cuentan las respuestas suficientes que registras. La ficha y el CSV distinguen el margen CNMC cercano de la capacidad de la referencia cartográfica. 0* indica que se deben consultar posibles refuerzos.', '¹ Erregistratu dituzun erantzun nahikoak soilik. Fitxak eta CSVak gertuko CNMC marjina eta mapako erreferentziaren ahalmena bereizten dituzte. 0* markarekin galdetu indartzeko aukerei.') + ' · ' + esc(deskData.demand.date))}`;
  }
  function listing() {
    const count = good().length;
    return `${smartSummary()}<div class="eFilters">
 <label>${icon('search', 16)}<input type="search" value="${esc(needle)}" aria-label="${t('Buscar parcelas', 'Bilatu lursailak')}" placeholder="${t('Parcela, municipio o subestación', 'Lursaila, udalerria edo azpiestazioa')}"></label>
 ${select('scope', { good: t('Candidatas', 'Hautagaiak') + ' · ' + count, star: t('CNMC cercana · marca 0*', 'Gertuko CNMC · 0* marka'), verified: t('Dato suficiente', 'Datu nahikoa'), out: t('Excluidas', 'Baztertuak') + ' · ' + (result.rows.length - count), all: t('Todas', 'Guztiak') }, scope, t('Filtrar parcelas', 'Iragazi lursailak'))}
 ${select('order', { cost: t('Prioridad de estudio', 'Azterketa-ordena'), solar: t('Más autoconsumo', 'Autokontsumo handiena'), line: t('Menor coste de línea', 'Linearen kostu txikiena'), capex: t('Menor inversión', 'Inbertsio txikiena') }, order, t('Ordenar por', 'Ordenatu'))}
 </div><div id="eList">${entries()}</div>`;
  }
  function wireList() {
    const q = $('.eFilters input'),
      s = $('.eFilters [name="scope"]'),
      o = $('.eFilters [name="order"]');
    q.oninput =
      s.onchange =
      o.onchange =
        () => {
          needle = q.value;
          scope = s.value;
          order = o.value;
          scroll = 0;
          $('#eList').innerHTML = entries();
          $('#eSel').innerHTML = compareButton();
          $('.eHeadTools [data-e="csv"]').disabled = !filtered().length;
          $('.eHeadTools [data-e="pdf"]').disabled = !reportRows().length;
        };
  }
  const star = (x) => (x.station?.star ? '<i class="eStar">0*</i>' : '');
  const pick = (x) =>
    `<button type="button" data-e="pick:${esc(x.a.code)}" aria-label="${esc(t('Comparar', 'Konparatu') + ' ' + x.a.title + ' ' + x.a.ref)}" aria-pressed="${picks.includes(x.a.code)}" class="ePick">${icon('check', 15)}</button>`;
  function entries() {
    const items = filtered();
    const max = Math.max(1, ...items.map((x) => x.bal?.self || 0));
    const empty = `<div class="empty">${icon('list-filter', 28)}<b>${t('Sin coincidencias', 'Bat-etortzerik gabe')}</b>${B('all', t('Revisar todas las parcelas', 'Berrikusi lursail guztiak'), 'list', 'secondary')}</div>`;
    return `<div class="eListNote">${items.length} ${t('resultados', 'emaitza')} · ${footNote()}</div>
 <div class="eColumns eCols"><span></span><span>${t('Parcela', 'Lursaila')}</span><span>${t('Referencia cartográfica', 'Mapako erreferentzia')}</span><span>${t('Obra de línea', 'Linearen obra')}</span><span>${t('Autoconsumo/año', 'Autokontsumoa/urte')}</span><span>${t('Coste', 'Kostua')} · ${p.years} ${t('años', 'urte')}</span><span></span></div>
 ${
   items.length
     ? items
         .map(
           (x, i) => `<div class="eUnit">${pick(x)}
 <button class="eRow eCols" type="button" data-e="detail:${esc(x.a.code)}"><span></span>
 <span class="eIdentity">${thumbnail(x.a)}<span><b>${parcelName(x.a)}</b><small>${esc(town(x.a.city))} · ${area(x.a.area)}</small></span></span>
 <span class="eNode"><b>${esc(x.station?.name || '—')} ${star(x)}</b><small>${distance(x.station?.distance)}${x.record ? ' · ' + num(x.record.qty / 1000, 'MW') : ''}</small></span>
 <span class="eLine"><b>${money(x.line)}</b><small>${num(x.length, 'km')}</small></span>
 <span class="eGen"><b>${energy(x.bal?.self)}</b><small>${num(x.bal?.share, '%')} ${t('del uso', 'kontsumotik')}</small><i style="--pct:${((x.bal?.self || 0) * 100) / max}%"></i></span>
 <span class="eTotal"><b>${short(x.cost)}</b><small>${x.status === 'enough' ? textStatus(x.status) : x.excluded || x.missing ? t('Revisar', 'Berrikusi') : num(x.kWp, 'kWp', 0)}</small></span>${icon('chevron-right', 15)}
 ${x.excluded || x.missing ? '<em>' + esc(desc(x)) + '</em>' : ''}</button></div>`,
         )
         .join('')
     : empty
 }`;
  }

  const metric = (name, value, note = '') =>
    `<div><span>${name}</span><b>${value}</b>${note ? '<small>' + note + '</small>' : ''}</div>`;
  const pair = (n, v) => `<div><dt>${n}</dt><dd>${v}</dd></div>`;
  const heading = (ic, label) => `<h3>${icon(ic, 18)}${label}</h3>`;
  function chart(x) {
    if (!x.bal) return '';
    const b = M.energyBalance(load, x.sun.solar, x.kWp, true);
    const months = t(
      'Ene Feb Mar Abr May Jun Jul Ago Sep Oct Nov Dic',
      'Urt Ots Mar Api Mai Eka Uzt Abu Ira Urr Aza Abe',
    ).split(' ');
    const max = Math.max(0.001, ...b.monthly.map((m) => m.prod));
    return `<div class="eChart"><div class="eLegend"><span>${t('Autoconsumo', 'Autokontsumoa')}</span><span>${t('Excedentes', 'Soberakinak')}</span><b>${t('Máx.', 'Geh.')} ${energy(max)}</b></div>
 <div class="eBars">${b.monthly.map((m, i) => `<button type="button" class="eBar" data-e="month:${i}" aria-label="${months[i] + ' · ' + energy(m.self) + ' / ' + energy(m.prod)}" aria-pressed="false"><span><i style="height:${(m.prod * 100) / max}%"><i style="height:${m.prod ? Math.min((m.self / m.prod) * 100, 100) : 0}%"></i></i></span><small>${months[i]}</small></button>`).join('')}</div>
 <div id="eMonth">${t('Pulsa un mes para ver su balance en MWh.', 'Sakatu hilabete bat balantzea MWh-tan ikusteko.')}</div></div>`;
  }
  const nodeInfo = (
    x,
  ) => `<div class="eBlock">${heading('utility-pole', t('Alternativas de conexión', 'Konexio-aukerak'))}
 <p>${t('Elige una subestación como referencia para la distancia y el coste. La asignación depende del gestor.', 'Aukeratu azpiestazioa distantzia eta kostua kalkulatzeko. Kudeatzaileak erabakitzen du esleipena.')}</p>
 <div class="eStationList">${x.stations.map((s) => `<button data-e="station:${s.id}" type="button" aria-pressed="${s.id === x.station.id}"><span>${esc(s.name)}${s.star ? '<i class="eStar">0*</i>' : ''}<small>${s.kv.length ? s.kv.map((k) => fmt(k)).join(' / ') + ' kV' : t('Tensión sin confirmar', 'Tentsioa egiaztatu gabe')}</small></span><b>${distance(s.distance)}</b></button>`).join('')}</div>
 ${
   x.station
     ? `<dl>${pair(t('Máximo firme publicado', 'Argitaratutako maximo irmoa'), demandContext.margin(x.station.firm))}${pair(t('Déficit frente al máximo publicado', 'Gabezia argitaratutako maximoarekiko'), num(x.station.firm == null ? null : Math.max(0, p.mw - x.station.firm), 'MW'))}
 ${pair(t('Línea AT más próxima', 'Hurbileneko GT linea'), esc(x.wire?.line?.name || x.wire?.line?.id || '—') + ' · ' + distance(x.wire?.distance))}</dl>
 <details><summary>${t('Consultar capacidad en origen', 'Ahalmena jatorrian kontsultatu')}</summary>${x.station.points.map((q) => `<p><b>${esc(q.name)}</b> · ${q.id}<br>${num(q.availableMW, 'MW')} ${q.zeroStar ? '0*' : ''} · ${t('Ocupada', 'Okupatuta')} ${num(q.occupiedMW, 'MW')} · ${t('Pendiente', 'Zain')} ${num(q.pendingMW, 'MW')}</p>`).join('')}${dsrc(deskData.demand.url, 'i-DE · ' + deskData.demand.date)}</details>`
     : ''
 }
 ${demandContext.panel(x.a)}
 ${x.n?.fact ? `<p>${esc(evidenceTxt(x.n.fact))} ${dsrc(x.n.fact.url, t('Fuente', 'Iturria'))}</p>` : ''}
 ${x.record ? `<p><strong>${num(x.record.qty / 1000, 'MW')} · ${esc(x.record.date)}</strong> · ${esc(x.record.source)}</p>` : ''}
 <details id="eRecord"><summary>${t('Registrar respuesta del gestor', 'Erregistratu kudeatzailearen erantzuna')}</summary>
 <p>${t('Se comparte con Mi proyecto en este navegador. Registra la potencia de esta parcela, no la del polígono.', 'Nire proiektuarekin partekatzen da nabigatzailean. Erregistratu lursailaren potentzia, ez industrialdearena.')}</p>
 <form id="eEvidence">${field('power', t('Potencia comunicada', 'Jakinarazitako potentzia'), 'MW', 0, 1000, false, { power: x.record ? x.record.qty / 1000 : '' })}
 <label class="eField">${t('Fuente o expediente', 'Iturria edo espedientea')}<input name="source" required maxlength="100" pattern=".*\\S.*" value="${esc(x.record?.source || '')}"></label>
 <label class="eField">${t('Fecha', 'Data')}<input type="date" name="date" required max="${new Date().toISOString().slice(0, 10)}" value="${esc(x.record?.date || new Date().toISOString().slice(0, 10))}"></label>
 <button class="primary">${t('Guardar respuesta', 'Gorde erantzuna')}</button>${x.record ? B('delPower', t('Borrar respuesta', 'Ezabatu erantzuna'), 'x', 'eLink') : ''}</form></details>
 </div>`;
  function financial(x) {
    const manual = localOffer(x.a.code);
    const patch = x.current ? manual : { length: manual.length };
    return `<div class="eBlock">${heading('calculator', t('Inversión y energía', 'Inbertsioa eta energia'))}
 <dl>${pair(t('Línea estimada', 'Estimatutako linea') + ' · ' + num(x.length, 'km'), money(x.line))}
 ${pair(t('Instalación solar', 'Eguzki-instalazioa'), money(x.pv))}
 ${pair(t('Equipos y posición', 'Ekipoak eta posizioa'), x.plant == null ? missing() : money(x.plant))}
 ${pair(t('Refuerzo', 'Indartzea'), x.reinforce == null ? missing() : money(x.reinforce))}
 ${pair(t('Inversión comparable', 'Inbertsio alderagarria'), money(x.capex))}
 ${pair(t('Compra anual', 'Urteko erosketa'), money(x.purchased))}
 ${pair(t('Mantenimiento anual', 'Urteko mantentzea'), x.bal ? money(x.kWp * p.maintenance) : '—')}
 ${pair(t('Coste comparable', 'Kostu alderagarria') + ' · ' + num(p.years, t('años', 'urte')), money(x.cost))}
 ${x.complete ? pair(t('Con equipos y refuerzo', 'Ekipoak eta indartzea barne'), money(x.fullCost)) : ''}
 ${pair(t('Ahorro operativo FV/año', 'FV aurrezki garbia/urte'), money(x.saving))}
 ${pair(t('Retorno simple FV', 'FV itzulera sinplea'), x.roi ? num(x.roi, t('años', 'urte')) : '—')}</dl>
 <p>${footNote()}</p>
 ${
   x.station
     ? `<details><summary>${t('Ajustar presupuesto de esta parcela', 'Doitu lursail honen aurrekontua')}</summary><p>${t('La longitud propia corresponde a la subestación seleccionada. Equipos y refuerzo se aplican solo a la demanda actual. Deja en blanco para usar el escenario general.', 'Luzera aukeratutako azpiestazioarena da. Ekipoak eta indartzea oraingo eskariari dagozkio. Utzi hutsik agertoki orokorra erabiltzeko.')}</p>
 <form id="eOffer">${field('length', t('Longitud de proyecto', 'Proiektuaren luzera'), 'km', 0, 1000, true, patch)}
 ${field('plant', t('Equipos y posición', 'Ekipoak eta posizioa'), '€', 0, 1e10, true, patch)}
 ${field('reinforce', t('Refuerzo', 'Indartzea'), '€', 0, 1e10, true, patch)}
 <button class="primary">${t('Aplicar a la parcela', 'Aplikatu lursailari')}</button>${B('clearOffer', t('Quitar ajustes', 'Kendu doikuntzak'), 'rotate-ccw', 'eLink')}</form></details>`
     : ''
 }</div>`;
  }
  function detail(x) {
    if (!x) return listing();
    return `<div class="eDetailHead">${thumbnail(x.a)}<div><h2>${parcelName(x.a)}</h2><p>${esc(town(x.a.city))} · ${area(x.a.area)} · ${esc(x.a.code)}</p></div>
 <div class="eSpacer"></div>${pick(x)}${x.station ? B('map', t('Ver red', 'Ikusi sarea'), 'map', 'secondary') : ''}</div>
 ${info('circle-alert', '<b>' + textStatus(x.status) + ' · ' + num(p.mw, 'MW') + '</b> ' + esc(desc(x)))}
 <div class="eDetailGrid"><div>${nodeInfo(x)}
 <div class="eBlock">${heading('file-text', t('Consulta a la distribuidora', 'Banatzaileari kontsulta'))}
 <p>${t('Prepara la consulta con la referencia, potencia, horario y datos de autoconsumo.', 'Prestatu kontsulta erreferentziarekin, potentziarekin, ordutegiarekin eta autokontsumo-datuekin.')}</p>
 ${B('request', t('Descargar solicitud', 'Deskargatu eskaera'), 'download', 'secondary')} ${B('study', t('Ficha de implantación', 'Ezarpen-fitxa'), 'warehouse', 'eLink')}</div>
 </div><div><div class="eBlock">${heading('sun', t('Autoconsumo en cubierta', 'Estalkiko autokontsumoa'))}
 ${
   x.bal
     ? `<div class="eSolarStats">${metric(t('Fotovoltaica', 'Fotovoltaikoa'), num(x.kWp, 'kWp'))}${metric(t('Demanda cubierta', 'Eskari estalia'), num(x.bal.share, '%'))}</div>
 ${chart(x)}<dl>
 ${pair(t('Cubierta de cálculo', 'Kalkulurako estalkia'), area(x.area))}${pair(t('Paneles', 'Panelak'), area((x.area * p.cover) / 100))}
 ${pair(t('Rendimiento zonal', 'Eremuaren errendimendua'), num(x.sun.annual, 'kWh/kWp'))}
 ${pair(t('Producción anual', 'Urteko ekoizpena'), energy(x.bal.prod))}
 ${pair(t('Consumo directo', 'Zuzeneko kontsumoa'), energy(x.bal.self) + ' · ' + pct(x.bal.used))}
 ${pair(t('Excedentes', 'Soberakinak'), energy(x.bal.exports))}
 ${pair(t('Energía de red', 'Sareko energia'), energy(x.bal.imports))}
 </dl><p>${t('La FV reduce la compra anual. Se mantiene la solicitud de', 'FVak urteko erosketa murrizten du. Eskaria mantentzen da')} ${num(p.mw, 'MW')}. ${dsrc(x.sun.url, 'PVGIS · ' + x.a.title)}</p>`
     : `<p>${t('Sin cubierta comprobada o sin perfil solar.', 'Estalki egiaztaturik edo eguzki-profilik gabe.')}</p>`
 }</div>
 ${financial(x)}</div></div>`;
  }
  function wireDetail() {
    const x = getRow(focusCode);
    if (!x) return;
    const e = $('#eEvidence'),
      f = $('#eOffer');
    if (e)
      e.onsubmit = (event) => {
        event.preventDefault();
        const obj = Object.fromEntries(new FormData(e));
        (verifications[focusCode] ??= {}).power = {
          qty: +obj.power * 1000,
          source: obj.source.trim(),
          date: obj.date,
        };
        saveEvidence();
      };
    if (f)
      f.onsubmit = (event) => {
        event.preventDefault();
        const obj = Object.fromEntries(new FormData(f));
        const length = obj.length === '' ? null : +obj.length;
        if (length != null && length + 0.0001 < x.station.distance / 1000) {
          const el = f.querySelector('[name="length"]');
          el.setCustomValidity(
            t(
              'La longitud es inferior a la distancia directa.',
              'Luzera zuzeneko distantzia baino txikiagoa da.',
            ),
          );
          el.reportValidity();
          el.oninput = () => el.setCustomValidity('');
          return;
        }
        const entry = (overrides[focusCode] ??= {});
        entry.station = x.station.id;
        (entry.lengths ??= {})[entry.station] = length;
        ((entry.quotes ??= {})[entry.station] ??= {})[p.mw] = {
          plant: obj.plant === '' ? null : +obj.plant,
          reinforce: obj.reinforce === '' ? null : +obj.reinforce,
        };
        saveOffer();
      };
  }
  function saveEvidence() {
    write('confirm-v3', verifications);
    calculate();
    paint(true);
    if (tab === 'study') recomputeProject();
  }
  function saveOffer() {
    write('energy-plots5', overrides);
    calculate();
    paint(true);
  }
  function comparison() {
    const arr = chosenRows();
    const row = (n, fn, cl = '') =>
      `<div class="eCompareLine ${cl}"><span>${n}</span>${arr.map((x) => `<div>${fn(x)}</div>`).join('')}</div>`;
    const byCost = arr
      .filter((x) => !x.missing && !x.excluded)
      .sort((a, b) => a.cost - b.cost);
    const baseline = byCost[0];
    return `<div class="eFlex"><h2>${t('Comparativa energética', 'Energia-alderaketa')}</h2>${B('clear', t('Vaciar selección', 'Hustu hautaketa'), 'x', 'eLink')}</div>
 <p class="eIntro">${num(p.mw, 'MW')} · ${caption()} · ${energy(load.total)} / ${t('año', 'urte')}</p>
 ${baseline ? info('info', `<b>${parcelName(baseline.a)}</b> ${t('tiene el menor coste parcial entre las candidatas seleccionadas.', 'aukeratutako hautagaien arteko kostu partzial txikiena du.')} ${footNote()}`) : info('circle-alert', t('Revisa los motivos de exclusión.', 'Berrikusi baztertzeko arrazoiak.'))}
 <div class="eWide" role="region" aria-label="${t('Comparativa', 'Alderaketa')}" tabindex="0"><div class="eMatrix" style="--n:${arr.length}">
 ${row(t('Parcela', 'Lursaila'), (x) => B('detail:' + x.a.code, thumbnail(x.a) + '<b>' + parcelName(x.a) + '</b>', '', 'eNameBtn'), 'eFirst')}
 ${row(t('Estado', 'Egoera'), (x) => (x.excluded || x.missing ? esc(desc(x)) : textStatus(x.status)))}
 ${row(t('Potencia registrada', 'Erregistratutako potentzia'), (x) => (x.record ? num(x.record.qty / 1000, 'MW') : t('Sin respuesta', 'Erantzunik gabe')))}
 ${row(t('Referencia cartográfica', 'Mapako erreferentzia'), (x) => esc(x.station?.name || '—') + ' ' + star(x))}
 ${row(t('Distancia directa', 'Distantzia zuzena'), (x) => distance(x.station?.distance))}
 ${row(t('Capacidad firme máx.', 'Gehieneko ahalmen irmoa'), (x) => demandContext.margin(x.station?.firm))}
 ${row(t('CNMC cercana · demanda', 'Gertuko CNMC · eskaria'), (x) => esc(demandContext.line(x.a)))}
 ${row(t('Longitud estimada', 'Luzera zenbatetsia'), (x) => num(x.length, 'km'))}
 ${row(t('Obra de línea', 'Linearen obra'), (x) => money(x.line))}
 ${row(t('Refuerzo', 'Indartzea'), (x) => (x.reinforce == null ? missing() : money(x.reinforce)))}
 ${row(t('Equipos y posición', 'Ekipoak eta posizioa'), (x) => (x.plant == null ? missing() : money(x.plant)))}
 ${row(t('Campo solar', 'Eguzki-eremua'), (x) => num(x.kWp, 'kWp'))}
 ${row(t('Inversión FV', 'FV inbertsioa'), (x) => money(x.pv))}
 ${row(t('Producción anual', 'Urteko ekoizpena'), (x) => energy(x.bal?.prod))}
 ${row(t('Autoconsumo anual', 'Urteko autokontsumoa'), (x) => energy(x.bal?.self))}
 ${row(t('Cobertura de demanda', 'Eskariaren estaldura'), (x) => num(x.bal?.share, '%'))}
 ${row(t('Ahorro FV anual', 'Urteko FV aurrezkia'), (x) => money(x.saving))}
 ${row(t('Compra anual', 'Urteko erosketa'), (x) => money(x.purchased))}
 ${row(t('Inversión comparable', 'Inbertsio alderagarria'), (x) => money(x.capex))}
 ${row(t('Coste parcial', 'Kostu partziala') + ' · ' + num(p.years, t('años', 'urte')), (x) => money(x.cost), 'eStrong')}
 ${row(t('Diferencia con la menor', 'Txikienarekiko aldea'), (x) => (x.excluded || x.missing || !baseline ? '—' : money(x.cost - baseline.cost)))}
 ${row(t('Con equipos y refuerzo', 'Ekipoak eta indartzea barne'), (x) => (x.complete ? money(x.fullCost) : missing()))}
 ${row(t('Selección', 'Hautaketa'), (x) => B('pick:' + x.a.code, t('Quitar', 'Kendu'), 'x', 'eLink'))}
 </div></div>`;
  }

  function method() {
    const refs = [
      [
        'https://www.boe.es/buscar/act.php?id=BOE-A-2013-13767#a25',
        'RD 1048/2013 · art. 25',
      ],
      [
        'https://www.boe.es/buscar/act.php?id=BOE-A-2015-13488#ai',
        'IET/2660/2015 · TI-18UY · TI-16UY',
      ],
      [
        'https://www.eve.eus/assets/media/4-2023-03-22-Ejemplos-Autoconsumo.pdf#page=5',
        'EVE · 2023 · 279 kWp',
      ],
      [meta.manual, 'JRC · PVGIS 5.3'],
      [deskData.demand.url, 'i-DE · ' + deskData.demand.date],
      [deskData.demand.format, 'CNMC · BOE-A-2025-9913'],
      [
        'https://www.ree.es/es/clientes/consumidor/acceso-conexion/conoce-la-capacidad-de-acceso',
        'Red Eléctrica',
      ],
    ];
    return `<article class="eRead"><h2>${t('Cómo interpretar los resultados', 'Emaitzak nola interpretatu')}</h2>
 ${heading('target', t('Prioridad de estudio', 'Azterketa-ordena'))}
 <p>${t('Se comprueba el encaje de la nave y se aplican los requisitos guardados en Mi proyecto con la potencia elegida. El presupuesto de implantación se verifica por separado y conserva su partida de acometidas. Evita sumarla de nuevo. Una parcela preseleccionada sigue pendiente de estudio eléctrico.', 'Nabearen kokapena eta Nire proiektuko baldintzak egiaztatzen dira aukeratutako potentziarekin. Ezarpen-aurrekontua bereiz egiaztatzen da eta harguneen partida mantentzen du. Ez gehitu bi aldiz. Hautatutako lursailak azterketa elektrikoa behar du.')}</p>
 <p>${t('Primero aparecen las respuestas suficientes registradas por ti. En cada grupo se ordena de menor a mayor coste parcial en el horizonte elegido. La tabla permite cambiar de criterio. La barra solar compara los MWh autoconsumidos con el máximo mostrado.', 'Lehenik zuk erregistratutako erantzun nahikoak ageri dira. Talde bakoitza aukeratutako epeko kostu partzialaren arabera ordenatzen da. Beste irizpideak ere har ditzakezu. Eguzki-barrak autokontsumitutako MWh-ak bistaratutako gehienekoarekin alderatzen ditu.')}</p>
 ${heading('plug-zap', t('Acceso y refuerzo', 'Sarbidea eta indartzea'))}
 <p>${t('Se comparan tres referencias cartográficas próximas. Sirven solo para estimar la distancia y el coste orientativo de línea, no para asignar capacidad. Consulta al gestor los puntos, la potencia, los refuerzos y los plazos.', 'Hurbileko hiru erreferentzia kartografiko alderatzen dira. Distantzia eta linearen gutxi gorabeherako kostua kalkulatzeko besterik ez dira erabiltzen. Kontsultatu kudeatzaileari puntuak, potentzia, indartzeak eta epeak.')}</p>
 ${heading('sun', t('Balance de 8.760 horas · PVGIS, © Unión Europea, JRC', '8.760 orduko balantzea · PVGIS, © Europar Batasuna, JRC'))}
 <p>${t('PVGIS SARAH-3 aporta un punto representativo por polígono. Se ajusta el perfil horario de 2023 a las medias mensuales de 2005–2023. Silicio cristalino ventilado, 15° sur, pérdidas del 14 % y horizonte del terreno. Sin sombras locales, baterías ni ingresos por excedentes. La geometría ampliada conserva orientación, centro, proporciones y margen, sin comprobar de nuevo maniobras o estructura. Confirma edificabilidad y cubierta.', 'PVGIS SARAH-3k puntu adierazgarri bana ematen du industrialdeko. 2023ko orduko profila 2005–2023ko hileko batezbestekoetara egokitu da. Silizio kristalino aireztatua, hegoaldera 15°, % 14ko galerak eta lur-horizontea. Itzal lokalak, bateriak eta soberakinen diru-sarrerak kanpo. Handitzeak orientazioa, erdigunea, proportzioa eta tartea mantentzen ditu, maniobrak edo egitura berriz aztertu gabe. Egiaztatu eraikigarritasuna eta estalkia.')}</p>
 <p>${t('En cada hora se toma el mínimo entre producción y consumo. Cobertura es la fracción de demanda atendida y aprovechamiento es la fracción de producción consumida. Los turnos usan hora peninsular de 2023, sin festivos, con carga constante durante el turno y cero fuera. El archivo propio sustituye el horario y la carga.', 'Ordu bakoitzean ekoizpenaren eta kontsumoaren arteko txikiena hartzen da. Estaldura hornitutako eskariaren zatia da eta aprobetxamendua kontsumitutako ekoizpenaren zatia. Txandek 2023ko penintsulako ordua erabiltzen dute, jaiegunik gabe. Karga konstantea da lanaldian eta zero kanpoan. Zure fitxategiak ordutegia eta karga ordezkatzen ditu.')}</p>
 ${heading('calculator', t('Costes de escenario', 'Agertokiaren kostuak'))}
 <p>${t('La obra de línea es distancia × factor de recorrido × €/km, salvo longitud propia. Los valores iniciales de 250.000 €/km, 750 €/kWp, 6 €/kWp al año y 95 €/MWh son hipótesis ilustrativas. La tensión y el presupuesto requieren un estudio específico para cada demanda. Como contexto, la orden de 2015 recoge referencias retributivas históricas de 151.049 y 445.842 €/km para dos tipos de línea subterránea. El EVE documenta un caso de 279 kWp en 2023. Sustituye los ejemplos por presupuestos actuales.', 'Linearen obra distantzia × ibilbide-faktorea × €/km da, zure luzera eman ezean. Hasierako 250.000 €/km, 750 €/kWp, urteko 6 €/kWp eta 95 €/MWh adibideak dira. Eskari bakoitzak tentsioa eta aurrekontua aztertzea eskatzen du. 2015eko aginduak lurpeko bi linea motatarako 151.049 eta 445.842 €/km-ko ordainsari-erreferentzia historikoak ditu. EEEk 279 kWp-ko kasu bat argitaratu zuen 2023an. Sartu gaurko aurrekontuak.')}</p>
 <p>${t('Coste parcial = inversión comparable + años × (compra anual + mantenimiento FV). La inversión reúne obra de línea y FV. Equipos y refuerzo se añaden por separado solo cuando hay un importe para todas las candidatas. El retorno simple divide el coste FV entre el ahorro anual tras mantenimiento. Sin descuento, degradación, IVA, financiación, costes fijos de potencia ni gastos administrativos.', 'Kostu partziala = inbertsio alderagarria + urteak × (urteko erosketa + FV mantentzea). Inbertsioak linearen obra eta FVa hartzen ditu. Ekipoak eta indartzea bereiz sartzen dira hautagai guztiek zenbatekoa badute. Itzulera sinplea FV kostua mantentzearen ondorengo urteko aurrezkiaz zatituta kalkulatzen da. Deskontua, degradazioa, BEZa, finantzaketa, potentzia-kostu finkoak eta administrazio-gastuak kanpo.')}</p>
 <div class="eLinks">${refs.map(([u, n]) => dsrc(u, n)).join('')}</div></article>`;
  }
  const reportRows = () =>
    view === 'detail'
      ? [getRow(focusCode)].filter(Boolean)
      : view === 'compare'
        ? chosenRows()
        : picks.length
          ? chosenRows()
          : filtered().slice(0, 3);
  function saveFile(filename, body, mime = 'text/plain') {
    const link = document.createElement('a');
    link.download = filename;
    link.href = URL.createObjectURL(
      new Blob(['\uFEFF', body], { type: mime + ';charset=utf-8' }),
    );
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
  }
  function downloadCSV() {
    const rows = view === 'list' ? filtered() : reportRows();
    const header = [
      'ID',
      'Parcela',
      'Municipio',
      'MW',
      'Horario',
      'Demanda MWh',
      'Estado',
      'Observaciones',
      'MW propios',
      'Fecha propia',
      'Referencia cartográfica',
      'Código cartográfico',
      'Distancia m',
      'Máximo firme MW',
      'Estado máximo firme de la referencia cartográfica',
      'Marca 0* de la referencia cartográfica',
      ...demandContext.headings,
      'Recorrido km',
      'EUR/km',
      'Línea EUR',
      'Equipos EUR',
      'Refuerzo EUR',
      'Cubierta m²',
      'kWp',
      'kWh/kWp',
      'Producción MWh',
      'Autoconsumo MWh',
      'Cobertura %',
      'Excedente MWh',
      'Importación MWh',
      'EUR/MWh',
      'Inversión FV EUR',
      'Ahorro anual EUR',
      'Inversión comparable EUR',
      'Compra anual EUR',
      'Coste comparable EUR',
      'Años',
      'Coste con equipos y refuerzo EUR',
      'Excluido de coste comparable',
      'Consulta i-DE',
      'PVGIS',
      'i-DE',
    ];
    const table = rows.map((x) => [
      x.a.code,
      x.a.title + ' ' + x.a.ref,
      town(x.a.city),
      p.mw,
      caption(),
      load.total,
      textStatus(x.status),
      desc(x),
      x.record ? x.record.qty / 1000 : null,
      x.record?.date,
      x.station?.name,
      x.station?.id,
      x.station?.distance,
      x.station?.firm,
      Number.isFinite(x.station?.firm)
        ? t('Publicado', 'Argitaratua')
        : demandContext.none(),
      x.station?.points?.length
        ? demandContext.flagText(Number(x.station.star))
        : demandContext.none(),
      ...demandContext.cells(x.a),
      x.length,
      p.lineRate,
      x.line,
      x.plant,
      x.reinforce,
      x.area,
      x.kWp,
      x.sun?.annual,
      x.bal?.prod,
      x.bal?.self,
      x.bal?.share,
      x.bal?.exports,
      x.bal?.imports,
      p.price,
      x.pv,
      x.saving,
      x.capex,
      x.purchased,
      x.cost,
      p.years,
      x.fullCost,
      costNote(),
      deskData.demand.date,
      x.sun?.url,
      deskData.demand.url,
    ]);
    const cell = (v) =>
      '"' +
      (typeof v === 'number'
        ? String(+v.toFixed(5)).replace('.', ',')
        : String(v ?? '')
            .replace(/^(\s*[=+@-])/, "'$1")
            .replaceAll('"', '""')) +
      '"';
    saveFile(
      'ArabaLur-energia-' + p.mw + 'MW.csv',
      [header, ...table].map((a) => a.map(cell).join(';')).join('\r\n'),
      'text/csv',
    );
  }
  function requestTxt(x) {
    const ref = x.a.title + ' · ' + x.a.ref + ' · ' + town(x.a.city);
    saveFile(
      'ArabaLur-' + x.a.code + '.txt',
      [
        t(
          'Consulta preliminar de acceso y conexión de demanda',
          'Eskariaren sarbide eta konexioari buruzko aurretiko kontsulta',
        ),
        '',
        ref,
        t('Referencias catastrales', 'Katastro-erreferentziak') +
          ' · ' +
          (x.a.check?.cad?.map((a) => a[0]).join(', ') || '—'),
        t('Potencia solicitada', 'Eskatutako potentzia') +
          ' · ' +
          num(p.mw, 'MW'),
        caption() + ' · ' + energy(load.total) + ' / ' + t('año', 'urte'),
        t('Autoconsumo previsto', 'Aurreikusitako autokontsumoa') +
          ' · ' +
          num(x.kWp, 'kWp') +
          ' · ' +
          energy(x.bal?.self) +
          ' / ' +
          t('año', 'urte'),
        '',
        t(
          'Solicitamos que nos indiquen el punto de conexión posible, la potencia firme, la tensión, los refuerzos necesarios y el plazo estimado. Rogamos detallar el presupuesto de extensión, posición, transformación y refuerzos, y las condiciones para el autoconsumo.',
          'Adierazi konexio-puntua, potentzia irmoa, tentsioa, beharrezko indartzeak eta aurreikusitako epea. Zehaztu hedapenaren, posizioaren, transformazioaren eta indartzeen aurrekontua eta autokontsumorako baldintzak.',
        ),
        x.station
          ? t(
              'Como referencia geográfica hemos consultado',
              'Erreferentzia geografiko gisa kontsultatu dugu',
            ) +
            ' ' +
            x.station.name +
            ' · ' +
            x.station.id +
            '.'
          : '',
        '',
        t('Muchas gracias.', 'Eskerrik asko.'),
      ].join('\n'),
    );
  }
  async function dispatch(e) {
    const b = e.target.closest('[data-e]');
    if (!b) return;
    e.preventDefault();
    const [op, ...rest] = b.dataset.e.split(':'),
      k = rest.join(':'),
      x = getRow(focusCode);
    if (view === 'list') scroll = $('#eBody').scrollTop;
    switch (op) {
      case 'edit':
        $('#modal').classList.add('editing5');
        return;
      case 'mw': {
        const input = $('#eInputs [name="mw"]');
        input.value = k;
        if (!readForm()) input.reportValidity();
        return;
      }
      case 'removeCurve':
        actual = null;
        remake();
        return;
      case 'reset':
        p = M.defaults();
        actual = null;
        remake();
        return;
      case 'template':
        saveFile(
          'ArabaLur-8760.csv',
          'UTC;kW\r\n' +
            M.clock
              .map(
                (c, i) =>
                  c.iso +
                  ';' +
                  String(+load.hourly[i].toFixed(4)).replace('.', ','),
              )
              .join('\r\n'),
          'text/csv',
        );
        return;
      case 'apply':
        if (!$('#eInputs').reportValidity()) return;
        project.power = +(p.mw * 1000).toFixed(6);
        write('brief-v3', project);
        recomputeProject();
        remake();
        return;
      case 'project':
        refresh3(null, 'summary', true);
        return;
      case 'study':
        refresh3(focusCode, 'nets');
        return;
      case 'method':
        if (view !== 'method') {
          previous = view;
          view = 'method';
        } else view = previous || 'list';
        break;
      case 'all':
        needle = '';
        scope = 'all';
        scroll = 0;
        view = 'list';
        break;
      case 'list':
        view = 'list';
        break;
      case 'back':
        view =
          view === 'method'
            ? previous || 'list'
            : view === 'detail' && returnComparison && picks.length >= 2
              ? 'compare'
              : 'list';
        break;
      case 'detail':
        returnComparison = view === 'compare';
        view = 'detail';
        focusCode = k;
        break;
      case 'map':
        await redIndustrial.start(null, x.a);
        return;
      case 'request':
        requestTxt(x);
        return;
      case 'station':
        if (x.station.id === k) return;
        (overrides[focusCode] ??= {}).station = k;
        saveOffer();
        return;
      case 'clearOffer': {
        const entry = overrides[focusCode];
        if (entry) {
          delete entry.quotes?.[x.station.id]?.[p.mw];
          delete entry.lengths?.[x.station.id];
        }
        saveOffer();
        return;
      }
      case 'delPower':
        delete verifications[focusCode].power;
        saveEvidence();
        return;
      case 'month': {
        const m = M.energyBalance(load, x.sun.solar, x.kWp, true).monthly[+k];
        $$('.eBar').forEach((el) => el.setAttribute('aria-pressed', el === b));
        $('#eMonth').textContent =
          b.innerText.trim() +
          ' · ' +
          t('Producción', 'Ekoizpena') +
          ' ' +
          energy(m.prod) +
          ' · ' +
          t('Uso directo', 'Zuzeneko erabilera') +
          ' ' +
          energy(m.self) +
          ' · ' +
          t('Excedente', 'Soberakina') +
          ' ' +
          energy(m.prod - m.self);
        return;
      }
      case 'pick':
        if (picks.includes(k)) picks = picks.filter((i) => i !== k);
        else if (picks.length < 4) picks.push(k);
        else {
          const msg = $('#eTip');
          msg.textContent = t(
            'Máximo de cuatro parcelas. Desmarca una para continuar.',
            'Lau lursail gehienez. Desmarkatu bat jarraitzeko.',
          );
          return;
        }
        if (view === 'compare' && picks.length < 2) view = 'list';
        write('energy-picks5', picks);
        paint(true);
        return;
      case 'clear':
        picks = [];
        write('energy-picks5', []);
        view = 'list';
        break;
      case 'compare': {
        picks = comparisonSeed();
        if (picks.length < 2) {
          view = 'list';
          break;
        }
        write('energy-picks5', picks);
        view = 'compare';
        break;
      }
      case 'csv':
        downloadCSV();
        return;
      case 'pdf': {
        b.disabled = true;
        try {
          await energyReport({
            rows: reportRows(),
            p: { ...p },
            caption: caption(),
            load,
            foot: footNote(),
            textStatus,
            desc,
          });
        } catch (e) {
          console.error(e);
          $('#eTip').textContent = t(
            'Error al crear el informe. Prueba a exportar CSV.',
            'Errorea txostena sortzean. Saiatu CSV esportatzen.',
          );
        } finally {
          b.disabled = false;
        }
        return;
      }
      default:
        return;
    }
    paint();
  }
  let returnComparison = false;
  return { open, launch, toFactory: () => ({ ...p, custom: actual?.vals }) };
})();
