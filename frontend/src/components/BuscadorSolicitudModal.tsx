import React, { useState, useEffect } from 'react';
import { FileText as FileIcon, PlusCircle as PlusIcon, CheckCircle as CheckIcon, Clock as ClockIcon, AlertTriangle as AlertIcon, X as XIcon, Lock as LockIcon, RefreshCw as RefreshIcon, Eye as EyeIcon, Briefcase as BriefcaseIcon, Trash2 as TrashIcon, Check, ChevronDown, ChevronUp } from 'lucide-react';
import { api } from '../services/api';
import { InclusiveJobTitleInput } from './InclusiveJobTitleInput';

interface BuscadorSolicitudModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: string;
  seekerId: number;
  seekerName: string;
  onSolicitudUpdated?: () => void;
  isBuscadorView?: boolean;
}

const EXPERIENCIA_LABELS: Record<number, string> = {
  1: 'Sin experiencia / Menos de 6 meses',
  2: '6 meses a 1 año',
  3: '1 a 2 años',
  4: '3 a 5 años',
  5: 'Más de 5 años'
};

const LISTA_COMPETENCIAS = [
  'Autonomía',
  'Razonamiento Lógico-Matemático',
  'Negociación',
  'Pensamiento crítico',
  'Trabajo en equipo',
  'Motivación',
  'Proactividad',
  'Liderazgo',
  'Orientación a resultados',
  'Orientación al cliente',
  'Compromiso',
  'Creatividad e innovación',
  'Calidad en el trabajo',
  'Aprendizaje constante',
  'Adaptación al cambio',
  'Tolerancia a la presión',
  'Mejora continua',
  'Análisis y solución de problemas',
  'Planeación estratégica',
  'Comunicación'
];

const ExpandableText: React.FC<{ text: string; maxLength?: number }> = ({ text, maxLength = 120 }) => {
  const [expanded, setExpanded] = useState(false);

  if (!text) return null;
  if (text.length <= maxLength) {
    return (
      <p className="text-slate-600 text-[11px] bg-slate-100/80 p-2.5 rounded border border-slate-200 mt-1.5 leading-relaxed font-normal">
        {text}
      </p>
    );
  }

  return (
    <div className="bg-slate-100/80 p-2.5 rounded border border-slate-200 mt-1.5">
      <p className="text-slate-600 text-[11px] leading-relaxed font-normal">
        {expanded ? text : `${text.slice(0, maxLength)}...`}
      </p>
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="mt-1 text-[10px] font-extrabold text-[#bc955c] hover:text-[#8e6b30] hover:underline flex items-center gap-1 cursor-pointer uppercase tracking-wider"
      >
        {expanded ? (
          <>
            <span>Ver menos</span>
            <ChevronUp className="w-3 h-3 text-[#bc955c]" />
          </>
        ) : (
          <>
            <span>Ver más</span>
            <ChevronDown className="w-3 h-3 text-[#bc955c]" />
          </>
        )}
      </button>
    </div>
  );
};

export const BuscadorSolicitudModal: React.FC<BuscadorSolicitudModalProps> = ({
  isOpen,
  onClose,
  token,
  seekerId,
  seekerName,
  onSolicitudUpdated,
  isBuscadorView = false
}) => {
  const [solicitudes, setSolicitudes] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error' | 'warning'; text: string } | null>(null);

  // Catalogs for Occupation Classification
  const [catClasificacionOcupaciones, setCatClasificacionOcupaciones] = useState<any[]>([]);
  const [detalleOcupaciones, setDetalleOcupaciones] = useState<any[]>([]);

  // Selected Solicitud for viewing/editing (null = creating new)
  const [selectedSol, setSelectedSol] = useState<any | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState<boolean>(false);
  const [showAllSolicitudes, setShowAllSolicitudes] = useState<boolean>(false);

  // Experiencia Laboral Sub-Modal State
  const [showExperienciaSubModal, setShowExperienciaSubModal] = useState<boolean>(false);
  const [experienciasList, setExperienciasList] = useState<any[]>([]);
  const [loadingExp, setLoadingExp] = useState<boolean>(false);
  const [savingExp, setSavingExp] = useState<boolean>(false);
  const [expMessage, setExpMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [expFormState, setExpFormState] = useState({
    puestoAnterior: '',
    empresa: '',
    cveExperiencia: 1,
    conocimientosYFunciones: '',
    periodo: '',
    esActivoEnSolicitud: true
  });

  // Form State
  const [formState, setFormState] = useState({
    puestoSol: '',
    conocimientoyHabilidades: '',
    salario: '' as number | string,
    viajar: 0,
    radicar: 0,
    cveTipoEmp: 1,
    cveTurno: 1,
    cveExperiencia: 1,
    fechaDisponible: new Date().toISOString().split('T')[0],
    cveClasificacionOcupacion: 0 as number,
    cveOcupacion: undefined as number | undefined
  });

  // Competencias y Habilidades State
  const [selectedCompetencias, setSelectedCompetencias] = useState<string[]>([]);
  const [customHabilidades, setCustomHabilidades] = useState<string[]>([]);
  const [habilidadInput, setHabilidadInput] = useState<string>('');

  const handleAddCompetencia = (comp: string) => {
    if (comp && !selectedCompetencias.includes(comp)) {
      setSelectedCompetencias(prev => [...prev, comp]);
    }
  };

  const handleRemoveCompetencia = (comp: string) => {
    setSelectedCompetencias(prev => prev.filter(c => c !== comp));
  };

  const handleAddHabilidadInput = () => {
    const val = habilidadInput.trim().replace(/,/g, '');
    if (val && !customHabilidades.includes(val)) {
      setCustomHabilidades(prev => [...prev, val]);
      setHabilidadInput('');
    }
  };

  const handleRemoveHabilidad = (hab: string) => {
    setCustomHabilidades(prev => prev.filter(h => h !== hab));
  };

  // Toast Floating Message State
  const [toast, setToast] = useState<{ title: string; text: string } | null>(null);

  const showToast = (title: string, text: string) => {
    setToast({ title, text });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  const activeSolicitud = solicitudes.find(s => s.estatus === 1 || s.Estatus === 1);

  // Fetch Solicitudes list, Occupation Catalogs, and Experiencias when opened
  useEffect(() => {
    if (isOpen && token) {
      if (seekerId) {
        loadSolicitudes();
        loadExperiencias();
      }
      if (catClasificacionOcupaciones.length === 0) {
        api.getCatClasificacionOcupacion(token)
          .then(res => setCatClasificacionOcupaciones(Array.isArray(res) ? res : []))
          .catch(console.error);
      }
    }
  }, [isOpen, token, seekerId]);

  // Fetch Detalle Ocupaciones when cveClasificacionOcupacion changes
  useEffect(() => {
    if (token && formState.cveClasificacionOcupacion && formState.cveClasificacionOcupacion > 0) {
      api.getDetalleClasificacionOcupacion(token, formState.cveClasificacionOcupacion)
        .then(res => setDetalleOcupaciones(Array.isArray(res) ? res : []))
        .catch(console.error);
    } else {
      setDetalleOcupaciones([]);
    }
  }, [token, formState.cveClasificacionOcupacion]);

  const loadSolicitudes = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const res = await api.getSolicitudes(token, seekerId);
      const list = Array.isArray(res) ? res : [];
      setSolicitudes(list);

      const active = list.find((s: any) => s.estatus === 1 || s.Estatus === 1);
      if (active) {
        await selectSolicitudForEditing(active);
        setIsCreatingNew(false);
      } else {
        prepareNewSolicitudForm();
      }
    } catch (err: any) {
      console.error('Error al cargar solicitudes:', err);
      setMessage({ type: 'error', text: 'Error al consultar las solicitudes del candidato.' });
    } finally {
      setLoading(false);
    }
  };

  const loadExperiencias = async () => {
    setLoadingExp(true);
    try {
      const res = await api.getExperiencias(token, seekerId);
      setExperienciasList(Array.isArray(res) ? res : []);
    } catch (err) {
      console.error('Error al cargar experiencias laborales:', err);
    } finally {
      setLoadingExp(false);
    }
  };

  const selectSolicitudForEditing = async (sol: any) => {
    setSelectedSol(sol);
    setIsCreatingNew(false);
    setMessage(null);

    let clasifId = Number(sol.cveClasificacionOcupacion ?? sol.CveClasificacionOcupacion ?? 0);
    const ocupId = sol.cveOcupacion ?? sol.CveOcupacion ? Number(sol.cveOcupacion ?? sol.CveOcupacion) : undefined;

    // Si clasifId es 0 pero tenemos ocupId, resolver clasifId buscando en el catálogo de ocupaciones
    if ((!clasifId || clasifId === 0) && ocupId && ocupId > 0) {
      try {
        let cats = catClasificacionOcupaciones;
        if (!cats || cats.length === 0) {
          cats = await api.getCatClasificacionOcupacion(token);
          if (Array.isArray(cats)) setCatClasificacionOcupaciones(cats);
        }

        if (Array.isArray(cats)) {
          for (const cat of cats) {
            const details = await api.getDetalleClasificacionOcupacion(token, cat.id);
            if (Array.isArray(details) && details.some((d: any) => Number(d.id) === ocupId)) {
              clasifId = cat.id;
              break;
            }
          }
        }
      } catch (err) {
        console.error('Error al auto-resolver clasificación ocupacional:', err);
      }
    }

    const rawText = sol.conocimientoyHabilidades || sol.ConocimientoyHabilidades || '';
    const foundCompetencias = LISTA_COMPETENCIAS.filter(c => rawText.toLowerCase().includes(c.toLowerCase()));
    setSelectedCompetencias(foundCompetencias);

    let foundHab: string[] = [];
    if (rawText.includes('[Habilidades:')) {
      const habPart = rawText.split('[Habilidades:')[1]?.split(']')[0] || '';
      foundHab = habPart.split(',').map(s => s.trim()).filter(Boolean);
    }
    setCustomHabilidades(foundHab);

    setFormState({
      puestoSol: sol.puestoSol || sol.PuestoSol || '',
      conocimientoyHabilidades: rawText.split('[Competencias:')[0]?.split('[Habilidades:')[0]?.trim() || rawText,
      salario: sol.salario ?? sol.Salario ?? '',
      viajar: sol.viajar ?? sol.Viajar ?? 0,
      radicar: sol.radicar ?? sol.Radicar ?? 0,
      cveTipoEmp: sol.cveTipoEmp ?? sol.CveTipoEmp ?? 1,
      cveTurno: sol.cveTurno ?? sol.CveTurno ?? 1,
      cveExperiencia: sol.cveExperiencia ?? sol.CveExperiencia ?? 1,
      fechaDisponible: sol.fechaDisponible ? String(sol.fechaDisponible).split('T')[0] : new Date().toISOString().split('T')[0],
      cveClasificacionOcupacion: clasifId,
      cveOcupacion: ocupId
    });
  };

  const prepareNewSolicitudForm = () => {
    setSelectedSol(null);
    setIsCreatingNew(true);
    setMessage(null);
    setSelectedCompetencias([]);
    setCustomHabilidades([]);
    setHabilidadInput('');
    setFormState({
      puestoSol: '',
      conocimientoyHabilidades: '',
      salario: '',
      viajar: 0,
      radicar: 0,
      cveTipoEmp: 1,
      cveTurno: 1,
      cveExperiencia: 1,
      fechaDisponible: new Date().toISOString().split('T')[0],
      cveClasificacionOcupacion: 0,
      cveOcupacion: undefined
    });
  };

  const handleInputChange = (field: string, value: any) => {
    setFormState(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!formState.puestoSol || formState.puestoSol.trim() === '') {
      setMessage({ type: 'warning', text: 'Por favor indique el Puesto de Interés / Solicitado.' });
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      let baseConocimientos = formState.conocimientoyHabilidades || '';
      if (baseConocimientos.includes('[Competencias:')) {
        baseConocimientos = baseConocimientos.split('[Competencias:')[0].trim();
      }
      if (baseConocimientos.includes('[Habilidades:')) {
        baseConocimientos = baseConocimientos.split('[Habilidades:')[0].trim();
      }

      let combinedConocimientos = baseConocimientos;
      if (selectedCompetencias.length > 0) {
        combinedConocimientos += (combinedConocimientos ? ' ' : '') + `[Competencias: ${selectedCompetencias.join(', ')}]`;
      }
      if (customHabilidades.length > 0) {
        combinedConocimientos += (combinedConocimientos ? ' ' : '') + `[Habilidades: ${customHabilidades.join(', ')}]`;
      }

      const payload = {
        puestoSol: formState.puestoSol,
        conocimientoyHabilidades: combinedConocimientos,
        salario: formState.salario ? Number(formState.salario) : null,
        viajar: formState.viajar,
        radicar: formState.radicar,
        cveTipoEmp: Number(formState.cveTipoEmp),
        cveTurno: Number(formState.cveTurno),
        cveExperiencia: Number(formState.cveExperiencia),
        cveClasificacionOcupacion: formState.cveClasificacionOcupacion ? Number(formState.cveClasificacionOcupacion) : null,
        cveOcupacion: formState.cveOcupacion ? Number(formState.cveOcupacion) : null,
        fechaDisponible: formState.fechaDisponible ? new Date(formState.fechaDisponible).toISOString() : null
      };

      if (isCreatingNew || !selectedSol) {
        await api.createSolicitud(token, seekerId, payload);
        showToast('¡Información Guardada!', 'Nueva Solicitud Activa registrada exitosamente.');
      } else if (selectedSol && (selectedSol.estatus === 1 || selectedSol.Estatus === 1)) {
        await api.updateSolicitud(token, seekerId, selectedSol.cveSolicitud || selectedSol.CveSolicitud, payload);
        showToast('¡Información Guardada!', 'Solicitud Activa actualizada correctamente.');
      }

      await loadSolicitudes();
      if (onSolicitudUpdated) onSolicitudUpdated();
    } catch (err: any) {
      setMessage({ type: 'error', text: 'Error al guardar la solicitud: ' + (err.message || 'Error de conexión') });
    } finally {
      setSaving(false);
    }
  };

  const handleCloseActiveSolicitud = async (solId: number) => {
    if (!window.confirm('¿Está seguro de desactivar/cerrar esta solicitud de empleo activa?')) return;

    setSaving(true);
    setMessage(null);
    try {
      await api.closeSolicitud(token, seekerId, solId, 'Cerrada a solicitud del gestor/candidato');
      setMessage({ type: 'success', text: 'La solicitud ha sido desactivada/cerrada exitosamente.' });
      await loadSolicitudes();
      if (onSolicitudUpdated) onSolicitudUpdated();
    } catch (err: any) {
      setMessage({ type: 'error', text: 'Error al cerrar solicitud: ' + (err.message || 'Error de conexión') });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveExperiencia = async () => {
    if (!expFormState.puestoAnterior || expFormState.puestoAnterior.trim() === '') {
      setExpMessage({ type: 'error', text: 'El Puesto Anterior es obligatorio.' });
      return;
    }

    setSavingExp(true);
    setExpMessage(null);
    try {
      const payload = {
        cveSolicitud: selectedSol?.cveSolicitud || selectedSol?.CveSolicitud,
        puestoAnterior: expFormState.puestoAnterior,
        empresa: expFormState.empresa,
        cveExperiencia: Number(expFormState.cveExperiencia),
        conocimientosYFunciones: expFormState.conocimientosYFunciones,
        periodo: expFormState.periodo,
        esActivoEnSolicitud: expFormState.esActivoEnSolicitud
      };

      await api.createExperiencia(token, seekerId, payload);
      setExpMessage({ type: 'success', text: 'Experiencia laboral registrada exitosamente.' });
      showToast('¡Experiencia Guardada!', 'Experiencia laboral registrada correctamente.');

      if (expFormState.esActivoEnSolicitud) {
        setFormState(prev => ({
          ...prev,
          puestoSol: expFormState.puestoAnterior,
          conocimientoyHabilidades: expFormState.conocimientosYFunciones || prev.conocimientoyHabilidades,
          cveExperiencia: Number(expFormState.cveExperiencia)
        }));
      }

      setExpFormState({
        puestoAnterior: '',
        empresa: '',
        cveExperiencia: 1,
        conocimientosYFunciones: '',
        periodo: '',
        esActivoEnSolicitud: true
      });

      await loadExperiencias();
      await loadSolicitudes();
      if (onSolicitudUpdated) onSolicitudUpdated();
    } catch (err: any) {
      setExpMessage({ type: 'error', text: 'Error al registrar experiencia: ' + (err.message || 'Error de conexión') });
    } finally {
      setSavingExp(false);
    }
  };

  const handleActivarExperiencia = async (exp: any) => {
    setSavingExp(true);
    setExpMessage(null);
    try {
      await api.activarExperiencia(token, seekerId, exp.id);
      setExpMessage({ type: 'success', text: `Experiencia "${exp.puestoAnterior}" activada y vinculada a la solicitud.` });
      showToast('¡Experiencia Activada!', `La experiencia "${exp.puestoAnterior}" fue vinculada a la solicitud.`);

      setFormState(prev => ({
        ...prev,
        puestoSol: exp.puestoAnterior,
        conocimientoyHabilidades: exp.conocimientosYFunciones || prev.conocimientoyHabilidades,
        cveExperiencia: exp.cveExperiencia
      }));

      await loadExperiencias();
      await loadSolicitudes();
      if (onSolicitudUpdated) onSolicitudUpdated();
    } catch (err: any) {
      setExpMessage({ type: 'error', text: 'Error al activar experiencia: ' + (err.message || 'Error de conexión') });
    } finally {
      setSavingExp(false);
    }
  };

  const handleDeleteExperiencia = async (expId: number) => {
    if (!window.confirm('¿Está seguro de eliminar este registro de experiencia laboral?')) return;
    setSavingExp(true);
    try {
      await api.deleteExperiencia(token, seekerId, expId);
      await loadExperiencias();
    } catch (err: any) {
      alert('Error al eliminar experiencia: ' + err.message);
    } finally {
      setSavingExp(false);
    }
  };

  if (!isOpen) return null;

  const isSelectedActive = selectedSol && (selectedSol.estatus === 1 || selectedSol.Estatus === 1);
  const isSelectedClosed = selectedSol && (selectedSol.estatus !== 1 && selectedSol.Estatus !== 1);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 md:p-5 animate-fade-in text-slate-800">
      
      {/* Floating Toast Notification */}
      {toast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] bg-emerald-900/95 text-white px-5 py-3.5 rounded-xl shadow-2xl border border-emerald-400/50 flex items-center gap-3 animate-fade-in backdrop-blur-md min-w-[320px]">
          <div className="p-2 bg-emerald-500 text-white rounded-full shrink-0">
            <Check className="w-5 h-5 stroke-[3]" />
          </div>
          <div className="flex-1">
            <h5 className="font-extrabold text-xs uppercase tracking-wider text-emerald-200">{toast.title}</h5>
            <p className="text-xs text-white font-medium mt-0.5">{toast.text}</p>
          </div>
          <button onClick={() => setToast(null)} className="text-emerald-300 hover:text-white text-lg font-bold">
            &times;
          </button>
        </div>
      )}
      <div className="bg-white rounded-xl border border-slate-200 w-[95vw] max-w-5xl flex flex-col p-5 md:p-6 space-y-4 shadow-2xl h-[92vh] md:h-[88vh] overflow-hidden">
        
        {/* Modal Header */}
        <div className="flex justify-between items-center border-b border-slate-200 pb-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#611232]/10 rounded-lg">
              <FileIcon className="w-6 h-6 text-[#611232]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-[#611232] uppercase tracking-wider">
                  Solicitud de Empleo
                </h3>
                {activeSolicitud ? (
                  <span className="px-2.5 py-1 text-[10px] font-extrabold bg-emerald-100 text-emerald-800 rounded-full border border-emerald-300 flex items-center gap-1 shadow-xs">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    Solicitud Activa (Folio #{activeSolicitud.cveSolicitud || activeSolicitud.CveSolicitud})
                  </span>
                ) : (
                  <span className="px-2.5 py-1 text-[10px] font-extrabold bg-amber-100 text-amber-900 rounded-full border border-amber-300 flex items-center gap-1 shadow-xs">
                    <span className="w-2 h-2 rounded-full bg-amber-600"></span>
                    Sin Solicitud Activa
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Candidato: <strong className="text-slate-800">{seekerName}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Botón Experiencia Laboral */}
            <button
              type="button"
              onClick={() => setShowExperienciaSubModal(true)}
              className="bg-[#bc955c] hover:bg-[#a37d44] text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer uppercase tracking-wider"
              title="Ver e integrar experiencia laboral previa del perfil"
            >
              <BriefcaseIcon className="w-4 h-4" />
              Experiencia Laboral ({experienciasList.length})
            </button>

            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700 text-2xl font-bold p-1 rounded hover:bg-slate-100 transition-colors cursor-pointer"
            >
              &times;
            </button>
          </div>
        </div>

        {/* Modal Body Container */}
        <div className="flex-1 overflow-y-auto space-y-5 pr-1">

          {/* Feedback Message */}
          {message && (
            <div
              className={`p-3.5 rounded-lg text-xs font-semibold flex items-center justify-between border ${
                message.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : message.type === 'warning'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-rose-50 text-rose-800 border-rose-200'
              }`}
            >
              <div className="flex items-center gap-2">
                {message.type === 'success' ? (
                  <CheckIcon className="w-4 h-4 text-emerald-600" />
                ) : (
                  <AlertIcon className="w-4 h-4 text-amber-600" />
                )}
                <span>{message.text}</span>
              </div>
              <button onClick={() => setMessage(null)} className="text-slate-400 hover:text-slate-600">
                &times;
              </button>
            </div>
          )}

          {/* SECTION 1: Historial de Solicitudes Anteriores */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <ClockIcon className="w-4 h-4 text-[#bc955c]" />
                Historial de Solicitudes ({solicitudes.length})
              </h4>
              {(!isBuscadorView && !isCreatingNew) && (
                <button
                  type="button"
                  onClick={prepareNewSolicitudForm}
                  className="bg-[#611232] hover:bg-[#4d0e28] text-white text-[11px] font-bold px-3 py-1.5 rounded flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                >
                  <PlusIcon className="w-3.5 h-3.5" />
                  Agregar Nueva Solicitud
                </button>
              )}
            </div>

            {loading ? (
              <div className="py-4 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
                <RefreshIcon className="w-4 h-4 animate-spin text-[#611232]" />
                Cargando historial de solicitudes...
              </div>
            ) : solicitudes.length === 0 ? (
              <div className="bg-white p-3 text-center text-xs text-slate-500 rounded border border-dashed border-slate-300">
                El candidato aún no cuenta con solicitudes registradas en su expediente.
              </div>
            ) : (
              <div className="overflow-x-auto bg-white rounded-lg border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-600 text-[10px] font-extrabold uppercase border-b">
                    <tr>
                      <th className="py-2.5 px-3">Folio</th>
                      <th className="py-2.5 px-3">Fecha Registro</th>
                      <th className="py-2.5 px-3">Puesto Solicitado</th>
                      <th className="py-2.5 px-3">Salario Pretendido</th>
                      <th className="py-2.5 px-3">Estatus</th>
                      <th className="py-2.5 px-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(showAllSolicitudes ? solicitudes : solicitudes.slice(0, 2)).map((sol) => {
                      const isActive = sol.estatus === 1 || sol.Estatus === 1;
                      const isSelected = selectedSol && (selectedSol.cveSolicitud === sol.cveSolicitud || selectedSol.CveSolicitud === sol.CveSolicitud);
                      const fechaStr = sol.fechaSolicitud ? new Date(sol.fechaSolicitud).toLocaleDateString() : '—';
                      
                      return (
                        <tr
                          key={sol.cveSolicitud || sol.CveSolicitud}
                          className={`hover:bg-slate-50 transition-colors ${
                            isSelected ? 'bg-amber-50/70 font-semibold' : ''
                          }`}
                        >
                          <td className="py-2 px-3 font-mono font-bold text-slate-700">
                            #{sol.cveSolicitud || sol.CveSolicitud}
                          </td>
                          <td className="py-2 px-3 text-slate-600">{fechaStr}</td>
                          <td className="py-2 px-3 text-slate-800 font-bold max-w-[200px] truncate">
                            {sol.puestoSol || sol.PuestoSol || 'Sin puesto indicado'}
                          </td>
                          <td className="py-2 px-3 font-mono text-emerald-700 font-bold">
                            {sol.salario || sol.Salario ? `$${Number(sol.salario || sol.Salario).toLocaleString('es-MX')}` : '—'}
                          </td>
                          <td className="py-2 px-3">
                            {isActive ? (
                              <span className="px-2 py-0.5 text-[9px] font-extrabold bg-emerald-100 text-emerald-800 rounded border border-emerald-300">
                                ACTIVA / VIGENTE
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 text-[9px] font-extrabold bg-slate-100 text-slate-600 rounded border border-slate-300">
                                CERRADA / INACTIVA
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => selectSolicitudForEditing(sol)}
                              className={`text-[10px] font-bold px-2.5 py-1 rounded transition-colors flex items-center gap-1 ml-auto cursor-pointer ${
                                isSelected
                                  ? 'bg-[#611232] text-white'
                                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                              }`}
                            >
                              <EyeIcon className="w-3 h-3" />
                              {isActive ? 'Modificar' : 'Consultar'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {/* Botón Ver Más Solicitudes */}
                {solicitudes.length > 2 && (
                  <div className="p-2 text-center bg-slate-50 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setShowAllSolicitudes(!showAllSolicitudes)}
                      className="text-xs font-bold text-[#611232] hover:text-[#4d0e28] hover:underline inline-flex items-center gap-1.5 cursor-pointer uppercase tracking-wider py-1 px-3 bg-white rounded border border-[#611232]/30 shadow-2xs transition-all hover:bg-slate-100"
                    >
                      {showAllSolicitudes ? (
                        <>
                          <span>Ver menos solicitudes</span>
                          <ChevronUp className="w-4 h-4 text-[#611232]" />
                        </>
                      ) : (
                        <>
                          <span>Ver más solicitudes ({solicitudes.length - 2} restantes)</span>
                          <ChevronDown className="w-4 h-4 text-[#611232]" />
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* SECTION 2: Formulario de Detalle y Edición de Solicitud */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4 shadow-xs">
            
            {/* Attention Warning Banner */}
            <div className="p-3.5 bg-amber-50 text-amber-900 rounded-lg border border-amber-300 text-xs font-bold flex items-center gap-2 shadow-xs">
              <AlertIcon className="w-4.5 h-4.5 text-amber-700 shrink-0" />
              <span>Atención: Al generar una nueva solicitud / bitácora, la solicitud activa anterior se cerrará automáticamente.</span>
            </div>

            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h4 className="text-sm font-extrabold text-[#611232] uppercase tracking-wider flex items-center gap-2">
                  {isCreatingNew ? (
                    <>
                      <PlusIcon className="w-4 h-4 text-[#bc955c]" />
                      Crear Nueva Solicitud Activa
                    </>
                  ) : isSelectedActive ? (
                    <>
                      <CheckIcon className="w-4 h-4 text-emerald-600" />
                      Editar Solicitud Activa (Folio #{selectedSol?.cveSolicitud || selectedSol?.CveSolicitud})
                    </>
                  ) : (
                    <>
                      <LockIcon className="w-4 h-4 text-slate-400" />
                      Consulta de Solicitud Histórica (Cerrada #{selectedSol?.cveSolicitud || selectedSol?.CveSolicitud})
                    </>
                  )}
                </h4>
              </div>

              {isSelectedClosed && (
                <button
                  type="button"
                  onClick={prepareNewSolicitudForm}
                  className="text-xs text-[#611232] hover:underline font-bold"
                >
                  Volver a Crear Solicitud Activa &rarr;
                </button>
              )}
            </div>

            <fieldset disabled={isSelectedClosed || isBuscadorView} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-medium">
              
              {/* CLASIFICACIÓN DE OCUPACIONES */}
              <div className="flex flex-col gap-1 md:col-span-2">
                <label className="text-slate-700 font-bold uppercase text-[10px]">
                  CLASIFICACIÓN DE OCUPACIONES
                </label>
                <select
                  value={formState.cveClasificacionOcupacion || 0}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    handleInputChange('cveClasificacionOcupacion', val);
                    handleInputChange('cveOcupacion', undefined);
                  }}
                  className="p-2.5 border border-slate-300 rounded bg-white focus:outline-none focus:border-[#4a90e2] text-xs font-semibold text-slate-800"
                >
                  <option value={0}>Seleccione...</option>
                  {catClasificacionOcupaciones.map((cat: any) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.descripcion}
                    </option>
                  ))}
                </select>
              </div>

              {/* OCUPACIÓN ESPECÍFICA */}
              <div className="flex flex-col gap-1 md:col-span-2">
                <label className="text-slate-700 font-bold uppercase text-[10px]">
                  OCUPACIÓN ESPECÍFICA
                </label>
                <select
                  value={formState.cveOcupacion || 0}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    handleInputChange('cveOcupacion', val || undefined);
                    const found = detalleOcupaciones.find((o: any) => Number(o.id) === val);
                    if (found) {
                      if (!formState.puestoSol || formState.puestoSol.trim() === '') {
                        handleInputChange('puestoSol', found.descripcion);
                      }
                    }
                  }}
                  disabled={!formState.cveClasificacionOcupacion}
                  className="p-2.5 border border-slate-300 rounded bg-white focus:outline-none focus:border-[#4a90e2] text-xs font-semibold text-slate-800 disabled:bg-slate-100 disabled:text-slate-400"
                >
                  <option value={0}>Seleccione...</option>
                  {detalleOcupaciones.map((op: any) => (
                    <option key={op.id} value={op.id}>
                      {op.descripcion}
                    </option>
                  ))}
                </select>
              </div>

              {/* Puesto Solicitado */}
              <div className="flex flex-col gap-1 md:col-span-2">
                <div className="flex justify-between items-center">
                  <label className="text-slate-700 font-bold uppercase text-[10px]">
                    Puesto de Interés / Solicitado <span className="text-rose-600">*</span>
                  </label>
                  {!isBuscadorView && (
                    <button
                      type="button"
                      onClick={() => setShowExperienciaSubModal(true)}
                      className="text-[10px] text-[#bc955c] hover:underline font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <BriefcaseIcon className="w-3 h-3" />
                      Cargar desde Experiencia Laboral ({experienciasList.length})
                    </button>
                  )}
                </div>
                <InclusiveJobTitleInput
                  value={formState.puestoSol}
                  onChange={(val) => handleInputChange('puestoSol', val)}
                  token={token}
                  placeholder="Ej. Auxiliar Administrativo, Contador, Técnico en Sistemas..."
                  className="p-2.5 border border-slate-300 rounded bg-white w-full focus:outline-none focus:border-[#4a90e2] font-semibold"
                  idOcupacion={formState.cveOcupacion}
                  onActividadesSuggestion={(actividades) => {
                    if (!formState.conocimientoyHabilidades) {
                      handleInputChange('conocimientoyHabilidades', actividades);
                    }
                  }}
                />

                {/* Sugerencias rápidas de puestos según la clasificación seleccionada */}
                {detalleOcupaciones.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5 bg-slate-50 p-2 rounded border border-slate-200">
                    <span className="text-[10px] text-slate-500 font-extrabold uppercase">Sugerencias por clasificación:</span>
                    {detalleOcupaciones.slice(0, 6).map((op: any) => (
                      <button
                        key={op.id}
                        type="button"
                        onClick={() => {
                          handleInputChange('puestoSol', op.descripcion);
                          handleInputChange('cveOcupacion', op.id);
                        }}
                        className="px-2 py-0.5 text-[10px] font-bold bg-white hover:bg-[#611232] text-[#611232] hover:text-white rounded transition-colors cursor-pointer border border-[#611232]/30 shadow-2xs"
                      >
                        + {op.descripcion}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Conocimientos Relevantes */}
              <div className="flex flex-col gap-1 md:col-span-2">
                <label className="text-slate-700 font-bold uppercase text-[10px]">
                  Conocimientos Relevantes
                </label>
                <textarea
                  value={formState.conocimientoyHabilidades}
                  onChange={(e) => handleInputChange('conocimientoyHabilidades', e.target.value)}
                  className="p-2.5 border border-slate-300 rounded bg-white min-h-[70px] focus:outline-none focus:border-[#4a90e2] leading-relaxed"
                  placeholder="Describa los conocimientos técnicos, manejo de herramientas o habilidades principales del candidato para esta solicitud..."
                />
              </div>

              {/* Combo de Experiencia Laboral */}
              <div className="flex flex-col gap-1 md:col-span-2">
                <label className="text-slate-700 font-bold uppercase text-[10px]">
                  Combo de Experiencia Laboral (Años / Duración)
                </label>
                <select
                  value={formState.cveExperiencia}
                  onChange={(e) => handleInputChange('cveExperiencia', Number(e.target.value))}
                  className="p-2.5 border border-slate-300 rounded bg-white focus:outline-none focus:border-[#4a90e2] font-semibold text-slate-800"
                >
                  <option value={1}>Sin experiencia / Menos de 6 meses</option>
                  <option value={2}>6 meses a 1 año</option>
                  <option value={3}>1 a 2 años</option>
                  <option value={4}>3 a 5 años</option>
                  <option value={5}>Más de 5 años</option>
                </select>
              </div>

              {/* SECTION: Competencias y Habilidades */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3.5 md:col-span-2 shadow-2xs">
                <div className="border-b border-slate-200 pb-2">
                  <h4 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider">
                    Competencias
                  </h4>
                  {!isBuscadorView && (
                    <ul className="text-[11px] text-slate-600 mt-1 space-y-0.5 font-medium leading-tight">
                      <li>- Para agregar una competencia, da <strong>[Clic]</strong> sobre el recuadro, busca la opción deseada y selecciónala.</li>
                      <li>- Para agregar una habilidad, teclea la palabra, luego, presiona <strong>[Enter] [Tab] ó [,]</strong></li>
                      <li className="text-rose-600 font-semibold mt-0.5">* Los cambios se guardarán en automático.</li>
                    </ul>
                  )}
                </div>

                {/* Competencia(s) */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-700 font-bold uppercase text-[10px]">
                    Competencia(s):
                  </label>
                  <div className="p-2 border border-slate-300 rounded bg-white min-h-[44px] flex flex-wrap items-center gap-2 focus-within:border-[#4a90e2]">
                    {selectedCompetencias.map((comp) => (
                      <span
                        key={comp}
                        className="bg-[#50b5a3]/25 text-[#134e45] text-xs font-bold px-3 py-1 rounded border border-[#50b5a3]/50 flex items-center gap-1.5 shadow-2xs animate-fade-in"
                      >
                        {comp}
                        {!isBuscadorView && (
                          <button
                            type="button"
                            onClick={() => handleRemoveCompetencia(comp)}
                            className="hover:text-rose-700 font-bold text-sm ml-0.5 cursor-pointer leading-none"
                          >
                            &times;
                          </button>
                        )}
                      </span>
                    ))}

                    {!isBuscadorView && (
                      <select
                        value=""
                        onChange={(e) => {
                          if (e.target.value) {
                            handleAddCompetencia(e.target.value);
                          }
                        }}
                        className="bg-transparent text-xs text-slate-600 font-semibold focus:outline-none cursor-pointer border-none py-1 min-w-[180px]"
                      >
                        <option value="">+ Seleccionar competencia...</option>
                        {LISTA_COMPETENCIAS.filter(c => !selectedCompetencias.includes(c)).map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                {/* Habilidad(es) */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-700 font-bold uppercase text-[10px]">
                    Habilidad(es):
                  </label>
                  <div className="p-2 border border-slate-300 rounded bg-white min-h-[44px] flex flex-wrap items-center gap-2 focus-within:border-[#4a90e2]">
                    {customHabilidades.map((hab) => (
                      <span
                        key={hab}
                        className="bg-slate-100 text-slate-800 text-xs font-bold px-3 py-1 rounded border border-slate-300 flex items-center gap-1.5 shadow-2xs animate-fade-in"
                      >
                        {hab}
                        {!isBuscadorView && (
                          <button
                            type="button"
                            onClick={() => handleRemoveHabilidad(hab)}
                            className="hover:text-rose-600 font-bold text-sm ml-0.5 cursor-pointer leading-none"
                          >
                            &times;
                          </button>
                        )}
                      </span>
                    ))}

                    {!isBuscadorView && (
                      <input
                        type="text"
                        value={habilidadInput}
                        onChange={(e) => setHabilidadInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === 'Tab' || e.key === ',') {
                            e.preventDefault();
                            handleAddHabilidadInput();
                          }
                        }}
                        onBlur={handleAddHabilidadInput}
                        placeholder="Agregar otra habilidad..."
                        className="bg-transparent text-xs text-slate-700 font-semibold focus:outline-none min-w-[170px] py-1"
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Salario Pretendido */}
              <div className="flex flex-col gap-1">
                <label className="text-slate-700 font-bold uppercase text-[10px]">
                  Salario Deseado Mensual Bruto (MXN)
                </label>
                <input
                  type="number"
                  value={formState.salario}
                  onChange={(e) => handleInputChange('salario', e.target.value)}
                  className="p-2.5 border border-slate-300 rounded bg-white font-mono text-sm text-emerald-800 font-bold focus:outline-none focus:border-[#4a90e2]"
                  placeholder="Ej. 12000"
                />
              </div>

              {/* Fecha Disponible */}
              <div className="flex flex-col gap-1">
                <label className="text-slate-700 font-bold uppercase text-[10px]">
                  Fecha de Disponibilidad de Inicio
                </label>
                <input
                  type="date"
                  value={formState.fechaDisponible}
                  onChange={(e) => handleInputChange('fechaDisponible', e.target.value)}
                  className="p-2.5 border border-slate-300 rounded bg-white focus:outline-none focus:border-[#4a90e2]"
                />
              </div>

              {/* Disponibilidad Viajar y Radicar */}
              <div className="grid grid-cols-2 gap-4 md:col-span-2 bg-slate-50 p-3 rounded border border-slate-200">
                <label className="flex items-center gap-2 cursor-pointer text-slate-700 font-bold">
                  <input
                    type="checkbox"
                    checked={formState.viajar === 1}
                    onChange={(e) => handleInputChange('viajar', e.target.checked ? 1 : 0)}
                    className="w-4 h-4 text-[#611232] accent-[#611232]"
                  />
                  ¿Disponibilidad para Viajar por Trabajo?
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-slate-700 font-bold">
                  <input
                    type="checkbox"
                    checked={formState.radicar === 1}
                    onChange={(e) => handleInputChange('radicar', e.target.checked ? 1 : 0)}
                    className="w-4 h-4 text-[#611232] accent-[#611232]"
                  />
                  ¿Disponibilidad para Cambiar de Residencia (Radicar)?
                </label>
              </div>

              {/* Tipo de Empleo */}
              <div className="flex flex-col gap-1">
                <label className="text-slate-700 font-bold uppercase text-[10px]">Tipo de Empleo</label>
                <select
                  value={formState.cveTipoEmp}
                  onChange={(e) => handleInputChange('cveTipoEmp', Number(e.target.value))}
                  className="p-2.5 border border-slate-300 rounded bg-white focus:outline-none focus:border-[#4a90e2]"
                >
                  <option value={1}>Tiempo Completo</option>
                  <option value={2}>Medio Tiempo</option>
                  <option value={3}>Por Horas</option>
                </select>
              </div>

              {/* Turno Preferido */}
              <div className="flex flex-col gap-1">
                <label className="text-slate-700 font-bold uppercase text-[10px]">Turno Preferido</label>
                <select
                  value={formState.cveTurno}
                  onChange={(e) => handleInputChange('cveTurno', Number(e.target.value))}
                  className="p-2.5 border border-slate-300 rounded bg-white focus:outline-none focus:border-[#4a90e2]"
                >
                  <option value={1}>Matutino</option>
                  <option value={2}>Vespertino</option>
                  <option value={3}>Nocturno</option>
                  <option value={4}>Mixto / Rolar Turnos</option>
                </select>
              </div>

            </fieldset>

            {/* Action buttons footer */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-200 mt-4">
              <div className="flex gap-4">
                {isSelectedActive && !isBuscadorView && (
                  <button
                    type="button"
                    onClick={() => handleCloseActiveSolicitud(selectedSol.cveSolicitud || selectedSol.CveSolicitud)}
                    disabled={saving}
                    className="text-rose-700 hover:text-rose-900 border border-rose-200 hover:bg-rose-50 text-xs font-bold px-3.5 py-2 rounded transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Desactivar / Cerrar Solicitud
                  </button>
                )}
                
                {/* Sección BUE */}
                {!isBuscadorView && !isSelectedClosed && (
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="publicarBUEBuscador"
                      className="h-4 w-4 rounded border-gray-300 text-[#bc955c] focus:ring-[#bc955c] cursor-pointer"
                      checked={formState.publicarBUE || false}
                      onChange={e => setFormState({ ...formState, publicarBUE: e.target.checked })}
                    />
                    <label htmlFor="publicarBUEBuscador" className="text-xs font-bold text-slate-700 cursor-pointer flex flex-col">
                      Publicar Candidato en BUE
                      <span className="text-[9px] font-normal text-slate-500 font-mono">Envío automático a Bolsa Única</span>
                    </label>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3">
                {isBuscadorView ? (
                  <button
                    type="button"
                    onClick={onClose}
                    className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs uppercase tracking-wider px-6 py-2.5 rounded transition-colors shadow-sm cursor-pointer flex items-center gap-2"
                  >
                    Cerrar
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded transition-colors uppercase cursor-pointer"
                    >
                      Cerrar Ventana
                    </button>
                    {!isSelectedClosed && (
                      <button
                        type="button"
                        onClick={handleSave}
                        disabled={saving}
                        className="bg-[#611232] hover:bg-[#4d0e28] text-white font-bold text-xs uppercase tracking-wider px-6 py-2.5 rounded transition-colors shadow-md cursor-pointer disabled:opacity-50 flex items-center gap-2"
                      >
                        <FileIcon className="w-4 h-4" />
                        {saving ? 'Guardando...' : isCreatingNew ? 'Activar Nueva Solicitud' : 'Guardar Cambios'}
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* SUB-MODAL: EXPERIENCIA LABORAL DEL CANDIDATO */}
      {showExperienciaSubModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-xl border border-slate-300 w-[95vw] max-w-4xl flex flex-col p-5 md:p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-hidden">
            
            <div className="flex justify-between items-center border-b pb-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-[#bc955c]/10 rounded-lg">
                  <BriefcaseIcon className="w-5 h-5 text-[#bc955c]" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-[#611232] uppercase tracking-wider">
                    Experiencia Laboral del Candidato
                  </h4>
                  <p className="text-xs text-slate-500 font-medium">
                    Capture empleos anteriores y seleccione cuál activar para mostrar en la Solicitud.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowExperienciaSubModal(false)}
                className="text-slate-400 hover:text-slate-700 text-xl font-bold p-1 rounded"
              >
                &times;
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-5 pr-1 text-xs">
              
              {expMessage && (
                <div className={`p-3 rounded-lg font-semibold flex items-center justify-between border ${
                  expMessage.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}>
                  <span>{expMessage.text}</span>
                  <button onClick={() => setExpMessage(null)} className="text-slate-400 hover:text-slate-600">&times;</button>
                </div>
              )}

              {/* Formulario de Registro de Nueva Experiencia */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <h5 className="font-extrabold text-[#611232] uppercase text-[11px] flex items-center gap-1.5">
                  <PlusIcon className="w-4 h-4 text-[#bc955c]" />
                  Capturar Empleo / Experiencia Laboral Anterior
                </h5>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-slate-700 font-bold uppercase text-[10px]">
                      Puesto / Empleo Anterior <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      value={expFormState.puestoAnterior}
                      onChange={(e) => setExpFormState(prev => ({ ...prev, puestoAnterior: e.target.value }))}
                      className="p-2 border border-slate-300 rounded bg-white focus:outline-none focus:border-[#4a90e2] font-semibold"
                      placeholder="Ej. Auxiliar de Almacén, Vendedor, Contador..."
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-slate-700 font-bold uppercase text-[10px]">
                      Empresa u Organización
                    </label>
                    <input
                      type="text"
                      value={expFormState.empresa}
                      onChange={(e) => setExpFormState(prev => ({ ...prev, empresa: e.target.value }))}
                      className="p-2 border border-slate-300 rounded bg-white focus:outline-none focus:border-[#4a90e2]"
                      placeholder="Ej. Distribuidora del Sureste, S.A."
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-slate-700 font-bold uppercase text-[10px]">
                      Combo de Experiencia Laboral (Años / Duración) <span className="text-rose-600">*</span>
                    </label>
                    <select
                      value={expFormState.cveExperiencia}
                      onChange={(e) => setExpFormState(prev => ({ ...prev, cveExperiencia: Number(e.target.value) }))}
                      className="p-2 border border-slate-300 rounded bg-white focus:outline-none focus:border-[#4a90e2] font-semibold text-slate-800"
                    >
                      <option value={1}>Sin experiencia / Menos de 6 meses</option>
                      <option value={2}>6 meses a 1 año</option>
                      <option value={3}>1 a 2 años</option>
                      <option value={4}>3 a 5 años</option>
                      <option value={5}>Más de 5 años</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-slate-700 font-bold uppercase text-[10px]">
                      Periodo / Fechas
                    </label>
                    <input
                      type="text"
                      value={expFormState.periodo}
                      onChange={(e) => setExpFormState(prev => ({ ...prev, periodo: e.target.value }))}
                      className="p-2 border border-slate-300 rounded bg-white focus:outline-none focus:border-[#4a90e2]"
                      placeholder="Ej. Enero 2021 - Marzo 2023"
                    />
                  </div>

                  <div className="flex flex-col gap-1 md:col-span-2">
                    <label className="text-slate-700 font-bold uppercase text-[10px]">
                      Conocimientos, Habilidades y Funciones Desempeñadas
                    </label>
                    <textarea
                      value={expFormState.conocimientosYFunciones}
                      onChange={(e) => setExpFormState(prev => ({ ...prev, conocimientosYFunciones: e.target.value }))}
                      className="p-2 border border-slate-300 rounded bg-white min-h-[60px] focus:outline-none focus:border-[#4a90e2]"
                      placeholder="Describa las actividades principales, herramientas manejadas y logros..."
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={expFormState.esActivoEnSolicitud}
                      onChange={(e) => setExpFormState(prev => ({ ...prev, esActivoEnSolicitud: e.target.checked }))}
                      className="w-4 h-4 text-[#611232] accent-[#611232]"
                    />
                    Activar e integrar inmediatamente a la Solicitud actual
                  </label>

                  <button
                    type="button"
                    onClick={handleSaveExperiencia}
                    disabled={savingExp}
                    className="bg-[#611232] hover:bg-[#4d0e28] text-white font-bold text-xs uppercase px-4 py-2 rounded transition-colors cursor-pointer shadow-xs disabled:opacity-50 flex items-center gap-1.5"
                  >
                    <BriefcaseIcon className="w-3.5 h-3.5" />
                    {savingExp ? 'Guardando...' : 'Guardar Experiencia'}
                  </button>
                </div>
              </div>

              {/* Historial de Experiencias Laborales */}
              <div className="space-y-3">
                <h5 className="font-extrabold text-slate-700 uppercase text-[11px] flex items-center gap-1.5">
                  <ClockIcon className="w-4 h-4 text-[#bc955c]" />
                  Historial de Experiencias Registradas ({experienciasList.length})
                </h5>

                {loadingExp ? (
                  <div className="py-4 text-center text-slate-400">Cargando experiencias...</div>
                ) : experienciasList.length === 0 ? (
                  <div className="bg-slate-50 p-4 text-center text-slate-500 rounded border border-dashed border-slate-300">
                    No se han registrado experiencias laborales previas en el perfil.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3">
                    {experienciasList.map((exp) => {
                      const isActiva = exp.esActivoEnSolicitud || exp.EsActivoEnSolicitud;
                      const expLabel = EXPERIENCIA_LABELS[exp.cveExperiencia || exp.CveExperiencia] || 'Sin experiencia';

                      return (
                        <div
                          key={exp.id}
                          className={`p-3.5 rounded-lg border transition-all flex flex-col md:flex-row justify-between items-start md:items-center gap-3 ${
                            isActiva ? 'bg-emerald-50/70 border-emerald-300 shadow-xs' : 'bg-white border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <h6 className="font-bold text-slate-900 text-sm">
                                {exp.puestoAnterior || exp.PuestoAnterior}
                              </h6>
                              {exp.empresa && (
                                <span className="text-slate-500 text-xs font-normal">
                                  en <strong className="text-slate-700">{exp.empresa || exp.Empresa}</strong>
                                </span>
                              )}
                              {isActiva && (
                                <span className="px-2 py-0.5 text-[9px] font-extrabold bg-emerald-100 text-emerald-800 rounded border border-emerald-300 flex items-center gap-1">
                                  <Check className="w-3 h-3" />
                                  MOSTRANDO EN SOLICITUD
                                </span>
                              )}
                            </div>

                            <p className="text-slate-600 text-xs">
                              <strong className="text-slate-700">Combo Experiencia:</strong> {expLabel}
                              {exp.periodo && <span className="ml-3 text-slate-500">| Periodo: {exp.periodo}</span>}
                            </p>

                            {exp.conocimientosYFunciones && (
                              <ExpandableText text={exp.conocimientosYFunciones} maxLength={110} />
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                            {!isActiva ? (
                              <button
                                type="button"
                                onClick={() => handleActivarExperiencia(exp)}
                                disabled={savingExp}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold px-3 py-1.5 rounded transition-colors shadow-2xs flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Activar para Solicitud
                              </button>
                            ) : (
                              <span className="text-[11px] font-bold text-emerald-700 px-2 py-1 bg-emerald-100 rounded">
                                Activa en Solicitud
                              </span>
                            )}

                            <button
                              type="button"
                              onClick={() => handleDeleteExperiencia(exp.id)}
                              disabled={savingExp}
                              className="text-slate-400 hover:text-rose-600 p-1.5 rounded transition-colors"
                              title="Eliminar experiencia"
                            >
                              <TrashIcon className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

            </div>

            <div className="flex justify-end pt-3 border-t">
              <button
                type="button"
                onClick={() => setShowExperienciaSubModal(false)}
                className="bg-slate-700 hover:bg-slate-800 text-white text-xs font-bold px-5 py-2 rounded transition-colors uppercase cursor-pointer"
              >
                Cerrar Experiencia Laboral
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
