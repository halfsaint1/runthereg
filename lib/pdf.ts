import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { stripes, runThe, reg } from './wordmark';
import { PDFDocument, StandardFonts, rgb, type PDFPage } from 'pdf-lib';
import {
  date,
  checks,
  mileageWarning,
  number,
  plateNote,
  reportData,
  sampleDisclaimer,
  type Snapshot,
} from './report';
import { formatPlate } from './vehicle';

const dark = rgb(0.065, 0.078, 0.096),
  grey = rgb(0.3, 0.33, 0.37),
  white = rgb(1, 1, 1),
  yellow = rgb(1, 0.85, 0.14),
  light = rgb(0.946, 0.953, 0.961);
const green = rgb(0.02, 0.39, 0.23),
  red = rgb(0.69, 0.12, 0.07);
export async function createPDF({ vehicle: v, checked, reason }: Snapshot) {
  const doc = await PDFDocument.create();
  const normal = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const image = await doc.embedJpg(
    await readFile(
      v.sample
        ? join(process.cwd(), 'public', 'report-golf.jpg')
        : join(process.cwd(), 'public', 'report-road.jpg')
    )
  );
  const supported = new Set(normal.getCharacterSet());
  const clean = (s: string) =>
    Array.from(s.replaceAll('₂', '2').replace(/\s+/g, ' '))
      .map((c) => (supported.has(c.codePointAt(0)!) ? c : '?'))
      .join('');
  const plate = formatPlate(v.registration);
  const {
    plateFields,
    groups,
    tests,
    rows,
    drop,
    passed,
    failed,
    annual,
    distance,
    passRate,
    advisories,
    source: providers,
  } = reportData(v);
  const label = v.sample ? 'SAMPLE REPORT' : reason ? 'PLATE INFORMATION ONLY' : 'VEHICLE REPORT';
  doc.setTitle('RunTheReg | ' + label + ' | ' + plate);
  doc.setAuthor('RunTheReg');
  let page!: PDFPage;
  let y = 0;
  function rect(x: number, top: number, width: number, height: number, color = light) {
    page.drawRectangle({ x, y: 842 - top - height, width, height, color });
  }
  function text(
    value: string,
    x: number,
    top: number,
    size = 11,
    font = normal,
    color = dark,
    max = 512
  ) {
    const s = clean(value);
    page.drawText(s, {
      x,
      y: 842 - top,
      size: Math.min(size, (size * max) / Math.max(1, font.widthOfTextAtSize(s, size))),
      font,
      color,
    });
  }
  function start() {
    page = doc.addPage([595, 842]);
    if (doc.getPageCount() === 1) {
      const width = 535;
      const height = (width * image.height) / image.width;
      rect(0, 0, 595, 224, dark);
      page.drawImage(image, { x: 595 - width, y: 842 - 224, width, height });
      rect(0, 59, 90, 165, dark);
      // Nested fills feather the left edge without seams at different PDF zoom levels.
      for (let i = 1; i <= 80; i++) {
        page.drawRectangle({
          x: 90,
          y: 842 - 224,
          width: i * 3,
          height: 165,
          color: dark,
          opacity: 1 / i,
        });
      }
      rect(0, 224, 595, 3, yellow);
    }
    rect(0, 0, 595, 59, dark);
    for (const path of [stripes, runThe, reg]) {
      page.drawSvgPath(path, {
        x: 40,
        y: 842 - 20,
        scale: 0.2,
        color: path === runThe ? white : yellow,
      });
    }
    text(label, 201, 34, 9, bold, white);
    rect(449, 15, 106, 29, yellow);
    text(plate, 502 - bold.widthOfTextAtSize(plate, 15) / 2, 35, 15, bold);
    y = 92;
  }
  function room(height: number) {
    if (y + height > 782) start();
  }
  function section(title: string, height = 42) {
    room(height + 35);
    page.drawSvgPath(stripes, { x: 40, y: 842 - y + 11, scale: 0.12, color: rgb(0.91, 0.69, 0) });
    text(title, 66, y, 15, bold);
    y += 12;
  }
  function wrap(s: string, width: number) {
    const lines: string[] = [];
    let line = '';
    for (const word of clean(s).split(' ')) {
      const next = line ? line + ' ' + word : word;
      if (line && normal.widthOfTextAtSize(next, 10.5) > width) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    return [...lines, line];
  }
  function paragraph(s: string, color = grey) {
    for (const line of wrap(s, 510)) {
      room(17);
      text(line, 40, y, 10.5, normal, color);
      y += 15;
    }
    y += 7;
  }
  function row(a: string, b: string, i: number, c?: string) {
    room(23);
    if (i % 2 === 0) rect(40, y, 515, 22);
    text(a, 49, y + 15, 10.5, normal, grey, 210);
    text(b, 275, y + 15, 10.5, bold, dark, c ? 145 : 267);
    if (c) text(c, 432, y + 15, 10.5, normal, dark, 114);
    y += 22;
  }
  function buyerChecks() {
    section('Buyer’s checklist', checks.length * 22 + 18);
    y += 6;
    paragraph('These checks are outside this report. Verify tax, MOT and recalls separately on GOV.UK.');
    checks.forEach(([label, advice], i) => {
      room(23);
      if (i % 2 === 0) rect(40, y, 515, 22);
      text(label, 48, y + 15, 10, bold, dark, 130);
      text(advice, 188, y + 15, 10, normal, grey, 360);
      y += 22;
    });
  }
  start();
  const title = reason ? 'Number plate report' : [v.make, v.model].filter(Boolean).join(' ');
  text(date(checked).toUpperCase(), 40, 103, 10, bold, yellow);
  text(title, 40, 137, 23, bold, white, 265);
  const source = v.sample
    ? sampleDisclaimer
    : reason
      ? 'No verified vehicle records included.'
      : 'Source: ' + providers;
  wrap(source, 235).forEach((line, i) => text(line, 40, 161 + 15 * i, 10.5, normal, white, 245));
  y = 244;
  if (reason) {
    y += 18;
    section('Registration details');
    plateFields.forEach(([a, b], i) => row(a, b, i));
    y += 18;
    paragraph(plateNote);
    y += 14;
    section('Check this registration on GOV.UK');
    y += 14;
    paragraph('MOT history: www.gov.uk/check-mot-history');
    paragraph('Tax and details: www.gov.uk/check-vehicle-tax');
    y += 18;
    paragraph('Safety recalls: www.gov.uk/check-vehicle-recall');
    y += 8;
    buyerChecks();
  } else {
    const latest = rows.at(-1);
    const overview = [
      ['MOT STATUS', v.mot || 'Unavailable', 'Expiry: ' + date(v.expiry)],
      ['VEHICLE TAX', v.tax || 'Unavailable', 'Due: ' + date(v.due)],
      [
        'LAST READING',
        latest ? number(latest.value) + ' ' + latest.unit : 'Unavailable',
        date(latest?.date),
      ],
    ];
    rect(40, y, 515, 70, light);
    overview.forEach(([name, value, meta], i) => {
      const x = 40 + i * 172;
      if (i) rect(x, y + 11, 1, 48, rgb(0.82, 0.84, 0.86));
      text(name, x + 14, y + 17, 9, bold, grey);
      text(
        value,
        x + 14,
        y + 39,
        17,
        bold,
        ['valid', 'taxed'].includes(value.toLowerCase()) ? green : dark,
        146
      );
      text(meta, x + 14, y + 56, 10, normal, grey);
    });
    y += 96;
    for (const group of groups) {
      const items = group.fields;
      const height = Math.ceil(items.length / 2) * 25;
      section(group.title, height);
      items.forEach(([label, value], i) => {
        const x = 40 + (i % 2) * 261;
        const top = y + Math.floor(i / 2) * 25;
        if (Math.floor(i / 2) % 2 === 0) rect(x, top, 254, 25);
        text(label, x + 7, top + 16, 9.5, normal, grey, 98);
        text(value, x + 109, top + 16, 10, bold, dark, 139);
      });
      y += height + (doc.getPageCount() === 1 ? 24 : 19);
    }
    buyerChecks();
    if (rows.length && y > 305) start();
    else y += 28;
    section('Mileage history', 160);
    if (rows.length) {
      const max = Math.max(1, ...rows.map((r) => r.miles));
      const t0 = Date.parse(rows[0].date),
        span = Date.parse(rows.at(-1)!.date) - t0;
      const points = rows.map((r, i) => ({
        x: 105 + 432 * (span ? (Date.parse(r.date) - t0) / span : i / Math.max(1, rows.length - 1)),
        y: 842 - y - 84 + (72 * r.miles) / max,
      }));
      rect(40, y, 515, 96, dark);
      for (const fraction of [0, 0.5, 1]) {
        const top = y + 84 - 72 * fraction;
        rect(101, top, 442, 0.45, rgb(0.26, 0.29, 0.33));
        text(number(Math.round(max * fraction)) + ' mi', 48, top + 3, 8, normal, white, 49);
      }
      points.forEach((pt, i) => {
        if (i) page.drawLine({ start: points[i - 1], end: pt, thickness: 2, color: yellow });
        page.drawCircle({ ...pt, size: 3, color: yellow });
      });
      y += 107;
      if (distance !== undefined) {
        y += 6;
        paragraph(
          'Between readings   ' +
            number(distance) +
            ' mi' +
            (annual !== undefined ? '     /     Average per year   ' + number(annual) + ' mi' : '')
        );
      }
      row('Test date', 'Odometer', 0, 'Change (mi)');
      rows.forEach((r, i) => {
        const delta = i ? r.miles - rows[i - 1].miles : 0;
        row(
          date(r.date),
          number(r.value) + ' ' + r.unit,
          i + 1,
          i ? (delta > 0 ? '+' : '') + number(delta) : '—'
        );
      });
      y += 16;
      paragraph(
        'Changes and chart are in miles. The latest test reading may differ from today’s mileage.'
      );
      if (drop) paragraph(mileageWarning, red);
    } else {
      y += 12;
      paragraph('No odometer readings available.');
    }
    y += 16;
    section('MOT history', 100);
    y += 7;
    paragraph(
      tests.length
        ? tests.length +
            ' tests   /   ' +
            passed +
            ' passed   /   ' +
            failed +
            ' failed' +
            (passRate !== undefined ? '   /   ' + passRate + '% pass rate' : '') +
            '   /   ' +
            advisories +
            (advisories === 1 ? ' advisory' : ' advisories')
        : 'No test history returned.'
    );
    for (const test of tests) {
      const notes = test.notes.length
        ? test.notes.map((n) => n.category + ' - ' + n.text)
        : ['No defect details returned.'];
      room(
        34 +
          Math.min(
            120,
            notes.reduce((n, s) => n + 7 + 15 * wrap(s, 510).length, 0)
          )
      );
      rect(40, y, 515, 23);
      rect(40, y, 2.5, 23, test.result === 'PASSED' ? green : test.result === 'FAILED' ? red : grey);
      text(
        test.result,
        48,
        y + 16,
        10,
        bold,
        test.result === 'PASSED' ? green : test.result === 'FAILED' ? red : dark,
        75
      );
      text(date(test.date), 133, y + 16, 10.5, bold);
      text(
        test.reading !== undefined && test.unit ? number(test.reading) + ' ' + test.unit : 'Unavailable',
        260,
        y + 16,
        10.5
      );
      if (test.expiry) text('Expiry: ' + date(test.expiry), 407, y + 16, 10);
      y += 39;
      for (const note of notes) paragraph(note);
      y += 4;
    }
  }
  doc.getPages().forEach((p, i) => {
    page = p;
    rect(40, 794, 515, 1, light);
    text('RunTheReg     /     ' + label + '     /     ' + date(checked), 40, 813, 9, bold, grey);
    text(i + 1 + ' / ' + doc.getPageCount(), 518, 813, 9, bold, grey);
  });
  return doc.save();
}
