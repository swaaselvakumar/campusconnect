import PDFDocument from 'pdfkit';
import { env } from '../config/env.js';
import { generateQrBuffer } from './qr.js';

function formatDisplayDate(dateVal) {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return String(dateVal);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export async function buildCertificatePdfStream(res, certData) {
  const {
    certificateCode,
    certificateType = 'participation',
    studentName,
    rollNumber,
    studentDepartment,
    eventTitle,
    eventCategory,
    eventDate,
    eventVenue,
    hostDepartment,
    coordinatorName,
    issuedAt,
  } = certData;

  const verifyUrl = `${env.clientUrl}/verify/${encodeURIComponent(certificateCode)}`;
  const qrBuffer = await generateQrBuffer(verifyUrl);

  const doc = new PDFDocument({
    size: 'A4',
    layout: 'landscape',
    margin: 0,
    info: {
      Title: `Certificate - ${studentName} - ${eventTitle}`,
      Author: `${env.college.name} (CampusConnect)`,
      Subject: `Certificate of ${certificateType}`,
    },
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${certificateCode.replace(/[^A-Z0-9_-]/gi, '_')}.pdf"`
  );

  doc.pipe(res);

  const width = doc.page.width; // ~841.89
  const height = doc.page.height; // ~595.28

  // Clean ivory/white backdrop
  doc.rect(0, 0, width, height).fill('#FFFFFF');

  // Subtle corner accent blocks
  doc.save();
  doc.polygon([0, 0], [180, 0], [0, 140]).fill('#EEF2FF');
  doc.polygon([width, height], [width - 190, height], [width, height - 150]).fill('#EEF2FF');
  doc.restore();

  // Outer indigo frame
  doc
    .lineWidth(3)
    .strokeColor('#312E81')
    .rect(22, 22, width - 44, height - 44)
    .stroke();

  // Inner fine amber-gold accent border
  doc
    .lineWidth(1.2)
    .strokeColor('#D97706')
    .rect(32, 32, width - 64, height - 64)
    .stroke();

  // Corner diamonds
  const drawDiamond = (cx, cy, r) => {
    doc
      .save()
      .polygon([cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy])
      .fill('#D97706')
      .restore();
  };
  drawDiamond(32, 32, 5);
  drawDiamond(width - 32, 32, 5);
  drawDiamond(32, height - 32, 5);
  drawDiamond(width - 32, height - 32, 5);

  // Header emblem circle
  doc.circle(width / 2, 78, 22).fill('#4F46E5');
  doc
    .fillColor('#FFFFFF')
    .font('Helvetica-Bold')
    .fontSize(14)
    .text(env.college.shortName, width / 2 - 22, 71, { width: 44, align: 'center' });

  // College title
  doc
    .fillColor('#1E1B4B')
    .font('Helvetica-Bold')
    .fontSize(18)
    .text(env.college.name.toUpperCase(), 60, 110, { width: width - 120, align: 'center', characterSpacing: 1.5 });

  doc
    .fillColor('#64748B')
    .font('Helvetica')
    .fontSize(10)
    .text(`${env.college.location}  •  CampusConnect Technical Events Portal`, 60, 134, {
      width: width - 120,
      align: 'center',
    });

  // Certificate badge heading
  const typeLabel =
    certificateType === 'winner'
      ? 'CERTIFICATE OF EXCELLENCE'
      : certificateType === 'merit'
      ? 'CERTIFICATE OF MERIT'
      : 'CERTIFICATE OF PARTICIPATION';

  doc
    .fillColor('#4F46E5')
    .font('Helvetica-Bold')
    .fontSize(26)
    .text(typeLabel, 60, 168, { width: width - 120, align: 'center', characterSpacing: 2 });

  // Decorative divider
  doc.moveTo(width / 2 - 120, 206).lineTo(width / 2 + 120, 206).lineWidth(1.5).strokeColor('#D97706').stroke();

  // Body prose
  doc
    .fillColor('#475569')
    .font('Helvetica')
    .fontSize(12)
    .text('This is proudly presented to', 60, 226, { width: width - 120, align: 'center' });

  doc
    .fillColor('#0F172A')
    .font('Helvetica-Bold')
    .fontSize(32)
    .text(studentName, 60, 250, { width: width - 120, align: 'center' });

  // Underline student name
  doc.moveTo(width / 2 - 180, 292).lineTo(width / 2 + 180, 292).lineWidth(0.8).strokeColor('#CBD5E1').stroke();

  const metaLine = [
    rollNumber ? `Roll No: ${rollNumber}` : null,
    studentDepartment ? `Department: ${studentDepartment}` : null,
  ]
    .filter(Boolean)
    .join('   •   ');

  if (metaLine) {
    doc
      .fillColor('#64748B')
      .font('Helvetica')
      .fontSize(10.5)
      .text(metaLine, 60, 302, { width: width - 120, align: 'center' });
  }

  doc
    .fillColor('#334155')
    .font('Helvetica')
    .fontSize(13)
    .text(
      `for actively participating in the technical ${eventCategory?.toLowerCase() || 'event'}`,
      60,
      332,
      { width: width - 120, align: 'center' }
    );

  doc
    .fillColor('#312E81')
    .font('Helvetica-Bold')
    .fontSize(19)
    .text(`"${eventTitle}"`, 70, 355, { width: width - 140, align: 'center' });

  doc
    .fillColor('#475569')
    .font('Helvetica')
    .fontSize(11.5)
    .text(
      `organized by the Department of ${hostDepartment} on ${formatDisplayDate(eventDate)}${eventVenue ? ` at ${eventVenue}` : ''}.`,
      70,
      388,
      { width: width - 140, align: 'center' }
    );

  // Signatures & QR block
  const sigY = 468;

  // Left signature (Coordinator)
  doc.moveTo(85, sigY).lineTo(255, sigY).lineWidth(1).strokeColor('#334155').stroke();
  doc
    .fillColor('#0F172A')
    .font('Helvetica-Bold')
    .fontSize(11)
    .text(coordinatorName || 'Faculty Coordinator', 75, sigY + 8, { width: 190, align: 'center' });
  doc
    .fillColor('#64748B')
    .font('Helvetica')
    .fontSize(9)
    .text(`Event Coordinator • ${hostDepartment}`, 75, sigY + 24, { width: 190, align: 'center' });

  // Right signature (Principal)
  doc.moveTo(width - 255, sigY).lineTo(width - 85, sigY).lineWidth(1).strokeColor('#334155').stroke();
  doc
    .fillColor('#0F172A')
    .font('Helvetica-Bold')
    .fontSize(11)
    .text(env.college.principalName, width - 265, sigY + 8, { width: 190, align: 'center' });
  doc
    .fillColor('#64748B')
    .font('Helvetica')
    .fontSize(9)
    .text('Principal / Head of Institution', width - 265, sigY + 24, { width: 190, align: 'center' });

  // Center QR Code + verification id
  const qrSize = 72;
  doc.image(qrBuffer, width / 2 - qrSize / 2, 424, { width: qrSize, height: qrSize });
  doc
    .fillColor('#475569')
    .font('Helvetica-Bold')
    .fontSize(8.5)
    .text(`ID: ${certificateCode}`, width / 2 - 110, 502, { width: 220, align: 'center' });
  doc
    .fillColor('#94A3B8')
    .font('Helvetica')
    .fontSize(7.5)
    .text(`Issued: ${formatDisplayDate(issuedAt)}  •  Scan QR to verify authenticity`, width / 2 - 140, 515, {
      width: 280,
      align: 'center',
    });

  doc.end();
}
