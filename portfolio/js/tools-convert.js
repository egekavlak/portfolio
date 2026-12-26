/**
 * ARAÇLAR (4) — tools-convert.js · dosya dönüştürücüler
 *  - Belge: Word / PowerPoint / Excel → PDF ve eski ↔ yeni biçimler (sunucu: php/convert.php, LibreOffice)
 *    LibreOffice yoksa DOCX → PDF tarayıcıda yapılır (mammoth + html2pdf)
 *  - PDF → görsel, PDF → Word, PDF → PowerPoint (pdf.js, docx, PptxGenJS)
 *  - Excel ↔ CSV / JSON / HTML (SheetJS)
 *  - HEIC / SVG / AVIF / GIF → JPG, PNG, WEBP (heic2any + canvas)
 *  - Favicon & ICO paketi
 *  - Ses dönüştürücü + videodan ses çıkarma (Web Audio + lamejs)
 * Kütüphaneler yalnızca ilgili araç ilk kullanıldığında yüklenir.
 */

/* ══════════════ ORTAK ══════════════ */
const LIBS = {
  pdfjs: ['https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js', () => {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  }],
  jszip: ['https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'],
  docx: ['https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js'],
  pptx: ['https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js'],
  xlsx: ['https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'],
  heic: ['https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js'],
  lame: ['https://cdnjs.cloudflare.com/ajax/libs/lamejs/1.2.1/lame.min.js'],
  mammoth: ['https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.8.0/mammoth.browser.min.js'],
  html2pdf: ['https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js'],
};
const libCache = {};
function lib(...names) {
  return Promise.all(names.map(n => libCache[n] ||= loadScriptOnce(LIBS[n][0]).then(() => LIBS[n][1]?.()).catch(err => {
    delete libCache[n];
    throw new Error('Gerekli kütüphane yüklenemedi, internet bağlantını kontrol et.');
  })));
}
const extOf = n => (n.split('.').pop() || '').toLowerCase();
const tick = () => new Promise(r => setTimeout(r, 0));
async function openPdf(file) {
  await lib('pdfjs');
  try { return await window.pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise; }
  catch (e) { throw new Error(/password/i.test(e.message) ? 'PDF şifreli; önce şifresini kaldır.' : 'PDF okunamadı.'); }
}
async function renderPage(pdf, n, scale) {
  const page = await pdf.getPage(n);
  const vp = page.getViewport({ scale });
  const c = Object.assign(document.createElement('canvas'), { width: Math.ceil(vp.width), height: Math.ceil(vp.height) });
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  await page.render({ canvasContext: ctx, viewport: vp }).promise;
  return { canvas: c, page };
}
/** "1-3, 5" → [1,2,3,5] (geçersiz/aşırı değerler atılır); boşsa tüm sayfalar */
function pageList(spec, total) {
  if (!spec.trim()) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set();
  spec.split(',').forEach(part => {
    const m = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/); if (!m) return;
    const a = +m[1], b = +(m[2] || m[1]);
    for (let i = Math.max(1, a); i <= Math.min(total, b); i++) set.add(i);
  });
  return [...set].sort((x, y) => x - y);
}
const canvasBlob = (c, type, q = .92) => new Promise(r => c.toBlob(r, type, q));

/* ══════════════ 36. BELGE DÖNÜŞTÜRÜCÜ (LibreOffice) ══════════════ */
let officeInfo = null;   // { available, max_mb, map }
const FALLBACK_MAP = { docx: ['pdf'] };   // sunucu yoksa tarayıcıda yapılabilenler
const ofFiles = fileListUI({
  input: 'of-input', drop: 'of-drop', list: 'of-list',
  accept: f => /\.(docx?|odt|rtf|txt|pptx?|odp|xlsx?|ods|csv)$/i.test(f.name),
  onChange: ofSync,
});
const ofMap = () => officeInfo?.available ? officeInfo.map : FALLBACK_MAP;
function ofSync(files = ofFiles.files) {
  const map = ofMap();
  const lists = files.map(f => map[extOf(f.name)] || []);
  const common = lists.length ? lists.reduce((a, l) => a.filter(x => l.includes(x))) : ['pdf'];
  const names = { pdf: 'PDF', docx: 'Word (.docx)', odt: 'OpenDocument metin (.odt)', pptx: 'PowerPoint (.pptx)', odp: 'OpenDocument sunum (.odp)', xlsx: 'Excel (.xlsx)', ods: 'OpenDocument tablo (.ods)' };
  const cur = $('of-to').value;
  $('of-to').innerHTML = (common.length ? common : ['pdf']).map(k => `<option value="${k}" ${k === cur ? 'selected' : ''}>${names[k]}</option>`).join('');
  const unsupported = files.filter(f => !map[extOf(f.name)]);
  $('of-run').disabled = !files.length || !common.length || unsupported.length > 0;
  $('of-status').textContent = !files.length ? '' : unsupported.length
    ? (officeInfo?.available ? `${unsupported.map(f => f.name).join(', ')} desteklenmiyor.` : 'Bu sunucuda yalnızca Word (DOCX) → PDF yapılabiliyor.')
    : !common.length ? 'Farklı türdeki dosyaları ayrı ayrı dönüştür.' : `${files.length} dosya · ${fmtSize(files.reduce((a, f) => a + f.size, 0))}`;
}
async function officeCheck() {
  if (officeInfo) return officeInfo;
  try { officeInfo = await (await fetch('php/convert.php?check=1', { cache: 'no-store' })).json(); }
  catch { officeInfo = { available: false, max_mb: 0, map: {} }; }
  if (!officeInfo.available) {
    $('of-note').innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Bu sunucuda belge dönüştürücü (LibreOffice) kurulu değil. Şimdilik yalnızca <b>Word → PDF</b> tarayıcında yapılıyor; PowerPoint ve Excel için LibreOffice gerekli.';
    $('of-note').classList.add('warn');
  } else $('of-note').insertAdjacentHTML('beforeend', ` En fazla ${officeInfo.max_mb} MB.`);
  ofSync();
  return officeInfo;
}
/** Tarayıcıda DOCX → PDF (sunucu yoksa): metin, başlık, liste, tablo ve görseller korunur; sayfa düzeni yaklaşık olur. */
async function docxToPdfInBrowser(file) {
  await lib('mammoth', 'html2pdf');
  const { value: html } = await window.mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
  const holder = document.createElement('div');
  holder.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;background:#fff;';
  holder.innerHTML = `<div class="docx-print">${html}</div>`;
  document.body.appendChild(holder);
  try {
    return await window.html2pdf().set({ margin: [18, 16, 18, 16], image: { type: 'jpeg', quality: .95 }, html2canvas: { scale: 2, backgroundColor: '#fff' },
      jsPDF: { unit: 'mm', format: 'a4' }, pagebreak: { mode: ['css', 'legacy'], avoid: ['tr', 'img', 'li'] } }).from(holder.firstChild).outputPdf('blob');
  } finally { holder.remove(); }
}
$('of-run').addEventListener('click', async () => {
  const btn = $('of-run'), st = $('of-status'), to = $('of-to').value;
  btn.disabled = true;
  let ok = 0;
  try {
    for (const [i, f] of ofFiles.files.entries()) {
      st.textContent = `${i + 1}/${ofFiles.files.length} dönüştürülüyor: ${f.name}…`;
      let blob;
      if (officeInfo?.available) {
        if (f.size > officeInfo.max_mb * 1048576) throw new Error(`${f.name} çok büyük (en fazla ${officeInfo.max_mb} MB).`);
        const fd = new FormData(); fd.append('file', f); fd.append('to', to);
        const res = await fetch('php/convert.php', { method: 'POST', body: fd });
        if (!res.ok) {
          let msg = `Sunucu hatası (${res.status})`;
          try { msg = (await res.json()).message; } catch { /* JSON değil */ }
          throw new Error(`${f.name}: ${msg}`);
        }
        blob = await res.blob();
      } else blob = await docxToPdfInBrowser(f);
      downloadBlob(blob, `${baseName(f.name)}.${to}`);
      ok++;
      await new Promise(r => setTimeout(r, 300));
    }
    st.textContent = `Hazır: ${ok} dosya dönüştürüldü ve indirildi.`;
  } catch (err) { st.textContent = (ok ? `${ok} dosya hazır. ` : '') + err.message; }
  finally { btn.disabled = !ofFiles.files.length; }
});

/* ══════════════ 37. PDF → GÖRSEL ══════════════ */
const pgFiles = fileListUI({ input: 'pg-input', drop: 'pg-drop', list: 'pg-list', accept: isPdf, single: true,
  onChange: f => { $('pg-run').disabled = !f.length; $('pg-status').textContent = ''; $('pg-thumbs').innerHTML = ''; } });
$('pg-run').addEventListener('click', async () => {
  const btn = $('pg-run'), st = $('pg-status'), f = pgFiles.files[0];
  const type = $('pg-format').value, scale = +$('pg-scale').value, ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[type];
  btn.disabled = true; $('pg-thumbs').innerHTML = '';
  try {
    st.textContent = 'PDF açılıyor…';
    const pdf = await openPdf(f);
    const pages = pageList($('pg-pages').value, pdf.numPages);
    if (!pages.length) throw new Error('Sayfa aralığı geçersiz.');
    const out = [];
    for (const [i, n] of pages.entries()) {
      st.textContent = `Sayfa ${i + 1}/${pages.length}…`;
      const { canvas } = await renderPage(pdf, n, scale);
      const blob = await canvasBlob(canvas, type, .9);
      out.push([`${baseName(f.name)}-sayfa-${String(n).padStart(String(pdf.numPages).length, '0')}.${ext}`, blob]);
      $('pg-thumbs').insertAdjacentHTML('beforeend', `<a href="${URL.createObjectURL(blob)}" download="${escHtml(out.at(-1)[0])}"><img src="${URL.createObjectURL(blob)}" alt="Sayfa ${n}"><span>${n}</span></a>`);
    }
    if (out.length === 1) downloadBlob(out[0][1], out[0][0]);
    else {
      st.textContent = 'ZIP hazırlanıyor…';
      await lib('jszip');
      const zip = new window.JSZip();
      out.forEach(([n, b]) => zip.file(n, b));
      downloadBlob(await zip.generateAsync({ type: 'blob' }), `${baseName(f.name)}-gorseller.zip`);
    }
    st.textContent = `Hazır: ${out.length} sayfa · ${fmtSize(out.reduce((a, [, b]) => a + b.size, 0))}. Tek tek indirmek için küçük resimlere tıkla.`;
  } catch (err) { st.textContent = err.message; }
  finally { btn.disabled = !pgFiles.files.length; }
});

/* ══════════════ 38. PDF → WORD ══════════════ */
const pw2Files = fileListUI({ input: 'pw2-input', drop: 'pw2-drop', list: 'pw2-list', accept: isPdf, single: true,
  onChange: f => { $('pw2-run').disabled = !f.length; $('pw2-status').textContent = ''; } });
/** Bir sayfanın metnini satırlara, satırları paragraflara ayırır. → [{ text, size, heading }] */
async function pageParagraphs(page) {
  const tc = await page.getTextContent();
  const items = tc.items.filter(it => it.str !== undefined && (it.str.trim() || it.hasEOL));
  // satırlara grupla (aynı y ± 2)
  const lines = [];
  items.forEach(it => {
    const x = it.transform[4], y = it.transform[5], size = Math.hypot(it.transform[2], it.transform[3]) || it.height || 10;
    let line = lines.find(l => Math.abs(l.y - y) < Math.max(2, size * .3));
    if (!line) lines.push(line = { y, items: [], size: 0 });
    line.items.push({ x, w: it.width, str: it.str }); line.size = Math.max(line.size, size);
  });
  lines.sort((a, b) => b.y - a.y);
  lines.forEach(l => {
    l.items.sort((a, b) => a.x - b.x);
    let txt = '', end = null;
    l.items.forEach(it => { if (end !== null && it.x - end > l.size * .2 && !txt.endsWith(' ') && !it.str.startsWith(' ')) txt += ' '; txt += it.str; end = it.x + it.w; });
    l.text = txt.replace(/\s+/g, ' ').trim();
  });
  const body = lines.filter(l => l.text);
  if (!body.length) return [];
  const sizes = body.map(l => l.size).sort((a, b) => a - b), median = sizes[Math.floor(sizes.length / 2)];
  const gaps = body.slice(1).map((l, i) => body[i].y - l.y).filter(g => g > 0).sort((a, b) => a - b);
  const lineGap = gaps[Math.floor(gaps.length / 2)] || median * 1.2;
  const paras = [];
  body.forEach((l, i) => {
    const heading = l.size >= median * 1.25 && l.text.length < 120;
    const prev = paras.at(-1), gap = i ? body[i - 1].y - l.y : Infinity;
    const same = prev && !heading && !prev.heading && gap < lineGap * 1.45 && Math.abs(prev.size - l.size) < 1.5;
    if (same) prev.text = prev.text.endsWith('-') ? prev.text.slice(0, -1) + l.text : `${prev.text} ${l.text}`;
    else paras.push({ text: l.text, size: l.size, heading, level: l.size >= median * 1.6 ? 1 : 2 });
  });
  return paras;
}
$('pw2-run').addEventListener('click', async () => {
  const btn = $('pw2-run'), st = $('pw2-status'), f = pw2Files.files[0], fmt = $('pw2-format').value, breaks = $('pw2-breaks').checked;
  btn.disabled = true;
  try {
    st.textContent = 'PDF açılıyor…';
    const pdf = await openPdf(f);
    const pages = [];
    for (let n = 1; n <= pdf.numPages; n++) { st.textContent = `Metin okunuyor: sayfa ${n}/${pdf.numPages}…`; pages.push(await pageParagraphs(await pdf.getPage(n))); }
    const words = pages.flat().reduce((a, p) => a + p.text.split(/\s+/).length, 0);
    if (!words) throw new Error('Bu PDF\'te seçilebilir metin yok (taranmış bir belge olabilir).');
    let blob;
    if (fmt === 'docx') {
      await lib('docx');
      const D = window.docx;
      const children = [];
      pages.forEach((paras, pi) => paras.forEach((p, i) => children.push(new D.Paragraph({
        heading: p.heading ? (p.level === 1 ? D.HeadingLevel.HEADING_1 : D.HeadingLevel.HEADING_2) : undefined,
        pageBreakBefore: breaks && pi > 0 && i === 0,
        spacing: { after: 120 },
        children: [new D.TextRun({ text: p.text, size: p.heading ? undefined : 22 })],
      }))));
      blob = await D.Packer.toBlob(new D.Document({ creator: 'Ege Kavlak · Araçlar', title: baseName(f.name), sections: [{ children }] }));
    } else {
      const sep = fmt === 'md' ? '\n\n---\n\n' : '\n\n';
      const text = pages.map(ps => ps.map(p => fmt === 'md' && p.heading ? `${p.level === 1 ? '#' : '##'} ${p.text}` : p.text).join('\n\n')).filter(Boolean).join(breaks ? sep : '\n\n');
      blob = new Blob([text + '\n'], { type: fmt === 'md' ? 'text/markdown;charset=utf-8' : 'text/plain;charset=utf-8' });
    }
    downloadBlob(blob, `${baseName(f.name)}.${fmt}`);
    st.textContent = `Hazır: ${pdf.numPages} sayfa, yaklaşık ${words.toLocaleString('tr-TR')} kelime aktarıldı.`;
  } catch (err) { st.textContent = err.message; }
  finally { btn.disabled = !pw2Files.files.length; }
});

/* ══════════════ 39. PDF → POWERPOINT ══════════════ */
const ppFiles = fileListUI({ input: 'pp-input', drop: 'pp-drop', list: 'pp-list', accept: isPdf, single: true,
  onChange: f => { $('pp-run').disabled = !f.length; $('pp-status').textContent = ''; } });
$('pp-run').addEventListener('click', async () => {
  const btn = $('pp-run'), st = $('pp-status'), f = ppFiles.files[0], scale = +$('pp-scale').value, notes = $('pp-notes').checked;
  btn.disabled = true;
  try {
    st.textContent = 'Hazırlanıyor…';
    const [pdf] = await Promise.all([openPdf(f), lib('pptx')]);
    const first = (await pdf.getPage(1)).getViewport({ scale: 1 });
    const pptx = new window.PptxGenJS();
    const W = first.width / 72, H = first.height / 72;           // PDF noktası → inç
    pptx.defineLayout({ name: 'PDF', width: W, height: H }); pptx.layout = 'PDF';
    pptx.title = baseName(f.name);
    for (let n = 1; n <= pdf.numPages; n++) {
      st.textContent = `Slayt ${n}/${pdf.numPages}…`;
      const { canvas, page } = await renderPage(pdf, n, scale);
      const slide = pptx.addSlide();
      slide.addImage({ data: canvas.toDataURL('image/jpeg', .9), x: 0, y: 0, w: W, h: H });
      if (notes) {
        const t = (await page.getTextContent()).items.map(i => i.str).join(' ').replace(/\s+/g, ' ').trim();
        if (t) slide.addNotes(t.slice(0, 5000));
      }
      await tick();
    }
    st.textContent = 'Dosya oluşturuluyor…';
    downloadBlob(await pptx.write({ outputType: 'blob' }), `${baseName(f.name)}.pptx`);
    st.textContent = `Hazır: ${pdf.numPages} slayt.`;
  } catch (err) { st.textContent = err.message; }
  finally { btn.disabled = !ppFiles.files.length; }
});

/* ══════════════ 40. EXCEL ↔ CSV / JSON ══════════════ */
let xlBook = null;
const xlFiles = fileListUI({ input: 'xl-input', drop: 'xl-drop', list: 'xl-list', accept: f => /\.(xlsx?|ods|csv|tsv|json)$/i.test(f.name), single: true,
  onChange: async f => { xlBook = null; $('xl-run').disabled = true; $('xl-preview').hidden = true; $('xl-sheet').disabled = true; if (f.length) await xlLoad(f[0]); } });
/** CSV'yi doğru kodlamayla oku: UTF-8 bozuksa Türkçe Windows (1254) dene */
async function readText(file) {
  const buf = await file.arrayBuffer();
  const utf = new TextDecoder('utf-8').decode(buf);
  return utf.includes('�') ? new TextDecoder('windows-1254').decode(buf) : utf.replace(/^﻿/, '');
}
/**
 * CSV'deki sayıları tanı. SheetJS "85,5" değerini 855 okuduğu için hücreler metin gelir, burada çevrilir.
 * Ondalık işareti dosyanın kendisinden anlaşılır; belirsizse ("1.234") ve başı 0'sa (telefon, posta kodu) metin kalır.
 */
function xlNumbers(ws) {
  const cells = Object.keys(ws).filter(k => k[0] !== '!').map(k => ws[k]).filter(c => c.t === 's');
  const has = re => cells.some(c => re.test(c.v.trim()));
  const comma = has(/^-?(\d+|\d{1,3}(\.\d{3})+),\d+$/), dot = !comma && has(/^-?\d+\.(\d{1,2}|\d{4,})$/);
  for (const c of cells) {
    const s = c.v.trim();
    let n = null;
    if (/^-?(0|[1-9]\d{0,14})$/.test(s)) n = +s;
    else if (comma && /^-?(0|[1-9]\d*|[1-9]\d{0,2}(\.\d{3})+)(,\d+)?$/.test(s)) n = +s.replace(/\./g, '').replace(',', '.');
    else if (dot && /^-?(0|[1-9]\d*)\.\d+$/.test(s)) n = +s;
    if (n !== null) { c.t = 'n'; c.v = n; delete c.w; }
  }
}
/** CSV yaz: ; ile ayrılan (Türkçe Excel) dosyada ondalık işareti virgüldür */
function xlCsv(ws, FS) {
  const X = window.XLSX, r = X.utils.decode_range(ws['!ref'] || 'A1'), lines = [];
  for (let R = r.s.r; R <= r.e.r; R++) {
    const row = [];
    for (let C = r.s.c; C <= r.e.c; C++) {
      const c = ws[X.utils.encode_cell({ r: R, c: C })];
      let v = !c || c.v == null ? '' : c.t === 'n' && (!c.z || /^(General|[#0,.]+)$/.test(c.z)) ? String(c.v) : X.utils.format_cell(c);
      if (c?.t === 'n' && FS === ';' && /^-?\d+\.\d+$/.test(v)) v = v.replace('.', ',');
      row.push(v.includes(FS) || /["\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
    }
    lines.push(row.join(FS));
  }
  return lines.join('\r\n');
}
/** Tarihleri saat dilimi kaydırmadan yaz: 2026-11-08 ya da 2026-11-08T14:30 */
const xlDate = d => { d = new Date(Math.round(+d / 6e4) * 6e4); const t = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`; return isoDay(d) + (t === '00:00' ? '' : 'T' + t); };
async function xlLoad(file) {
  const st = $('xl-status');
  try {
    st.textContent = 'Okunuyor…';
    await lib('xlsx');
    const X = window.XLSX, ext = extOf(file.name);
    if (ext === 'json') {
      const data = JSON.parse(await readText(file));
      const rows = Array.isArray(data) ? data : Object.values(data).find(Array.isArray);
      if (!rows) throw new Error('JSON bir dizi (liste) olmalı.');
      xlBook = X.utils.book_new(); X.utils.book_append_sheet(xlBook, X.utils.json_to_sheet(rows), 'Sayfa1');
    } else if (ext === 'csv' || ext === 'tsv') {
      const text = await readText(file), head = text.split('\n')[0];
      const FS = ext === 'tsv' ? '\t' : (head.split(';').length > head.split(',').length ? ';' : ',');
      xlBook = X.read(text, { type: 'string', FS, raw: true });
      xlNumbers(xlBook.Sheets[xlBook.SheetNames[0]]);
    } else xlBook = X.read(await file.arrayBuffer(), { type: 'array', cellDates: true, cellNF: true });
    $('xl-sheet').innerHTML = xlBook.SheetNames.map((n, i) => `<option value="${i}">${escHtml(n)}</option>`).join('');
    $('xl-sheet').disabled = xlBook.SheetNames.length < 2;
    xlPreview(); $('xl-run').disabled = false;
  } catch (err) { st.textContent = 'Okunamadı: ' + err.message; }
}
function xlPreview() {
  const X = window.XLSX, ws = xlBook.Sheets[xlBook.SheetNames[+$('xl-sheet').value || 0]];
  const rows = X.utils.sheet_to_json(ws, { header: 1, defval: '' }).map(r => r.map(c => c instanceof Date ? xlDate(c) : typeof c === 'number' ? String(c).replace('.', ',') : c));
  $('xl-status').textContent = `${xlBook.SheetNames.length} sayfa · bu sayfada ${rows.length} satır, ${Math.max(0, ...rows.map(r => r.length))} sütun`;
  $('xl-preview').hidden = !rows.length;
  $('xl-preview').innerHTML = `<table class="sql-table"><tbody>${rows.slice(0, 15).map((r, i) => `<tr>${r.slice(0, 12).map(c => i ? `<td>${escHtml(c)}</td>` : `<th>${escHtml(c)}</th>`).join('')}</tr>`).join('')}</tbody></table>`;
}
$('xl-sheet').addEventListener('change', xlPreview);
$('xl-run').addEventListener('click', () => {
  if (!xlBook) return;
  const X = window.XLSX, to = $('xl-to').value, idx = +$('xl-sheet').value || 0, name = baseName(xlFiles.files[0].name);
  const ws = xlBook.Sheets[xlBook.SheetNames[idx]], sheetName = xlBook.SheetNames[idx];
  const suffix = xlBook.SheetNames.length > 1 && !['xlsx', 'ods'].includes(to) ? `-${sheetName}` : '';
  if (to === 'xlsx' || to === 'ods') {
    const out = X.write(xlBook, { bookType: to, type: 'array' });
    downloadBlob(new Blob([out], { type: to === 'xlsx' ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 'application/vnd.oasis.opendocument.spreadsheet' }), `${name}.${to}`);
  } else if (to === 'csv' || to === 'csvc') {
    // Türkçe Excel CSV'yi ; ile ve UTF-8 BOM ile doğru açar
    downloadBlob(new Blob(['﻿' + xlCsv(ws, to === 'csv' ? ';' : ',')], { type: 'text/csv;charset=utf-8' }), `${name}${suffix}.csv`);
  } else if (to === 'json') {
    downloadBlob(new Blob([JSON.stringify(X.utils.sheet_to_json(ws, { defval: null }).map(row => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v instanceof Date ? xlDate(v) : v]))), null, 2)], { type: 'application/json' }), `${name}${suffix}.json`);
  } else {
    const html = `<!doctype html><meta charset="utf-8"><title>${escHtml(sheetName)}</title><style>body{font-family:system-ui;padding:20px}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:6px 10px}</style>${X.utils.sheet_to_html(ws, { header: '', footer: '' })}`;
    downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), `${name}${suffix}.html`);
  }
  $('xl-status').textContent = 'İndirildi.';
});

/* ══════════════ 41. HEIC / SVG / AVIF / GIF → JPG, PNG, WEBP ══════════════ */
const isHeic = f => /\.(heic|heif)$/i.test(f.name) || /heic|heif/i.test(f.type);
const isSvg = f => f.type === 'image/svg+xml' || /\.svg$/i.test(f.name);
const hcFiles = fileListUI({ input: 'hc-input', drop: 'hc-drop', list: 'hc-list', accept: f => isImg(f) || isHeic(f) || isSvg(f),
  onChange: f => { $('hc-run').disabled = !f.length; $('hc-status').textContent = f.length ? `${f.length} görsel` : ''; } });
/** SVG'yi istenen genişlikte çiz (viewBox oranını korur) */
async function svgToCanvas(file, width) {
  let src = await file.text();
  const vb = src.match(/viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
  const ratio = vb ? +vb[2] / +vb[1] : 1;
  const height = Math.round(width * ratio);
  // genişlik/yükseklik yoksa ekle; varsa üzerine yaz (yüksek çözünürlük için)
  src = src.replace(/<svg\b([^>]*)>/i, (m, attrs) => `<svg${attrs.replace(/\s(width|height)\s*=\s*["'][^"']*["']/gi, '')} width="${width}" height="${height}">`);
  const url = URL.createObjectURL(new Blob([src], { type: 'image/svg+xml' }));
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error(`${file.name} çizilemedi`)); i.src = url; });
    const c = Object.assign(document.createElement('canvas'), { width, height });
    c.getContext('2d').drawImage(img, 0, 0, width, height);
    return c;
  } finally { URL.revokeObjectURL(url); }
}
$('hc-run').addEventListener('click', async () => {
  const btn = $('hc-run'), st = $('hc-status'), type = $('hc-format').value, out = $('hc-results');
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[type];
  btn.disabled = true; out.innerHTML = '';
  let done = 0;
  try {
    for (const f of hcFiles.files) {
      st.textContent = `${done + 1}/${hcFiles.files.length}: ${f.name}…`;
      let blob;
      if (isHeic(f)) {
        await lib('heic');
        const r = await window.heic2any({ blob: f, toType: type === 'image/png' ? 'image/png' : 'image/jpeg', quality: .92 });
        blob = Array.isArray(r) ? r[0] : r;
        if (type === 'image/webp') { const img = await loadImage(new File([blob], 'x.jpg')); blob = await imageToBlob(img, type, .9); URL.revokeObjectURL(img.src); }
      } else if (isSvg(f)) {
        const c = await svgToCanvas(f, +$('hc-svgw').value);
        if (type === 'image/jpeg') { const c2 = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height }); const x = c2.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(c, 0, 0); blob = await canvasBlob(c2, type, .92); }
        else blob = await canvasBlob(c, type, .92);
      } else {
        const img = await loadImage(f);
        blob = await imageToBlob(img, type, .92);
        URL.revokeObjectURL(img.src);
      }
      const name = `${baseName(f.name)}.${ext}`, url = URL.createObjectURL(blob);
      out.insertAdjacentHTML('beforeend', `<li><i class="fa-solid fa-image fi-icon"></i><span class="fi-name">${escHtml(name)}</span><span class="fi-size">${fmtSize(f.size)} → ${fmtSize(blob.size)}</span><a class="fi-btn" href="${url}" download="${escHtml(name)}" aria-label="İndir"><i class="fa-solid fa-download"></i></a></li>`);
      done++;
    }
    st.textContent = `Hazır: ${done} görsel. Aşağıdan indir.`;
    if (done === 1) out.querySelector('a').click();
  } catch (err) { st.textContent = `${done ? done + ' görsel hazır. ' : ''}${/format not supported|ERR_LIBHEIF/i.test(err.message || err) ? 'Bu HEIC dosyası okunamadı.' : (err.message || 'Dönüştürülemedi.')}`; }
  finally { btn.disabled = !hcFiles.files.length; }
});

/* ══════════════ 42. FAVICON & ICO ══════════════ */
let icoSrc = null;   // çizilebilir kaynak (Image ya da canvas)
const icoFiles = fileListUI({ input: 'ico-input', drop: 'ico-drop', list: 'ico-list', accept: f => isImg(f) || isSvg(f), single: true,
  onChange: async f => {
    icoSrc = null; $('ico-run').disabled = $('ico-only').disabled = true;
    if (!f.length) return icoPreview();
    try { icoSrc = isSvg(f[0]) ? await svgToCanvas(f[0], 1024) : await loadImage(f[0]); } catch (e) { toast(e.message); }
    $('ico-run').disabled = $('ico-only').disabled = !icoSrc; icoPreview();
  } });
function icoCanvas(size) {
  const c = Object.assign(document.createElement('canvas'), { width: size, height: size }), x = c.getContext('2d');
  if (!$('ico-transparent').checked) { x.fillStyle = $('ico-bg').value; x.fillRect(0, 0, size, size); }
  const pad = size * (+$('ico-pad').value / 100), box = size - pad * 2;
  const w = icoSrc.naturalWidth || icoSrc.width, h = icoSrc.naturalHeight || icoSrc.height, k = Math.min(box / w, box / h);
  x.imageSmoothingQuality = 'high';
  x.drawImage(icoSrc, (size - w * k) / 2, (size - h * k) / 2, w * k, h * k);
  return c;
}
/** PNG'leri gömen ICO dosyası (Windows Vista+ ve tüm tarayıcılar destekler) */
async function buildIco(sizes) {
  const pngs = await Promise.all(sizes.map(async s => new Uint8Array(await (await canvasBlob(icoCanvas(s), 'image/png')).arrayBuffer())));
  const head = 6 + 16 * sizes.length, total = head + pngs.reduce((a, p) => a + p.length, 0);
  const buf = new Uint8Array(total), dv = new DataView(buf.buffer);
  dv.setUint16(2, 1, true); dv.setUint16(4, sizes.length, true);
  let off = head;
  sizes.forEach((s, i) => {
    const e = 6 + i * 16;
    buf[e] = s >= 256 ? 0 : s; buf[e + 1] = s >= 256 ? 0 : s;
    dv.setUint16(e + 4, 1, true); dv.setUint16(e + 6, 32, true);
    dv.setUint32(e + 8, pngs[i].length, true); dv.setUint32(e + 12, off, true);
    buf.set(pngs[i], off); off += pngs[i].length;
  });
  return new Blob([buf], { type: 'image/x-icon' });
}
const ICO_HTML = `<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">`;
function icoPreview() {
  $('ico-pad-v').textContent = $('ico-pad').value;
  $('ico-bg-hex').value = $('ico-transparent').checked ? 'Şeffaf' : $('ico-bg').value.toUpperCase();
  $('ico-code').textContent = ICO_HTML;
  if (!icoSrc) { $('ico-prev').innerHTML = '<span>Önizleme</span>'; return; }
  $('ico-prev').innerHTML = [16, 32, 48, 180].map(s => { const c = icoCanvas(s); return `<figure><img src="${c.toDataURL()}" width="${Math.min(s, 96)}" height="${Math.min(s, 96)}" alt="${s} px" style="image-rendering:${s < 48 ? 'pixelated' : 'auto'}"><figcaption>${s}px</figcaption></figure>`; }).join('');
}
['ico-bg', 'ico-transparent', 'ico-pad'].forEach(id => $(id).addEventListener('input', icoPreview));
$('ico-copy').addEventListener('click', () => copyText(ICO_HTML));
$('ico-only').addEventListener('click', async () => downloadBlob(await buildIco([16, 32, 48]), 'favicon.ico'));
$('ico-run').addEventListener('click', async () => {
  await lib('jszip');
  const zip = new window.JSZip();
  zip.file('favicon.ico', await buildIco([16, 32, 48]));
  for (const [n, s] of [['favicon-16x16.png', 16], ['favicon-32x32.png', 32], ['apple-touch-icon.png', 180], ['android-chrome-192x192.png', 192], ['android-chrome-512x512.png', 512]]) zip.file(n, await canvasBlob(icoCanvas(s), 'image/png'));
  zip.file('site.webmanifest', JSON.stringify({ name: '', short_name: '', icons: [{ src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' }, { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' }], theme_color: '#ffffff', background_color: '#ffffff', display: 'standalone' }, null, 2));
  zip.file('KULLANIM.txt', `Dosyaları sitenin ana klasörüne koy ve aşağıdaki kodu <head> içine ekle:\n\n${ICO_HTML}\n`);
  downloadBlob(await zip.generateAsync({ type: 'blob' }), 'favicon-paketi.zip');
});
icoPreview();

/* ══════════════ 43. SES DÖNÜŞTÜRÜCÜ ══════════════ */
let auBuf = null, auCtx = null, auSrc = null;
const auFiles = fileListUI({ input: 'au-input', drop: 'au-drop', list: 'au-list', single: true,
  accept: f => /^(audio|video)\//.test(f.type) || /\.(m4a|flac|ogg|opus|aac|wav|mp3|mp4|mov|webm|mkv)$/i.test(f.name),
  onChange: async f => { auStop(); auBuf = null; $('au-editor').hidden = true; $('au-run').disabled = true; if (f.length) await auLoad(f[0]); } });
const auFmt = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
async function auLoad(file) {
  const st = $('au-status');
  if (file.size > 400 * 1048576) { st.textContent = 'Dosya çok büyük (en fazla 400 MB).'; return; }
  st.textContent = 'Ses çözülüyor…';
  try {
    auCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    auBuf = await auCtx.decodeAudioData(await file.arrayBuffer());
    $('au-start').value = 0; $('au-end').value = auBuf.duration.toFixed(1); $('au-end').max = $('au-start').max = auBuf.duration.toFixed(1);
    $('au-ch').value = auBuf.numberOfChannels > 1 ? '2' : '1';
    $('au-editor').hidden = false; $('au-run').disabled = false;
    st.textContent = `${auFmt(auBuf.duration)} · ${auBuf.numberOfChannels > 1 ? 'stereo' : 'mono'} · ${(auBuf.sampleRate / 1000).toFixed(1)} kHz`;
    auWave();
  } catch { st.textContent = 'Bu dosyanın sesi okunamadı. Tarayıcın bu biçimi desteklemiyor olabilir.'; }
}
function auWave() {
  const c = $('au-canvas'), w = c.clientWidth * 2, h = 160;
  c.width = w; c.height = h;
  const x = c.getContext('2d'), data = auBuf.getChannelData(0), step = Math.ceil(data.length / w);
  x.clearRect(0, 0, w, h);
  x.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--ink') || '#191c2c';
  for (let i = 0; i < w; i++) {
    let min = 1, max = -1;
    for (let j = 0; j < step; j += 8) { const v = data[i * step + j] || 0; if (v < min) min = v; if (v > max) max = v; }
    x.fillRect(i, (1 - max) * h / 2, 1, Math.max(1, (max - min) * h / 2));
  }
  auSel();
}
function auRange() {
  const d = auBuf.duration;
  let s = Math.max(0, Math.min(d, +$('au-start').value || 0)), e = Math.max(0, Math.min(d, +$('au-end').value || d));
  if (e <= s) e = Math.min(d, s + .1);
  return [s, e];
}
function auSel() {
  if (!auBuf) return;
  const [s, e] = auRange(), d = auBuf.duration;
  Object.assign($('au-sel').style, { left: `${s / d * 100}%`, width: `${(e - s) / d * 100}%` });
  $('au-status').textContent = `Seçim: ${auFmt(s)} – ${auFmt(e)} (${auFmt(e - s)})`;
}
['au-start', 'au-end'].forEach(id => $(id).addEventListener('input', auSel));
// Dalga üzerinde sürükleyerek seçim
(() => {
  const wave = $('au-canvas').parentElement;
  let from = null;
  const t = ev => { const r = wave.getBoundingClientRect(); return Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)) * auBuf.duration; };
  wave.addEventListener('pointerdown', ev => { if (!auBuf) return; from = t(ev); wave.setPointerCapture(ev.pointerId); });
  wave.addEventListener('pointermove', ev => { if (from === null) return; const to = t(ev); $('au-start').value = Math.min(from, to).toFixed(1); $('au-end').value = Math.max(from, to).toFixed(1); auSel(); });
  wave.addEventListener('pointerup', ev => { if (from === null) return; if (Math.abs(t(ev) - from) < .05) { $('au-start').value = 0; $('au-end').value = auBuf.duration.toFixed(1); auSel(); } from = null; });
})();
function auStop() { try { auSrc?.stop(); } catch { /* zaten durdu */ } auSrc = null; $('au-play').innerHTML = '<i class="fa-solid fa-play"></i> Seçimi dinle'; $('au-head').style.display = 'none'; }
$('au-play').addEventListener('click', async () => {
  if (auSrc) return auStop();
  if (!auBuf) return;
  await auCtx.resume();
  const [s, e] = auRange();
  auSrc = auCtx.createBufferSource(); auSrc.buffer = auBuf; auSrc.connect(auCtx.destination);
  auSrc.onended = auStop; auSrc.start(0, s, e - s);
  const t0 = auCtx.currentTime;
  $('au-play').innerHTML = '<i class="fa-solid fa-stop"></i> Durdur';
  const head = $('au-head'); head.style.display = 'block';
  const move = () => { if (!auSrc) return; head.style.left = `${(s + auCtx.currentTime - t0) / auBuf.duration * 100}%`; requestAnimationFrame(move); };
  move();
});
/** Seçili aralığı istenen kanal sayısında Float32 dizilerine çıkarır (isteğe bağlı fade) */
function auSamples(channels, fade) {
  const sr = auBuf.sampleRate, [s, e] = auRange();
  const a = Math.floor(s * sr), b = Math.floor(e * sr), n = b - a;
  const src = Array.from({ length: auBuf.numberOfChannels }, (_, i) => auBuf.getChannelData(i).subarray(a, b));
  const out = channels === 1 && src.length > 1
    ? [Float32Array.from({ length: n }, (_, i) => src.reduce((sum, ch) => sum + ch[i], 0) / src.length)]
    : Array.from({ length: channels }, (_, i) => Float32Array.from(src[Math.min(i, src.length - 1)]));
  if (fade) {
    const f = Math.min(sr, Math.floor(n / 2));
    out.forEach(ch => { for (let i = 0; i < f; i++) { const g = i / f; ch[i] *= g; ch[n - 1 - i] *= g; } });
  }
  return { data: out, sr, n };
}
function toInt16(f32) { const o = new Int16Array(f32.length); for (let i = 0; i < f32.length; i++) { const v = Math.max(-1, Math.min(1, f32[i])); o[i] = v < 0 ? v * 0x8000 : v * 0x7FFF; } return o; }
function encodeWav({ data, sr, n }) {
  const ch = data.length, bytes = n * ch * 2, buf = new ArrayBuffer(44 + bytes), v = new DataView(buf);
  const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + bytes, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
  v.setUint16(22, ch, true); v.setUint32(24, sr, true); v.setUint32(28, sr * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true);
  w(36, 'data'); v.setUint32(40, bytes, true);
  const ints = data.map(toInt16);
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { v.setInt16(o, ints[c][i], true); o += 2; }
  return new Blob([buf], { type: 'audio/wav' });
}
async function encodeMp3({ data, sr, n }, kbps, onProgress) {
  await lib('lame');
  const enc = new window.lamejs.Mp3Encoder(data.length, sr, kbps);
  const ints = data.map(toInt16), parts = [], BLOCK = 1152;
  for (let i = 0; i < n; i += BLOCK) {
    const l = ints[0].subarray(i, i + BLOCK);
    const mp3 = data.length > 1 ? enc.encodeBuffer(l, ints[1].subarray(i, i + BLOCK)) : enc.encodeBuffer(l);
    if (mp3.length) parts.push(new Uint8Array(mp3));
    if (i % (BLOCK * 300) === 0) { onProgress(i / n); await tick(); }   // arayüz donmasın
  }
  const end = enc.flush(); if (end.length) parts.push(new Uint8Array(end));
  return new Blob(parts, { type: 'audio/mpeg' });
}
$('au-run').addEventListener('click', async () => {
  if (!auBuf) return;
  const btn = $('au-run'), st = $('au-status'), fmt = $('au-format').value, bar = $('au-progress');
  btn.disabled = true; bar.hidden = false; bar.firstElementChild.style.width = '0';
  try {
    const samples = auSamples(+$('au-ch').value, $('au-fade').checked);
    if (fmt === 'mp3' && ![8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000].includes(samples.sr)) throw new Error(`MP3 bu örnekleme hızını (${samples.sr} Hz) desteklemiyor; WAV seç.`);
    st.textContent = fmt === 'mp3' ? 'MP3 kodlanıyor…' : 'WAV hazırlanıyor…';
    const blob = fmt === 'mp3'
      ? await encodeMp3(samples, +$('au-kbps').value, p => { bar.firstElementChild.style.width = `${Math.round(p * 100)}%`; st.textContent = `MP3 kodlanıyor… %${Math.round(p * 100)}`; })
      : encodeWav(samples);
    bar.firstElementChild.style.width = '100%';
    downloadBlob(blob, `${baseName(auFiles.files[0].name)}.${fmt}`);
    st.textContent = `Hazır: ${fmtSize(blob.size)} · ${auFmt(samples.n / samples.sr)}`;
  } catch (err) { st.textContent = err.message; }
  finally { btn.disabled = false; setTimeout(() => { bar.hidden = true; }, 1200); }
});
$('au-format').addEventListener('change', e => { $('au-kbps').disabled = e.target.value !== 'mp3'; });
addEventListener('resize', () => { if (auBuf && !$('au-editor').hidden) auWave(); });

/* Araç açılınca: sunucu durumunu sor, kütüphaneleri önceden yüklemeye başla */
window.addEventListener('toolopen', e => {
  const id = e.detail;
  if (id === 'belge') officeCheck();
  if (['pdf-gorsel', 'pdf-word', 'pdf-pptx'].includes(id)) lib('pdfjs').catch(() => {});
  if (id === 'tablo') lib('xlsx').catch(() => {});
  if (id !== 'ses') auStop();
  if (id === 'ses' && auBuf) requestAnimationFrame(auWave);
});
