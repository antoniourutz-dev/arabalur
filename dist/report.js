'use strict';
let pdfLib = null;
async function createReport(r) {
  if (!r) return;
  const b =
    $('#modal .resultsFoot .primary') || $('#modal button[data-act="ds:pdf"]');
  if (b) b.disabled = true;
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
    let photo;
    if (r.a.thumb) {
      try {
        const im = new Image();
        im.src = 'thumb/' + r.a.thumb[0] + '.webp';
        await im.decode();
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 600;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(im, 0, 0, 600, 600);
        if (r.plan) {
          let svg = r.turn?.frames
            ? truckGraphic(r, 1)
            : r.v
              ? fitDrawing(r.plan, r.v, 'plan', true)
              : '';
          if (svg) {
            svg = svg
              .replace(/<image [^>]+\/>/, '')
              .replace('<svg ', '<svg width="600" height="600" ');
            const url = URL.createObjectURL(
              new Blob([svg], { type: 'image/svg+xml' }),
            );
            const layer = new Image();
            layer.src = url;
            await layer.decode();
            URL.revokeObjectURL(url);
            const ph = r.plan.photo;
            ctx.drawImage(
              im,
              0,
              0,
              im.naturalWidth,
              im.naturalHeight,
              (ph.x / r.plan.size + 0.5) * 600,
              (ph.y / r.plan.size + 0.5) * 600,
              (ph.w / r.plan.size) * 600,
              (ph.h / r.plan.size) * 600,
            );
            ctx.drawImage(layer, 0, 0);
          }
        }
        photo = canvas.toDataURL('image/jpeg', 0.9);
      } catch {}
    }
    const doc = buildReport(window.jspdf.jsPDF, r, photo);
    doc.save('ArabaLur-' + r.a.code.replace(/[^A-Z0-9_-]/gi, '') + '.pdf');
  } catch (e) {
    pdfLib = null;
    console.error(e);
    modal(
      t('Informe', 'Txostena'),
      '<p>' +
        t(
          'Error al crear el PDF. Vuelve a intentarlo o exporta los datos.',
          'Ezin izan da PDFa sortu. Saiatu berriro edo esportatu datuak.',
        ) +
        '</p>',
      '',
      dsB('export', 'CSV') + dsB('pdf', t('Reintentar', 'Saiatu berriro')),
    );
  } finally {
    if (b) b.disabled = false;
  }
}
function buildReport(PDF, r, photo) {
  const doc = new PDF({ unit: 'mm', format: 'a4', compress: true });
  const { a, d, v, cost, earth } = r,
    p = project,
    green = '#0a5847',
    text = '#182f2b',
    muted = '#465f58',
    orange = '#9c431a';
  const title = a.title + ' · ' + a.ref;
  const clean = (s) =>
    String(s ?? '')
      .replace(/[–—]/g, '-')
      .replace(/ /g, ' ')
      .replace(/[^\u0020-\u00ff€]/g, ' ');
  const put = (s, x, y, sz = 10, bold = false, color = text, width = 174) => {
    doc
      .setTextColor(color)
      .setFont('helvetica', bold ? 'bold' : 'normal')
      .setFontSize(sz);
    const lines = doc.splitTextToSize(clean(s), width);
    doc.text(lines, x, y, { lineHeightFactor: 1.27 });
    return lines.length * sz * 0.45;
  };
  const box = (x, y, w, h, fill = '#edf5f1') =>
    doc.setFillColor(fill).roundedRect(x, y, w, h, 2, 2, 'F');
  const link = (s, url, x, y) => {
    if (!/^https:\/\//.test(url)) return;
    put(s, x, y, 9, true, green);
    doc.link(x, y - 4, Math.min(70, doc.getTextWidth(clean(s)) + 2), 6, {
      url,
    });
  };
  const sep = (y) => doc.setDrawColor('#dce6e1').line(17, y, 193, y);
  const page = (i, name) => {
    if (i > 1) doc.addPage();
    box(13, 11, 184, 24, green);
    put('ArabaLur', 19, 21, 17, true, '#ffffff');
    put(
      t(
        'Estudio preliminar de implantación',
        'Ezarpenaren aurretiazko azterketa',
      ),
      19,
      29,
      10,
      false,
      '#def4e7',
    );
    put(
      new Date().toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid' }),
      167,
      21,
      10,
      true,
      '#ffffff',
    );
    put(i + ' / 3', 178, 29, 9, false, '#def4e7');
    put(name, 17, 47, 17, true, green);
    sep(279);
    put(
      a.code + '   /   ' + town(a.city) + '   /   GeoAraba · ' + sourceDate,
      17,
      286,
      8.5,
      false,
      muted,
    );
  };
  doc.setProperties({
    title: clean('ArabaLur · ' + title),
    author: 'ArabaLur',
  });
  page(1, t('Selección de parcela', 'Lursailaren hautaketa'));
  put(title, 17, 57, 13, true, text, 174);
  put(
    town(a.city) + ' · ' + area(a.area) + ' · ' + a.seller,
    17,
    65,
    10,
    false,
    muted,
  );
  if (photo) doc.addImage(photo, 'JPEG', 17, 72, 72, 72);
  else {
    box(17, 72, 72, 72);
    put(a.code, 22, 107, 11, true, green, 60);
  }
  put('IGN / PNOA · GeoAraba', 17, 149, 8, false, muted);
  put(
    r.score == null ? t('Excluida', 'Baztertuta') : r.score + ' / 100',
    97,
    82,
    20,
    true,
    r.score == null ? orange : green,
  );
  put(plans3()[p.sort] + ' · ' + area(p.w * p.l), 97, 90, 10, true, muted, 95);
  put(
    t('Nave', 'Nabea') +
      ' ' +
      [p.w, p.l, p.h].join(' × ') +
      ' m · ' +
      t('Margen', 'Tartea') +
      ' ' +
      p.m +
      ' m',
    97,
    98,
    9.5,
    false,
    text,
    95,
  );
  put(
    nodes()[p.node] +
      ' · ' +
      km(r.distKm) +
      ' ' +
      t('en línea recta', 'lerro zuzenean'),
    97,
    106,
    9.5,
    false,
    text,
    95,
  );
  put(
    (v ? cash(cost?.total) : '—') +
      ' · ' +
      t('escenario sin IVA', 'BEZik gabeko agertokia'),
    97,
    118,
    11,
    true,
    green,
    95,
  );
  put(
    t('Redes por confirmar', 'Egiaztatzeko sareak') +
      ' · ' +
      r.pending.length +
      '/' +
      r.needs.length,
    97,
    128,
    10,
    false,
    text,
    95,
  );
  put(turnText(r), 97, 137, 10, true, r.turn?.ok ? green : orange, 95);
  link(t('Abrir ficha de origen', 'Ireki jatorrizko fitxa'), a.url, 97, 148);
  let y = 159;
  if (r.reasons.length)
    y += put(reasonFor(r), 17, y, 10, true, orange, 174) + 3;
  else {
    y +=
      put(
        weightNames()
          .map((n, i) => n + ' ' + fmt(r.points[i]) + '/' + weights[p.sort][i])
          .join('   ·   '),
        17,
        y,
        9.5,
        true,
        green,
      ) + 4;
  }
  if (r.warning) y += put(evidenceTxt(r.warning), 17, y, 9, false, orange) + 3;
  y +=
    put(
      t(
        'La puntuación combina coste relativo, proximidad, documentación de redes, pendiente y giro. No equivale a una autorización ni garantiza disponibilidad.',
        'Puntuazioa kostu erlatiboaren, hurbiltasunaren, sareen, maldaren eta biraren araberakoa da. Ez da baimena eta ez du eskuragarritasuna bermatzen.',
      ),
      17,
      y,
      9.5,
      false,
      muted,
    ) + 6;
  put(t('Otras candidatas', 'Beste hautagai batzuk'), 17, y, 12, true, green);
  y += 8;
  for (const row of goodRows()
    .filter((x) => x.a.code !== a.code)
    .slice(0, 3)) {
    if (y > 233) break;
    sep(y - 4);
    put(row.a.title + ' · ' + row.a.ref, 17, y + 2, 9.5, true, text, 90);
    put(area(row.a.area), 107, y + 2, 9.5);
    put(cash(row.cost?.total), 138, y + 2, 9.5);
    put(row.score + '/100', 177, y + 2, 9.5, true, green);
    y += 12;
  }
  put(
    t('Requisitos de búsqueda', 'Bilaketa-baldintzak'),
    17,
    249,
    11,
    true,
    green,
  );
  put(
    [
      p.city || t('Todos los municipios', 'Udalerri guztiak'),
      t('Parcela mínima', 'Gutxieneko lurra') + ' ' + p.min + ' m²',
      t('Radio', 'Erradioa') + ' ' + (p.dist ? p.dist + ' km' : '—'),
      t('Pendiente máx.', 'Gehieneko malda') +
        ' ' +
        (p.grade ? p.grade + ' %' : '—'),
      p.avoid ? t('Evitar cruces', 'Saihestu gainjartzeak') : '',
      p.documented ? t('Redes documentadas', 'Sare dokumentatuak') : '',
      p.confirmed ? t('Capacidad verificada', 'Egiaztatutako ahalmena') : '',
      p.mustTurn ? t('Giro exigido', 'Bira behar da') : '',
    ]
      .filter(Boolean)
      .join(' · '),
    17,
    257,
    9.5,
    false,
    muted,
  );
  if (r.warning)
    link(t('Aviso de adjudicación', 'Esleipen-oharra'), r.warning.url, 17, 272);
  page(2, t('Inversión y terreno', 'Inbertsioa eta lurra'));
  box(17, 54, 176, 22);
  put(v ? cash(cost?.total) : '—', 22, 67, 16, true, green);
  put(
    t('Presupuesto', 'Aurrekontua') +
      ' · ' +
      (p.budget ? cash(p.budget) : t('Sin límite', 'Mugarik gabe')),
    100,
    63,
    10,
    true,
    text,
    87,
  );
  if (p.budget && v && cost)
    put(
      t('Margen', 'Tartea') + ' · ' + cash(p.budget - cost.total),
      100,
      71,
      10,
      false,
      muted,
    );
  y = 87;
  if (v && cost)
    for (const [n, amt, how] of costLines(r, p)) {
      put(n, 17, y, 10, true, text, 34);
      put(how, 55, y, 9.3, false, muted, 99);
      put(cash(amt), 157, y, 10, true, green, 38);
      sep(y + 4);
      y += 11;
    }
  else
    put(
      t(
        'Estimación incompleta. Revisa geometría y terreno.',
        'Zenbatespen osatugabea. Berrikusi geometria eta lurra.',
      ),
      17,
      y,
      10,
      false,
      orange,
    );
  put(scenarioNote(), 17, 170, 9.5, false, muted);
  const ref = deskData.refs?.[a.park];
  if (ref)
    link(
      t('Referencia histórica de Júndiz', 'Jundizko erreferentzia historikoa') +
        ' · ' +
        fmt(ref.min) +
        ' €/m² · ' +
        ref.year,
      ref.url,
      17,
      184,
    );
  put(
    t('Explanación horizontal', 'Berdinketa horizontala'),
    17,
    196,
    12,
    true,
    green,
  );
  if (d) {
    put(
      t('Pendiente', 'Malda') +
        ' ' +
        pct(d.grade) +
        ' · ' +
        fmt(d.lo) +
        ' - ' +
        fmt(d.hi) +
        ' m · ' +
        t('Cota objetivo', 'Helburuko kota') +
        ' ' +
        fmt(earth.z) +
        ' m',
      17,
      204,
      10,
    );
    put(
      t('Desmonte', 'Lur-erauzketa') +
        ' ' +
        fmt(earth.cut) +
        ' m³ · ' +
        t('Relleno', 'Betelana') +
        ' ' +
        fmt(earth.fill) +
        ' m³',
      17,
      212,
      10,
      true,
    );
    put(terrainCaution(), 17, 220, 9.4, false, muted);
    link('geoEuskadi · MDT 1 m', geoSource, 17, 240);
  } else put(t('Sin datos', 'Daturik gabe'), 17, 206);
  put(
    t('Planeamiento', 'Plangintza') + ' · ' + landNames(a),
    17,
    251,
    10,
    true,
    text,
  );
  put(
    t('Inundabilidad', 'Uholde-arriskua') +
      ' · ' +
      screening(a, 'flood') +
      '     ' +
      t('Suelos inventariados', 'Inbentariatutako lurrak') +
      ' · ' +
      screening(a, 'soil'),
    17,
    263,
    9.5,
    false,
    muted,
  );
  const proximity =
    typeof redIndustrial !== 'undefined' && redIndustrial.pdf(a);
  if (proximity) {
    put(proximity, 17, 274, 8.5, true, green);
    if (typeof location !== 'undefined' && location.protocol === 'https:') {
      const nearby = new URL(location.pathname, location.origin);
      nearby.searchParams.set('red', '1');
      nearby.searchParams.set('plot', a.code);
      if (eu) nearby.searchParams.set('lang', 'eu');
      doc.link(
        17,
        269,
        Math.min(174, doc.getTextWidth(clean(proximity)) + 2),
        6,
        { url: nearby.href },
      );
    }
  }
  page(
    3,
    t('Redes, acceso y comprobaciones', 'Sareak, sarbidea eta egiaztapenak'),
  );
  y = 57;
  for (const n of r.nets) {
    put(
      serviceName()[n.k] +
        ' · ' +
        fmt(n.qty) +
        ' ' +
        serviceUnit[n.k] +
        ' · ' +
        statusNet(n.state),
      17,
      y,
      10.5,
      true,
      n.blocked ? orange : green,
      146,
    );
    if (n.fact) link(t('Ver fuente', 'Ikusi iturria'), n.fact.url, 167, y);
    y +=
      6 +
      put(
        evidenceTxt(n.fact) ||
          t('Sin evidencia específica.', 'Datu zehatzik gabe.'),
        17,
        y + 6,
        9.2,
        false,
        muted,
      );
    if (n.user)
      y +=
        put(
          n.user.date +
            ' · ' +
            n.user.qty +
            ' ' +
            serviceUnit[n.k] +
            ' · ' +
            (n.user.source.length > 55
              ? n.user.source.slice(0, 52) + '...'
              : n.user.source),
          17,
          y + 1,
          8.8,
          true,
          text,
        ) + 2;
    y += 3.5;
  }
  y += put(gridNote(a), 17, y, 9.4, false, muted) + 2;
  link('i-DE · Consulta oficial', deskData.demand?.url, 17, y);
  link(t('Banda ancha', 'Banda zabala'), fiberSource, 80, y);
  y += 10;
  put(
    t('Maniobra', 'Maniobra') + ' · ' + vehicles()[p.vehicle],
    17,
    y,
    11,
    true,
    green,
  );
  y += 7;
  if (r.turn)
    y +=
      put(
        t('Portón propuesto', 'Proposatutako ataria') +
          ' ' +
          p.gate +
          ' m · ' +
          t('Radio', 'Erradioa') +
          ' ' +
          p.radius +
          ' m · ' +
          turnText(r) +
          '. ' +
          t(
            'Verificar el vado, la vía pública y el barrido real.',
            'Egiaztatu pasabidea, bide publikoa eta benetako ibilbidea.',
          ),
        17,
        y,
        9.5,
        false,
        muted,
      ) + 4;
  put(
    t('Próximas comprobaciones', 'Hurrengo egiaztapenak'),
    17,
    y,
    11,
    true,
    green,
  );
  y += 7;
  for (const n of checkList(r)) {
    y += put('- ' + n, 17, y, 9.3, false, text) + 2;
  }
  if (y > 277) console.warn('Report layout', y);
  return doc;
}
