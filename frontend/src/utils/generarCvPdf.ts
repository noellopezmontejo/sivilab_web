import { jsPDF } from 'jspdf';

export interface DatosCV {
  nombre: string;
  paterno: string;
  materno?: string;
  curp?: string;
  telefono: string;
  email?: string;
  municipio?: string;
  escolaridad?: string;
  experiencia?: string;
  puestoSolicitado: string;
  empresaNombre?: string;
  folioPostulacion: string;
  fechaRegistro?: string;
}

// Convierte hex #RRGGBB a [r, g, b]
function hexToRgb(hex: string): [number, number, number] {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)]
    : [0, 0, 0];
}

export function generarCvPdf(datos: DatosCV): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentW = pageW - margin * 2;

  const verde: [number, number, number] = hexToRgb('#235b4e');
  const dorado: [number, number, number] = hexToRgb('#bc955c');
  const grisOscuro: [number, number, number] = [30, 30, 30];
  const grisMedio: [number, number, number] = [80, 80, 80];
  const grisClaro: [number, number, number] = [245, 247, 250];

  let y = 0;

  // ─── ENCABEZADO INSTITUCIONAL ────────────────────────────────────────────
  // Banda verde
  doc.setFillColor(...verde);
  doc.rect(0, 0, pageW, 42, 'F');

  // Línea dorada inferior del encabezado
  doc.setFillColor(...dorado);
  doc.rect(0, 42, pageW, 2, 'F');

  // Logo / institución
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('SERVICIO NACIONAL DE EMPLEO · CHIAPAS', margin, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Currículum Vitae Oficial — Generado automáticamente por el SNE', margin, 22);

  // Folio en esquina superior derecha
  const folioText = `Folio: ${datos.folioPostulacion}`;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  const folioW = doc.getTextWidth(folioText);
  doc.text(folioText, pageW - margin - folioW, 14);

  // Fecha en esquina superior derecha (segunda línea)
  const fecha = datos.fechaRegistro || new Date().toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  const fechaW = doc.getTextWidth(fecha);
  doc.text(fecha, pageW - margin - fechaW, 22);

  y = 52;

  // ─── HELPER: sección título ───────────────────────────────────────────────
  const drawSectionTitle = (title: string, yPos: number): number => {
    doc.setFillColor(...verde);
    doc.rect(margin, yPos, contentW, 7, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(title.toUpperCase(), margin + 3, yPos + 5);
    return yPos + 12;
  };

  // ─── HELPER: fila de dato ─────────────────────────────────────────────────
  const drawRow = (label: string, value: string, yPos: number, bgAlt = false): number => {
    const rowH = 7;
    if (bgAlt) {
      doc.setFillColor(...grisClaro);
      doc.rect(margin, yPos, contentW, rowH, 'F');
    }
    doc.setTextColor(...grisMedio);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(label, margin + 3, yPos + 5);

    doc.setTextColor(...grisOscuro);
    doc.setFont('helvetica', 'normal');
    const val = value || '—';
    // Truncar si el texto es muy largo
    const maxValW = contentW - 55;
    let displayVal = val;
    while (doc.getTextWidth(displayVal) > maxValW && displayVal.length > 3) {
      displayVal = displayVal.slice(0, -1);
    }
    if (displayVal !== val) displayVal += '…';
    doc.text(displayVal, margin + 50, yPos + 5);
    return yPos + rowH;
  };

  // ─── SECCIÓN 1: DATOS PERSONALES ─────────────────────────────────────────
  y = drawSectionTitle('1. Datos Personales', y);

  const nombreCompleto = [datos.nombre, datos.paterno, datos.materno].filter(Boolean).join(' ');
  let alt = false;
  y = drawRow('Nombre Completo:', nombreCompleto, y, alt); alt = !alt;
  if (datos.curp) { y = drawRow('CURP:', datos.curp.toUpperCase(), y, alt); alt = !alt; }
  y = drawRow('Teléfono / WhatsApp:', datos.telefono, y, alt); alt = !alt;
  if (datos.email) { y = drawRow('Correo Electrónico:', datos.email, y, alt); alt = !alt; }
  if (datos.municipio) { y = drawRow('Municipio (Chiapas):', datos.municipio, y, alt); alt = !alt; }

  y += 6;

  // ─── SECCIÓN 2: PERFIL Y ESCOLARIDAD ─────────────────────────────────────
  y = drawSectionTitle('2. Perfil y Escolaridad', y);

  if (datos.escolaridad) {
    y = drawRow('Escolaridad:', datos.escolaridad, y, false);
    y += 1;
  }

  // Experiencia (texto largo, puede ocupar varias líneas)
  if (datos.experiencia) {
    doc.setTextColor(...grisMedio);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('Experiencia / Perfil:', margin + 3, y + 5);
    y += 7;

    doc.setTextColor(...grisOscuro);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);

    const lines = doc.splitTextToSize(datos.experiencia, contentW - 6);
    // Fondo gris claro para el bloque de experiencia
    const blockH = lines.length * 5 + 4;
    if (y + blockH > pageH - 25) {
      doc.addPage();
      y = 20;
    }
    doc.setFillColor(...grisClaro);
    doc.rect(margin, y, contentW, blockH, 'F');
    doc.text(lines, margin + 3, y + 4.5);
    y += blockH + 4;
  }

  y += 4;

  if (y > pageH - 75) {
    doc.addPage();
    y = 20;
  }

  // ─── SECCIÓN 3: DATOS DE POSTULACIÓN ─────────────────────────────────────
  y = drawSectionTitle('3. Datos de Postulación', y);

  alt = false;
  y = drawRow('Puesto Solicitado:', datos.puestoSolicitado, y, alt); alt = !alt;
  if (datos.empresaNombre) { y = drawRow('Empresa:', datos.empresaNombre, y, alt); alt = !alt; }
  y = drawRow('Folio de Postulación:', datos.folioPostulacion, y, alt); alt = !alt;
  y = drawRow('Fecha de Registro:', fecha, y, alt);

  y += 8;

  // ─── SEPARADOR DECORATIVO ─────────────────────────────────────────────────
  doc.setDrawColor(...dorado);
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageW - margin, y);

  y += 6;

  // ─── NOTA INSTITUCIONAL ───────────────────────────────────────────────────
  doc.setFillColor(240, 253, 244); // fondo verde muy claro
  doc.rect(margin, y, contentW, 16, 'F');
  doc.setDrawColor(...verde);
  doc.setLineWidth(0.3);
  doc.rect(margin, y, contentW, 16, 'S');

  doc.setTextColor(...verde);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('Este CV fue generado de forma oficial y gratuita por el SNE Chiapas.', margin + 3, y + 5.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(
    'Personal del SNE se pondrá en contacto contigo al teléfono registrado para coordinar tu entrevista de trabajo.',
    margin + 3,
    y + 11
  );

  // ─── PIE DE PÁGINA ────────────────────────────────────────────────────────
  doc.setFillColor(...verde);
  doc.rect(0, pageH - 12, pageW, 12, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  const footerText = 'Este CV fue generado por el SNE Chiapas  ·  www.snech.gob.mx  ·  Trámite gratuito';
  const footerW = doc.getTextWidth(footerText);
  doc.text(footerText, (pageW - footerW) / 2, pageH - 4.5);

  // ─── DESCARGAR ────────────────────────────────────────────────────────────
  const safeName = [datos.nombre, datos.paterno]
    .filter(Boolean)
    .join('_')
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, '_');
  doc.save(`CV_SNE_${safeName || 'Candidato'}.pdf`);
}
