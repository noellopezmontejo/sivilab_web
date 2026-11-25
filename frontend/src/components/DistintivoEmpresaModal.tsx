import React, { useEffect, useRef, useState } from 'react';
import { Award, Download, Printer, ShieldCheck, X, Building2, Briefcase } from 'lucide-react';

export interface EmpresaDistintivoData {
  nombre: string;
  vacantesCount?: number;
  rfc?: string;
  folioSIISNE?: string;
  municipio?: string;
  puestoEjemplo?: string;
  anio?: number;
}

interface DistintivoEmpresaModalProps {
  isOpen: boolean;
  onClose: () => void;
  empresa: EmpresaDistintivoData | null;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    const { width } = ctx.measureText(testLine);
    if (width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) {
    lines.push(currentLine);
  }
  return lines.length > 0 ? lines : ['EMPRESA PARTICIPANTE'];
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function DistintivoEmpresaModal({ isOpen, onClose, empresa }: DistintivoEmpresaModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [nombreEmpresa, setNombreEmpresa] = useState('');
  const [vacantesCount, setVacantesCount] = useState(1);
  const [anio, setAnio] = useState(2026);
  const [municipio, setMunicipio] = useState('Chiapas');

  useEffect(() => {
    if (isOpen && empresa) {
      setNombreEmpresa(empresa.nombre || 'Empresa Comprometida');
      setVacantesCount(empresa.vacantesCount && empresa.vacantesCount > 0 ? empresa.vacantesCount : 1);
      setAnio(empresa.anio || 2026);
      setMunicipio(empresa.municipio || 'Chiapas');
    }
  }, [isOpen, empresa]);

  useEffect(() => {
    if (!isOpen || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1200;
    const H = 800;
    canvas.width = W;
    canvas.height = H;

    // 1. Fondo gradiente verde institucional (#235b4e -> #1a473d)
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#235b4e');
    bgGrad.addColorStop(0.55, '#1d4f44');
    bgGrad.addColorStop(1, '#1a473d');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Resplandor radial central sutil
    const radGrad = ctx.createRadialGradient(W / 2, H * 0.42, 40, W / 2, H * 0.42, 520);
    radGrad.addColorStop(0, 'rgba(188, 149, 92, 0.14)');
    radGrad.addColorStop(1, 'rgba(26, 71, 61, 0)');
    ctx.fillStyle = radGrad;
    ctx.fillRect(0, 0, W, H);

    // Patrón sutil de rombos institucionales en las esquinas
    ctx.save();
    ctx.strokeStyle = 'rgba(188, 149, 92, 0.08)';
    ctx.lineWidth = 1.5;
    for (let i = -H; i < W + H; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + H, H);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Marcos dorados (#bc955c)
    ctx.strokeStyle = '#bc955c';
    ctx.lineWidth = 6;
    drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 24);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(188, 149, 92, 0.55)';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 44, 44, W - 88, H - 88, 18);
    ctx.stroke();

    // Acentos de esquina dorados
    const corners = [
      [56, 56, 1, 1],
      [W - 56, 56, -1, 1],
      [56, H - 56, 1, -1],
      [W - 56, H - 56, -1, -1],
    ];
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 3;
    corners.forEach(([cx, cy, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy + dy * 28);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + dx * 28, cy);
      ctx.stroke();
    });

    // 3. Logotipo / Escudo simbólico del SNE Chiapas
    const shieldCx = W / 2;
    const shieldCy = 138;

    // Círculo exterior del escudo
    ctx.save();
    ctx.beginPath();
    ctx.arc(shieldCx, shieldCy, 56, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#bc955c';
    ctx.stroke();

    // Forma de escudo interno
    ctx.beginPath();
    ctx.moveTo(shieldCx - 34, shieldCy - 30);
    ctx.lineTo(shieldCx + 34, shieldCy - 30);
    ctx.lineTo(shieldCx + 34, shieldCy + 4);
    ctx.quadraticCurveTo(shieldCx + 34, shieldCy + 34, shieldCx, shieldCy + 44);
    ctx.quadraticCurveTo(shieldCx - 34, shieldCy + 34, shieldCx - 34, shieldCy + 4);
    ctx.closePath();
    const shieldGrad = ctx.createLinearGradient(shieldCx - 34, shieldCy - 30, shieldCx + 34, shieldCy + 44);
    shieldGrad.addColorStop(0, '#d4af37');
    shieldGrad.addColorStop(1, '#bc955c');
    ctx.fillStyle = shieldGrad;
    ctx.fill();

    // Texto del escudo
    ctx.fillStyle = '#1a473d';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SNE', shieldCx, shieldCy - 6);
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.fillText('CHIAPAS', shieldCx, shieldCy + 14);
    ctx.restore();

    // Subtítulo institucional superior
    ctx.fillStyle = '#e6d3a7';
    ctx.font = 'bold 16px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SERVICIO NACIONAL DE EMPLEO · CHIAPAS', W / 2, 224);

    // 4. Título principal del distintivo
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 31px Arial, sans-serif';
    ctx.fillText('EMPRESA COMPROMETIDA CON EL EMPLEO EN CHIAPAS', W / 2, 276);

    // Línea divisoria dorada
    const lineGrad = ctx.createLinearGradient(W / 2 - 260, 0, W / 2 + 260, 0);
    lineGrad.addColorStop(0, 'rgba(188,149,92,0)');
    lineGrad.addColorStop(0.5, '#bc955c');
    lineGrad.addColorStop(1, 'rgba(188,149,92,0)');
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 260, 304);
    ctx.lineTo(W / 2 + 260, 304);
    ctx.stroke();

    // Etiqueta "OTORGADO A:"
    ctx.fillStyle = '#bc955c';
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.fillText('OTORGA EL PRESENTE DISTINTIVO DIGITAL A', W / 2, 344);

    // 5. Nombre de la empresa en grande
    const displayCompany = (nombreEmpresa || 'Empresa Participante').toUpperCase();
    ctx.fillStyle = '#ffffff';
    let fontSize = displayCompany.length > 36 ? 38 : displayCompany.length > 24 ? 46 : 54;
    ctx.font = `bold ${fontSize}px Georgia, serif`;
    const lines = wrapCanvasText(ctx, displayCompany, W - 200).slice(0, 2);
    const startY = lines.length === 1 ? 422 : 398;
    lines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, startY + idx * (fontSize + 10));
    });

    // Municipio y RFC/Folio si aplica
    const metaParts: string[] = [];
    if (municipio) metaParts.push(municipio.toUpperCase());
    if (empresa?.rfc) metaParts.push(`RFC: ${empresa.rfc}`);
    if (metaParts.length > 0) {
      ctx.fillStyle = '#a7f3d0';
      ctx.font = '600 16px Arial, sans-serif';
      ctx.fillText(metaParts.join('  ·  '), W / 2, lines.length === 1 ? 472 : 494);
    }

    // 6. Badges centrales: Año 2026 + Vacantes publicadas
    const pillY = 540;

    // Pill Año 2026
    drawRoundedRect(ctx, W / 2 - 290, pillY, 240, 68, 14);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fill();
    ctx.strokeStyle = '#bc955c';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#bc955c';
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillText('EDICIÓN', W / 2 - 170, pillY + 22);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillText(String(anio), W / 2 - 170, pillY + 49);

    // Pill Vacantes Publicadas
    drawRoundedRect(ctx, W / 2 + 50, pillY, 240, 68, 14);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fill();
    ctx.strokeStyle = '#bc955c';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#bc955c';
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillText('VACANTES PUBLICADAS', W / 2 + 170, pillY + 22);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillText(`${vacantesCount} ${vacantesCount === 1 ? 'OFERTA' : 'OFERTAS'}`, W / 2 + 170, pillY + 49);

    // 7. Sello inferior institucional
    drawRoundedRect(ctx, 130, 646, W - 260, 74, 14);
    ctx.fillStyle = 'rgba(16, 49, 43, 0.8)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(188, 149, 92, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#e6d3a7';
    ctx.font = 'bold 17px Arial, sans-serif';
    ctx.fillText(
      '✓  Verificado por el Servicio Nacional de Empleo · Gobierno del Estado de Chiapas',
      W / 2,
      677
    );
    ctx.fillStyle = '#94d3c1';
    ctx.font = '13px Arial, sans-serif';
    ctx.fillText(
      'Sistema de Vinculación Laboral de Chiapas (SIVILAB) · Distintivo Digital Oficial',
      W / 2,
      701
    );
  }, [isOpen, nombreEmpresa, vacantesCount, anio, municipio, empresa]);

  if (!isOpen) return null;

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    const safeName = (nombreEmpresa || 'empresa')
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '_')
      .replace(/^_|_$/g, '');
    link.download = `Distintivo_SNE_Chiapas_${safeName}_${anio}.png`;
    link.href = dataUrl;
    link.click();
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4 print:p-0 print:bg-white">
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #distintivo-print-area, #distintivo-print-area * {
            visibility: visible !important;
          }
          #distintivo-print-area {
            position: fixed !important;
            inset: 0 !important;
            width: 100% !important;
            height: 100% !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            background: white !important;
          }
        }
      `}</style>

      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 print:border-0 print:shadow-none">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-[#235b4e] to-[#1a473d] text-white print:hidden">
          <div className="flex items-center gap-3">
            <div className="bg-white/15 border border-[#bc955c]/50 rounded-xl p-2">
              <Award className="w-5 h-5 text-[#bc955c]" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight">Distintivo Digital de Empresa</h2>
              <p className="text-xs text-emerald-100">
                Reconocimiento oficial SNE Chiapas · Listo para descargar o imprimir
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/80 hover:text-white hover:bg-white/10 rounded-lg p-1.5 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-slate-50 print:bg-white print:p-0">
          {/* Controles rápidos para ajustar datos antes de descargar */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs print:hidden">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                <Building2 className="w-3 h-3 inline mr-1 text-[#235b4e]" />
                Nombre de la Empresa
              </label>
              <input
                type="text"
                value={nombreEmpresa}
                onChange={(e) => setNombreEmpresa(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#235b4e]/30 focus:border-[#235b4e]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                <Briefcase className="w-3 h-3 inline mr-1 text-[#bc955c]" />
                Vacantes Publicadas
              </label>
              <input
                type="number"
                min={1}
                value={vacantesCount}
                onChange={(e) => setVacantesCount(Math.max(1, Number(e.target.value) || 1))}
                className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#235b4e]/30 focus:border-[#235b4e]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                <ShieldCheck className="w-3 h-3 inline mr-1 text-[#235b4e]" />
                Año del Distintivo
              </label>
              <input
                type="number"
                value={anio}
                onChange={(e) => setAnio(Number(e.target.value) || 2026)}
                className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#235b4e]/30 focus:border-[#235b4e]"
              />
            </div>
          </div>

          {/* Vista previa del Distintivo (Canvas descargable + printable) */}
          <div id="distintivo-print-area" className="flex flex-col items-center justify-center">
            <div className="w-full max-w-[780px] rounded-2xl overflow-hidden shadow-2xl border-4 border-[#bc955c]/60 bg-[#1a473d]">
              <canvas
                ref={canvasRef}
                className="w-full h-auto block"
                aria-label={`Distintivo Digital de ${nombreEmpresa}`}
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 px-6 py-4 bg-white flex flex-wrap items-center justify-between gap-3 print:hidden">
          <p className="text-xs text-slate-500">
            Formato PNG de alta resolución (1200×800 px) listo para redes sociales o impresión.
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-800 border border-slate-300 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 text-sm font-bold text-[#235b4e] bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-xl transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Imprimir
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              className="px-5 py-2 bg-gradient-to-r from-[#235b4e] to-[#1a473d] hover:from-[#1a473d] hover:to-[#12332c] text-white font-bold text-sm rounded-xl transition-all shadow-md inline-flex items-center gap-2 cursor-pointer border border-[#bc955c]/40"
            >
              <Download className="w-4 h-4 text-[#bc955c]" />
              Descargar Imagen
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DistintivoEmpresaModal;
