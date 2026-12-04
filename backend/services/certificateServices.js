const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const fs = require('fs');
const path = require('path');

const SUBTITLES = {
  Participation: 'OF PARTICIPATION',
  Excellence: 'OF EXCELLENCE',
  Appreciation: 'OF APPRECIATION',
  Winner: 'OF ACHIEVEMENT',
};

const drawCertificatePage = async (doc, cert) => {
  const w = doc.page.width; // 841.89 on A4 landscape
  const h = doc.page.height; // 595.28 on A4 landscape
  const {
    participantName = 'Participant',
    eventName = 'College Event',
    certificateType = 'Participation',
    citation,
    organizerName = 'Faculty Coordinator',
    hodName = 'Dr. Animesh Tayal',
    verificationId = 'CERT-SBJ-AIML-0001',
  } = cert;

  const subtitle = SUBTITLES[certificateType] || 'OF PARTICIPATION';
  const bodyCitation =
    citation ||
    `WE GIVE THIS CERTIFICATE BECAUSE ${participantName.toUpperCase()} HAS PARTICIPATED IN ${eventName.toUpperCase()} THAT WE ORGANIZE.`;

  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const verifyUrl = `${clientUrl}/verify/${verificationId}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, { margin: 1, width: 120 });

  // White background
  doc.rect(0, 0, w, h).fill('#FFFFFF');

  // Subtle outer frame
  doc.rect(14, 14, w - 28, h - 28).lineWidth(0.75).stroke('#E2E8F0');

  // Top Royal Blue Header Bar + Angled Accent
  doc.rect(0, 0, w, 20).fill('#1E2B60');
  doc
    .save()
    .polygon([w * 0.58, 0], [w * 0.75, 0], [w * 0.72, 20], [w * 0.55, 20])
    .fill('#182352')
    .restore();

  // Left Branding: S.B. Jain Institute
  doc.save();
  doc.circle(68, 66, 22).lineWidth(1.5).stroke('#059669');
  doc.polygon([58, 74], [68, 52], [78, 74]).fill('#1E3A8A');
  doc.circle(68, 65, 5).fill('#059669');
  doc.restore();

  doc.font('Helvetica-Bold').fontSize(15).fillColor('#059669').text('S.B.', 98, 46, { continued: true });
  doc.fillColor('#1E3A8A').text(' Jain');
  doc.font('Helvetica-Bold').fontSize(12).fillColor('#1E3A8A').text('Institute', 98, 63);
  doc.font('Helvetica').fontSize(6.5).fillColor('#94A3B8').text('TECHNOLOGY • MANAGEMENT • RESEARCH', 98, 79);

  // Right Branding: AURON Artificial Intelligence
  doc.save();
  doc.circle(w - 68, 66, 22).lineWidth(1.5).stroke('#1E3A8A');
  doc.polygon([w - 68, 49], [w - 81, 78], [w - 55, 78]).fill('#1E3A8A');
  doc.circle(w - 68, 57, 3).fill('#0284C7');
  doc.restore();

  doc.font('Helvetica-Bold').fontSize(16).fillColor('#1E3A8A').text('AURON', w - 230, 50, {
    width: 130,
    align: 'right',
  });
  doc.font('Helvetica').fontSize(7).fillColor('#64748B').text('ARTIFICIAL INTELLIGENCE', w - 230, 69, {
    width: 130,
    align: 'right',
  });

  // Main Title
  doc.font('Helvetica-Bold').fontSize(40).fillColor('#0F172A').text('CERTIFICATE', 0, 130, {
    align: 'center',
    characterSpacing: 3,
  });

  doc.font('Helvetica-Bold').fontSize(13).fillColor('#1E293B').text(subtitle, 0, 178, {
    align: 'center',
    characterSpacing: 4,
  });

  doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#64748B').text('WE ARE PROUDLY PRESENT THIS TO', 0, 218, {
    align: 'center',
    characterSpacing: 2.5,
  });

  // Participant Name (prominent italic serif)
  doc.font('Times-BoldItalic').fontSize(42).fillColor('#253B80').text(participantName, 60, 244, {
    width: w - 120,
    align: 'center',
  });

  // Citation Body
  doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#475569').text(bodyCitation, 130, 314, {
    width: w - 260,
    align: 'center',
    lineGap: 4,
  });

  // Signatures Row (Left: Organizer, Right: HOD)
  const sigY = 445;

  // Left Signature
  doc.moveTo(85, sigY).lineTo(255, sigY).lineWidth(1).stroke('#0F172A');
  doc.font('Helvetica-Bold').fontSize(11).fillColor('#0F172A').text(`(${organizerName})`, 70, sigY + 8, {
    width: 200,
    align: 'center',
  });
  doc.font('Times-Italic').fontSize(10.5).fillColor('#475569').text('Organizer', 70, sigY + 24, {
    width: 200,
    align: 'center',
  });

  // Center Gold Medal & Ribbons
  const cx = w / 2;
  const cy = sigY - 8;
  doc.save();
  doc.polygon([cx - 18, cy + 8], [cx - 4, cy + 8], [cx - 10, cy + 46], [cx - 17, cy + 38], [cx - 24, cy + 46]).fill('#B91C1C');
  doc.polygon([cx + 4, cy + 8], [cx + 18, cy + 8], [cx + 24, cy + 46], [cx + 17, cy + 38], [cx + 10, cy + 46]).fill('#991B1B');
  doc.circle(cx, cy, 26).fill('#F59E0B');
  doc.circle(cx, cy, 21).lineWidth(1).stroke('#78350F');
  doc.circle(cx, cy, 18).fill('#FDE047');
  doc.restore();

  doc.font('Courier').fontSize(7).fillColor('#94A3B8').text(verificationId, cx - 80, cy + 50, {
    width: 160,
    align: 'center',
  });

  // Right Signature
  doc.moveTo(w - 255, sigY).lineTo(w - 85, sigY).lineWidth(1).stroke('#0F172A');
  doc.font('Helvetica-Bold').fontSize(11).fillColor('#0F172A').text(hodName, w - 270, sigY + 8, {
    width: 200,
    align: 'center',
  });
  doc.font('Times-Italic').fontSize(10.5).fillColor('#475569').text('Head Of Department', w - 270, sigY + 24, {
    width: 200,
    align: 'center',
  });

  // Compact QR Code bottom-right above footer
  doc.image(qrDataUrl, w - 78, h - 102, { width: 52 });

  // Bottom Angular Footer (Magenta + Deep Navy)
  doc.save();
  doc.polygon([0, h - 32], [135, h - 32], [170, h], [0, h]).fill('#E11D48');
  doc.polygon([132, h - 32], [w, h - 32], [w, h], [100, h]).fill('#1E2B60');
  doc.polygon([w - 50, h - 8], [w, h - 8], [w, h], [w - 65, h]).fill('#E11D48');
  doc.restore();
};

const generateCertificatePDF = async ({
  studentName,
  eventTitle,
  eventDate,
  verificationId,
  certificateType = 'Participation',
  citation,
  organizerName = 'Faculty Coordinator',
  hodName = 'Dr. Animesh Tayal',
}) => {
  const uploadsDir = path.join(__dirname, '..', 'uploads', 'certificates');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const fileName = `${verificationId}.pdf`;
  const filePath = path.join(uploadsDir, fileName);

  const doc = new PDFDocument({ layout: 'landscape', size: 'A4', margin: 0 });
  const stream = fs.createWriteStream(filePath);
  doc.pipe(stream);

  await drawCertificatePage(doc, {
    participantName: studentName,
    eventName: eventTitle,
    eventDate,
    verificationId,
    certificateType,
    citation,
    organizerName,
    hodName,
  });

  doc.end();

  return new Promise((resolve, reject) => {
    stream.on('finish', () => resolve(`/uploads/certificates/${fileName}`));
    stream.on('error', reject);
  });
};

const generateBatchCertificatesPDFBuffer = async (certificates = []) => {
  if (!Array.isArray(certificates) || certificates.length === 0) {
    throw new Error('At least one certificate entry is required to generate PDF.');
  }

  const doc = new PDFDocument({ layout: 'landscape', size: 'A4', margin: 0, autoFirstPage: false });
  const chunks = [];
  doc.on('data', (chunk) => chunks.push(chunk));

  const endPromise = new Promise((resolve, reject) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  for (const cert of certificates) {
    doc.addPage({ layout: 'landscape', size: 'A4', margin: 0 });
    await drawCertificatePage(doc, cert);
  }

  doc.end();
  return endPromise;
};

module.exports = {
  generateCertificatePDF,
  generateBatchCertificatesPDFBuffer,
};
