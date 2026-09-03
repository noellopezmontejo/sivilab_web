const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const targetPdfPath = 'D:/2026/VisualCode/SivilabWeb/backend-net/Sivilab.WebApi/wwwroot/uploads/Guia_Pruebas_Psicometricas_SIVILAB.pdf';
const artifactPdfPath = 'C:/Users/Noel/.gemini/antigravity-ide/brain/a5603723-0838-4932-8863-16d5f7eccdab/Guia_Pruebas_Psicometricas_SIVILAB.pdf';

const doc = new PDFDocument({ margin: 40, size: 'LETTER' });

const writeStreamTarget = fs.createWriteStream(targetPdfPath);
doc.pipe(writeStreamTarget);

// Header
doc.fillColor('#611232')
   .fontSize(18)
   .font('Helvetica-Bold')
   .text('SIVILAB - SERVICIO NACIONAL DE EMPLEO', { align: 'center' });

doc.fillColor('#bc955c')
   .fontSize(12)
   .font('Helvetica-Bold')
   .text('Guía Técnica de Interpretación y Rangos de Evaluaciones Psicométricas', { align: 'center' });

doc.moveDown(0.5);
doc.strokeColor('#611232').lineWidth(2).moveTo(40, doc.y).lineTo(572, doc.y).stroke();
doc.moveDown(1);

// Section 1: TERMAN
doc.fillColor('#611232').fontSize(14).font('Helvetica-Bold').text('1. PRUEBA TERMAN-MERRILL (Capacidad Intelectual General)');
doc.moveDown(0.5);

doc.fillColor('#2d3748').fontSize(10).font('Helvetica')
   .text('La evaluación Terman-Merrill mide el Coeficiente Intelectual (CI) mediante 10 Series temáticas acumulando un máximo de 198 puntos brutos.');
doc.moveDown(0.5);

doc.fillColor('#1a365d').fontSize(11).font('Helvetica-Bold').text('Conversión a Coeficiente Intelectual (CI):');
doc.fillColor('#2d3748').fontSize(10).font('Helvetica').text('Fórmula: CI = 65 + (Puntos Brutos / 198) * 75');
doc.moveDown(0.5);

// Tabla CI
const ciTableData = [
  ['Rango CI', 'Clasificación Oficial', 'Desempeño y Recomendación Laboral'],
  ['< 70 pts', 'Deficiente (Muy Inferior)', 'Instrucción repetitiva, supervisión cercana, tareas operativas sencillas.'],
  ['70 - 79 pts', 'Inferior', 'Desempeño en tareas rutinarias y seguimiento de instructivos mecánicos.'],
  ['80 - 89 pts', 'Término Medio Bajo', 'Comprensión adecuada de procesos técnicos estándar y rutinas diarias.'],
  ['90 - 109 pts', 'Término Medio (Normal)', 'Capacidad de aprendizaje promedio, autonomía y resolución de problemas.'],
  ['110 - 119 pts', 'Término Medio Alto', 'Agilidad mental destacada, facilidad para captar conceptos complejos.'],
  ['120 - 129 pts', 'Superior', 'Visión analítica avanzada, apto para supervisión y planeación.'],
  ['>= 130 pts', 'Sobresaliente', 'Elevada abstracción, diseño estratégico e innovación analítica.']
];

ciTableData.forEach((row, i) => {
  if (i === 0) {
    doc.fillColor('#611232').font('Helvetica-Bold').fontSize(9);
  } else {
    doc.fillColor('#2d3748').font('Helvetica').fontSize(8.5);
  }
  doc.text(`${row[0].padEnd(12)} | ${row[1].padEnd(26)} | ${row[2]}`);
});

doc.moveDown(1.5);

// Section 2: ZAVIC
doc.fillColor('#611232').fontSize(14).font('Helvetica-Bold').text('2. PRUEBA ZAVIC (Valores e Intereses Laborales)');
doc.moveDown(0.5);
doc.fillColor('#2d3748').fontSize(10).font('Helvetica')
   .text('Evalúa 4 Valores Éticos (Moral, Legalidad, Religión, Indiferencia/Corrupción) y 4 Intereses Profesionales (Económico, Político, Social, Religioso) en una escala de 0 a 30 puntos.');
doc.moveDown(0.5);

doc.fillColor('#2b6cb0').fontSize(10).font('Helvetica-Bold').text('Rangos de Interpretación de ZAVIC:');
doc.fillColor('#2d3748').fontSize(9.5).font('Helvetica')
   .text('• 0 - 9 pts (Bajo): Factor con poca influencia en las decisiones del candidato.\n• 10 - 19 pts (Promedio): Ajuste estándar; se activa según las necesidades del entorno.\n• 20 - 30 pts (Alto/Dominante): Factor guía determinante en la conducta del candidato.');

doc.moveDown(0.5);
doc.fillColor('#c53030').fontSize(9.5).font('Helvetica-Bold')
   .text('¿Por qué el cuestionario rápido del Buscador consta de 4 preguntas?');
doc.fillColor('#2d3748').fontSize(9).font('Helvetica')
   .text('En la interfaz ágil de autoevaluación del buscador se configuró una versión sintética de 4 reactivos representativos (1 por categoría clave) para facilitar la resolución rápida en dispositivos móviles. La batería ZAVIC estándar completa consta de 20 situaciones jerárquicas ordenadas de 4 a 1 punto.');

doc.moveDown(1.5);

// Section 3: LIFO
doc.fillColor('#611232').fontSize(14).font('Helvetica-Bold').text('3. PRUEBA LIFO (Life Orientations - Estilos de Trabajo)');
doc.moveDown(0.5);
doc.fillColor('#2d3748').fontSize(10).font('Helvetica')
   .text('Determina el comportamiento en Condición Normal vs. Condición de Estrés/Presión (Rango de 0 a 35 pts por estilo):\n• Apoyo / Sostén (Da y Revisa): Servicio y colaboración leal.\n• Toma de Control / Directivo (Toma y Dirige): Liderazgo y orientación a metas.\n• Conservador / Analítico (Mantiene y Conserva): Calidad, orden y método.\n• Adaptable / Sociable (Adapta y Negocia): Diplomacia y negociación.');

doc.moveDown(1.5);

// Section 4: VALPAR
doc.fillColor('#611232').fontSize(14).font('Helvetica-Bold').text('4. EVALUACIÓN VALPAR (Muestras de Trabajo y Capacidad Funcional)');
doc.moveDown(0.5);
doc.fillColor('#2d3748').fontSize(10).font('Helvetica')
   .text('Evaluación técnico-operativa enfocada en destreza motriz fina/gruesa, tolerancia postural y ajustes razonables en el puesto de trabajo con carga de respaldo documental en PDF/Imagen.');

doc.moveDown(2);
doc.fillColor('#718096').fontSize(8).font('Helvetica').text('SIVILAB - Gobierno del Estado de Chiapas • Secretaría de Economía y Trabajo', { align: 'center' });

doc.end();

writeStreamTarget.on('finish', () => {
  fs.copyFileSync(targetPdfPath, artifactPdfPath);
  console.log('PDF generado exitosamente. Tamaño target:', fs.statSync(targetPdfPath).size, 'bytes.');
});
