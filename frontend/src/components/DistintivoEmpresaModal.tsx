import React, { useEffect, useRef, useState } from 'react';
import { Award, Download, Printer, ShieldCheck, X, Building2, Briefcase } from 'lucide-react';
import { api } from '../services/api';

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
  isInline?: boolean;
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

export function DistintivoEmpresaModal({ isOpen, onClose, empresa, isInline = false }: DistintivoEmpresaModalProps) {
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
    let isCancelled = false;

    const loadImage = (url: string): Promise<HTMLImageElement | null> =>
      new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = url;
      });

    const renderDistintivo = async () => {
      const [logoIzqImg, logoDerImg, plecaImg] = await Promise.all([
        loadImage(`${api.assetsUrl}/uploads/logos/logo_izq.png`),
        loadImage(`${api.assetsUrl}/uploads/logos/logo_der.png`),
        loadImage(`${api.assetsUrl}/uploads/logos/pleca.png`),
      ]);

      if (isCancelled || !canvasRef.current) return;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = 1200;
      const H = 800;
      canvas.width = W;
      canvas.height = H;

      // 1. Lienzo blanco puro oficial (estilo Expediente de Candidatos)
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);

      // Marco fino dorado simétrico sin franjas ni bloques pesados
      ctx.strokeStyle = 'rgba(188, 149, 92, 0.55)';
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, 32, 28, W - 64, H - 56, 10);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(97, 18, 50, 0.14)';
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, 40, 36, W - 80, H - 72, 6);
      ctx.stroke();

      const centerX = W / 2;

      // 2. Cabecera Oficial idéntica al Expediente de Candidatos
      const drawContainedLogo = (
        img: HTMLImageElement | null,
        boxX: number,
        boxY: number,
        boxW: number,
        boxH: number
      ) => {
        if (!img || !img.naturalWidth || !img.naturalHeight) return false;
        const scale = Math.min(boxW / img.naturalWidth, boxH / img.naturalHeight);
        const drawW = img.naturalWidth * scale;
        const drawH = img.naturalHeight * scale;
        const dx = boxX + (boxW - drawW) / 2;
        const dy = boxY + (boxH - drawH) / 2;
        ctx.drawImage(img, dx, dy, drawW, drawH);
        return true;
      };

      const drewIzq = drawContainedLogo(logoIzqImg, 78, 54, 220, 92);
      const drewDer = drawContainedLogo(logoDerImg, W - 308, 54, 230, 92);

      if (!drewIzq) {
        ctx.textAlign = 'left';
        ctx.fillStyle = '#611232';
        ctx.font = 'bold 20px Georgia, serif';
        ctx.fillText('Trabajo · SNE', 84, 100);
      }
      if (!drewDer) {
        ctx.textAlign = 'right';
        ctx.fillStyle = '#1B473C';
        ctx.font = 'bold 16px Arial, sans-serif';
        ctx.fillText('CHIAPAS 2024 - 2030', W - 84, 100);
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#611232';
      ctx.font = 'bold 17px Arial, sans-serif';
      ctx.fillText('SECRETARÍA DE ECONOMÍA Y DEL TRABAJO', centerX, 78);
      ctx.fillStyle = '#475569';
      ctx.font = 'bold 14px Arial, sans-serif';
      ctx.fillText('SUBSECRETARÍA DEL SERVICIO NACIONAL DE EMPLEO', centerX, 104);
      ctx.fillStyle = '#64748B';
      ctx.font = '600 12px Arial, sans-serif';
      ctx.fillText('DIRECCIÓN DE VINCULACIÓN LABORAL', centerX, 126);

      // Línea divisoria limpia bajo la cabecera
      const topDivGrad = ctx.createLinearGradient(78, 0, W - 78, 0);
      topDivGrad.addColorStop(0, 'rgba(188, 149, 92, 0.15)');
      topDivGrad.addColorStop(0.5, 'rgba(188, 149, 92, 0.8)');
      topDivGrad.addColorStop(1, 'rgba(188, 149, 92, 0.15)');
      ctx.strokeStyle = topDivGrad;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(78, 166);
      ctx.lineTo(W - 78, 166);
      ctx.stroke();

      // 3. Título Editorial del Distintivo
      ctx.fillStyle = '#9A7843';
      ctx.font = 'bold 13px Arial, sans-serif';
      ctx.fillText('RECONOCIMIENTO INSTITUCIONAL AL IMPACTO LABORAL', centerX, 206);

      ctx.fillStyle = '#173F35';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.fillText('Empresa Comprometida con el Empleo', centerX, 248);

      // Ornamento minimalista con rombo dorado
      ctx.strokeStyle = 'rgba(188, 149, 92, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(centerX - 180, 284);
      ctx.lineTo(centerX - 18, 284);
      ctx.moveTo(centerX + 18, 284);
      ctx.lineTo(centerX + 180, 284);
      ctx.stroke();

      ctx.fillStyle = '#BC955C';
      ctx.beginPath();
      ctx.moveTo(centerX, 277);
      ctx.lineTo(centerX + 7, 284);
      ctx.lineTo(centerX, 291);
      ctx.lineTo(centerX - 7, 284);
      ctx.closePath();
      ctx.fill();

      // 4. Otorgado a + Nombre de la Empresa
      ctx.fillStyle = '#64748B';
      ctx.font = '600 13px Arial, sans-serif';
      ctx.fillText('OTORGADO OFICIALMENTE A', centerX, 322);

      const displayCompany = (nombreEmpresa || 'Empresa Participante').toUpperCase();
      ctx.fillStyle = '#0F172A';
      const fontSize = displayCompany.length > 36 ? 38 : displayCompany.length > 24 ? 46 : 54;
      ctx.font = `bold ${fontSize}px Georgia, serif`;
      const lines = wrapCanvasText(ctx, displayCompany, W - 220).slice(0, 2);
      const startY = lines.length === 1 ? 388 : 370;
      lines.forEach((line, idx) => {
        ctx.fillText(line, centerX, startY + idx * (fontSize + 10));
      });

      const metaParts: string[] = [];
      if (municipio) metaParts.push(municipio.toUpperCase());
      if (empresa?.rfc) metaParts.push(`RFC: ${empresa.rfc}`);
      if (metaParts.length > 0) {
        ctx.fillStyle = '#475569';
        ctx.font = '600 15px Arial, sans-serif';
        ctx.fillText(metaParts.join('   ·   '), centerX, lines.length === 1 ? 440 : 464);
      }

      // 5. Franja Editorial de Métricas (3 columnas limpias entre líneas finas)
      const bandTop = 502;
      const bandBottom = 598;
      ctx.strokeStyle = 'rgba(27, 71, 60, 0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(130, bandTop);
      ctx.lineTo(W - 130, bandTop);
      ctx.moveTo(130, bandBottom);
      ctx.lineTo(W - 130, bandBottom);
      ctx.stroke();

      const col1X = 300;
      const col2X = centerX;
      const col3X = W - 300;
      ctx.strokeStyle = 'rgba(188, 149, 92, 0.35)';
      ctx.beginPath();
      ctx.moveTo(450, bandTop + 18);
      ctx.lineTo(450, bandBottom - 18);
      ctx.moveTo(750, bandTop + 18);
      ctx.lineTo(750, bandBottom - 18);
      ctx.stroke();

      ctx.fillStyle = '#9A7843';
      ctx.font = 'bold 11px Arial, sans-serif';
      ctx.fillText('EDICIÓN ANUAL', col1X, bandTop + 30);
      ctx.fillStyle = '#173F35';
      ctx.font = 'bold 30px Georgia, serif';
      ctx.fillText(String(anio), col1X, bandTop + 62);

      ctx.fillStyle = '#9A7843';
      ctx.font = 'bold 11px Arial, sans-serif';
      ctx.fillText('OFERTA LABORAL GENERADA', col2X, bandTop + 30);
      ctx.fillStyle = '#173F35';
      ctx.font = 'bold 30px Georgia, serif';
      ctx.fillText(`${vacantesCount} ${vacantesCount === 1 ? 'VACANTE' : 'VACANTES'}`, col2X, bandTop + 62);

      ctx.fillStyle = '#9A7843';
      ctx.font = 'bold 11px Arial, sans-serif';
      ctx.fillText('ESTATUS INSTITUCIONAL', col3X, bandTop + 30);
      ctx.fillStyle = '#1B473C';
      ctx.font = 'bold 24px Georgia, serif';
      ctx.fillText('✓  VERIFICADA', col3X, bandTop + 62);

      // 6. Pie limpio + Pleca Institucional Oficial (igual que Expediente de Candidatos)
      ctx.fillStyle = '#475569';
      ctx.font = 'bold 12px Arial, sans-serif';
      ctx.fillText(
        'VERIFICADO POR EL SERVICIO NACIONAL DE EMPLEO · GOBIERNO DEL ESTADO DE CHIAPAS · SIVILAB',
        centerX,
        636
      );

      const drewPleca = drawContainedLogo(plecaImg, 78, 660, W - 156, 86);
      if (!drewPleca) {
        ctx.fillStyle = '#64748B';
        ctx.font = '11px Arial, sans-serif';
        ctx.fillText(
          'Plataforma Oficial SIVILAB · Vinculación Laboral Gratuita y Transparente',
          centerX,
          682
        );
      }
    };

    renderDistintivo();

    return () => {
      isCancelled = true;
    };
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
    <div className={isInline ? 'w-full print:p-0 print:bg-white animate-fade-in' : 'fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4 print:p-0 print:bg-white'}>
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

      <div className={`bg-white rounded-2xl flex flex-col overflow-hidden border border-slate-200 print:border-0 print:shadow-none ${isInline ? 'w-full shadow-md' : 'shadow-2xl w-full max-w-4xl max-h-[92vh]'}`}>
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
