import { jsPDF } from 'jspdf';
import { ThreatAnalysisReport } from '../types/cyber';

export function downloadReportPdf(report: ThreatAnalysisReport): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed = 40) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 52;
    }
  };

  const addHeading = (text: string) => {
    ensureSpace(36);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text(text, margin, y);
    y += 18;
  };

  const addParagraph = (text: string, size = 10, color: [number, number, number] = [51, 65, 85]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, maxWidth) as string[];
    for (const line of lines) {
      ensureSpace(16);
      doc.text(line, margin, y);
      y += 14;
    }
    y += 4;
  };

  // Header Banner
  doc.setFillColor(7, 17, 31);
  doc.rect(0, 0, pageWidth, 86, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(0, 229, 255);
  doc.text('CYBER SURAKSHA — THREAT ANALYSIS REPORT', margin, 38);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Report ID: ${report.analysisId}  |  Analyzed: ${new Date(report.analyzedAt).toLocaleString()}`,
    margin,
    60
  );

  y = 112;

  addHeading('1. Assessment Overview');
  addParagraph(`Category: ${report.categoryName}   |   Input Method: ${report.inputMethod.toUpperCase()}`);
  addParagraph(`Overall Risk Level: ${report.overallRiskLevel}   |   Estimated Risk Score: ${report.riskScore} / 100`, 11, [15, 23, 42]);
  addParagraph(report.scoreDisclaimer, 9, [100, 116, 139]);

  if (report.extractedText) {
    addHeading('2. OCR Extracted Text');
    addParagraph(report.extractedText.slice(0, 1200));
  }

  addHeading('3. Detected Warning Signs');
  if (report.detectedWarningSigns.length === 0) {
    addParagraph('No specific scam warning signs were flagged.');
  } else {
    report.detectedWarningSigns.forEach((sign) => addParagraph(`• ${sign}`));
  }

  addHeading('4. Plain-Language Explanation');
  addParagraph(report.explanation.summary);

  addHeading('5. Detection Service Breakdown');
  report.serviceResults.forEach((srv) => {
    ensureSpace(40);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`${srv.name} [${srv.status.toUpperCase()}]`, margin, y);
    y += 14;
    addParagraph(srv.summary, 9.5);
  });

  addHeading('6. Recommended Safety Actions');
  report.recommendedActions.forEach((act) => addParagraph(`• ${act}`));

  addParagraph(
    'India Cyber Crime Reporting: Dial 1930 for financial fraud or file a report at https://cybercrime.gov.in/',
    9.5,
    [15, 23, 42]
  );

  doc.save(`cyber-suraksha-report-${report.analysisId.slice(0, 8)}.pdf`);
}
