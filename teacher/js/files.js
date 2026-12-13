// Reading the files teachers already have, in the browser, with no outside library:
// Excel (.xlsx — a zip of XML), CSV / TSV / TXT (any separator, Arabic or English), and pictures.
// Gives back a plain table: { name, rows: [[cell, …], …] }.

export async function readTable(file) {
  const n = file.name.toLowerCase();
  if (/\.xlsx$|\.xlsm$/.test(n)) return { name: file.name, rows: await readXlsx(await file.arrayBuffer()) };
  if (/\.xls$/.test(n)) throw new Error('old-xls');
  const text = await readText(file);
  return { name: file.name, rows: readCsv(text) };
}

async function readText(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  if (buf[0] === 0xFF && buf[1] === 0xFE) return new TextDecoder('utf-16le').decode(buf);       // Excel «Unicode text»
  if (buf[0] === 0xFE && buf[1] === 0xFF) return new TextDecoder('utf-16be').decode(buf);
  const utf8 = new TextDecoder('utf-8').decode(buf);
  if (!utf8.includes('�')) return utf8.replace(/^﻿/, '');
  return new TextDecoder('windows-1256').decode(buf);                                            // old Arabic Windows files
}

export function readCsv(text) {
  const first = text.split(/\r?\n/).find(l => l.trim()) || '';
  const seps = [',', ';', '\t', '|'], sep = seps.map(s => [s, first.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; continue; }
    if (ch === '"') q = true;
    else if (ch === sep) { row.push(cell.trim()); cell = ''; }
    else if (ch === '\n') { row.push(cell.trim()); rows.push(row); row = []; cell = ''; }
    else if (ch !== '\r') cell += ch;
  }
  if (cell || row.length) { row.push(cell.trim()); rows.push(row); }
  return rows.filter(r => r.some(c => c !== ''));
}

// ---- xlsx: find the files inside the zip, inflate them, read the first sheet ----
async function readXlsx(ab) {
  const files = await unzip(ab, n => /^xl\/(sharedStrings\.xml|workbook\.xml|worksheets\/sheet\d+\.xml|_rels\/workbook\.xml\.rels)$/.test(n));
  const xml = s => new DOMParser().parseFromString(s, 'application/xml');
  const shared = [];
  if (files['xl/sharedStrings.xml']) for (const si of xml(files['xl/sharedStrings.xml']).getElementsByTagName('si')) shared.push([...si.getElementsByTagName('t')].map(t => t.textContent).join(''));
  // the first sheet in the workbook's order
  let sheetPath = Object.keys(files).filter(k => /worksheets\/sheet\d+\.xml$/.test(k)).sort((a, b) => parseInt(a.match(/\d+/g).pop()) - parseInt(b.match(/\d+/g).pop()))[0];
  try {
    const wb = xml(files['xl/workbook.xml']), rels = xml(files['xl/_rels/workbook.xml.rels']);
    const firstSheet = wb.getElementsByTagName('sheet')[0], rid = firstSheet.getAttribute('r:id') || firstSheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
    for (const r of rels.getElementsByTagName('Relationship')) if (r.getAttribute('Id') === rid) { const t = r.getAttribute('Target').replace(/^\/?(xl\/)?/, ''); if (files['xl/' + t]) sheetPath = 'xl/' + t; }
  } catch (e) { }
  if (!sheetPath) throw new Error('no-sheet');
  const doc = xml(files[sheetPath]), rows = [];
  const colOf = ref => { let n = 0; for (const ch of ref.replace(/\d+/g, '')) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };
  for (const r of doc.getElementsByTagName('row')) {
    const out = [];
    for (const c of r.getElementsByTagName('c')) {
      const t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], is = c.getElementsByTagName('is')[0];
      let val = '';
      if (t === 's' && v) val = shared[+v.textContent] || '';
      else if (t === 'inlineStr' && is) val = [...is.getElementsByTagName('t')].map(x => x.textContent).join('');
      else if (v) val = v.textContent;
      out[colOf(c.getAttribute('r') || '')] = val;
    }
    rows.push([...out].map(x => x == null ? '' : String(x).trim()));
  }
  return rows.filter(r => r.some(c => c !== ''));
}

async function unzip(ab, want) {
  const dv = new DataView(ab), u8 = new Uint8Array(ab), out = {};
  let eocd = -1; for (let i = u8.length - 22; i >= Math.max(0, u8.length - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('not-zip');
  let p = dv.getUint32(eocd + 16, true); const n = dv.getUint16(eocd + 10, true);
  for (let k = 0; k < n; k++) {
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nlen = dv.getUint16(p + 28, true), elen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), lho = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nlen));
    p += 46 + nlen + elen + clen;
    if (!want(name)) continue;
    const lnlen = dv.getUint16(lho + 26, true), lelen = dv.getUint16(lho + 28, true), start = lho + 30 + lnlen + lelen;
    const data = u8.subarray(start, start + csize);
    let bytes;
    if (method === 0) bytes = data;
    else if (method === 8) bytes = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    else continue;
    out[name] = new TextDecoder('utf-8').decode(bytes);
  }
  return out;
}

// ---- understanding the table: which column is the name, the mark, the time ----
const AR = /[؀-ۿ]/;
const num = v => { const s = String(v).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(',', '.').trim(); return s !== '' && !isNaN(Number(s)) ? Number(s) : null; };
export { num };
export function understandTable(rows) {
  // the header: the first row that has words and is followed by data rows
  let h = 0; for (let i = 0; i < Math.min(rows.length, 8); i++) { if (rows[i].filter(c => c && num(c) == null).length >= 2) { h = i; break; } }
  const head = rows[h] || [], body = rows.slice(h + 1).filter(r => r.some(c => c !== ''));
  const ncol = Math.max(...rows.map(r => r.length), 0);
  const col = j => body.map(r => r[j] ?? '');
  const H = j => String(head[j] || '').toLowerCase();
  const cols = [];
  for (let j = 0; j < ncol; j++) {
    const v = col(j), filled = v.filter(x => x !== '');
    const names = filled.filter(x => AR.test(x) && x.trim().split(/\s+/).length >= 2 && num(x) == null).length;
    const nums = filled.filter(x => num(x) != null).length;
    const times = filled.filter(x => /\d{1,4}[\/-]\d{1,2}[\/-]\d{1,4}/.test(x) || (num(x) > 40000 && num(x) < 60000)).length;
    cols.push({ j, head: head[j] || ('عمود ' + (j + 1)), names, nums, times, filled: filled.length });
  }
  const pick = (test, sortBy) => cols.filter(test).sort(sortBy)[0];
  // name: a «name» header wins, else the column with most Arabic names; Teams splits first / last name
  let nameCol = pick(c => /^(name|الاسم|اسم الطالب|اسم|full name|الاسم الكامل|student)$/.test(H(c.j).trim()) && c.filled, (a, b) => b.names - a.names)
    || pick(c => c.names >= Math.max(2, 0.5 * c.filled), (a, b) => b.names - a.names);
  const firstCol = cols.find(c => /first name|الاسم الأول/.test(H(c.j))), lastCol = cols.find(c => /last name|اسم العائلة|الاسم الأخير/.test(H(c.j)));
  // the mark: «total points / إجمالي النقاط / الدرجة», else the most numeric column that is not an id or a time
  const markCol = pick(c => /total points|إجمالي النقاط|مجموع النقاط|الدرجة|النقاط|points|score|grade|marks?/.test(H(c.j)) && c.nums >= 0.5 * c.filled && c.filled, (a, b) => b.nums - a.nums)
    || pick(c => c.nums >= Math.max(2, 0.6 * c.filled) && !/^(id|المعرف|#|م|رقم)$/.test(H(c.j).trim()) && c.times < c.filled / 2, (a, b) => b.nums - a.nums);
  const timeCol = pick(c => /completion time|وقت الإكمال|وقت الانتهاء|submitted|تاريخ التسليم|وقت التسليم/.test(H(c.j)), () => 0)
    || pick(c => c.times >= 0.5 * c.filled && c.filled, (a, b) => b.times - a.times);
  // the maximum: from the header «(من 8)» / «/8» / «out of 8», else the largest mark seen
  let max = null;
  if (markCol) {
    const m = String(head[markCol.j]).match(/(?:من|out of|\/)\s*(\d+(?:\.\d+)?)/i); if (m) max = Number(m[1]);
    if (!max) max = Math.max(...col(markCol.j).map(num).filter(x => x != null), 0) || null;
  }
  return { head, body, cols, nameCol: nameCol ? nameCol.j : (firstCol ? firstCol.j : null), lastCol: firstCol && lastCol && !nameCol ? lastCol.j : null, markCol: markCol ? markCol.j : null, timeCol: timeCol ? timeCol.j : null, max };
}

// a time cell → Date (Forms writes «12/1/2026 11:05:12 AM» or an Excel serial number)
export function toDate(v) {
  // an Excel serial number is a LOCAL time (Kuwait), not a world (UTC) time
  const n = num(v); if (n != null && n > 40000 && n < 60000) { const u = new Date(Math.round((n - 25569) * 86400000)); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), u.getUTCHours(), u.getUTCMinutes(), u.getUTCSeconds()); }
  const d = new Date(String(v).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))); return isNaN(d) ? null : d;
}
