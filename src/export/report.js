// Mühendislik raporu: ortak blok listesinden HTML (yazdır/PDF) ve Word (.docx) üretir.
// Blok türleri: { h: 'başlık' } · { p: 'metin' } · { q: 'soru' } · { note: 'dipnot' } · { ul: [] } · { ol: [] } · { table: { head, rows, align? } } ·
// { svg, png?: { b64, w, h }, caption } — Word'e PNG girer, HTML'e SVG.
import { makeZip } from '../pcb/zip.js';

// XML 1.0'da geçersiz denetim karakterleri Word'ün dosyayı reddetmesine yol açar
// eslint-disable-next-line no-control-regex
const esc = (s) => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** @param meta { title, author, org, no, rev, date, lang } */
export function reportHtml(meta, blocks) {
  let h = 0;
  const body = blocks
    .map((b) => {
      if (b.h) return `<h2>${++h}. ${esc(b.h)}</h2>`;
      if (b.p) return `<p>${esc(b.p)}</p>`;
      if (b.q) return `<p class="q"><b>${esc(b.q)}</b></p>`;
      if (b.note) return `<p class="note">${esc(b.note)}</p>`;
      if (b.ol) return `<ol>${b.ol.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`;
      if (b.ul) return `<ul>${b.ul.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
      if (b.table) return `<table><thead><tr>${b.table.head.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${b.table.rows.map((r) => `<tr>${r.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
      if (b.svg) return `<figure>${b.svg.replace(/^<\?xml[^>]*>\s*/, '')}<figcaption>${esc(b.caption || '')}</figcaption></figure>`;
      if (b.png) return `<figure><img src="data:image/png;base64,${b.png.b64}" alt=""><figcaption>${esc(b.caption || '')}</figcaption></figure>`;
      return '';
    })
    .join('\n');
  const row = meta.rows.filter(([, v]) => v).map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('');
  return `<!doctype html><html lang="${esc(meta.lang || 'tr')}"><head><meta charset="utf-8"><title>${esc(meta.title)}</title><style>
  @page { size: A4 ${meta.portrait ? 'portrait' : 'landscape'}; margin: ${meta.portrait ? 16 : 12}mm; }
  body { font: 11.5px/1.5 system-ui, sans-serif; color: #0f172a; margin: 0; }
  h1 { font-size: 22px; margin: 0 0 8px; } h2 { font-size: 15px; margin: 18px 0 6px; border-bottom: 1.5px solid #334155; padding-bottom: 3px; break-after: avoid; }
  table { border-collapse: collapse; width: 100%; margin: 6px 0 10px; } th, td { border: 1px solid #cbd5e1; padding: 3px 7px; text-align: left; vertical-align: top; }
  thead th { background: #e2e8f0; } tr { break-inside: avoid; } .meta { width: auto; min-width: 50%; } .meta th { background: #f1f5f9; width: 130px; }
  figure { margin: 8px 0 12px; break-inside: avoid; text-align: center; } figure svg { width: 100%; height: auto; max-height: ${meta.portrait ? 105 : 138}mm; } figure img { max-width: 100%; max-height: 105mm; } .q { break-after: avoid; margin-bottom: 2px; } .note { color: #475569; font-size: 10.5px; margin-top: 16px; } figcaption { color: #475569; font-size: 11px; }
  </style></head><body><h1>${esc(meta.title)}</h1><table class="meta">${row}</table>${body}</body></html>`;
}

// ---------------------------------------------------------------- Word

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const run = (t, pr = '') => `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}<w:t xml:space="preserve">${esc(t)}</w:t></w:r>`;
const para = (t, style = '', pr = '') => `<w:p>${style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : ''}${run(t, pr)}</w:p>`;
const TEXT_W = 9638; // twip (A4 dikey, 2 cm kenar)

function table(head, rows) {
  const n = Math.max(head?.length || 0, ...rows.map((r) => r.length));
  const cw = Math.floor(TEXT_W / n);
  const cell = (t, hd) => `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/>${hd ? '<w:shd w:val="clear" w:color="auto" w:fill="E2E8F0"/>' : ''}</w:tcPr><w:p><w:pPr><w:spacing w:after="0"/></w:pPr>${run(t, `${hd ? '<w:b/>' : ''}<w:sz w:val="17"/>`)}</w:p></w:tc>`;
  const tr = (r, hd) => `<w:tr><w:trPr><w:cantSplit/>${hd ? '<w:tblHeader/>' : ''}</w:trPr>${Array.from({ length: n }, (_, i) => cell(r[i] ?? '', hd)).join('')}</w:tr>`;
  const b = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((k) => `<w:${k} w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>`).join('');
  return `<w:tbl><w:tblPr><w:tblW w:w="${TEXT_W}" w:type="dxa"/><w:tblBorders>${b}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${`<w:gridCol w:w="${cw}"/>`.repeat(n)}</w:tblGrid>${head ? tr(head, true) : ''}${rows.map((r) => tr(r, false)).join('')}</w:tbl><w:p/>`;
}

function picture(i, png, caption) {
  const maxW = 6120000; // EMU, 17 cm
  const maxH = 7920000;
  const k = Math.min(maxW / png.w, maxH / png.h);
  const cx = Math.round(png.w * k);
  const cy = Math.round(png.h * k);
  return `<w:p><w:pPr><w:keepNext/><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${i}" name="Şekil ${i}" descr="${esc(caption)}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${i}" name="image${i}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rImg${i}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>${para(caption || '', 'Caption')}`;
}

const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** @returns {Uint8Array} .docx */
export function reportDocx(meta, blocks) {
  const imgs = [];
  let h = 0;
  const body = [para(meta.title, 'Title'), table(null, meta.rows.filter(([, v]) => v))];
  for (const b of blocks) {
    if (b.h) body.push(para(`${++h}. ${b.h}`, 'Heading1'));
    else if (b.p) body.push(para(b.p));
    else if (b.q) body.push(para(b.q, '', '<w:b/>'));
    else if (b.note) body.push(para(b.note, '', '<w:i/><w:color w:val="475569"/><w:sz w:val="18"/>'));
    else if (b.ol) body.push(...b.ol.map((x, i) => para(`${i + 1}.  ${x}`)));
    else if (b.ul) body.push(...b.ul.map((x) => para(`•  ${x}`)));
    else if (b.table) body.push(table(b.table.head, b.table.rows));
    else if (b.png) {
      imgs.push(b.png);
      body.push(picture(imgs.length, b.png, b.caption));
    }
  }
  const style = (id, name, ppr, rpr) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const files = [
    {
      name: '[Content_Types].xml',
      data: `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`,
    },
    { name: '_rels/.rels', data: `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="word/document.xml"/></Relationships>` },
    {
      name: 'word/_rels/document.xml.rels',
      data: `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/styles" Target="styles.xml"/>${imgs.map((_, i) => `<Relationship Id="rImg${i + 1}" Type="${rel}/image" Target="media/image${i + 1}.png"/>`).join('')}</Relationships>`,
    },
    {
      name: 'word/styles.xml',
      data: `${XML}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="21"/><w:lang w:val="${meta.lang === 'en' ? 'en-US' : 'tr-TR'}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>${style('Title', 'Title', '<w:spacing w:after="160"/>', '<w:b/><w:sz w:val="40"/>')}${style('Heading1', 'heading 1', '<w:keepNext/><w:spacing w:before="280" w:after="100"/><w:outlineLvl w:val="0"/>', '<w:b/><w:sz w:val="27"/>')}${style('Caption', 'caption', '<w:spacing w:after="180"/><w:jc w:val="center"/>', '<w:i/><w:color w:val="475569"/><w:sz w:val="18"/>')}</w:styles>`,
    },
    { name: 'word/document.xml', data: `${XML}<w:document ${W}><w:body>${body.join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>` },
    ...imgs.map((g, i) => ({ name: `word/media/image${i + 1}.png`, data: fromB64(g.b64) })),
  ];
  return makeZip(files);
}
