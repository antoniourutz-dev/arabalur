import { zipSync, strToU8 } from '../vendor/zip.mjs';

const xml = (s) =>
  String(s ?? '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
const h = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const root = 'http://schemas.openxmlformats.org/';
function office(kind, files) {
  const base = kind === 'word' ? 'word/document.xml' : 'xl/workbook.xml',
    result = {};
  let types = `${h}<Types xmlns="${root}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>`;
  for (const [name, content] of Object.entries(files)) {
    const type =
      kind === 'word'
        ? 'wordprocessingml.document.main'
        : name === base
          ? 'spreadsheetml.sheet.main'
          : 'spreadsheetml.worksheet';
    if (!name.endsWith('.rels'))
      types += `<Override PartName="/${name}" ContentType="application/vnd.openxmlformats-officedocument.${type}+xml"/>`;
    result[name] = strToU8(h + content);
  }
  result['[Content_Types].xml'] = strToU8(types + '</Types>');
  result['_rels/.rels'] = strToU8(
    `${h}<Relationships xmlns="${root}package/2006/relationships"><Relationship Id="rel1" Type="${rel}/officeDocument" Target="${base}"/></Relationships>`,
  );
  return zipSync(result);
}
function letter(title, lines) {
  const paragraph = (s, size, bold, col) =>
    `<w:p><w:pPr><w:spacing w:after="170" w:line="304" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>${bold ? '<w:b/>' : ''}<w:color w:val="${col}"/><w:sz w:val="${size}"/></w:rPr><w:t xml:space="preserve">${xml(s)}</w:t></w:r></w:p>`;
  return office('word', {
    'word/document.xml': `<w:document xmlns:w="${root}wordprocessingml/2006/main"><w:body>${paragraph('ARABALUR   /   ARABA  ·  ÁLAVA', 19, true, '057057')}${paragraph(title, 36, true, '123B35')}${lines
      .filter(Boolean)
      .map((s) =>
        s.startsWith('##')
          ? paragraph(s.slice(2), 25, true, '057057')
          : paragraph(s, 22, false, '213A38'),
      )
      .join(
        '',
      )}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1080" w:bottom="1080" w:left="1250" w:right="1250"/></w:sectPr></w:body></w:document>`,
  });
}
function workbook(sheets) {
  const ns = root + 'spreadsheetml/2006/main';
  let entries = '',
    links = '',
    files = {};
  Object.entries(sheets).forEach(([name, rows], j) => {
    const n = j + 1;
    entries += `<sheet name="${xml(name)}" sheetId="${n}" r:id="rId${n}"/>`;
    links += `<Relationship Id="rId${n}" Type="${rel}/worksheet" Target="worksheets/sheet${n}.xml"/>`;
    files[`xl/worksheets/sheet${n}.xml`] =
      `<worksheet xmlns="${ns}"><cols><col min="1" max="1" width="48" customWidth="1"/><col min="2" max="6" width="33" customWidth="1"/></cols><sheetData>${rows
        .map(
          (r, i) =>
            `<row r="${1 + i}">${r
              .map((v, k) => {
                const id = `${String.fromCharCode(65 + k)}${i + 1}`;
                if (v == null) return '';
                return Number.isFinite(v)
                  ? `<c r="${id}"><v>${v}</v></c>`
                  : `<c r="${id}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
              })
              .join('')}</row>`,
        )
        .join('')}</sheetData></worksheet>`;
  });
  files['xl/workbook.xml'] =
    `<workbook xmlns="${ns}" xmlns:r="${rel}"><sheets>${entries}</sheets></workbook>`;
  files['xl/_rels/workbook.xml.rels'] =
    `<Relationships xmlns="${root}package/2006/relationships">${links}</Relationships>`;
  return office('sheet', files);
}
function calendar(events) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ArabaLur//Agenda//ES',
    'CALSCALE:GREGORIAN',
  ];
  const dt = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  events.forEach(([text, date, id]) => {
    if (!/^\d{4}-\d\d-\d\d$/.test(date)) return;
    lines.push(
      'BEGIN:VEVENT',
      'UID:' + id + '-' + date + '@arabalur.vercel.app',
      'DTSTAMP:' + dt,
      'DTSTART;VALUE=DATE:' + date.replaceAll('-', ''),
      'SUMMARY:ArabaLur · ' + text.replace(/([\\,;])/g, '\\$1').replace(/[\r\n]/g, ' '),
      'END:VEVENT',
    );
  });
  lines.push('END:VCALENDAR');
  return (
    lines
      .map((line) => {
        let acc = '',
          len = 0;
        for (const ch of line) {
          const bytes = strToU8(ch).length;
          if (len + bytes > 72) {
            acc += '\r\n ';
            len = 1;
          }
          acc += ch;
          len += bytes;
        }
        return acc;
      })
      .join('\r\n') + '\r\n'
  );
}
function download(name, bytes, mime = 'application/zip') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([bytes], { type: mime }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
function emit({ docs, sheets, events }, one) {
  if (one) {
    const [title, lines] = docs[one];
    download(
      'ArabaLur-' + one + '.docx',
      letter(title, lines),
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    );
    return;
  }
  const files = {};
  for (const [key, [title, body]] of Object.entries(docs))
    files[key + '.docx'] = letter(title, body);
  files['ArabaLur.xlsx'] = workbook(sheets);
  if (events.length) files['ArabaLur.ics'] = strToU8(calendar(events));
  download('ArabaLur.zip', zipSync(files, { level: 1 }));
}

export { emit };
