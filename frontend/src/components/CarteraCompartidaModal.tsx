import React, { useRef, useState } from 'react';
import html2pdf from 'html2pdf.js';
import { Download, Printer, X, FileText, CheckCircle, Copy, Check, Users, Building, Briefcase, Calendar, Phone, Mail, Award, Sparkles, Loader2 } from 'lucide-react';
import { api } from '../services/api';
import { toast } from 'sonner';

function oklchToRgb(lStr: any, cStr: any, hStr: any, aStr: any = 1): string {
  let l = typeof lStr === 'string' && lStr.endsWith('%') ? parseFloat(lStr) / 100 : parseFloat(lStr);
  let c = typeof cStr === 'string' && cStr.endsWith('%') ? parseFloat(cStr) / 100 : parseFloat(cStr);
  let h = typeof hStr === 'string' && hStr.endsWith('deg') ? parseFloat(hStr) : parseFloat(hStr || 0);
  if (isNaN(h)) h = 0;
  let a = typeof aStr === 'string' && aStr.endsWith('%') ? parseFloat(aStr) / 100 : parseFloat(aStr ?? 1);
  if (isNaN(a)) a = 1;

  const hRad = (h * Math.PI) / 180;
  const a_ = c * Math.cos(hRad);
  const b_ = c * Math.sin(hRad);

  const l_ = l + 0.3963377774 * a_ + 0.2158037573 * b_;
  const m_ = l - 0.1055613458 * a_ - 0.0638541728 * b_;
  const s_ = l - 0.0894841775 * a_ - 1.2914855480 * b_;

  const l3 = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s3 = s_ * s_ * s_;

  const rL = +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
  const gL = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
  const bL = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3;

  const gamma = (x: number) => {
    if (x <= 0.0031308) return 12.92 * x;
    return 1.055 * Math.pow(Math.max(0, x), 1 / 2.4) - 0.055;
  };

  const r = Math.min(255, Math.max(0, Math.round(gamma(rL) * 255)));
  const g = Math.min(255, Math.max(0, Math.round(gamma(gL) * 255)));
  const b = Math.min(255, Math.max(0, Math.round(gamma(bL) * 255)));

  if (a < 1) {
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }
  return `rgb(${r}, ${g}, ${b})`;
}

function oklabToRgb(lStr: any, aStr: any, bStr: any, alphaStr: any = 1): string {
  let inL = typeof lStr === 'string' && lStr.endsWith('%') ? parseFloat(lStr) / 100 : parseFloat(lStr);
  let inA = typeof aStr === 'string' && aStr.endsWith('%') ? parseFloat(aStr) / 100 : parseFloat(aStr);
  let inB = typeof bStr === 'string' && bStr.endsWith('%') ? parseFloat(bStr) / 100 : parseFloat(bStr);
  let inAlpha = typeof alphaStr === 'string' && alphaStr.endsWith('%') ? parseFloat(alphaStr) / 100 : parseFloat(alphaStr ?? 1);

  if (isNaN(inL)) inL = 0;
  if (isNaN(inA)) inA = 0;
  if (isNaN(inB)) inB = 0;
  if (isNaN(inAlpha)) inAlpha = 1;

  const l_ = inL + 0.3963377774 * inA + 0.2158037573 * inB;
  const m_ = inL - 0.1055613458 * inA - 0.0638541728 * inB;
  const s_ = inL - 0.0894841775 * inA - 1.2914855480 * inB;

  const l3 = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s3 = s_ * s_ * s_;

  const rL = +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
  const gL = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
  const bL = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3;

  const gamma = (x: number) => {
    if (x <= 0.0031308) return 12.92 * x;
    return 1.055 * Math.pow(Math.max(0, x), 1 / 2.4) - 0.055;
  };

  const r = Math.min(255, Math.max(0, Math.round(gamma(rL) * 255)));
  const g = Math.min(255, Math.max(0, Math.round(gamma(gL) * 255)));
  const b = Math.min(255, Math.max(0, Math.round(gamma(bL) * 255)));

  if (inAlpha < 1) {
    return `rgba(${r}, ${g}, ${b}, ${inAlpha})`;
  }
  return `rgb(${r}, ${g}, ${b})`;
}

function replaceModernColorsInString(str: string): string {
  if (!str || typeof str !== 'string') return str;
  if (!str.includes('oklch') && !str.includes('oklab') && !str.includes('color(')) return str;

  let res = str;

  // Convert oklch(...)
  if (res.includes('oklch')) {
    res = res.replace(/oklch\(\s*([^/)]+?)(?:\s*\/\s*([^)]+?))?\s*\)/gi, (_match, p1, alpha) => {
      const parts = p1.trim().split(/\s+/);
      const l = parts[0];
      const c = parts[1] || '0';
      const h = parts[2] || '0';
      return oklchToRgb(l, c, h, alpha ?? 1);
    });
  }

  // Convert oklab(...)
  if (res.includes('oklab')) {
    res = res.replace(/oklab\(\s*([^/)]+?)(?:\s*\/\s*([^)]+?))?\s*\)/gi, (_match, p1, alpha) => {
      const parts = p1.trim().split(/\s+/);
      const l = parts[0];
      const a = parts[1] || '0';
      const b = parts[2] || '0';
      return oklabToRgb(l, a, b, alpha ?? 1);
    });
  }

  return res;
}

function convertAnyCssColorToRgb(colorStr: string, canvasCtx?: CanvasRenderingContext2D | null): string {
  if (!colorStr || typeof colorStr !== 'string') return colorStr;
  if (!colorStr.includes('oklch') && !colorStr.includes('oklab') && !colorStr.includes('color(')) {
    return colorStr;
  }

  // Use the canvas 2D context to let the browser natively convert to standard rgb/rgba/#hex
  if (canvasCtx) {
    try {
      canvasCtx.fillStyle = '#000000';
      canvasCtx.fillStyle = colorStr;
      const res = canvasCtx.fillStyle;
      if (res && !res.includes('oklch') && !res.includes('oklab') && !res.includes('color(')) {
        return res;
      }
    } catch {}
  }

  return replaceModernColorsInString(colorStr);
}

export function resolveCandidatoConocimientosYHabilidades(c: any) {
  const rawSol = (c.solicitud?.conocimientoyHabilidades || c.solicitud?.conocimientos || '').trim();
  const rawSeeker = (c.habilidades || '').trim();

  let habPart = '';
  let compPart = '';

  const fullRaw = `${rawSol} ${rawSeeker}`;
  if (fullRaw.includes('[Habilidades:')) {
    habPart = fullRaw.split('[Habilidades:')[1]?.split(']')[0]?.trim() || '';
  }
  if (fullRaw.includes('[Competencias:')) {
    compPart = fullRaw.split('[Competencias:')[1]?.split(']')[0]?.trim() || '';
  }

  // Extraer texto base limpio de Conocimientos
  let conocimientos = rawSol.split('[Competencias:')[0]?.split('[Habilidades:')[0]?.trim();
  if (!conocimientos) {
    conocimientos = rawSeeker.split('[Competencias:')[0]?.split('[Habilidades:')[0]?.trim();
  }
  if (!conocimientos) {
    conocimientos = 'Experiencia y conocimientos técnicos aplicados en el puesto solicitado.';
  }

  // Resolver Habilidades y Competencias
  let habilidades = [habPart, compPart].filter(Boolean).join(', ');

  // Si no había etiquetas explícitas y rawSeeker es idéntico a conocimientos o es el mismo texto largo:
  if (!habilidades || rawSeeker === conocimientos || (rawSeeker && conocimientos.includes(rawSeeker))) {
    const detected: string[] = [];
    const textToAnalyze = (conocimientos + ' ' + (c.puestoSol || '') + ' ' + (c.ocupacion || '')).toLowerCase();
    
    if (textToAnalyze.includes('responsab')) detected.push('Responsabilidad');
    if (textToAnalyze.includes('puntual')) detected.push('Puntualidad');
    if (textToAnalyze.includes('honest')) detected.push('Honestidad');
    if (textToAnalyze.includes('organizad') || textToAnalyze.includes('organiza')) detected.push('Organización');
    if (textToAnalyze.includes('preventiv') || textToAnalyze.includes('seguridad')) detected.push('Conducción preventiva');
    if (textToAnalyze.includes('equipo')) detected.push('Trabajo en equipo');
    if (textToAnalyze.includes('atención') || textToAnalyze.includes('servicio') || textToAnalyze.includes('cliente')) detected.push('Orientación al cliente');
    if (textToAnalyze.includes('comunic')) detected.push('Comunicación efectiva');
    if (textToAnalyze.includes('lider')) detected.push('Liderazgo');
    if (textToAnalyze.includes('proactiv')) detected.push('Proactividad');
    if (textToAnalyze.includes('negocia')) detected.push('Negociación');
    if (textToAnalyze.includes('rutas') || textToAnalyze.includes('chofer') || textToAnalyze.includes('transporte')) {
      if (!detected.includes('Conducción preventiva')) detected.push('Conducción preventiva');
      detected.push('Apego a normas de tránsito');
    }

    if (detected.length > 0) {
      habilidades = detected.join(', ');
    } else if (rawSeeker && rawSeeker !== conocimientos && rawSeeker.length < 150) {
      habilidades = rawSeeker;
    } else {
      habilidades = 'Responsabilidad, Trabajo en equipo, Puntualidad, Orientación al servicio';
    }
  }

  return {
    conocimientos,
    habilidades
  };
}

export interface CarteraCompartidaModalProps {
  isOpen: boolean;
  onClose: () => void;
  vacante: any;
  candidatos: any[];
  consejeroInfo?: any;
}

export const CarteraCompartidaModal: React.FC<CarteraCompartidaModalProps> = ({
  isOpen,
  onClose,
  vacante,
  candidatos,
  consejeroInfo
}) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

  if (!isOpen || !vacante || !candidatos || candidatos.length === 0) {
    return null;
  }

  const puestoOfrecido = vacante.puestoOfrecido || 'Puesto no especificado';
  const noVacante = vacante.noVacante || `VAC-${vacante.cveVacante || vacante.id || ''}`;
  const empresaNombre = vacante.empresa?.nombreComercial || vacante.empresa?.razonSocial || vacante.nombreEmpresa || 'Empresa Registrada';
  const fechaHoy = new Date().toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
  const horaHoy = new Date().toLocaleTimeString('es-MX', {
    hour: '2-digit',
    minute: '2-digit'
  });

  const getPdfOptions = () => {
    return {
      margin: [8, 8, 8, 8],
      filename: `Cartera_Compartida_${noVacante.replace(/[^a-zA-Z0-9_-]/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        letterRendering: true,
        logging: false,
        scrollY: 0,
        windowWidth: 1024,
        onclone: (clonedDoc: Document) => {
          const canvas = clonedDoc.createElement('canvas');
          canvas.width = canvas.height = 1;
          const ctx = canvas.getContext('2d');

          // 1. Sanitizar hojas de estilo completas en el documento clonado (convierte oklch/oklab de Tailwind v4 a RGB)
          try {
            const styles = clonedDoc.querySelectorAll('style');
            styles.forEach((styleEl) => {
              let text = styleEl.textContent || '';
              if (!text && (styleEl as any).sheet) {
                try {
                  const rules = (styleEl as any).sheet.cssRules;
                  for (let i = 0; i < rules.length; i++) {
                    text += rules[i].cssText + '\n';
                  }
                } catch {}
              }
              if (text && (text.includes('oklch') || text.includes('oklab') || text.includes('color('))) {
                styleEl.textContent = replaceModernColorsInString(text);
              }
            });
          } catch (e) {
            console.warn('Error sanitizando estilos clonados:', e);
          }

          // 2. Inyectar regla global que neutraliza los border-color, outline y box-shadow de Tailwind v4
          const style = clonedDoc.createElement('style');
          style.innerHTML = `
            *, *::before, *::after {
              border-color: #cbd5e1 !important;
              outline-color: transparent !important;
              box-shadow: none !important;
              text-shadow: none !important;
            }
          `;
          clonedDoc.head.appendChild(style);

          // 3. Sanitizar todos los nodos del árbol clonado
          const allNodes = clonedDoc.querySelectorAll<HTMLElement>('*');
          const targetView = clonedDoc.defaultView || window;

          const COLOR_PROPS = [
            'color',
            'backgroundColor',
            'borderColor',
            'borderTopColor',
            'borderRightColor',
            'borderBottomColor',
            'borderLeftColor',
            'outlineColor',
            'textDecorationColor',
            'fill',
            'stroke'
          ] as const;

          allNodes.forEach((el) => {
            if (el.getAttribute && el.getAttribute('style')) {
              const s = el.getAttribute('style');
              if (s && (s.includes('oklch') || s.includes('oklab') || s.includes('color('))) {
                el.setAttribute('style', replaceModernColorsInString(s));
              }
            }

            try {
              const comp = targetView.getComputedStyle(el);

              // Convert all known color properties
              COLOR_PROPS.forEach((prop) => {
                const val = comp[prop];
                if (val && typeof val === 'string' && (val.includes('oklch') || val.includes('oklab') || val.includes('color('))) {
                  el.style[prop] = convertAnyCssColorToRgb(val, ctx);
                }
              });

              // Also scan all indexed properties on computed style
              for (let i = 0; i < comp.length; i++) {
                const propName = comp[i];
                const val = comp.getPropertyValue(propName);
                if (val && (val.includes('oklch') || val.includes('oklab') || val.includes('color('))) {
                  el.style.setProperty(propName, convertAnyCssColorToRgb(val, ctx), 'important');
                }
              }
            } catch {}
          });
        }
      },
      jsPDF: { unit: 'mm', format: 'letter', orientation: 'portrait' },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
    };
  };

  const handleDownloadPDF = async () => {
    const element = contentRef.current || document.getElementById('cartera-compartida-print-sheet');
    if (!element) return;

    setIsExporting(true);
    toast.info('Generando documento PDF de Cartera Compartida...');

    const originalGetComputedStyle = window.getComputedStyle;
    const canvasHelper = document.createElement('canvas');
    canvasHelper.width = canvasHelper.height = 1;
    const ctxHelper = canvasHelper.getContext('2d');

    const convertColorIfNeeded = (val: any) => {
      if (typeof val !== 'string') return val;
      if (!val.includes('oklch') && !val.includes('oklab') && !val.includes('color(')) return val;
      return convertAnyCssColorToRgb(val, ctxHelper);
    };

    const proxyHandler: ProxyHandler<CSSStyleDeclaration> = {
      get(target, prop) {
        let orig: any;
        try {
          orig = (target as any)[prop];
        } catch {
          return undefined;
        }

        if (typeof orig === 'function') {
          if (prop === 'getPropertyValue') {
            return (propertyName: string) => {
              const v = target.getPropertyValue(propertyName);
              return convertColorIfNeeded(v);
            };
          }
          return orig.bind(target);
        }
        if (typeof orig === 'string') {
          return convertColorIfNeeded(orig);
        }
        return orig;
      }
    };

    try {
      window.getComputedStyle = function(elt: Element, pseudoElt?: string | null) {
        const style = originalGetComputedStyle.call(window, elt, pseudoElt);
        return new Proxy(style, proxyHandler);
      };

      const opt = getPdfOptions();
      await html2pdf().set(opt).from(element).save();
      toast.success('PDF de Cartera Compartida descargado exitosamente.');
    } catch (err) {
      console.error('Error al generar PDF de Cartera:', err);
      toast.error('Ocurrió un error al generar el archivo PDF descargable.');
    } finally {
      window.getComputedStyle = originalGetComputedStyle;
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCopySummary = () => {
    let summaryText = `*CARTERA COMPARTIDA DE CANDIDATOS - SIVILAB*\n`;
    summaryText += `Oferta: ${puestoOfrecido} (${noVacante})\n`;
    summaryText += `Empresa: ${empresaNombre}\n`;
    summaryText += `Fecha: ${fechaHoy}\n`;
    summaryText += `Total candidatos: ${candidatos.length}\n\n`;

    candidatos.forEach((c, idx) => {
      const nombreCompleto = `${c.nombre || ''} ${c.paterno || ''} ${c.materno || ''}`.trim();
      const exp = c.solicitud?.experiencia || c.solicitud?.experienciaAnos || 'Sin experiencia registrada';
      const { conocimientos, habilidades } = resolveCandidatoConocimientosYHabilidades(c);
      summaryText += `${idx + 1}. *${nombreCompleto}* (Folio: #${c.seekerId || c.id || c.cveSolicitante})\n`;
      summaryText += `   - Teléfono: ${c.telefono || 'No registrado'}\n`;
      summaryText += `   - Correo: ${c.email || 'No registrado'}\n`;
      summaryText += `   - Experiencia: ${exp}\n`;
      summaryText += `   - Conocimientos: ${conocimientos}\n`;
      summaryText += `   - Habilidades y Competencias: ${habilidades}\n`;
      summaryText += `   - Compatibilidad: ${c.match?.scoreTotal || 0}%\n\n`;
    });

    navigator.clipboard.writeText(summaryText);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto font-sans animate-fade-in text-left">
      <style>{`
        @media print {
          @page {
            margin: 8mm;
            size: letter portrait;
          }
          body * {
            visibility: hidden !important;
          }
          #cartera-compartida-print-sheet, #cartera-compartida-print-sheet * {
            visibility: visible !important;
          }
          #cartera-compartida-print-sheet {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            box-shadow: none !important;
            border: none !important;
          }
          #cartera-compartida-print-sheet p {
            text-align: justify !important;
          }
        }
        #cartera-compartida-print-sheet p.text-justify,
        #cartera-compartida-print-sheet .text-justify {
          text-align: justify !important;
          text-justify: inter-word;
        }
      `}</style>

      <div className="bg-white rounded-xl shadow-2xl max-w-5xl w-full max-h-[94vh] flex flex-col border border-slate-300 overflow-hidden my-auto">
        
        {/* Top Action Bar */}
        <div className="bg-gradient-to-r from-[#17463b] via-[#235b4e] to-[#17463b] text-white px-5 py-3.5 flex items-center justify-between border-b-2 border-[#bc955c] shadow-md shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center border border-white/20">
              <FileText className="w-5 h-5 text-[#f5d085]" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black uppercase tracking-wide flex items-center gap-2">
                Documento Oficial: Cartera Compartida
                <span className="bg-[#bc955c] text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-xs">
                  {candidatos.length} Candidato{candidatos.length !== 1 ? 's' : ''}
                </span>
              </h3>
              <p className="text-[11px] text-emerald-100 font-medium">
                Listo para descargar en PDF, imprimir o entregar al representante de la empresa.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopySummary}
              className="bg-white/15 hover:bg-white/25 text-white text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer border border-white/20"
              title="Copiar resumen estructurado para WhatsApp o Correo"
            >
              {copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{copiedSummary ? '¡Copiado!' : 'Copiar Texto'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPDF}
              disabled={isExporting}
              className="bg-[#bc955c] hover:bg-[#a6824c] text-white text-xs font-bold px-4 py-2 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer shadow-sm disabled:opacity-50"
              title="Descargar Cartera en Formato PDF Oficial"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExporting ? 'Generando...' : 'Descargar PDF'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              disabled={isExporting}
              className="bg-white/15 hover:bg-white/25 text-white text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer border border-white/20"
              title="Imprimir formato de cartera"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Imprimir</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="text-white/80 hover:text-white hover:bg-white/15 rounded-lg p-1.5 text-xl font-bold cursor-pointer transition-colors ml-2"
              title="Cerrar ventana"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Document Preview Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100 flex justify-center">
          
          {/* Printable Sheet */}
          <div
            id="cartera-compartida-print-sheet"
            ref={contentRef}
            className="w-full max-w-[850px] bg-white shadow-xl p-6 sm:p-8 rounded-lg border border-slate-200 text-slate-800"
            style={{
              backgroundColor: '#ffffff',
              color: '#334155',
              fontFamily: 'system-ui, -apple-system, sans-serif'
            }}
          >
            {/* 1. Encabezado Institucional */}
            <div className="flex items-center justify-between pb-3 border-b-2 border-[#235b4e] gap-4">
              <div className="w-32 shrink-0 flex items-center justify-start">
                <img
                  src={`${api.assetsUrl}/uploads/logos/logo_izq.png`}
                  crossOrigin="anonymous"
                  alt="Gobierno de Chiapas"
                  className="max-h-12 w-auto object-contain block"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              </div>

              <div className="flex-1 text-center">
                <h1 className="text-xs sm:text-[13px] font-black uppercase text-[#235b4e] leading-tight tracking-tight">
                  GOBIERNO DEL ESTADO DE CHIAPAS
                </h1>
                <h2 className="text-[10px] sm:text-[11px] font-bold uppercase text-slate-700 mt-0.5 leading-tight">
                  SECRETARÍA DE ECONOMÍA Y DEL TRABAJO
                </h2>
                <h3 className="text-[9px] sm:text-[10px] font-bold uppercase text-slate-600 mt-0.5 leading-tight">
                  SUBSECRETARÍA DEL SERVICIO NACIONAL DE EMPLEO CHIAPAS
                </h3>
                <p className="text-[9px] font-extrabold uppercase text-[#bc955c] mt-0.5 tracking-wider">
                  SISTEMA INTEGRAL DE VINCULACIÓN LABORAL (SIVILAB)
                </p>
              </div>

              <div className="w-32 shrink-0 flex items-center justify-end">
                <img
                  src={`${api.assetsUrl}/uploads/logos/logo_der.png`}
                  crossOrigin="anonymous"
                  alt="SNE Chiapas"
                  className="max-h-12 w-auto object-contain block"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              </div>
            </div>

            {/* 2. Banner de Cartera y Vacante */}
            <div className="my-4 p-3.5 bg-slate-50 border border-slate-200 rounded-lg flex flex-col gap-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-2 gap-2">
                <div>
                  <span className="text-[10px] font-black tracking-widest text-[#235b4e] uppercase block">
                    DOCUMENTO DE INTERMEDIACIÓN LABORAL
                  </span>
                  <h2 className="text-base sm:text-lg font-black uppercase text-slate-900 leading-tight">
                    CARTERA COMPARTIDA DE CANDIDATOS
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 px-3 py-1 rounded text-xs font-black uppercase font-mono shadow-xs">
                    {noVacante}
                  </span>
                  <span className="bg-slate-200 text-slate-700 px-2.5 py-1 rounded text-[11px] font-bold">
                    {fechaHoy}
                  </span>
                </div>
              </div>

              {/* Datos de la Oferta y Empresa */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs pt-1">
                <div>
                  <span className="text-slate-500 font-bold block text-[10px] uppercase">Empresa Destino:</span>
                  <span className="font-extrabold text-slate-800 uppercase block break-words" title={empresaNombre}>
                    {empresaNombre}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 font-bold block text-[10px] uppercase">Puesto Ofrecido:</span>
                  <span className="font-black text-[#235b4e] uppercase block break-words" title={puestoOfrecido}>
                    {puestoOfrecido}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 font-bold block text-[10px] uppercase">Candidatos Presentados:</span>
                  <span className="font-extrabold text-slate-800 block">
                    {candidatos.length} Candidato{candidatos.length !== 1 ? 's' : ''} Compatibles
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 font-bold block text-[10px] uppercase">Estatus de Vinculación:</span>
                  <span className="font-extrabold text-emerald-700 block flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5 inline text-emerald-600" /> Canalizados a Vacante
                  </span>
                </div>
              </div>
            </div>

            {/* 3. Lista de Fichas de Candidatos Compartidos */}
            <div className="space-y-4">
              <h4 className="text-xs font-black uppercase text-slate-700 border-b pb-1 flex items-center justify-between">
                <span>Perfiles de Candidatos Canalizados</span>
                <span className="text-[10px] font-bold text-slate-500 font-mono">
                  SIVILAB SNE
                </span>
              </h4>

              {candidatos.map((c, index) => {
                const seekerId = c.seekerId || c.id || c.cveSolicitante;
                const nombreCompleto = `${c.nombre || ''} ${c.paterno || ''} ${c.materno || ''}`.trim().toUpperCase();
                const puestoSol = c.solicitud?.puestoSol || c.ocupacion || 'No especificado';
                const expAnos = c.solicitud?.experiencia || c.solicitud?.experienciaAnos || 'Sin experiencia registrada';
                const { conocimientos, habilidades } = resolveCandidatoConocimientosYHabilidades(c);
                const escolaridad = c.escolaridad || 'No especificada';
                const municipio = c.municipio || 'Chiapas';

                return (
                  <div
                    key={seekerId || index}
                    className="border border-slate-300 rounded-lg p-3.5 bg-white relative page-break-inside-avoid shadow-2xs"
                    style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
                  >
                    {/* Header Candidato (sin puntaje de match) */}
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-2 gap-2">
                      <div className="flex items-center gap-2">
                        <span className="bg-[#235b4e] text-white font-black text-xs px-2 py-0.5 rounded font-mono">
                          #{index + 1}
                        </span>
                        <div>
                          <h5 className="font-black text-sm text-slate-900 uppercase">
                            {nombreCompleto}
                          </h5>
                          <span className="text-[10px] text-slate-500 font-mono font-bold">
                            FOLIO: #{seekerId} &nbsp;|&nbsp; CURP: {c.curp || 'NO REGISTRADA'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Datos de Contacto */}
                    <div className="flex flex-row items-center justify-between gap-3 text-xs bg-slate-50 px-3.5 py-2.5 rounded-lg border border-slate-200 mb-2.5">
                      <div className="flex items-center gap-1.5 whitespace-nowrap">
                        <Phone className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span className="font-bold text-slate-600 text-[11px]">Teléfono:</span>
                        <span className="font-extrabold text-slate-800 text-[11px] font-mono">{c.telefono || 'Sin teléfono'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 whitespace-nowrap">
                        <Mail className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span className="font-bold text-slate-600 text-[11px]">Correo:</span>
                        <span className="font-bold text-slate-800 text-[11px]">{c.email || 'Sin correo'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 whitespace-nowrap">
                        <Building className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span className="font-bold text-slate-600 text-[11px]">Municipio:</span>
                        <span className="font-bold text-slate-800 text-[11px]">{municipio}</span>
                      </div>
                    </div>

                    {/* Fila de Perfil y Experiencia */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs mb-3">
                      <div>
                        <span className="text-slate-500 font-bold block text-[10px] uppercase">Puesto Solicitado / Ocupación:</span>
                        <span className="font-extrabold text-slate-800 text-xs block break-words">{puestoSol}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 font-bold block text-[10px] uppercase">Experiencia Acreditada:</span>
                        <span className="font-extrabold text-[#235b4e] text-xs block">{expAnos}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 font-bold block text-[10px] uppercase">Escolaridad Acreditada:</span>
                        <span className="font-bold text-slate-800 text-xs block">{escolaridad}</span>
                      </div>
                    </div>

                    {/* Conocimientos y Habilidades a lo ancho de la hoja (parte inferior) */}
                    <div className="space-y-2.5 pt-2.5 border-t border-slate-200 text-xs">
                      <div>
                        <span className="text-slate-600 font-extrabold block text-[10px] uppercase tracking-wider mb-1">
                          Conocimientos Relevantes:
                        </span>
                        <p 
                          className="font-medium text-slate-800 text-xs leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-200 w-full break-words whitespace-pre-wrap text-justify"
                          style={{ textAlign: 'justify' }}
                        >
                          {conocimientos}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-600 font-extrabold block text-[10px] uppercase tracking-wider mb-1">
                          Habilidades y Competencias:
                        </span>
                        <p 
                          className="font-bold text-emerald-950 text-xs leading-relaxed bg-emerald-50/70 p-2.5 rounded-lg border border-emerald-200 w-full break-words text-justify"
                          style={{ textAlign: 'justify' }}
                        >
                          {habilidades}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 4. Bloque Oficial de Firmas */}
            <div 
              className="mt-6 pt-4 border-t-2 border-slate-300 grid grid-cols-2 gap-8 text-center text-xs page-break-inside-avoid"
              style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
            >
              <div className="flex flex-col items-center justify-end h-28">
                <div className="w-48 sm:w-64 border-b border-slate-400 mb-1"></div>
                <span className="font-extrabold text-slate-800 uppercase block text-[11px]">
                  {consejeroInfo?.nombreCompleto || 'CONSEJERO(A) LABORAL'}
                </span>
                <span className="text-slate-500 text-[10px] uppercase">
                  Servicio Nacional de Empleo Chiapas
                </span>
                <span className="text-slate-400 text-[9px]">SIVILAB - Bolsa Digital</span>
              </div>

              <div className="flex flex-col items-center justify-end h-28">
                <div className="w-48 sm:w-64 border-b border-slate-400 mb-1"></div>
                <span className="font-extrabold text-slate-800 uppercase block text-[11px]">
                  REPRESENTANTE DE LA EMPRESA
                </span>
                <span className="text-slate-500 text-[10px] uppercase">
                  {empresaNombre}
                </span>
                <span className="text-slate-400 text-[9px]">Nombre, Firma y Sello de Recibido</span>
              </div>
            </div>

            {/* 5. Pie Institucional */}
            <div className="mt-4 pt-2 border-t border-slate-200 text-[9px] text-slate-400">
              <p className="text-justify" style={{ textAlign: 'justify' }}>
                Documento Oficial expedido por el Servicio Nacional de Empleo Chiapas a través del Sistema Integral de Vinculación Laboral (SIVILAB).
              </p>
              <p className="mt-0.5 text-justify" style={{ textAlign: 'justify' }}>
                La información personal de los candidatos se proporciona con fines exclusivos de selección y reclutamiento laboral conforme a las leyes vigentes de protección de datos personales.
              </p>
            </div>
          </div>
        </div>

        {/* Modal Footer Controls */}
        <div className="bg-slate-50 px-5 py-3 border-t border-slate-300 flex items-center justify-between shrink-0">
          <span className="text-xs text-slate-500 font-medium">
            Se vincularon <strong className="text-emerald-700">{candidatos.length}</strong> candidato{candidatos.length !== 1 ? 's' : ''} a la oferta <strong>{noVacante}</strong>.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPDF}
              disabled={isExporting}
              className="bg-[#235b4e] hover:bg-[#1a473d] text-white text-xs font-bold px-4 py-2 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Descargar PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="bg-slate-700 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
