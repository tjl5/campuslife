import { CLEvent, student } from '../data';
import { dayLong } from './format';
import { downloadBlob } from './ics';

const pdfEsc = (s: string) => s.replace(/[\\()]/g, (m) => '\\' + m).replace(/[^\x20-\x7E]/g, '');

/** Builds a one-page landscape PDF certificate in the browser (no libraries, no network). */
export function downloadCertificate(e: CLEvent) {
  const W = 842;
  const H = 595;
  const lines: string[] = [];
  const text = (x: number, y: number, size: number, font: 'F1' | 'F2', s: string, center = true) => {
    const approx = s.length * size * (font === 'F2' ? 0.56 : 0.5);
    const tx = center ? (W - approx) / 2 : x;
    lines.push(`BT /${font} ${size} Tf ${tx.toFixed(1)} ${y} Td (${pdfEsc(s)}) Tj ET`);
  };
  // border + brand stripes
  lines.push('0.68 0.33 1 RG 6 w 30 30 782 535 re S');
  const stripes: [number, number, number][] = [[1, 0.23, 0], [0.68, 0.33, 1], [0, 0.75, 1], [0, 0.83, 0.49]];
  stripes.forEach((c, i) => lines.push(`${c[0]} ${c[1]} ${c[2]} rg ${60 + i * 180} 500 170 8 re f`));
  lines.push('0.11 0.11 0.12 rg');
  text(0, 440, 14, 'F1', 'UNIVERSITY OF BAHRAIN  ·  CAMPUSLIFE');
  text(0, 385, 38, 'F2', 'Certificate of Attendance');
  text(0, 335, 15, 'F1', 'This certifies that');
  text(0, 290, 30, 'F2', student.name);
  text(0, 255, 13, 'F1', `Student ID ${student.studentId}  ·  ${student.major}`);
  text(0, 215, 15, 'F1', 'attended');
  text(0, 180, 22, 'F2', e.titleFull.length > 52 ? e.title : e.titleFull);
  text(0, 148, 13, 'F1', `${dayLong(e.date)}  ·  ${e.venue.split('(')[0].trim()}`);
  text(0, 128, 13, 'F1', `Organized by ${e.organizer.split(',')[0]}`);
  if (e.volunteerHours) text(0, 106, 13, 'F1', `${e.volunteerHours} volunteer hours`);
  text(0, 60, 9, 'F1', `Verification code CL-${e.id.slice(0, 6).toUpperCase()}-${student.studentId.slice(-4)}  ·  Prototype document, not an official certificate`);
  const stream = lines.join('\n');
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  objs.forEach((o, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('')}`;
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  downloadBlob(`CampusLife-certificate-${e.id}.pdf`, new Blob([pdf], { type: 'application/pdf' }));
}
