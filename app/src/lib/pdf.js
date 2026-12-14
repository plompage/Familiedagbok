// Lager PDF-minnebok. jsPDF lastes først når boken lages, så appen starter raskere.
import { formatDate, formatDateShort, sanitizePdfText } from './utils.js';

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const max = 1600;
      const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      resolve({ dataUrl: c.toDataURL('image/jpeg', 0.85), width: c.width, height: c.height });
    };
    img.onerror = reject;
    img.src = url;
  });
}

export async function buildPdf({ entries, title, from, to, onProgress }) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210, H = 297, M = 22, CW = W - M * 2;

  doc.setFillColor(250, 247, 242); doc.rect(0, 0, W, H, 'F');
  doc.setDrawColor(166, 79, 47); doc.setLineWidth(0.8); doc.line(M, 90, W - M, 90);
  doc.setFont('times', 'bold'); doc.setFontSize(28); doc.setTextColor(44, 36, 25);
  doc.text(sanitizePdfText(title), W / 2, 114, { align: 'center' });
  doc.setFont('times', 'italic'); doc.setFontSize(13); doc.setTextColor(107, 87, 68);
  doc.text(`${from ? formatDateShort(from) : 'Begynnelsen'} – ${to ? formatDateShort(to) : 'I dag'} · ${entries.length} minner`, W / 2, 128, { align: 'center' });
  doc.line(M, 140, W - M, 140);

  doc.addPage();
  let y = M;
  const need = (h) => { if (y + h > H - M) { doc.addPage(); y = M; } };
  const tagColors = { Felles: [166, 79, 47], Liv: [63, 107, 74], Lara: [110, 85, 145] };

  for (let n = 0; n < entries.length; n++) {
    const e = entries[n];
    onProgress?.(Math.round((n / entries.length) * 100));
    need(32);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.setTextColor(120, 104, 86);
    doc.text(sanitizePdfText(`${formatDate(e.entry_date)}  ·  ${e.author_name || ''}`), M, y);
    const tc = tagColors[e.tag] || tagColors.Felles;
    doc.setFillColor(...tc);
    const tagW = doc.getTextWidth(e.tag || 'Felles') + 7;
    doc.roundedRect(W - M - tagW, y - 3.8, tagW, 5.2, 2, 2, 'F');
    doc.setTextColor(255, 255, 255); doc.setFontSize(8);
    doc.text(e.tag || 'Felles', W - M - tagW + 3.5, y);
    y += 6;

    if (e.text) {
      doc.setFont('times', 'normal'); doc.setFontSize(11.5); doc.setTextColor(44, 36, 25);
      for (const line of doc.splitTextToSize(sanitizePdfText(e.text), CW)) { need(6.5); doc.text(line, M, y); y += 5.8; }
      y += 3;
    }

    const imgs = (e.media || []).filter((m) => m.type?.startsWith('image/') && m.url);
    if (imgs.length) {
      const imgW = imgs.length === 1 ? Math.min(CW, 115) : (CW - 6) / 2;
      let col = 0, rowH = 0;
      for (const img of imgs) {
        try {
          const L = await loadImage(img.url);
          const h = Math.min(imgW * (L.height / L.width), 95);
          need(h + 6);
          doc.addImage(L.dataUrl, 'JPEG', M + col * (imgW + 6), y, imgW, h);
          rowH = Math.max(rowH, h); col++;
          if (col === 2 || imgs.length === 1) { col = 0; y += rowH + 5; rowH = 0; }
        } catch (_) {}
      }
      if (col === 1) y += rowH + 5;
    }

    if (e.location?.name) {
      need(8);
      doc.setFont('helvetica', 'italic'); doc.setFontSize(9); doc.setTextColor(63, 107, 74);
      doc.text('Sted: ' + sanitizePdfText(e.location.name), M, y); y += 5;
    }
    doc.setDrawColor(227, 217, 200); doc.setLineWidth(0.4); doc.line(M, y + 2, W - M, y + 2);
    y += 10;
  }
  onProgress?.(100);
  doc.save(`${title.toLowerCase().replace(/\s+/g, '-')}.pdf`);
}
