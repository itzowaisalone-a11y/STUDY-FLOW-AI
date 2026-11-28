import { jsPDF } from 'jspdf';
import type { NoteSummary } from '../types/study';

export function normalizePdfText(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u21CC|\u21CB/g, '<->')
    .replace(/\u2265/g, '>=')
    .replace(/\u2264/g, '<=')
    .replace(/\u2248/g, '~')
    .replace(/\u00B7/g, '|')
    .replace(/\u2022/g, '-')
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildSummaryPdfFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

  return slug ? `${slug}-summary.pdf` : 'studyflow-summary.pdf';
}

export function createSummaryPdfDocument(summary: NoteSummary): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 50;
  const contentWidth = pageWidth - marginX * 2;
  const bottomLimit = pageHeight - 58;

  let y = 52;

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > bottomLimit) {
      doc.addPage();
      y = 54;
    }
  };

  // Top cobalt accent bar & header meta
  doc.setFillColor(37, 99, 235);
  doc.rect(marginX, 34, contentWidth, 3, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(37, 99, 235);
  doc.text('StudyFlow AI', marginX, y);

  const dateStr = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(`Study Summary  |  ${dateStr}`, pageWidth - marginX, y, {
    align: 'right',
  });

  y += 24;

  // Lecture Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize(
    normalizePdfText(summary.title || 'Lecture Summary'),
    contentWidth
  ) as string[];
  doc.text(titleLines, marginX, y);
  y += titleLines.length * 22 + 8;

  // Overview section
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(37, 99, 235);
  doc.text('Concise Summary', marginX, y);
  y += 16;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(51, 65, 85);
  const overviewLines = doc.splitTextToSize(
    normalizePdfText(summary.overview),
    contentWidth
  ) as string[];
  for (const line of overviewLines) {
    ensureSpace(16);
    doc.text(line, marginX, y);
    y += 15;
  }
  y += 12;

  // Core Takeaways
  if (summary.keyTakeaways.length > 0) {
    ensureSpace(36);
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 20;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Core Takeaways', marginX, y);
    y += 16;

    summary.keyTakeaways.forEach((takeaway, index) => {
      const prefix = `${String(index + 1).padStart(2, '0')}.`;
      const wrapped = doc.splitTextToSize(
        normalizePdfText(takeaway),
        contentWidth - 24
      ) as string[];
      ensureSpace(wrapped.length * 14.5 + 8);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(37, 99, 235);
      doc.text(prefix, marginX, y);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(51, 65, 85);
      wrapped.forEach((line, lineIdx) => {
        doc.text(line, marginX + 24, y + lineIdx * 14.5);
      });

      y += wrapped.length * 14.5 + 7;
    });

    y += 8;
  }

  // Important Concepts & Definitions
  if (summary.concepts.length > 0) {
    ensureSpace(44);
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 20;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Important Concepts & Definitions', marginX, y);
    y += 18;

    summary.concepts.forEach((concept) => {
      const termLines = doc.splitTextToSize(
        normalizePdfText(concept.term),
        contentWidth - 16
      ) as string[];
      const defLines = doc.splitTextToSize(
        normalizePdfText(concept.definition),
        contentWidth - 16
      ) as string[];
      const impLines = concept.importance
        ? (doc.splitTextToSize(
            `Why it matters: ${normalizePdfText(concept.importance)}`,
            contentWidth - 16
          ) as string[])
        : [];

      const blockHeight =
        12 +
        termLines.length * 14 +
        defLines.length * 14 +
        (impLines.length > 0 ? impLines.length * 13 + 4 : 0) +
        10;

      ensureSpace(blockHeight);

      // Subtle shaded concept block
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(marginX, y - 10, contentWidth, blockHeight - 4, 4, 4, 'FD');

      let innerY = y + 4;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(30, 64, 175);
      doc.text(termLines, marginX + 10, innerY);
      innerY += termLines.length * 14 + 2;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(51, 65, 85);
      doc.text(defLines, marginX + 10, innerY);
      innerY += defLines.length * 14 + 2;

      if (impLines.length > 0) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text(impLines, marginX + 10, innerY);
      }

      y += blockHeight + 6;
    });
  }

  // Page numbers footer
  const totalPages = doc.getNumberOfPages();
  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, pageHeight - 40, pageWidth - marginX, pageHeight - 40);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Generated by StudyFlow AI', marginX, pageHeight - 26);
    doc.text(`Page ${page} of ${totalPages}`, pageWidth - marginX, pageHeight - 26, {
      align: 'right',
    });
  }

  return doc;
}

export function downloadSummaryPdf(summary: NoteSummary): void {
  const doc = createSummaryPdfDocument(summary);
  const filename = buildSummaryPdfFilename(summary.title);
  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);
}
