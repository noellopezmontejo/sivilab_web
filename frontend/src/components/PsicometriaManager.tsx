import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { FileText, Award, BarChart2, Shield, Upload, Download, Trash2, CheckCircle, AlertCircle, Sparkles, Copy, Check, Info, X, HelpCircle, Key, Mail, ExternalLink, Eye } from 'lucide-react';

interface PsicometriaManagerProps {
  token: string;
  seekerId: number;
  candidateName?: string;
  candidateCurp?: string;
  candidateEmail?: string;
  candidateFolio?: string;
  onSaved?: () => void;
  canSave?: boolean;
}

export const PsicometriaManager: React.FC<PsicometriaManagerProps> = ({ 
  token, 
  seekerId, 
  candidateName = '',
  candidateCurp = '',
  candidateEmail = '',
  candidateFolio = '',
  onSaved, 
  canSave = true 
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'terman' | 'zavic' | 'lifo' | 'valpar'>('terman');
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string; tipoPrueba?: string } | null>(null);
  const [copiedSuccess, setCopiedSuccess] = useState(false);
  const [showManualInstructions, setShowManualInstructions] = useState(false);

  // TERMAN State
  const [termanData, setTermanData] = useState({
    s1: 0, s2: 0, s3: 0, s4: 0, s5: 0, s6: 0, s7: 0, s8: 0, s9: 0, s10: 0,
    interpretacion: '',
    documentoUrl: '',
    documentoNombre: ''
  });

  // ZAVIC State
  const [zavicData, setZavicData] = useState({
    // Valores
    moral: 0, legalidad: 0, religion: 0, corrupcion: 0,
    // Intereses
    economico: 0, politico: 0, social: 0, religioso: 0,
    interpretacion: '',
    documentoUrl: '',
    documentoNombre: ''
  });

  // LIFO State
  const [lifoData, setLifoData] = useState({
    // Normal
    apoyoNormal: 0, directivoNormal: 0, analiticoNormal: 0, sociableNormal: 0,
    // Estrés / Presión
    apoyoEstres: 0, directivoEstres: 0, analiticoEstres: 0, sociableEstres: 0,
    interpretacion: '',
    documentoUrl: '',
    documentoNombre: ''
  });

  // VALPAR State
  const [valparData, setValparData] = useState({
    documentoUrl: '',
    documentoNombre: '',
    interpretacion: ''
  });
  const [uploading, setUploading] = useState<Record<string, boolean>>({});
  const [deletingDoc, setDeletingDoc] = useState<string | null>(null);

  // TERMAN Calculations
  const termanMax = { s1: 30, s2: 22, s3: 30, s4: 18, s5: 12, s6: 20, s7: 20, s8: 17, s9: 18, s10: 11 };
  const termanRawTotal = termanData.s1 + termanData.s2 + termanData.s3 + termanData.s4 + termanData.s5 + 
                          termanData.s6 + termanData.s7 + termanData.s8 + termanData.s9 + termanData.s10;

  const calculateTermanIQ = (total: number) => {
    if (total === 0) return { ci: 0, rango: 'Sin evaluar' };
    const ci = Math.round(65 + (total / 198) * 75);
    let rango = 'Término Medio';
    if (ci < 70) rango = 'Deficiente (Muy Inferior)';
    else if (ci < 80) rango = 'Inferior (Término Medio Bajo-Bajo)';
    else if (ci < 90) rango = 'Término Medio Bajo';
    else if (ci < 110) rango = 'Término Medio';
    else if (ci < 120) rango = 'Término Medio Alto';
    else if (ci < 130) rango = 'Superior';
    else rango = 'Excelente (Sobresaliente)';
    return { ci, rango };
  };

  const termanResult = calculateTermanIQ(termanRawTotal);

  // -------------------------------------------------------------
  // AUTOMATIC DICTAMEN GENERATORS ACCORDING TO SCORES
  // -------------------------------------------------------------
  const generateTermanDictamen = () => {
    const { ci, rango } = termanResult;
    if (ci === 0) return 'Ingrese los puntajes por serie de TERMAN para generar una sugerencia de dictamen psicométrico.';
    
    let perfilSugerido = 'Puestos administrativos, atención al cliente y soporte operativo estándar.';
    if (ci >= 120) perfilSugerido = 'Puestos gerenciales, dirección estratégica, planeación y liderazgo de alto nivel.';
    else if (ci >= 110) perfilSugerido = 'Puestos de supervisión, análisis técnico de datos, desarrollo de proyectos e ingeniería.';

    return `DICTAMEN Y SÍNTESIS COGNITIVA (TERMAN-MERRILL):

• Capacidad Intelectual Estimada: CI ${ci} puntos (${rango}).
• Desempeño Cuantitativo: ${termanRawTotal} de 198 puntos globales.
• Conclusión Profesional: El evaluado posee agilidad mental y comprensión conceptual dentro del rango de rendimiento esperado.
• Sugerencia de Perfil Laboral: Apto para ${perfilSugerido}`;
  };

  const generateZavicDictamen = () => {
    const { moral, legalidad, religion, corrupcion, economico, politico, social, religioso } = zavicData;
    
    let eticaDesc = 'Se observa adecuada adhesión normativa y compromiso con valores éticos corporativos.';
    if (corrupcion > 12) eticaDesc = 'Se identifica elevación en el factor indiferencia/corrupción; se sugiere verificar referencias personales y laborales antes de asignación de bienes o fondos.';
    else if (moral >= 18 && legalidad >= 18) eticaDesc = 'Destaca por su alto compromiso ético, honestidad e integridad en el cumplimiento de normas institucionales.';

    const interesesMap = [
      { name: 'Económico', val: economico, desc: 'orientación a logro de resultados financieros, métricas de ventas y rentabilidad.' },
      { name: 'Político', val: politico, desc: 'orientación a liderazgo, dirección de equipos, toma de decisiones e influencia.' },
      { name: 'Social', val: social, desc: 'orientación al servicio comunitario, atención humana y soporte a personas.' },
      { name: 'Religioso / Místico', val: religioso, desc: 'orientación a principios morales superiores, bien común y armonía laboral.' }
    ].sort((a, b) => b.val - a.val);

    const interesPrincipal = interesesMap[0];

    return `DICTAMEN DE VALORES E INTERESES (ZAVIC):

• Evaluación Ético-Normativa:
  Moral (${moral}/30), Legalidad (${legalidad}/30), Religión (${religion}/30), Indiferencia (${corrupcion}/30).
  Conclusión: ${eticaDesc}

• Motivación Profesional Dominante:
  Interés Principal: "${interesPrincipal.name}" (${interesPrincipal.val}/30 pts). Muestra ${interesPrincipal.desc}

• Dictamen Técnico: Candidato con perfil idóneo para incorporarse a áreas donde impere la ${interesPrincipal.name.toLowerCase()} e integridad laboral.`;
  };

  const generateLifoDictamen = () => {
    const { apoyoNormal, directivoNormal, analiticoNormal, sociableNormal, apoyoEstres, directivoEstres, analiticoEstres, sociableEstres } = lifoData;

    const normalList = [
      { name: 'Apoyo / Sostén (Servicio y Colaboración)', val: apoyoNormal },
      { name: 'Toma de Control / Directivo (Liderazgo y Metas)', val: directivoNormal },
      { name: 'Conservador / Analítico (Calidad y Detalle)', val: analiticoNormal },
      { name: 'Adaptable / Sociable (Negociación y Empatía)', val: sociableNormal }
    ].sort((a, b) => b.val - a.val);

    const estresList = [
      { name: 'Apoyo / Sostén', val: apoyoEstres },
      { name: 'Toma de Control / Directivo', val: directivoEstres },
      { name: 'Conservador / Analítico', val: analiticoEstres },
      { name: 'Adaptable / Sociable', val: sociableEstres }
    ].sort((a, b) => b.val - a.val);

    return `DICTAMEN DE ESTILOS DE TRABAJO (LIFO):

• Comportamiento en Condición Normal:
  Estilo Dominante: "${normalList[0].name}" (${normalList[0].val} pts). El evaluado prefiere actuar con dinamismo enfocado a la efectividad diaria.

• Comportamiento bajo Estrés / Presión:
  Estilo de Reacción: "${estresList[0].name}" (${estresList[0].val} pts). Ante situaciones críticas o urgencias, adopta un enfoque orientado a ${estresList[0].name.toLowerCase()}.

• Dictamen del Consejero: Presenta buena adaptación y dinamismo funcional para su integración a equipos multidisciplinarios.`;
  };

  // Load all tests for seeker on mount
  useEffect(() => {
    if (token && seekerId) {
      loadPsicometriaData();
    }
  }, [token, seekerId]);

  const loadPsicometriaData = async () => {
    setLoading(true);
    try {
      const res = await api.getPsicometria(token, seekerId);
      if (res && Array.isArray(res)) {
        res.forEach((item: any) => {
          if (item.tipoPrueba === 'TERMAN') {
            const p = item.puntajes || {};
            setTermanData({
              s1: p.s1 || 0, s2: p.s2 || 0, s3: p.s3 || 0, s4: p.s4 || 0, s5: p.s5 || 0,
              s6: p.s6 || 0, s7: p.s7 || 0, s8: p.s8 || 0, s9: p.s9 || 0, s10: p.s10 || 0,
              interpretacion: item.interpretacionProfesional || '',
              documentoUrl: item.documentoUrl || '',
              documentoNombre: item.documentoNombre || ''
            });
          } else if (item.tipoPrueba === 'ZAVIC' || item.tipoPrueba === 'ZIVAC') {
            const p = item.puntajes || {};
            setZavicData({
              moral: p.moral || 0, legalidad: p.legalidad || 0, religion: p.religion || 0, corrupcion: p.corrupcion || 0,
              economico: p.economico || 0, politico: p.politico || 0, social: p.social || 0, religioso: p.religioso || 0,
              interpretacion: item.interpretacionProfesional || '',
              documentoUrl: item.documentoUrl || '',
              documentoNombre: item.documentoNombre || ''
            });
          } else if (item.tipoPrueba === 'LIFO') {
            const p = item.puntajes || {};
            setLifoData({
              apoyoNormal: p.apoyoNormal || 0, directivoNormal: p.directivoNormal || 0, analiticoNormal: p.analiticoNormal || 0, sociableNormal: p.sociableNormal || 0,
              apoyoEstres: p.apoyoEstres || 0, directivoEstres: p.directivoEstres || 0, analiticoEstres: p.analiticoEstres || 0, sociableEstres: p.sociableEstres || 0,
              interpretacion: item.interpretacionProfesional || '',
              documentoUrl: item.documentoUrl || '',
              documentoNombre: item.documentoNombre || ''
            });
          } else if (item.tipoPrueba === 'VALPAR') {
            setValparData({
              documentoUrl: item.documentoUrl || '',
              documentoNombre: item.documentoNombre || '',
              interpretacion: item.interpretacionProfesional || ''
            });
          }
        });
      }
    } catch (err) {
      console.error('Error al cargar datos psicométricos:', err);
    } finally {
      setLoading(false);
    }
  };

  const generateInstructionsText = (tipo = activeSubTab.toUpperCase()) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
    return `*INSTRUCCIONES PARA REALIZAR TU PRUEBA PSICOMÉTRICA EN SIVILAB*
Estimado/a ${candidateName || 'Candidato/a'}:
Se ha registrado y habilitado tu evaluación psicométrica (${tipo}) en el Sistema de Bolsa de Trabajo (SIVILAB). Para completarla, sigue estos sencillos pasos:

1. Ingresa al portal oficial:
   ${origin}/login

2. En la pantalla de inicio de sesión, selecciona la pestaña:
   👉 "Buscador de Empleo"

3. Captura tus credenciales registradas:
   • Correo Electrónico: ${candidateEmail || 'Tu correo registrado'}
   • Clave CURP: ${candidateCurp || 'Tu CURP oficial'}

4. Se enviará un Código de Verificación (OTP) de 6 dígitos a tu correo electrónico. Ingrésalo en pantalla para acceder de manera segura.

5. Dentro de tu panel de bienvenida, localiza la sección:
   👉 "Mis Evaluaciones Psicométricas Asignadas"

6. Haz clic en el botón "Realizar Prueba" correspondiente a la prueba ${tipo}.

*Recomendaciones importantes:*
- Realiza la prueba desde una computadora o tablet con conexión a internet estable.
- Lee con atención las instrucciones y ejemplos de cada serie antes de responder.
- Contesta de manera honesta y continua en un espacio libre de distracciones.
- Al terminar, tus resultados se calificarán e integrarán automáticamente a tu expediente para mejorar tus oportunidades de empleo.

Atentamente:
Servicio Nacional de Empleo / SIVILAB`;
  };

  const handleCopyInstructions = (tipo?: string) => {
    const text = generateInstructionsText(tipo || activeSubTab.toUpperCase());
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
      setCopiedSuccess(true);
      setTimeout(() => setCopiedSuccess(false), 3000);
    }
  };

  // Save TERMAN
  const handleSaveTerman = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const payload = {
        tipoPrueba: 'TERMAN',
        coeficiente: termanResult.ci.toString(),
        rangoResultado: termanResult.rango,
        interpretacionProfesional: termanData.interpretacion,
        documentoUrl: termanData.documentoUrl,
        documentoNombre: termanData.documentoNombre,
        puntajes: {
          s1: termanData.s1, s2: termanData.s2, s3: termanData.s3, s4: termanData.s4, s5: termanData.s5,
          s6: termanData.s6, s7: termanData.s7, s8: termanData.s8, s9: termanData.s9, s10: termanData.s10,
          total: termanRawTotal
        }
      };
      await api.savePsicometria(token, seekerId, payload);
      setMessage({ type: 'success', text: 'Evaluación TERMAN guardada exitosamente.', tipoPrueba: 'TERMAN' });
      if (onSaved) onSaved();
    } catch (err: any) {
      setMessage({ type: 'error', text: 'Error al guardar TERMAN: ' + (err.message || 'Error de conexión') });
    } finally {
      setSaving(false);
    }
  };

  // Save ZAVIC
  const handleSaveZavic = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const payload = {
        tipoPrueba: 'ZAVIC',
        rangoResultado: `Valores (M:${zavicData.moral}, L:${zavicData.legalidad}) - Intereses (E:${zavicData.economico}, P:${zavicData.politico})`,
        interpretacionProfesional: zavicData.interpretacion,
        documentoUrl: zavicData.documentoUrl,
        documentoNombre: zavicData.documentoNombre,
        puntajes: {
          moral: zavicData.moral, legalidad: zavicData.legalidad, religion: zavicData.religion, corrupcion: zavicData.corrupcion,
          economico: zavicData.economico, politico: zavicData.politico, social: zavicData.social, religioso: zavicData.religioso
        }
      };
      await api.savePsicometria(token, seekerId, payload);
      setMessage({ type: 'success', text: 'Evaluación ZAVIC de Valores e Intereses guardada exitosamente.', tipoPrueba: 'ZAVIC' });
      if (onSaved) onSaved();
    } catch (err: any) {
      setMessage({ type: 'error', text: 'Error al guardar ZAVIC: ' + (err.message || 'Error de conexión') });
    } finally {
      setSaving(false);
    }
  };

  // Save LIFO
  const handleSaveLifo = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const payload = {
        tipoPrueba: 'LIFO',
        rangoResultado: `Normal: Apoyo(${lifoData.apoyoNormal}), Directivo(${lifoData.directivoNormal})`,
        interpretacionProfesional: lifoData.interpretacion,
        documentoUrl: lifoData.documentoUrl,
        documentoNombre: lifoData.documentoNombre,
        puntajes: {
          apoyoNormal: lifoData.apoyoNormal, directivoNormal: lifoData.directivoNormal, analiticoNormal: lifoData.analiticoNormal, sociableNormal: lifoData.sociableNormal,
          apoyoEstres: lifoData.apoyoEstres, directivoEstres: lifoData.directivoEstres, analiticoEstres: lifoData.analiticoEstres, sociableEstres: lifoData.sociableEstres
        }
      };
      await api.savePsicometria(token, seekerId, payload);
      setMessage({ type: 'success', text: 'Evaluación LIFO de Estilos de Trabajo guardada exitosamente.', tipoPrueba: 'LIFO' });
      if (onSaved) onSaved();
    } catch (err: any) {
      setMessage({ type: 'error', text: 'Error al guardar LIFO: ' + (err.message || 'Error de conexión') });
    } finally {
      setSaving(false);
    }
  };

  // Generic Document Upload Handler
  const handleFileUpload = async (tipoPrueba: string, file: File) => {
    const cleanTipo = tipoPrueba.toUpperCase();
    setUploading(prev => ({ ...prev, [cleanTipo]: true }));
    setMessage(null);
    try {
      const res = await api.uploadPsicometriaDoc(token, seekerId, cleanTipo, file);
      if (cleanTipo === 'TERMAN') {
        setTermanData(prev => ({ ...prev, documentoUrl: res.url, documentoNombre: res.nombre }));
      } else if (cleanTipo === 'ZAVIC' || cleanTipo === 'ZIVAC') {
        setZavicData(prev => ({ ...prev, documentoUrl: res.url, documentoNombre: res.nombre }));
      } else if (cleanTipo === 'LIFO') {
        setLifoData(prev => ({ ...prev, documentoUrl: res.url, documentoNombre: res.nombre }));
      } else if (cleanTipo === 'VALPAR') {
        setValparData(prev => ({ ...prev, documentoUrl: res.url, documentoNombre: res.nombre }));
      }
      setMessage({ type: 'success', text: `Documento formal de ${cleanTipo} adjuntado exitosamente.` });
      if (onSaved) onSaved();
    } catch (err: any) {
      setMessage({ type: 'error', text: `Error al subir documento ${cleanTipo}: ` + (err.message || 'Error de conexión') });
    } finally {
      setUploading(prev => ({ ...prev, [cleanTipo]: false }));
    }
  };

  const [downloadingDoc, setDownloadingDoc] = useState<string | null>(null);

  const getDocumentUrl = (url: string) => {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) {
      return url;
    }
    const base = api.assetsUrl || (import.meta.env.PROD ? '/sivilab/backend' : 'http://localhost:5128');
    const cleanBase = base.endsWith('/') ? base.slice(0, -1) : base;
    const cleanPath = url.startsWith('/') ? url : `/${url}`;
    return `${cleanBase}${cleanPath}`;
  };

  const handleDownloadDoc = async (url: string, fileName: string) => {
    const fullUrl = getDocumentUrl(url);
    if (!fullUrl) return;
    setDownloadingDoc(fileName);
    try {
      const response = await fetch(fullUrl);
      if (!response.ok) throw new Error('No se pudo descargar el archivo.');
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = fileName || 'documento_psicometria.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch (e) {
      // Fallback: abrir en pestaña nueva
      window.open(fullUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setDownloadingDoc(null);
    }
  };

  const handleRemoveDocument = async (tipoPrueba: string) => {
    if (!window.confirm(`¿Está seguro de eliminar permanentemente el documento adjunto de la prueba ${tipoPrueba}?`)) return;
    try {
      setDeletingDoc(tipoPrueba);
      await api.deletePsicometriaDoc(token, seekerId, tipoPrueba);
      if (tipoPrueba === 'VALPAR') {
        setValparData(prev => ({ ...prev, documentoUrl: '', documentoNombre: '' }));
      } else if (tipoPrueba === 'TERMAN') {
        setTermanData(prev => ({ ...prev, documentoUrl: '', documentoNombre: '' }));
      } else if (tipoPrueba === 'ZAVIC') {
        setZavicData(prev => ({ ...prev, documentoUrl: '', documentoNombre: '' }));
      } else if (tipoPrueba === 'LIFO') {
        setLifoData(prev => ({ ...prev, documentoUrl: '', documentoNombre: '' }));
      }
      setMessage({ type: 'success', text: `Documento de ${tipoPrueba} eliminado permanentemente del expediente.` });
      if (onSaved) onSaved();
    } catch (err: any) {
      console.error('Error al eliminar documento:', err);
      setMessage({ type: 'error', text: 'Error al eliminar documento: ' + (err.message || 'Error del servidor') });
    } finally {
      setDeletingDoc(null);
    }
  };

  const renderDocumentSection = (
    tipoPrueba: string,
    docUrl: string,
    docNombre: string,
    onRemove?: () => void
  ) => {
    const fullUrl = getDocumentUrl(docUrl);

    return (
      <div className="bg-white p-4 rounded border border-slate-200 flex flex-col gap-3 shadow-xs">
        <div className="flex items-center justify-between border-b pb-2">
          <h5 className="font-bold text-slate-800 text-xs uppercase text-[#235b4e] flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-[#bc955c]" /> Documento de Resultado Formal y Completo ({tipoPrueba})
          </h5>
          <span className="text-[10px] text-slate-400 font-semibold">Expediente completo / PDF escaneado</span>
        </div>

        {docUrl ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-emerald-50 border border-emerald-200 rounded gap-3">
            <div className="flex items-center gap-3">
              <FileText className="w-7 h-7 text-emerald-700 shrink-0" />
              <div>
                <span className="font-bold text-slate-800 text-xs block">{docNombre || `Documento ${tipoPrueba}`}</span>
                <span className="text-emerald-700 text-[10px] font-semibold">Documento formal adjunto disponible en expediente</span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {/* Botón Ver Documento */}
              <a
                href={fullUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#13322b] hover:bg-[#1f4e43] text-white font-bold px-3 py-1.5 rounded text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                title="Abrir y visualizar documento en nueva pestaña"
              >
                <Eye className="w-3.5 h-3.5 text-emerald-300" /> Ver Documento
              </a>

              {/* Botón Descargar */}
              <button
                type="button"
                onClick={() => handleDownloadDoc(docUrl, docNombre || `documento_${tipoPrueba.toLowerCase()}.pdf`)}
                disabled={downloadingDoc === docNombre}
                className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-3 py-1.5 rounded text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                title="Descargar archivo a tu equipo"
              >
                <Download className="w-3.5 h-3.5 text-emerald-200" />
                {downloadingDoc === docNombre ? 'Descargando...' : 'Descargar'}
              </button>

              {/* Botón Eliminar Permanente */}
              <button
                type="button"
                onClick={() => {
                  if (onRemove) {
                    onRemove();
                  }
                  handleRemoveDocument(tipoPrueba);
                }}
                disabled={deletingDoc === tipoPrueba}
                className={`p-1.5 rounded cursor-pointer transition-colors ${
                  deletingDoc === tipoPrueba 
                    ? 'text-slate-400 bg-slate-100 cursor-not-allowed' 
                    : 'text-rose-600 hover:text-rose-800 hover:bg-rose-50'
                }`}
                title="Eliminar documento del expediente"
              >
                {deletingDoc === tipoPrueba ? (
                  <span className="w-4 h-4 border-2 border-rose-300 border-t-rose-600 rounded-full animate-spin inline-block"></span>
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        ) : (
        <div className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-slate-300 rounded bg-slate-50 gap-2 text-center">
          <Upload className="w-7 h-7 text-slate-400" />
          <div>
            <span className="font-bold text-slate-700 text-xs block">Adjuntar Documento Formal de Resultado ({tipoPrueba})</span>
            <span className="text-slate-400 text-[10px]">Formatos aceptados: PDF, JPG, PNG (Máx 10MB)</span>
          </div>
          <label className="bg-[#235b4e] hover:bg-[#4d0e28] text-white font-bold px-4 py-2 rounded text-xs transition-colors cursor-pointer shadow-sm mt-1">
            {uploading[tipoPrueba] ? 'Subiendo...' : 'Examinar Archivo'}
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileUpload(tipoPrueba, e.target.files[0]);
                }
              }}
              disabled={uploading[tipoPrueba]}
              className="hidden"
            />
          </label>
        </div>
      )}
    </div>
  );
};

  const handleSaveValpar = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const payload = {
        tipoPrueba: 'VALPAR',
        documentoUrl: valparData.documentoUrl,
        documentoNombre: valparData.documentoNombre,
        interpretacionProfesional: valparData.interpretacion
      };
      await api.savePsicometria(token, seekerId, payload);
      setMessage({ type: 'success', text: 'Información y observaciones de VALPAR guardadas exitosamente.', tipoPrueba: 'VALPAR' });
      if (onSaved) onSaved();
    } catch (err: any) {
      setMessage({ type: 'error', text: 'Error al guardar VALPAR: ' + (err.message || 'Error') });
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePrueba = async (tipo: string) => {
    if (!window.confirm(`¿Eliminar los datos guardados de la prueba ${tipo}?`)) return;
    try {
      await api.deletePsicometria(token, seekerId, tipo);
      setMessage({ type: 'success', text: `Prueba ${tipo} eliminada.` });
      loadPsicometriaData();
    } catch (err: any) {
      setMessage({ type: 'error', text: 'Error al eliminar: ' + err.message });
    }
  };

  if (loading) {
    return <div className="p-6 text-center text-slate-500 font-semibold">Cargando evaluaciones psicométricas...</div>;
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Sub-tabs Header */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => { setActiveSubTab('terman'); setMessage(null); }}
          className={`px-4 py-2 rounded-t font-bold text-xs cursor-pointer flex items-center gap-1.5 transition-colors ${
            activeSubTab === 'terman' ? 'bg-[#235b4e] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Award className="w-4 h-4" /> TERMAN-MERRILL
        </button>

        <button
          type="button"
          onClick={() => { setActiveSubTab('zavic'); setMessage(null); }}
          className={`px-4 py-2 rounded-t font-bold text-xs cursor-pointer flex items-center gap-1.5 transition-colors ${
            activeSubTab === 'zavic' ? 'bg-[#235b4e] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Shield className="w-4 h-4" /> ZAVIC (Valores e Intereses)
        </button>

        <button
          type="button"
          onClick={() => { setActiveSubTab('lifo'); setMessage(null); }}
          className={`px-4 py-2 rounded-t font-bold text-xs cursor-pointer flex items-center gap-1.5 transition-colors ${
            activeSubTab === 'lifo' ? 'bg-[#235b4e] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <BarChart2 className="w-4 h-4" /> LIFO (Estilos de Trabajo)
        </button>

        <button
          type="button"
          onClick={() => { setActiveSubTab('valpar'); setMessage(null); }}
          className={`px-4 py-2 rounded-t font-bold text-xs cursor-pointer flex items-center gap-1.5 transition-colors ${
            activeSubTab === 'valpar' ? 'bg-[#235b4e] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <FileText className="w-4 h-4" /> VALPAR (Documento)
        </button>

        <button
          type="button"
          onClick={() => setShowManualInstructions(prev => !prev)}
          className={`ml-auto text-[11px] font-bold px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs border ${
            showManualInstructions
              ? 'bg-[#235b4e] text-white border-[#235b4e]'
              : 'text-[#235b4e] hover:text-[#4d0e28] bg-amber-50 hover:bg-amber-100 border-amber-200/80'
          }`}
          title="Ver o copiar las instrucciones que se deben proporcionar al candidato para ingresar al sistema"
        >
          <HelpCircle className={`w-3.5 h-3.5 ${showManualInstructions ? 'text-amber-300' : 'text-[#bc955c]'}`} />
          <span>{showManualInstructions ? 'Ocultar Guía de Acceso' : 'Guía de Acceso para el Buscador'}</span>
        </button>
      </div>

      {/* Notifications / Candidate Access Instructions */}
      {(message || showManualInstructions) && (
        <div className={`p-4 rounded-xl text-xs flex flex-col gap-3 transition-all ${
          message?.type === 'error'
            ? 'bg-rose-50 text-rose-800 border border-rose-200'
            : 'bg-emerald-50/90 text-emerald-950 border border-emerald-300 shadow-sm'
        }`}>
          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-sm">
              {message?.type === 'error' ? (
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              ) : (
                <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
              )}
              <span>
                {message ? message.text : `Guía de Acceso al Sistema para ${candidateName || 'el Buscador de Empleo'}`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setMessage(null);
                setShowManualInstructions(false);
              }}
              className="text-slate-400 hover:text-slate-600 p-1 rounded hover:bg-black/5 cursor-pointer"
              title="Cerrar notificación"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Structured Instructions Card */}
          {message?.type !== 'error' && (
            <div className="bg-white p-3.5 rounded-lg border border-emerald-200/80 shadow-xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <div>
                  <span className="font-extrabold text-[#235b4e] text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Info className="w-4 h-4 text-[#bc955c]" />
                    Instrucciones para que el candidato ingrese a realizar su evaluación
                  </span>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Proporcione estas indicaciones al buscador de empleo para que ingrese desde su computadora, tablet o celular.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyInstructions(message?.tipoPrueba || activeSubTab.toUpperCase())}
                  className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[10px] uppercase tracking-wider px-3.5 py-1.5 rounded-md transition-all flex items-center gap-1.5 cursor-pointer shadow-xs shrink-0 self-start sm:self-auto"
                >
                  {copiedSuccess ? <Check className="w-3.5 h-3.5 text-emerald-200" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedSuccess ? '¡Instrucciones Copiadas!' : 'Copiar Guía para el Candidato'}
                </button>
              </div>

              {/* Grid of Steps */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] text-slate-700 font-medium">
                <div className="space-y-1 bg-slate-50/80 p-2.5 rounded-lg border border-slate-200/70">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <span className="w-4 h-4 rounded-full bg-[#235b4e] text-white flex items-center justify-center text-[9px] font-mono">1</span>
                    Portal de Ingreso
                  </div>
                  <p className="text-slate-600 pl-5 text-[11px] leading-relaxed">
                    El buscador debe ingresar al portal oficial <strong className="font-mono text-[#235b4e]">{window.location.origin}/login</strong> y seleccionar la pestaña <span className="font-bold text-slate-800">"Buscador de Empleo"</span>.
                  </p>
                </div>

                <div className="space-y-1 bg-slate-50/80 p-2.5 rounded-lg border border-slate-200/70">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <span className="w-4 h-4 rounded-full bg-[#235b4e] text-white flex items-center justify-center text-[9px] font-mono">2</span>
                    Autenticación por Correo y CURP
                  </div>
                  <p className="text-slate-600 pl-5 text-[11px] leading-relaxed">
                    Capturar su Correo {candidateEmail ? <strong className="font-mono text-slate-800">({candidateEmail})</strong> : 'registrado'} y CURP {candidateCurp ? <strong className="font-mono text-slate-800">({candidateCurp})</strong> : 'oficial'}. Recibirá un código OTP de 6 dígitos en su correo para iniciar sesión.
                  </p>
                </div>

                <div className="space-y-1 bg-slate-50/80 p-2.5 rounded-lg border border-slate-200/70">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <span className="w-4 h-4 rounded-full bg-[#235b4e] text-white flex items-center justify-center text-[9px] font-mono">3</span>
                    Módulo de Evaluaciones Asignadas
                  </div>
                  <p className="text-slate-600 pl-5 text-[11px] leading-relaxed">
                    Dentro de su panel de inicio, desplazarse al apartado <span className="font-bold text-slate-800">"Mis Evaluaciones Psicométricas Asignadas"</span>.
                  </p>
                </div>

                <div className="space-y-1 bg-slate-50/80 p-2.5 rounded-lg border border-slate-200/70">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <span className="w-4 h-4 rounded-full bg-[#235b4e] text-white flex items-center justify-center text-[9px] font-mono">4</span>
                    Aplicación y Calificación en Expediente
                  </div>
                  <p className="text-slate-600 pl-5 text-[11px] leading-relaxed">
                    Dar clic en <strong className="text-emerald-700">"Realizar Prueba"</strong> ({message?.tipoPrueba || activeSubTab.toUpperCase()}). Al contestar y finalizar, los puntajes se calculan y guardan automáticamente en su expediente.
                  </p>
                </div>
              </div>

              {/* Tips bar */}
              <div className="bg-amber-50/70 border border-amber-200/70 rounded-md p-2 flex items-center justify-between text-[10px] text-amber-900 font-medium">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#bc955c] shrink-0" />
                  <strong>Recomendación:</strong> Sugiera al candidato realizar la prueba en un ambiente tranquilo, sin distracciones y con conexión a internet continua.
                </span>
                <span className="hidden sm:inline font-mono text-[#235b4e] font-bold">SIVILAB SNE</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 1: TERMAN */}
      {activeSubTab === 'terman' && (
        <div className="flex flex-col gap-6">
          <div className="bg-slate-50 p-4 rounded border border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h4 className="font-extrabold text-slate-800 text-sm">Escala de Inteligencia TERMAN-MERRILL</h4>
              <p className="text-slate-500 text-[11px]">Captura de las 10 series numéricas y gráfico de capacidad cognitiva.</p>
            </div>
            <div className="flex items-center gap-4 bg-white p-3 rounded border border-slate-300 shadow-sm">
              <div className="text-center border-r border-slate-200 pr-4">
                <span className="text-slate-400 text-[9px] uppercase font-bold block">Puntaje Total</span>
                <span className="text-xl font-black text-[#235b4e]">{termanRawTotal} / 198</span>
              </div>
              <div className="text-center border-r border-slate-200 pr-4">
                <span className="text-slate-400 text-[9px] uppercase font-bold block">CI Estimado</span>
                <span className="text-xl font-black text-emerald-700">{termanResult.ci}</span>
              </div>
              <div>
                <span className="text-slate-400 text-[9px] uppercase font-bold block">Rango de Inteligencia</span>
                <span className="text-xs font-extrabold text-blue-900 bg-blue-50 px-2 py-1 rounded inline-block">
                  {termanResult.rango}
                </span>
              </div>
            </div>
          </div>

          {/* Series Inputs & Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Form Inputs */}
            <div className="bg-white p-4 rounded border border-slate-200 flex flex-col gap-3">
              <h5 className="font-bold text-slate-700 text-xs uppercase border-b pb-1">Subpuntajes por Serie</h5>
              <div className="grid grid-cols-2 gap-3 text-xs">
                {[
                  { key: 's1', label: 'I. Información (Max 30)', max: 30 },
                  { key: 's2', label: 'II. Juicio Práctico (Max 22)', max: 22 },
                  { key: 's3', label: 'III. Vocabulario (Max 30)', max: 30 },
                  { key: 's4', label: 'IV. Síntesis (Max 18)', max: 18 },
                  { key: 's5', label: 'V. Aritmética (Max 12)', max: 12 },
                  { key: 's6', label: 'VI. Juicio Lógico (Max 20)', max: 20 },
                  { key: 's7', label: 'VII. Analogías (Max 20)', max: 20 },
                  { key: 's8', label: 'VIII. Ordenamiento (Max 17)', max: 17 },
                  { key: 's9', label: 'IX. Clasificación (Max 18)', max: 18 },
                  { key: 's10', label: 'X. Seriación (Max 11)', max: 11 }
                ].map(item => (
                  <div key={item.key} className="flex flex-col gap-1">
                    <label className="text-[10px] text-slate-600 font-bold">{item.label}</label>
                    <input
                      type="number"
                      min={0}
                      max={item.max}
                      disabled={!canSave}
                      value={(termanData as any)[item.key]}
                      onChange={(e) => setTermanData({ ...termanData, [item.key]: Math.min(item.max, Math.max(0, Number(e.target.value))) })}
                      className="p-2 border border-slate-300 rounded text-center font-bold focus:border-[#4a90e2] focus:outline-none disabled:bg-slate-50"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive SVG / Bar Chart Visualization */}
            <div className="bg-white p-4 rounded border border-slate-200 flex flex-col gap-3">
              <h5 className="font-bold text-slate-700 text-xs uppercase border-b pb-1">Perfil de Capacidad por Serie (%)</h5>
              <div className="flex flex-col gap-2">
                {[
                  { name: 'I. Información', val: termanData.s1, max: 30 },
                  { name: 'II. Juicio Práctico', val: termanData.s2, max: 22 },
                  { name: 'III. Vocabulario', val: termanData.s3, max: 30 },
                  { name: 'IV. Síntesis', val: termanData.s4, max: 18 },
                  { name: 'V. Aritmética', val: termanData.s5, max: 12 },
                  { name: 'VI. Juicio Lógico', val: termanData.s6, max: 20 },
                  { name: 'VII. Analogías', val: termanData.s7, max: 20 },
                  { name: 'VIII. Ordenamiento', val: termanData.s8, max: 17 },
                  { name: 'IX. Clasificación', val: termanData.s9, max: 18 },
                  { name: 'X. Seriación', val: termanData.s10, max: 11 }
                ].map((s, idx) => {
                  const pct = Math.round((s.val / s.max) * 100);
                  return (
                    <div key={idx} className="flex items-center gap-2 text-[11px]">
                      <span className="w-32 font-medium text-slate-600 truncate">{s.name}</span>
                      <div className="flex-1 bg-slate-100 rounded-full h-3 overflow-hidden border border-slate-200">
                        <div
                          className={`h-full transition-all duration-300 ${
                            pct >= 80 ? 'bg-emerald-600' : pct >= 50 ? 'bg-blue-600' : pct >= 30 ? 'bg-amber-500' : 'bg-rose-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-10 text-right font-mono font-bold text-slate-700">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Document Upload Section */}
          {renderDocumentSection('TERMAN', termanData.documentoUrl, termanData.documentoNombre, () => setTermanData(prev => ({ ...prev, documentoUrl: '', documentoNombre: '' })))}

          {/* Professional Interpretation */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-slate-800 font-bold uppercase text-[10px]">
                Dictamen e Interpretación del Profesional en Psicología / Consejería
              </label>
              {canSave && (
                <button
                  type="button"
                  onClick={() => setTermanData({ ...termanData, interpretacion: generateTermanDictamen() })}
                  className="text-[#235b4e] hover:text-[#4d0e28] bg-[#235b4e]/10 hover:bg-[#235b4e]/20 px-2.5 py-1 rounded text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  title="Genera una propuesta de dictamen profesional basada en las puntuaciones obtenidas"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#bc955c]" /> Generar Dictamen Automático
                </button>
              )}
            </div>
            <textarea
              value={termanData.interpretacion}
              disabled={!canSave}
              onChange={(e) => setTermanData({ ...termanData, interpretacion: e.target.value })}
              className="w-full p-3 border border-slate-300 rounded min-h-[120px] text-xs font-medium focus:outline-none focus:border-[#4a90e2] bg-white leading-relaxed disabled:bg-slate-50"
              placeholder="Describa el perfil de inteligencia, fortalezas en aprendizaje, capacidad de análisis cuantitativo o verbal del evaluado... Puedes presionar 'Generar Dictamen Automático' para obtener una sugerencia editable."
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between border-t pt-3">
            {canSave && (
              <button
                type="button"
                onClick={() => handleDeletePrueba('TERMAN')}
                className="text-rose-600 hover:text-rose-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" /> Eliminar Prueba
              </button>
            )}
            {canSave && (
              <button
                type="button"
                onClick={handleSaveTerman}
                disabled={saving}
                className="bg-[#235b4e] hover:bg-[#4d0e28] text-white font-bold px-6 py-2.5 rounded text-xs transition-colors shadow cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Guardando...' : 'Guardar TERMAN'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 2: ZAVIC */}
      {activeSubTab === 'zavic' && (
        <div className="flex flex-col gap-6">
          <div className="bg-slate-50 p-4 rounded border border-slate-200">
            <h4 className="font-extrabold text-slate-800 text-sm">Evaluación ZAVIC (Valores e Intereses)</h4>
            <p className="text-slate-500 text-[11px]">Mide los valores éticos (Moral, Legalidad, Religión, Corrupción) e intereses profesionales (Económico, Político, Social, Religioso).</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Valores Inputs & Chart */}
            <div className="bg-white p-4 rounded border border-slate-200 flex flex-col gap-3">
              <h5 className="font-bold text-slate-800 text-xs uppercase border-b pb-1 text-[#235b4e]">Perfil de Valores</h5>
              <div className="grid grid-cols-2 gap-3 text-xs">
                {[
                  { key: 'moral', label: 'Moral' },
                  { key: 'legalidad', label: 'Legalidad' },
                  { key: 'religion', label: 'Religión' },
                  { key: 'corrupcion', label: 'Indiferencia / Corrupción' }
                ].map(v => (
                  <div key={v.key} className="flex flex-col gap-1">
                    <label className="text-[10px] text-slate-600 font-bold">{v.label}</label>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      disabled={!canSave}
                      value={(zavicData as any)[v.key]}
                      onChange={(e) => setZavicData({ ...zavicData, [v.key]: Math.min(30, Math.max(0, Number(e.target.value))) })}
                      className="p-2 border border-slate-300 rounded text-center font-bold focus:border-[#4a90e2] focus:outline-none disabled:bg-slate-50"
                    />
                  </div>
                ))}
              </div>

              {/* Graphic */}
              <div className="flex flex-col gap-2 mt-3 pt-3 border-t">
                {[
                  { name: 'Moral', val: zavicData.moral, color: 'bg-emerald-600' },
                  { name: 'Legalidad', val: zavicData.legalidad, color: 'bg-blue-600' },
                  { name: 'Religión', val: zavicData.religion, color: 'bg-purple-600' },
                  { name: 'Corrupción / Indif.', val: zavicData.corrupcion, color: 'bg-rose-600' }
                ].map(bar => (
                  <div key={bar.name} className="flex items-center gap-2 text-[11px]">
                    <span className="w-32 font-medium text-slate-600 truncate">{bar.name}</span>
                    <div className="flex-1 bg-slate-100 rounded-full h-3 overflow-hidden border border-slate-200">
                      <div className={`h-full ${bar.color}`} style={{ width: `${Math.round((bar.val / 30) * 100)}%` }} />
                    </div>
                    <span className="w-8 text-right font-bold font-mono text-slate-700">{bar.val}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Intereses Inputs & Chart */}
            <div className="bg-white p-4 rounded border border-slate-200 flex flex-col gap-3">
              <h5 className="font-bold text-slate-800 text-xs uppercase border-b pb-1 text-[#235b4e]">Perfil de Intereses</h5>
              <div className="grid grid-cols-2 gap-3 text-xs">
                {[
                  { key: 'economico', label: 'Económico' },
                  { key: 'politico', label: 'Político' },
                  { key: 'social', label: 'Social' },
                  { key: 'religioso', label: 'Religioso' }
                ].map(v => (
                  <div key={v.key} className="flex flex-col gap-1">
                    <label className="text-[10px] text-slate-600 font-bold">{v.label}</label>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      disabled={!canSave}
                      value={(zavicData as any)[v.key]}
                      onChange={(e) => setZavicData({ ...zavicData, [v.key]: Math.min(30, Math.max(0, Number(e.target.value))) })}
                      className="p-2 border border-slate-300 rounded text-center font-bold focus:border-[#4a90e2] focus:outline-none disabled:bg-slate-50"
                    />
                  </div>
                ))}
              </div>

              {/* Graphic */}
              <div className="flex flex-col gap-2 mt-3 pt-3 border-t">
                {[
                  { name: 'Económico', val: zavicData.economico, color: 'bg-amber-600' },
                  { name: 'Político', val: zavicData.politico, color: 'bg-indigo-600' },
                  { name: 'Social', val: zavicData.social, color: 'bg-teal-600' },
                  { name: 'Religioso', val: zavicData.religioso, color: 'bg-pink-600' }
                ].map(bar => (
                  <div key={bar.name} className="flex items-center gap-2 text-[11px]">
                    <span className="w-32 font-medium text-slate-600 truncate">{bar.name}</span>
                    <div className="flex-1 bg-slate-100 rounded-full h-3 overflow-hidden border border-slate-200">
                      <div className={`h-full ${bar.color}`} style={{ width: `${Math.round((bar.val / 30) * 100)}%` }} />
                    </div>
                    <span className="w-8 text-right font-bold font-mono text-slate-700">{bar.val}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Document Upload Section */}
          {renderDocumentSection('ZAVIC', zavicData.documentoUrl, zavicData.documentoNombre, () => setZavicData(prev => ({ ...prev, documentoUrl: '', documentoNombre: '' })))}

          {/* Professional Interpretation */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-slate-800 font-bold uppercase text-[10px]">
                Dictamen e Interpretación del Profesional sobre Valores e Intereses (ZAVIC)
              </label>
              {canSave && (
                <button
                  type="button"
                  onClick={() => setZavicData({ ...zavicData, interpretacion: generateZavicDictamen() })}
                  className="text-[#235b4e] hover:text-[#4d0e28] bg-[#235b4e]/10 hover:bg-[#235b4e]/20 px-2.5 py-1 rounded text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  title="Genera una propuesta de dictamen profesional basada en las puntuaciones obtenidas"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#bc955c]" /> Generar Dictamen Automático
                </button>
              )}
            </div>
            <textarea
              value={zavicData.interpretacion}
              disabled={!canSave}
              onChange={(e) => setZavicData({ ...zavicData, interpretacion: e.target.value })}
              className="w-full p-3 border border-slate-300 rounded min-h-[120px] text-xs font-medium focus:outline-none focus:border-[#4a90e2] bg-white leading-relaxed disabled:bg-slate-50"
              placeholder="Describa la compatibilidad ética del candidato, respecto al apego a normas, honestidad e intereses profesionales... Puedes presionar 'Generar Dictamen Automático' para obtener una sugerencia editable."
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between border-t pt-3">
            {canSave && (
              <button
                type="button"
                onClick={() => handleDeletePrueba('ZAVIC')}
                className="text-rose-600 hover:text-rose-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" /> Eliminar ZAVIC
              </button>
            )}
            {canSave && (
              <button
                type="button"
                onClick={handleSaveZavic}
                disabled={saving}
                className="bg-[#235b4e] hover:bg-[#4d0e28] text-white font-bold px-6 py-2.5 rounded text-xs transition-colors shadow cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Guardando...' : 'Guardar ZAVIC'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 3: LIFO */}
      {activeSubTab === 'lifo' && (
        <div className="flex flex-col gap-6">
          <div className="bg-slate-50 p-4 rounded border border-slate-200">
            <h4 className="font-extrabold text-slate-800 text-sm">Evaluación LIFO (Life Orientations)</h4>
            <p className="text-slate-500 text-[11px]">Evalúa estilos de trabajo y liderazgo en condición **Normal** vs. **Bajo Presión / Estrés**.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Condition Normal */}
            <div className="bg-white p-4 rounded border border-slate-200 flex flex-col gap-3">
              <h5 className="font-bold text-slate-800 text-xs uppercase border-b pb-1 text-blue-800">Condición Normal</h5>
              <div className="grid grid-cols-2 gap-3 text-xs">
                {[
                  { key: 'apoyoNormal', label: 'Apoyo / Sostén (Da y Recibe)' },
                  { key: 'directivoNormal', label: 'Directivo (Toma y Controla)' },
                  { key: 'analiticoNormal', label: 'Analítico (Mantiene y Conserva)' },
                  { key: 'sociableNormal', label: 'Sociable (Adapta y Negocia)' }
                ].map(item => (
                  <div key={item.key} className="flex flex-col gap-1">
                    <label className="text-[10px] text-slate-600 font-bold">{item.label}</label>
                    <input
                      type="number"
                      min={0}
                      max={40}
                      disabled={!canSave}
                      value={(lifoData as any)[item.key]}
                      onChange={(e) => setLifoData({ ...lifoData, [item.key]: Math.min(40, Math.max(0, Number(e.target.value))) })}
                      className="p-2 border border-slate-300 rounded text-center font-bold focus:border-[#4a90e2] focus:outline-none disabled:bg-slate-50"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Condition Stress */}
            <div className="bg-white p-4 rounded border border-slate-200 flex flex-col gap-3">
              <h5 className="font-bold text-slate-800 text-xs uppercase border-b pb-1 text-rose-800">Bajo Presión / Estrés</h5>
              <div className="grid grid-cols-2 gap-3 text-xs">
                {[
                  { key: 'apoyoEstres', label: 'Apoyo / Sostén' },
                  { key: 'directivoEstres', label: 'Directivo' },
                  { key: 'analiticoEstres', label: 'Analítico' },
                  { key: 'sociableEstres', label: 'Sociable' }
                ].map(item => (
                  <div key={item.key} className="flex flex-col gap-1">
                    <label className="text-[10px] text-slate-600 font-bold">{item.label}</label>
                    <input
                      type="number"
                      min={0}
                      max={40}
                      disabled={!canSave}
                      value={(lifoData as any)[item.key]}
                      onChange={(e) => setLifoData({ ...lifoData, [item.key]: Math.min(40, Math.max(0, Number(e.target.value))) })}
                      className="p-2 border border-slate-300 rounded text-center font-bold focus:border-[#4a90e2] focus:outline-none disabled:bg-slate-50"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Comparative Chart */}
          <div className="bg-white p-4 rounded border border-slate-200 flex flex-col gap-3">
            <h5 className="font-bold text-slate-700 text-xs uppercase border-b pb-1">Gráfico Comparativo (Normal vs. Estrés)</h5>
            <div className="flex flex-col gap-3 text-xs">
              {[
                { name: 'Apoyo / Sostén', n: lifoData.apoyoNormal, e: lifoData.apoyoEstres },
                { name: 'Directivo / Control', n: lifoData.directivoNormal, e: lifoData.directivoEstres },
                { name: 'Analítico / Conservador', n: lifoData.analiticoNormal, e: lifoData.analiticoEstres },
                { name: 'Sociable / Adaptable', n: lifoData.sociableNormal, e: lifoData.sociableEstres }
              ].map(bar => (
                <div key={bar.name} className="flex flex-col gap-1">
                  <span className="font-bold text-slate-700">{bar.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="w-14 text-[10px] text-blue-700 font-bold">Normal ({bar.n})</span>
                    <div className="flex-1 bg-slate-100 h-2.5 rounded overflow-hidden">
                      <div className="bg-blue-600 h-full" style={{ width: `${Math.round((bar.n / 40) * 100)}%` }} />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-14 text-[10px] text-rose-700 font-bold">Estrés ({bar.e})</span>
                    <div className="flex-1 bg-slate-100 h-2.5 rounded overflow-hidden">
                      <div className="bg-rose-600 h-full" style={{ width: `${Math.round((bar.e / 40) * 100)}%` }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Document Upload Section */}
          {renderDocumentSection('LIFO', lifoData.documentoUrl, lifoData.documentoNombre, () => setLifoData(prev => ({ ...prev, documentoUrl: '', documentoNombre: '' })))}

          {/* Professional Interpretation */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-slate-800 font-bold uppercase text-[10px]">
                Dictamen e Interpretación del Profesional en Liderazgo y Trabajo en Equipo (LIFO)
              </label>
              {canSave && (
                <button
                  type="button"
                  onClick={() => setLifoData({ ...lifoData, interpretacion: generateLifoDictamen() })}
                  className="text-[#235b4e] hover:text-[#4d0e28] bg-[#235b4e]/10 hover:bg-[#235b4e]/20 px-2.5 py-1 rounded text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  title="Genera una propuesta de dictamen profesional basada en las puntuaciones obtenidas"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#bc955c]" /> Generar Dictamen Automático
                </button>
              )}
            </div>
            <textarea
              value={lifoData.interpretacion}
              disabled={!canSave}
              onChange={(e) => setLifoData({ ...lifoData, interpretacion: e.target.value })}
              className="w-full p-3 border border-slate-300 rounded min-h-[120px] text-xs font-medium focus:outline-none focus:border-[#4a90e2] bg-white leading-relaxed disabled:bg-slate-50"
              placeholder="Escriba la evaluación de estilo de trabajo, cómo reacciona el candidato bajo presión y su desempeño en equipos... Puedes presionar 'Generar Dictamen Automático' para obtener una sugerencia editable."
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between border-t pt-3">
            {canSave && (
              <button
                type="button"
                onClick={() => handleDeletePrueba('LIFO')}
                className="text-rose-600 hover:text-rose-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" /> Eliminar LIFO
              </button>
            )}
            {canSave && (
              <button
                type="button"
                onClick={handleSaveLifo}
                disabled={saving}
                className="bg-[#235b4e] hover:bg-[#4d0e28] text-white font-bold px-6 py-2.5 rounded text-xs transition-colors shadow cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Guardando...' : 'Guardar LIFO'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 4: VALPAR */}
      {activeSubTab === 'valpar' && (
        <div className="flex flex-col gap-6">
          <div className="bg-slate-50 p-4 rounded border border-slate-200">
            <h4 className="font-extrabold text-slate-800 text-sm">Prueba VALPAR (Muestras de Trabajo y Evaluación Funcional)</h4>
            <p className="text-slate-500 text-[11px]">Adjunte el expediente de resultados físicos o reporte emitido por la batería VALPAR.</p>
          </div>

          {/* Document Attachment Container */}
          {renderDocumentSection('VALPAR', valparData.documentoUrl, valparData.documentoNombre, () => setValparData(prev => ({ ...prev, documentoUrl: '', documentoNombre: '' })))}

          {/* Professional Notes for VALPAR */}
          <div className="flex flex-col gap-1">
            <label className="text-slate-800 font-bold uppercase text-[10px]">
              Observaciones y Resultados de Muestras de Trabajo VALPAR
            </label>
            <textarea
              value={valparData.interpretacion}
              disabled={!canSave}
              onChange={(e) => setValparData({ ...valparData, interpretacion: e.target.value })}
              className="w-full p-3 border border-slate-300 rounded min-h-[110px] text-xs font-medium focus:outline-none focus:border-[#4a90e2] disabled:bg-slate-50"
              placeholder="Describa el rendimiento en las muestras de trabajo VALPAR (destreza manual, velocidad de ensamble, tolerancia a posiciones, etc...)"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between border-t pt-3">
            {canSave && (
              <button
                type="button"
                onClick={() => handleDeletePrueba('VALPAR')}
                className="text-rose-600 hover:text-rose-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" /> Eliminar VALPAR
              </button>
            )}
            {canSave && (
              <button
                type="button"
                onClick={handleSaveValpar}
                disabled={saving}
                className="bg-[#235b4e] hover:bg-[#4d0e28] text-white font-bold px-6 py-2.5 rounded text-xs transition-colors shadow cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Guardando...' : 'Guardar VALPAR'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
