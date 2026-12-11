import React, { useState, useEffect, useRef } from 'react';
import { LICENCIAS_MANEJO_MEXICO } from '../utils/vacancyUtils';
import { 
  Briefcase, 
  Trash2, 
  Plus, 
  Search,
  Building,
  CheckCircle,
  FileText,
  Info,
  Clock,
  Zap,
  Users,
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Award
} from 'lucide-react';
import { api } from '../services/api';
import { useAppContext } from '../context/AppContext';
import { InclusiveJobTitleInput } from './InclusiveJobTitleInput';
import { InstitutionalModal } from './common/InstitutionalModal';

interface VacanteFormModalProps {
  isReadOnly?: boolean;
  isInline?: boolean;
}

export const VacanteFormModal: React.FC<VacanteFormModalProps> = ({ isReadOnly = false, isInline = false }) => {
  const {
    newVacancyForm,
    setNewVacancyForm,
    showNewVacancyModal,
    setShowNewVacancyModal,
    handleCreateVacante,
    companyProfile,
    editingVacancyId,
    userInfo,
    token,
    catalogs
  } = useAppContext();

  const [habilidadInput, setHabilidadInput] = useState<string>('');

  const handleAddCompetencia = (comp: string) => {
    const current = newVacancyForm.competencias || newVacancyForm.competenciasList || [];
    if (comp && !current.includes(comp)) {
      const updated = [...current, comp];
      setNewVacancyForm({ ...newVacancyForm, competencias: updated, competenciasList: updated });
    }
  };

  const handleRemoveCompetencia = (comp: string) => {
    const current = newVacancyForm.competencias || newVacancyForm.competenciasList || [];
    const updated = current.filter((c: string) => c !== comp);
    setNewVacancyForm({ ...newVacancyForm, competencias: updated, competenciasList: updated });
  };

  const handleAddHabilidadInput = () => {
    const val = habilidadInput.trim().replace(/,/g, '');
    const current = newVacancyForm.habilidadesList || [];
    if (val && !current.includes(val)) {
      setNewVacancyForm({ ...newVacancyForm, habilidadesList: [...current, val] });
      setHabilidadInput('');
    }
  };

  const handleRemoveHabilidad = (hab: string) => {
    const current = newVacancyForm.habilidadesList || [];
    setNewVacancyForm({ ...newVacancyForm, habilidadesList: current.filter((h: string) => h !== hab) });
  };

  // Idiomas State
  const [idiomaForm, setIdiomaForm] = useState({
    idioma: '',
    nivel: '',
    certificacion: '',
    urlCertificacion: ''
  });

  const handleAddIdioma = () => {
    if (!idiomaForm.idioma || !idiomaForm.nivel) {
      return;
    }
    const newIdioma = {
      id: Date.now(),
      ...idiomaForm
    };
    const currentList = newVacancyForm.idiomasList || [];
    setNewVacancyForm({
      ...newVacancyForm,
      idiomasList: [...currentList, newIdioma]
    });
    setIdiomaForm({
      idioma: '',
      nivel: '',
      certificacion: '',
      urlCertificacion: ''
    });
  };

  const handleRemoveIdioma = (id: number) => {
    const currentList = newVacancyForm.idiomasList || [];
    setNewVacancyForm({
      ...newVacancyForm,
      idiomasList: currentList.filter((i: any) => i.id !== id)
    });
  };

  const [esMismoDomicilio, setEsMismoDomicilio] = useState<boolean>(true);
  const [catClasificacionOcupaciones, setCatClasificacionOcupaciones] = useState<any[]>([]);
  const [catDetalleOcupaciones, setCatDetalleOcupaciones] = useState<any[]>([]);

  useEffect(() => {
    if (showNewVacancyModal && catClasificacionOcupaciones.length === 0) {
      api.getCatClasificacionOcupacion(token)
        .then(res => setCatClasificacionOcupaciones(res))
        .catch(console.error);
    }
  }, [showNewVacancyModal, token, catClasificacionOcupaciones.length]);

  useEffect(() => {
    if (showNewVacancyModal) {
      const clasifId = Number(newVacancyForm.idClasificacionOcupacion) || 0;
      api.getDetalleClasificacionOcupacion(token, clasifId)
        .then(res => {
          const list = res || [];
          setCatDetalleOcupaciones(list);
          if (list.length > 0) {
            const currentOcupId = Number(newVacancyForm.idOcupacion) || 0;
            if (clasifId === 0 && currentOcupId > 0) {
              const found = list.find((item: any) => Number(item.id) === currentOcupId);
              const clasif = Number(found?.cveClasificacion ?? found?.cveClasificacionOcupacion) || 0;
              if (clasif > 0) {
                setNewVacancyForm((prev: any) => ({ ...prev, idClasificacionOcupacion: clasif }));
              }
            } else if (clasifId > 0) {
              const exists = list.some((item: any) => Number(item.id) === currentOcupId);
              if (!exists) {
                setNewVacancyForm((prev: any) => ({ ...prev, idOcupacion: Number(list[0].id) }));
              }
            }
          }
        })
        .catch(console.error);
    } else {
      setCatDetalleOcupaciones([]);
    }
  }, [showNewVacancyModal, token, newVacancyForm.idClasificacionOcupacion]);

  const handleSetMismoDomicilio = (isSame: boolean) => {
    setEsMismoDomicilio(isSame);
    if (isSame && companyProfile) {
      setNewVacancyForm((prev: any) => ({
        ...prev,
        ubicacionCP: companyProfile.cp || companyProfile.codigoPostal || '',
        ubicacionEstado: Number(companyProfile.cveEstados) || 30,
        ubicacionMunicipio: Number(companyProfile.cveMunicipios) || 1,
        ubicacionEstadoNombre: companyProfile.estado || 'Veracruz',
        ubicacionMunicipioNombre: companyProfile.municipio || 'Coatzacoalcos',
        ubicacionColonia: companyProfile.colonia || 'Centro',
        ubicacionCalleNum: (companyProfile.calleNum || companyProfile.direccion || '') + (companyProfile.numExterior ? ' ' + companyProfile.numExterior : ''),
        ubicacionTelefono: companyProfile.telVacante || companyProfile.telefono || '',
        ubicacionCorreo: companyProfile.correoVacante || companyProfile.correo || companyProfile.email || ''
      }));
    } else if (!isSame) {
      setNewVacancyForm((prev: any) => ({
        ...prev,
        ubicacionCP: '',
        ubicacionEstadoNombre: '',
        ubicacionMunicipioNombre: '',
        ubicacionColonia: '',
      }));
    }
  };

  // Tab active states: 'generales' | 'prestaciones' | 'empresa' | 'abriendo' | 'complementaria'
  const [activeTab, setActiveTab] = useState<'generales' | 'prestaciones' | 'empresa' | 'abriendo' | 'complementaria'>('generales');
  const [colonias, setColonias] = useState<{ id: number; code: string; nombre: string }[]>([]);
  const [loadingCP, setLoadingCP] = useState(false);

  // Abriendo Espacios Catálogos
  const [catGruposAE, setCatGruposAE] = useState<any[]>([]);
  const [catTiposAE, setCatTiposAE] = useState<any[]>([]);
  const [catDiscapacidades, setCatDiscapacidades] = useState<any[]>([]);
  const [selectedDiscapacidadId, setSelectedDiscapacidadId] = useState<number>(0);

  useEffect(() => {
    if (showNewVacancyModal && token) {
      if (catGruposAE.length === 0) {
        api.getGruposAE(token).then(res => setCatGruposAE(res || [])).catch(console.error);
      }
      if (catTiposAE.length === 0) {
        api.getTiposAE(token).then(res => setCatTiposAE(res || [])).catch(console.error);
      }
      if (catDiscapacidades.length === 0) {
        api.getDiscapacidades(token).then(res => setCatDiscapacidades(res || [])).catch(console.error);
      }
    }
  }, [showNewVacancyModal, token]);

  // Scroll Detection & Enforcement State
  const scrollRef = useRef<HTMLDivElement>(null);
  const [hasMoreBelow, setHasMoreBelow] = useState<boolean>(false);
  const [scrolledTabs, setScrolledTabs] = useState<Record<string, boolean>>({});

  const checkScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    const hasOverflow = scrollHeight > clientHeight + 25;
    const atBottom = scrollTop + clientHeight >= scrollHeight - 45;
    setHasMoreBelow(hasOverflow && !atBottom);
    if (atBottom) {
      setScrolledTabs(prev => ({ ...prev, [activeTab]: true }));
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      checkScroll();
    }, 150);
    return () => clearTimeout(timer);
  }, [activeTab, newVacancyForm]);

  const handleScrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth'
      });
      setScrolledTabs(prev => ({ ...prev, [activeTab]: true }));
    }
  };

  const handleSaveVacancyWithScrollCheck = () => {
    const el = scrollRef.current;
    if (el) {
      const { scrollTop, scrollHeight, clientHeight } = el;
      const isScrollable = scrollHeight > clientHeight + 40;
      const isAtBottom = scrollTop + clientHeight >= scrollHeight - 60;

      if (isScrollable && !isAtBottom) {
        el.scrollTo({ top: scrollHeight, behavior: 'smooth' });
        setScrolledTabs(prev => ({ ...prev, [activeTab]: true }));
        alert("⚠️ Por favor recorre y valida los campos inferiores de esta sección antes de guardar.");
        return;
      }
    }

    handleCreateVacante();
  };

  useEffect(() => {
    if (newVacancyForm.ubicacionCP && newVacancyForm.ubicacionCP.length === 5) {
      setLoadingCP(true);
      api.lookupCP(token, newVacancyForm.ubicacionCP)
        .then(res => {
          setNewVacancyForm((prev: any) => ({
            ...prev,
            ubicacionEstado: res.estadoId,
            ubicacionMunicipio: res.municipioId,
            ubicacionEstadoNombre: res.estadoNombre,
            ubicacionMunicipioNombre: res.municipioNombre,
            ubicacionColonia: res.colonias[0]?.nombre || prev.ubicacionColonia,
            ubicacionLocalidad: res.colonias[0]?.id || prev.ubicacionLocalidad
          }));
          setColonias(res.colonias);
        })
        .catch(err => {
          console.warn("CP no encontrado en catálogo:", err);
          setColonias([]);
        })
        .finally(() => setLoadingCP(false));
    }
  }, [newVacancyForm.ubicacionCP, token, setNewVacancyForm]);

  // Local helper handlers
  const handleOpenModal = () => {
    resetNewVacancyForm();
    setShowNewVacancyModal(true);
    setActiveTab('generales');
  };

  const handleAddDiscapacidad = () => {
    if (!selectedDiscapacidadId || selectedDiscapacidadId === 0) return;
    const found = catDiscapacidades.find(d => d.cveDiscapacidad === selectedDiscapacidadId);
    const discName = found ? found.descripcion : `Discapacidad ${selectedDiscapacidadId}`;
    const currentList = newVacancyForm.discapacidades || [];
    if (!currentList.includes(discName)) {
      setNewVacancyForm({
        ...newVacancyForm,
        discapacidades: [...currentList, discName]
      });
    }
    setSelectedDiscapacidadId(0);
  };

  const handleRemoveDiscapacidad = (discapacidad: string) => {
    const currentList = newVacancyForm.discapacidades || [];
    setNewVacancyForm({
      ...newVacancyForm,
      discapacidades: currentList.filter((d: string) => d !== discapacidad)
    });
  };

  const handleAddColonia = () => {
    if (newVacancyForm.ubicacionNuevaColonia.trim()) {
      setNewVacancyForm({
        ...newVacancyForm,
        ubicacionColonia: newVacancyForm.ubicacionNuevaColonia,
        ubicacionNuevaColonia: '',
        isNuevaColoniaChecked: false,
        ubicacionLocalidad: null
      });
    }
  };


  return (
    <>
      {/* Redesigned 4-Tab Registration Modal */}
      {showNewVacancyModal && (
        <InstitutionalModal
          isOpen={showNewVacancyModal}
          onClose={() => setShowNewVacancyModal(false)}
          title={isReadOnly ? 'Consulta de Oferta de Empleo' : (editingVacancyId ? 'Edición de Vacante' : 'Registro de Vacante')}
          subtitle="Establezca los requisitos, prestaciones e información complementaria"
          icon={<Briefcase className="w-5 h-5 text-[#f5d085]" />}
          tag="SISTEMA ESTATAL Y FEDERAL DE EMPLEO • CHIAPAS"
          isInline={isInline}
          maxWidth={isInline ? 'full' : '5xl'}
          maxHeight={isInline ? '' : 'max-h-[92vh]'}
          className={isInline ? 'shadow-md border border-slate-200 rounded-2xl' : ''}
          headerExtra={
            <div className="flex items-center gap-2 flex-wrap">
              {newVacancyForm.origenBuet && (
                <span className="bg-indigo-600 text-white text-[10px] font-black px-2.5 py-1 rounded-full shadow-xs uppercase tracking-wider flex items-center gap-1">
                  Origen: BUET
                </span>
              )}
              {Number(newVacancyForm.estatus) === 8 && (
                <span className="bg-gradient-to-r from-amber-500 to-amber-600 text-white text-[10px] font-black px-2.5 py-1 rounded-full shadow-xs uppercase tracking-wider flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-amber-200 fill-amber-200" />
                  Sello Oficial Verificada
                </span>
              )}
              {Number(newVacancyForm.estatus) === 7 && (
                <span className="bg-indigo-600 text-white text-[10px] font-black px-2.5 py-1 rounded-full shadow-xs uppercase tracking-wider flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" />
                  Solo Colocación
                </span>
              )}
              {(newVacancyForm.cveVacante || editingVacancyId || newVacancyForm.id) ? (
                <span className="bg-emerald-950/70 border border-[#bc955c]/40 text-[#f5d085] text-xs font-black px-3 py-1 rounded-full shadow-xs uppercase tracking-wider flex items-center gap-1.5">
                  <span className="opacity-90">Folio:</span>
                  <span className="font-mono text-sm underline decoration-[#bc955c]/60 font-black">
                    #{newVacancyForm.cveVacante || editingVacancyId || newVacancyForm.id}
                  </span>
                </span>
              ) : null}
            </div>
          }
          footer={
            <div className="flex flex-wrap justify-between items-center w-full gap-3">
              {!isReadOnly && newVacancyForm.origenBuet ? (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-900">
                  <span className="px-1.5 py-0.5 rounded bg-indigo-700 text-white text-[9px] font-black uppercase">BUET</span>
                  <div className="flex flex-col">
                    <span className="text-xs font-bold">Oferta procedente de BUET</span>
                    <span className="text-[10px] text-indigo-700 font-mono">Ya incorporada a SIVILAB; no requiere re-sincronización</span>
                  </div>
                </div>
              ) : (
                <div />
              )}
              
              <div className="flex items-center gap-2 ml-auto">
                <button 
                  type="button"
                  onClick={() => setShowNewVacancyModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors uppercase tracking-wider"
                >
                  {isReadOnly ? 'Cerrar' : 'Cancelar'}
                </button>
                {!isReadOnly && (
                  <button 
                    type="button"
                    onClick={handleSaveVacancyWithScrollCheck}
                    className="px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-[#13322e] to-[#1e4a43] hover:from-[#0d2320] hover:to-[#173d37] border border-[#bc955c]/30 rounded-lg transition-all shadow-md flex items-center gap-2 uppercase tracking-wider cursor-pointer"
                  >
                    <CheckCircle className="w-4 h-4 text-[#f5d085]" />
                    Guardar Vacante
                  </button>
                )}
              </div>
            </div>
          }
          bodyClassName={isInline ? 'p-0 flex flex-col' : 'p-0 flex flex-col overflow-hidden'}
        >
            {/* Sub-navigation Tabs */}
            <div className="flex flex-wrap border-b border-[#13322e]/10 bg-slate-100/90 px-3 sm:px-4 py-2 sm:py-2.5 gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider shrink-0">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('generales');
                  scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`px-4 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-xs ${
                  activeTab === 'generales' 
                    ? 'bg-gradient-to-r from-[#13322e] to-[#1e4a43] text-white border border-[#bc955c]/40 shadow-sm font-black' 
                    : 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 border border-slate-200'
                }`}
              >
                <FileText className={`w-4 h-4 ${activeTab === 'generales' ? 'text-[#f5d085]' : 'text-[#bc955c]'}`} />
                Datos Generales {scrolledTabs['generales'] && <span className="text-[11px] text-emerald-300 ml-0.5 font-black">✓</span>}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('prestaciones');
                  scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`px-4 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-xs ${
                  activeTab === 'prestaciones' 
                    ? 'bg-gradient-to-r from-[#13322e] to-[#1e4a43] text-white border border-[#bc955c]/40 shadow-sm font-black' 
                    : 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 border border-slate-200'
                }`}
              >
                <Clock className={`w-4 h-4 ${activeTab === 'prestaciones' ? 'text-[#f5d085]' : 'text-[#bc955c]'}`} />
                Requisitos y Actividades {scrolledTabs['prestaciones'] && <span className="text-[11px] text-emerald-300 ml-0.5 font-black">✓</span>}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('empresa');
                  scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`px-4 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-xs ${
                  activeTab === 'empresa' 
                    ? 'bg-gradient-to-r from-[#13322e] to-[#1e4a43] text-white border border-[#bc955c]/40 shadow-sm font-black' 
                    : 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 border border-slate-200'
                }`}
              >
                <Building className={`w-4 h-4 ${activeTab === 'empresa' ? 'text-[#f5d085]' : 'text-[#bc955c]'}`} />
                Empresa / Sucursal {scrolledTabs['empresa'] && <span className="text-[11px] text-emerald-300 ml-0.5 font-black">✓</span>}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('abriendo');
                  scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`px-4 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-xs ${
                  activeTab === 'abriendo' 
                    ? 'bg-gradient-to-r from-[#13322e] to-[#1e4a43] text-white border border-[#bc955c]/40 shadow-sm font-black' 
                    : 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 border border-slate-200'
                }`}
              >
                <Briefcase className={`w-4 h-4 ${activeTab === 'abriendo' ? 'text-[#f5d085]' : 'text-[#bc955c]'}`} />
                Abriendo Espacios {scrolledTabs['abriendo'] && <span className="text-[11px] text-emerald-300 ml-0.5 font-black">✓</span>}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('complementaria');
                  scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`px-4 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-xs ${
                  activeTab === 'complementaria' 
                    ? 'bg-gradient-to-r from-[#13322e] to-[#1e4a43] text-white border border-[#bc955c]/40 shadow-sm font-black' 
                    : 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 border border-slate-200'
                }`}
              >
                <Info className={`w-4 h-4 ${activeTab === 'complementaria' ? 'text-[#f5d085]' : 'text-[#bc955c]'}`} />
                Inf. Complementaria {scrolledTabs['complementaria'] && <span className="text-[11px] text-emerald-300 ml-0.5 font-black">✓</span>}
              </button>
            </div>

            {newVacancyForm.estatus === 3 && (
              <div className="bg-red-50 border-l-4 border-red-500 p-4 mx-4 mt-4 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-red-100 rounded-full">
                    <Info className="w-5 h-5 text-red-600" />
                  </div>
                  <div>
                    <h4 className="text-red-800 font-bold text-sm uppercase">Oferta Cancelada (Solo Lectura)</h4>
                    <p className="text-red-600 text-xs mt-0.5">Esta vacante se encuentra cancelada y no puede ser modificada. Reactívela para habilitar su edición.</p>
                  </div>
                </div>
                <button
                  onClick={handleConfirmReactivacion}
                  className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs uppercase px-4 py-2 rounded transition-colors shadow-sm cursor-pointer whitespace-nowrap"
                >
                  Reactivar Oferta
                </button>
              </div>
            )}

            {/* Scrollable Tab Content */}
            <div 
              ref={scrollRef}
              id="vacante-form-scroll-container"
              onScroll={checkScroll}
              className="flex-1 overflow-y-auto p-6 bg-slate-50 form-scroll-container relative"
            >
              <fieldset disabled={isReadOnly} className="contents">
              {activeTab === 'generales' && (
                <div className="space-y-6 animate-fade-in">
                  
                  {/* Datos Personales */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-gob-border pb-1.5 flex-wrap gap-2">
                      <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider">
                        Datos Personales y del Puesto
                      </h4>
                      {(newVacancyForm.cveVacante || editingVacancyId || newVacancyForm.id) && (
                        <div className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                          <span className="text-[10px] uppercase text-slate-400 font-extrabold">Folio de Oferta (CveVacante):</span>
                          <span className="bg-emerald-50 text-emerald-800 border border-emerald-300 font-mono font-black px-2 py-0.5 rounded text-xs">
                            #{newVacancyForm.cveVacante || editingVacancyId || newVacancyForm.id}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-semibold font-sans">
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Fecha de Registro</label>
                        <input
                          type="date"
                          className="border border-gob-border p-2.5 rounded text-slate-800"
                          value={newVacancyForm.fechaRegistro}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, fechaRegistro: e.target.value })}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Folio SILAP</label>
                        <input
                          type="text"
                          placeholder="SILAP-2026-X"
                          className="border border-gob-border p-2.5 rounded text-slate-800"
                          value={newVacancyForm.folioSilap}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, folioSilap: e.target.value })}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Tipo de Vacante</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.tipoVacante}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, tipoVacante: e.target.value })}
                        >
                          {catalogs.tipoVacantes.map((t: any) => (
                            <option key={t.id} value={t.descripcion}>{t.descripcion}</option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Tipo de Contrato</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.tipoContrato}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, tipoContrato: e.target.value })}
                        >
                          {catalogs.tipoContratos.map((t: any) => (
                            <option key={t.id} value={t.descripcion}>{t.descripcion}</option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-col gap-1 md:col-span-2">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Causa de Origen</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.causaOrigen}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, causaOrigen: e.target.value })}
                        >
                          {catalogs.origenVacantes.map((o: any) => (
                            <option key={o.id} value={o.descripcion}>{o.descripcion}</option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Vigencia de Oferta</label>
                        <input
                          type="date"
                          className="border border-gob-border p-2.5 rounded text-slate-800"
                          value={newVacancyForm.vigencia}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, vigencia: e.target.value })}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Estatus Inicial</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.estatus}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, estatus: parseInt(e.target.value) || 1 })}
                        >
                          <option value="1">Vigente / Activa</option>
                          <option value="2">Cerrada</option>
                          <option value="3">Cancelada</option>
                          <option value="4">Vencida</option>
                          <option value="5">Colocada</option>
                          <option value="6">Privada</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Descripción de Oferta y Actividades */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider border-b border-gob-border pb-1.5">
                      Descripción de la Oferta y Actividades
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-semibold font-sans">
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Clasificación de Ocupaciones</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.idClasificacionOcupacion || 0}
                          onChange={e => {
                            const val = parseInt(e.target.value) || 0;
                            setNewVacancyForm({ ...newVacancyForm, idClasificacionOcupacion: val, idOcupacion: 0 });
                          }}
                        >
                          <option value="0">Seleccione...</option>
                          {catClasificacionOcupaciones.map(c => (
                            <option key={c.id} value={c.id}>{c.descripcion}</option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Ocupación Específica</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.idOcupacion || 0}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, idOcupacion: parseInt(e.target.value) || 0 })}
                        >
                          <option value="0">Seleccione...</option>
                          {catDetalleOcupaciones.map(d => (
                            <option key={d.id} value={d.id}>{d.descripcion}</option>
                          ))}
                        </select>
                      </div>
                      
                      <div className="flex flex-col gap-1 md:col-span-3">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Puesto Ofrecido</label>
                        <InclusiveJobTitleInput
                          value={newVacancyForm.puestoOfrecido}
                          onChange={val => setNewVacancyForm({ ...newVacancyForm, puestoOfrecido: val })}
                          token={token}
                          placeholder="Ej. Desarrollador Web Full Stack Sólido"
                          className="border border-gob-border p-2.5 rounded text-slate-800 font-medium w-full"
                          idOcupacion={newVacancyForm.idOcupacion}
                          isReadOnly={isReadOnly}
                          onActividadesSuggestion={(actividades) => {
                            if (!newVacancyForm.actividadesRealizar) {
                              setNewVacancyForm((prev: any) => ({ ...prev, actividadesRealizar: actividades }));
                            }
                          }}
                        />
                      </div>
                    </div>

                    {/* Descripción General de la Oferta */}
                    <div className="flex flex-col gap-1 text-xs font-semibold">
                      <label className="text-slate-600 uppercase text-[9.5px] font-bold tracking-wide">
                        Descripción General de la Oferta (Resumen del Puesto)
                      </label>
                      <textarea
                        rows={5}
                        placeholder="Describa el propósito general y resumen objetivo del puesto de trabajo..."
                        className="border border-gob-border p-2.5 rounded text-slate-800 font-medium focus:outline-none focus:border-[#4a90e2] bg-white"
                        value={newVacancyForm.describeOferta}
                        onChange={e => setNewVacancyForm({ ...newVacancyForm, describeOferta: e.target.value })}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-semibold font-sans">
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Salario Mensual (MXN)</label>
                        <input
                          type="number"
                          className="border border-gob-border p-2.5 rounded text-slate-800"
                          value={newVacancyForm.salario}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, salario: parseInt(e.target.value) || 0 })}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">No. Plazas</label>
                        <input
                          type="number"
                          min={1}
                          className="border border-gob-border p-2.5 rounded text-slate-800 font-bold bg-white"
                          value={newVacancyForm.noPlazas === 0 || newVacancyForm.noPlazas === null || newVacancyForm.noPlazas === undefined ? '' : newVacancyForm.noPlazas}
                          onChange={e => {
                            const val = e.target.value;
                            setNewVacancyForm({
                              ...newVacancyForm,
                              noPlazas: val === '' ? ('' as any) : Math.max(1, parseInt(val) || 1)
                            });
                          }}
                          onBlur={() => {
                            if (!newVacancyForm.noPlazas || Number(newVacancyForm.noPlazas) < 1) {
                              setNewVacancyForm({ ...newVacancyForm, noPlazas: 1 });
                            }
                          }}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">
                          Máx. Postulaciones Permitidas
                        </label>
                        <input
                          type="number"
                          min={1}
                          placeholder={`Por defecto: ${(Number(newVacancyForm.noPlazas) || 1) * 3}`}
                          className="border border-gob-border p-2.5 rounded text-slate-800 font-bold bg-white"
                          value={
                            newVacancyForm.maxPostulaciones === 0 ||
                            newVacancyForm.maxPostulaciones === null ||
                            newVacancyForm.maxPostulaciones === undefined
                              ? ''
                              : newVacancyForm.maxPostulaciones
                          }
                          onChange={e => {
                            const val = e.target.value;
                            setNewVacancyForm({
                              ...newVacancyForm,
                              maxPostulaciones: val === '' ? '' : Math.max(1, parseInt(val) || 1)
                            });
                          }}
                        />
                        <span className="text-[10px] text-slate-400 font-normal">
                          Vacío = {(Number(newVacancyForm.noPlazas) || 1) * 3} (3 por plaza)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Botón de continuación hacia Requisitos y Actividades */}
                  <div className="pt-4 border-t border-slate-200 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setScrolledTabs(prev => ({ ...prev, generales: true }));
                        setActiveTab('prestaciones');
                        setTimeout(() => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' }), 50);
                      }}
                      className="bg-[#235b4e] hover:bg-[#1a473d] text-white px-5 py-2.5 rounded shadow text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
                    >
                      Continuar a Requisitos y Actividades
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: PRESTACIONES Y ACTIVIDADES */}
              {activeTab === 'prestaciones' && (
                <div className="space-y-6 animate-fade-in">
                  
                  {/* Requisitos del Puesto */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider border-b border-gob-border pb-1.5">
                      Requisitos del Puesto
                    </h4>
                    {/* Escolaridad y Acreditación */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold">
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Nivel de Escolaridad</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.idEscolaridadMin}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, idEscolaridadMin: parseInt(e.target.value) || 5 })}
                        >
                          {catalogs.escolaridad.map((e: any) => (
                            <option key={e.id} value={e.id}>{e.descripcion}</option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Constancia / Documento</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.constanciaDocumento || 'No cuenta con constancia'}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, constanciaDocumento: e.target.value })}
                        >
                          {catalogs.constancias.map((c: any) => (
                            <option key={c.id} value={c.descripcion}>{c.descripcion}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Experiencia Laboral y Dominio Técnico */}
                    <div className="border border-gob-border/80 bg-slate-50/60 p-3.5 rounded-lg space-y-3 mt-1">
                      <div className="flex flex-col gap-1 text-xs font-semibold">
                        <label className="text-slate-600 uppercase text-[9.5px] font-extrabold tracking-wide">
                          Experiencia Laboral en el Puesto (Tiempo Requerido)
                        </label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.experienciaPuesto}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, experienciaPuesto: e.target.value })}
                        >
                          {catalogs.experienciaPuestos.map((e: any) => (
                            <option key={e.id} value={e.descripcion}>{e.descripcion}</option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-col gap-1 text-xs font-semibold">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                          <label className="text-slate-600 uppercase text-[9.5px] font-extrabold tracking-wide">
                            Conocimientos y Herramientas (Relacionados con la Experiencia)
                          </label>
                          <span className="text-[9.5px] text-slate-500 font-normal italic">Manejo de software, herramientas o conocimientos clave desempeñados</span>
                        </div>
                        <textarea
                          rows={3}
                          placeholder="Describa los conocimientos técnicos, herramientas y funciones clave vinculados a la experiencia laboral requerida en este puesto..."
                          className="border border-gob-border p-2.5 rounded text-slate-800 font-medium focus:outline-none focus:border-[#4a90e2] bg-white"
                          value={newVacancyForm.habilidades}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, habilidades: e.target.value })}
                        />
                      </div>
                    </div>

                    {/* Actividades a Realizar */}
                    <div className="bg-slate-50/80 p-4 rounded-xl border border-gob-border space-y-2.5 shadow-2xs">
                      <div className="flex flex-wrap items-center justify-between gap-1 border-b border-gob-border/80 pb-2">
                        <div>
                          <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider">
                            ACTIVIDADES A REALIZAR (FUNCIONES Y TAREAS DIARIAS)
                          </h4>
                          <p className="text-[10.5px] text-slate-500 font-medium mt-0.5">
                            Especifique detalladamente las funciones principales y actividades que desempeñará el trabajador.
                          </p>
                        </div>
                        <span className="text-[10px] text-[#50b5a3] font-bold italic flex items-center gap-1">
                          ✨ Sugerencias automáticas por ocupación SNE
                        </span>
                      </div>
                      <textarea
                        rows={6}
                        placeholder="Describa detalladamente las funciones principales, tareas diarias y actividades específicas que desempeñará el trabajador..."
                        className="border border-gob-border p-2.5 rounded text-slate-800 font-medium focus:outline-none focus:border-[#4a90e2] bg-white w-full text-xs"
                        value={newVacancyForm.actividadesRealizar || ''}
                        onChange={e => setNewVacancyForm({ ...newVacancyForm, actividadesRealizar: e.target.value })}
                      />
                    </div>

                    {/* SECTION: IDIOMAS */}
                    <div className="bg-slate-50/80 p-4 rounded-xl border border-gob-border space-y-4 shadow-2xs">
                      <div className="border-b border-gob-border/80 pb-2">
                        <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider">
                          IDIOMAS
                        </h4>
                        <p className="text-[10.5px] text-rose-600 font-semibold mt-0.5">
                          (*) Datos requeridos
                        </p>
                      </div>

                      {/* Input Form Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-semibold">
                        {/* Idioma */}
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-700 uppercase text-[9.5px] font-bold">
                            IDIOMA <span className="text-rose-600">*</span>
                          </label>
                          <select
                            value={idiomaForm.idioma}
                            onChange={(e) => setIdiomaForm({ ...idiomaForm, idioma: e.target.value })}
                            className="p-2.5 border border-gob-border rounded bg-white text-slate-800 focus:outline-none focus:border-[#4a90e2]"
                          >
                            <option value="">Selecciona...</option>
                            {catalogs.idiomas.map((idioma: any) => (
                              <option key={idioma.id} value={idioma.descripcion}>{idioma.descripcion}</option>
                            ))}
                          </select>
                        </div>

                        {/* Nivel */}
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-700 uppercase text-[9.5px] font-bold">
                            NIVEL <span className="text-rose-600">*</span>
                          </label>
                          <select
                            value={idiomaForm.nivel}
                            onChange={(e) => setIdiomaForm({ ...idiomaForm, nivel: e.target.value })}
                            className="p-2.5 border border-gob-border rounded bg-white text-slate-800 focus:outline-none focus:border-[#4a90e2]"
                          >
                            <option value="">Selecciona nivel...</option>
                            {catalogs.idiomaNiveles.map((n: any) => (
                              <option key={n.id} value={n.descripcion}>{n.descripcion}</option>
                            ))}
                          </select>
                        </div>

                        {/* Certificación */}
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-700 uppercase text-[9.5px] font-bold">
                            CERTIFICACIÓN
                          </label>
                          <input
                            type="text"
                            value={idiomaForm.certificacion}
                            onChange={(e) => setIdiomaForm({ ...idiomaForm, certificacion: e.target.value })}
                            placeholder="Ej. TOEFL, Cambridge, DELF"
                            className="p-2.5 border border-gob-border rounded bg-white text-slate-800 focus:outline-none focus:border-[#4a90e2]"
                          />
                        </div>

                        {/* Dirección electrónica de certificación */}
                        <div className="flex flex-col gap-1 md:col-span-3">
                          <label className="text-slate-700 uppercase text-[9.5px] font-bold">
                            DIRECCIÓN ELECTRÓNICA DE CERTIFICACIÓN
                          </label>
                          <input
                            type="text"
                            value={idiomaForm.urlCertificacion}
                            onChange={(e) => setIdiomaForm({ ...idiomaForm, urlCertificacion: e.target.value })}
                            placeholder="https://..."
                            className="p-2.5 border border-gob-border rounded bg-white text-slate-800 focus:outline-none focus:border-[#4a90e2]"
                          />
                        </div>

                        <div className="md:col-span-3 flex justify-end">
                          <button
                            type="button"
                            onClick={handleAddIdioma}
                            className="bg-[#235b4e] hover:bg-[#4d0e28] text-white text-xs font-bold px-4 py-2 rounded transition-colors uppercase cursor-pointer shadow-xs"
                          >
                            + AGREGAR IDIOMA
                          </button>
                        </div>
                      </div>

                      {/* Registered Idiomas List */}
                      {(newVacancyForm.idiomasList || []).length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-gob-border/60">
                          <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                            Idiomas Requeridos Registrados ({(newVacancyForm.idiomasList || []).length})
                          </h5>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {(newVacancyForm.idiomasList || []).map((item: any) => (
                              <div
                                key={item.id}
                                className="p-3 bg-white border border-gob-border rounded-lg flex items-center justify-between gap-3 shadow-2xs hover:bg-slate-50 transition-colors"
                              >
                                <div className="space-y-0.5">
                                  <h6 className="font-bold text-xs text-slate-800 flex items-center gap-2">
                                    <span>🌐 {item.idioma}</span>
                                    <span className="bg-[#bc955c]/20 text-[#235b4e] text-[10px] font-bold px-2 py-0.5 rounded border border-[#bc955c]/40">
                                      {item.nivel}
                                    </span>
                                  </h6>
                                  {item.certificacion && (
                                    <p className="text-[11px] text-slate-600">
                                      Certificación: <strong className="text-slate-700">{item.certificacion}</strong>
                                    </p>
                                  )}
                                  {item.urlCertificacion && (
                                    <a
                                      href={item.urlCertificacion}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-[10px] text-blue-600 underline block truncate max-w-[200px]"
                                    >
                                      {item.urlCertificacion}
                                    </a>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveIdioma(item.id)}
                                  className="text-slate-400 hover:text-rose-600 p-1.5 rounded transition-colors cursor-pointer"
                                  title="Eliminar idioma"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* COMPETENCIAS Y HABILIDADES */}
                    <div className="bg-slate-50/80 p-4 rounded-xl border border-gob-border space-y-3.5 shadow-2xs">
                      <div className="border-b border-gob-border/80 pb-2">
                        <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider">
                          COMPETENCIAS
                        </h4>
                        <ul className="text-[10.5px] text-slate-600 mt-1 space-y-0.5 font-medium leading-tight">
                          <li>- Para agregar una competencia, da <strong>[Clic]</strong> sobre el recuadro, busca la opción deseada y selecciónala.</li>
                          <li>- Para agregar una habilidad, teclea la palabra, luego, presiona <strong>[Enter] [Tab] ó [,]</strong></li>
                          <li className="text-rose-600 font-semibold mt-0.5">* Los cambios se guardarán en automático.</li>
                        </ul>
                      </div>

                      {/* Competencia(s) */}
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-700 font-bold uppercase text-[9.5px] tracking-wide">
                          COMPETENCIA(S):
                        </label>
                        <div className="p-2 border border-gob-border rounded bg-white min-h-[44px] flex flex-wrap items-center gap-2 focus-within:border-[#4a90e2]">
                          {(newVacancyForm.competencias || newVacancyForm.competenciasList || []).map((comp: string) => (
                            <span
                              key={comp}
                              className="bg-[#50b5a3]/20 text-[#0f463e] text-xs font-bold px-3 py-1 rounded border border-[#50b5a3]/50 flex items-center gap-1.5 shadow-2xs animate-fade-in"
                            >
                              {comp}
                              <button
                                type="button"
                                onClick={() => handleRemoveCompetencia(comp)}
                                className="hover:text-rose-700 font-bold text-sm ml-0.5 cursor-pointer leading-none"
                              >
                                &times;
                              </button>
                            </span>
                          ))}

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
                            {catalogs.competencias.map((c: any) => c.descripcion).filter((c: string) => !(newVacancyForm.competencias || newVacancyForm.competenciasList || []).includes(c)).map((c: string) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Habilidad(es) */}
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-700 font-bold uppercase text-[9.5px] tracking-wide">
                          HABILIDAD(ES):
                        </label>
                        <div className="p-2 border border-gob-border rounded bg-white min-h-[44px] flex flex-wrap items-center gap-2 focus-within:border-[#4a90e2]">
                          {(newVacancyForm.habilidadesList || []).map((hab: string) => (
                            <span
                              key={hab}
                              className="bg-slate-100 text-slate-800 text-xs font-bold px-3 py-1 rounded border border-slate-300 flex items-center gap-1.5 shadow-2xs animate-fade-in"
                            >
                              {hab}
                              <button
                                type="button"
                                onClick={() => handleRemoveHabilidad(hab)}
                                className="hover:text-rose-600 font-bold text-sm ml-0.5 cursor-pointer leading-none"
                              >
                                &times;
                              </button>
                            </span>
                          ))}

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
                        </div>
                      </div>
                    </div>

                    {/* Requisitos Generales y Perfil */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold pt-1">
                      {/* Rango de Edad */}
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Rango de Edad Requerido</label>
                        <div className="flex items-center gap-1.5 font-bold">
                          <input
                            type="number"
                            placeholder="Mín"
                            className="border border-gob-border p-2 rounded text-slate-800 w-16 text-center font-bold bg-white focus:outline-none focus:border-[#4a90e2]"
                            value={newVacancyForm.edadMin}
                            onChange={e => setNewVacancyForm({ ...newVacancyForm, edadMin: parseInt(e.target.value) || 18 })}
                          />
                          <span className="text-slate-400 font-normal text-xs">-</span>
                          <input
                            type="number"
                            placeholder="Máx"
                            className="border border-gob-border p-2 rounded text-slate-800 w-16 text-center font-bold bg-white focus:outline-none focus:border-[#4a90e2]"
                            value={newVacancyForm.edadMax}
                            onChange={e => setNewVacancyForm({ ...newVacancyForm, edadMax: parseInt(e.target.value) || 60 })}
                          />
                          <span className="text-slate-500 font-semibold text-[11px]">años</span>
                        </div>
                      </div>

                      {/* Género */}
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Género</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.genero}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, genero: e.target.value })}
                        >
                          <option value="Indistinto">Indistinto</option>
                          <option value="Masculino">Masculino</option>
                          <option value="Femenino">Femenino</option>
                        </select>
                      </div>

                      {/* Licencia de Manejo */}
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Licencia de Manejo</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.licenciaManejo}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, licenciaManejo: e.target.value })}
                        >
                          <option value="No requerida">No requerida</option>
                          <optgroup label="Locales / Estatales">
                            {LICENCIAS_MANEJO_MEXICO.filter(l => l.grupo === 'Locales / Estatales').map(l => (
                              <option key={l.id} value={l.descripcion}>{l.descripcion}</option>
                            ))}
                          </optgroup>
                          <optgroup label="Federales (SICT)">
                            {LICENCIAS_MANEJO_MEXICO.filter(l => l.grupo === 'Federales (SICT)').map(l => (
                              <option key={l.id} value={l.descripcion}>{l.descripcion}</option>
                            ))}
                          </optgroup>
                        </select>
                      </div>

                      {/* Cartilla Militar */}
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Cartilla Militar</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.cartilla}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, cartilla: e.target.value })}
                        >
                          <option value="No requerida">No requerida</option>
                          <option value="Liberada">Liberada / Indispensable</option>
                        </select>
                      </div>
                    </div>

                    {/* JORNADA Y HORARIO DE TRABAJO */}
                    <div className="bg-slate-50/90 p-4 rounded-xl border border-gob-border space-y-4 shadow-2xs font-sans mt-2">
                      <div className="border-b border-gob-border/80 pb-2 flex justify-between items-center">
                        <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider">
                          JORNADA Y HORARIO DE TRABAJO
                        </h4>
                        <span className="text-[10px] text-rose-600 font-semibold">* Campos requeridos</span>
                      </div>

                      {/* 1. Jornada Laboral */}
                      <div className="space-y-1.5">
                        <label className="text-slate-700 font-bold uppercase text-[9.5px] tracking-wide block">
                          JORNADA LABORAL <span className="text-rose-600">*</span>
                        </label>
                        <div className="flex flex-wrap gap-4 text-xs font-semibold">
                          {[
                            'Tiempo completo',
                            'Medio tiempo',
                            'Fines de semana',
                            'Teletrabajo',
                            'Modalidad mixta (presencial y teletrabajo)'
                          ].map((jornada) => (
                            <label key={jornada} className="flex items-center gap-2 cursor-pointer text-slate-800">
                              <input
                                type="radio"
                                name="jornadaLaboralOfertas"
                                value={jornada}
                                checked={(newVacancyForm.jornadaLaboral || 'Tiempo completo') === jornada}
                                onChange={e => setNewVacancyForm({ ...newVacancyForm, jornadaLaboral: e.target.value })}
                                className="text-[#235b4e] focus:ring-[#235b4e]"
                              />
                              <span>{jornada}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      {/* 2. Horario - Días Laborales & Días Seleccionados */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-semibold">
                        {/* Días Laborales Dropdown */}
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-700 uppercase text-[9.5px] font-bold">
                            DÍAS LABORALES <span className="text-rose-600">*</span>
                          </label>
                          <select
                            value={newVacancyForm.diasLaboralesTipo || 'Lunes a Viernes'}
                            onChange={e => {
                              const tipo = e.target.value;
                              let newSeleccionados = newVacancyForm.diasSeleccionados || [];
                              if (tipo === 'Lunes a Viernes') {
                                newSeleccionados = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
                              } else if (tipo === 'Lunes a Sábado') {
                                newSeleccionados = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
                              } else if (tipo === 'Todos los días') {
                                newSeleccionados = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
                              }
                              setNewVacancyForm({
                                ...newVacancyForm,
                                diasLaboralesTipo: tipo,
                                diasSeleccionados: newSeleccionados
                              });
                            }}
                            className="p-2.5 border border-gob-border rounded bg-white text-slate-800 focus:outline-none focus:border-[#4a90e2]"
                          >
                            <option value="Lunes a Viernes">Lunes a Viernes</option>
                            <option value="Lunes a Sábado">Lunes a Sábado</option>
                            <option value="Sólo algunos días">Sólo algunos días</option>
                            <option value="Todos los días">Todos los días</option>
                          </select>
                        </div>

                        {/* Selecciona los Días Checkboxes */}
                        <div className="flex flex-col gap-1 md:col-span-2">
                          <label className="text-slate-700 uppercase text-[9.5px] font-bold">
                            SELECCIONA LOS DÍAS
                          </label>
                          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                            {['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].map((dia) => {
                              const current = newVacancyForm.diasSeleccionados || ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
                              const isChecked = current.includes(dia);
                              return (
                                <label key={dia} className="flex items-center gap-1.5 cursor-pointer text-slate-800 font-medium">
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={e => {
                                      const updated = e.target.checked
                                        ? [...current, dia]
                                        : current.filter((d: string) => d !== dia);
                                      let autoTipo = 'Sólo algunos días';
                                      if (updated.length === 7) autoTipo = 'Todos los días';
                                      else if (updated.length === 5 && ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'].every(d => updated.includes(d))) autoTipo = 'Lunes a Viernes';
                                      else if (updated.length === 6 && ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'].every(d => updated.includes(d))) autoTipo = 'Lunes a Sábado';

                                      setNewVacancyForm({ ...newVacancyForm, diasLaboralesTipo: autoTipo, diasSeleccionados: updated });
                                    }}
                                    className="rounded text-[#50b5a3] focus:ring-[#50b5a3] w-4 h-4 cursor-pointer"
                                  />
                                  <span>{dia}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>

                        {/* Horario de entrada */}
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-700 uppercase text-[9.5px] font-bold">
                            HORARIO DE ENTRADA <span className="text-rose-600">*</span>
                          </label>
                          <select
                            value={newVacancyForm.horarioDe || '07:00'}
                            onChange={e => setNewVacancyForm({ ...newVacancyForm, horarioDe: e.target.value })}
                            className="p-2.5 border border-gob-border rounded bg-white text-slate-800 focus:outline-none focus:border-[#4a90e2]"
                          >
                            {['06:00', '07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00'].map(h => (
                              <option key={h} value={h}>{h}</option>
                            ))}
                          </select>
                        </div>

                        {/* Horario de salida */}
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-700 uppercase text-[9.5px] font-bold">
                            HORARIO DE SALIDA <span className="text-rose-600">*</span>
                          </label>
                          <select
                            value={newVacancyForm.horarioA || '15:00'}
                            onChange={e => setNewVacancyForm({ ...newVacancyForm, horarioA: e.target.value })}
                            className="p-2.5 border border-gob-border rounded bg-white text-slate-800 focus:outline-none focus:border-[#4a90e2]"
                          >
                            {['12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00', '23:00', '00:00', '01:00', '02:00', '03:00', '04:00', '05:00', '06:00'].map(h => (
                              <option key={h} value={h}>{h}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* 3. Aclaraciones de horario */}
                      <div className="flex flex-col gap-1 text-xs font-semibold">
                        <label className="text-slate-700 uppercase text-[9.5px] font-bold">
                          ACLARACIONES DE HORARIO
                        </label>
                        <textarea
                          rows={3}
                          placeholder="Ej. EL DIA DE DESCANSO ES ROTATIVO"
                          className="border border-gob-border p-2.5 rounded text-slate-800 font-medium focus:outline-none focus:border-[#4a90e2] bg-white"
                          value={newVacancyForm.aclaracionesHorario || ''}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, aclaracionesHorario: e.target.value })}
                        />
                      </div>
                    </div>

                    {/* Checkboxes Requirements */}
                    <div className="border border-gob-border p-3.5 rounded bg-slate-50/50 flex flex-wrap gap-x-6 gap-y-2 mt-4 text-xs font-bold font-sans">
                      <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.disponibilidadViajar}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, disponibilidadViajar: e.target.checked })}
                          className="rounded text-[#235b4e] focus:ring-[#235b4e]"
                        />
                        Disponibilidad para Viajar
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.disponibilidadRadicarFuera}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, disponibilidadRadicarFuera: e.target.checked })}
                          className="rounded text-[#235b4e] focus:ring-[#235b4e]"
                        />
                        Disponibilidad para Radicar Fuera
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.licenciaMotociclista}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, licenciaMotociclista: e.target.checked })}
                          className="rounded text-[#235b4e] focus:ring-[#235b4e]"
                        />
                        Licencia de Motociclista
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.pasaporte}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, pasaporte: e.target.checked })}
                          className="rounded text-[#235b4e] focus:ring-[#235b4e]"
                        />
                        Pasaporte
                      </label>
                    </div>
                  </div>
                  
                  {/* Prestaciones Ofrecidas */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider border-b border-gob-border pb-1.5">
                      Prestaciones Ofrecidas
                    </h4>
                    <div className="border border-gob-border p-3.5 rounded bg-slate-50/50 flex flex-wrap gap-x-6 gap-y-2 text-xs font-bold font-sans">
                      <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.prestacionesLey}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, prestacionesLey: e.target.checked })}
                          className="rounded text-[#235b4e] focus:ring-[#235b4e]"
                        />
                        Prestaciones de Ley
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.capacitacionEntrenamiento}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, capacitacionEntrenamiento: e.target.checked })}
                          className="rounded text-[#235b4e] focus:ring-[#235b4e]"
                        />
                        Capacitación/Entrenamiento
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.posibilidadesPlanta}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, posibilidadesPlanta: e.target.checked })}
                          className="rounded text-[#235b4e] focus:ring-[#235b4e]"
                        />
                        Posibilidades de Planta
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.posibilidadesPromocion}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, posibilidadesPromocion: e.target.checked })}
                          className="rounded text-[#235b4e] focus:ring-[#235b4e]"
                        />
                        Posibilidades de Promoción
                      </label>
                    </div>

                    <div className="flex flex-col gap-1 text-xs font-semibold">
                      <label className="text-slate-500 uppercase text-[9px] font-bold">Otras Prestaciones</label>
                      <textarea
                        rows={2}
                        placeholder="Describa vales de despensa, fondo de ahorro, seguro de gastos médicos, etc..."
                        className="border border-gob-border p-2.5 rounded text-slate-800 font-medium focus:outline-none focus:border-[#4a90e2]"
                        value={newVacancyForm.otrasPrestaciones}
                        onChange={e => setNewVacancyForm({ ...newVacancyForm, otrasPrestaciones: e.target.value })}
                      />
                    </div>
                  </div>

                  {/* Botón de continuación hacia Empresa / Sucursal */}
                  <div className="pt-4 border-t border-slate-200 flex justify-between items-center">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('generales');
                        setTimeout(() => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' }), 50);
                      }}
                      className="text-slate-600 hover:text-slate-800 px-4 py-2 text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                      ← Volver a Datos Generales
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setScrolledTabs(prev => ({ ...prev, prestaciones: true }));
                        setActiveTab('empresa');
                        setTimeout(() => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' }), 50);
                      }}
                      className="bg-[#235b4e] hover:bg-[#1a473d] text-white px-5 py-2.5 rounded shadow text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
                    >
                      Continuar a Empresa / Sucursal
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                </div>
              )}

              {/* TAB 3: EMPRESA */}
              {activeTab === 'empresa' && (
                <div className="space-y-6 animate-fade-in">
                  
                  {/* Empresa y Enlaces */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-center border-b border-gob-border pb-1.5">
                      <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider">
                        Razón Social Empleadora
                      </h4>
                      <div className="flex gap-3 text-[10px] font-bold text-blue-600">
                        <span className="hover:underline cursor-pointer">Nueva Empresa</span>
                        <span>|</span>
                        <span className="hover:underline cursor-pointer">Editar Empresa</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-semibold">
                      <div className="flex flex-col gap-1 md:col-span-2">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Nombre / Razón Social</label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            className="border border-gob-border p-2.5 rounded text-slate-850 font-bold bg-[#f5f5f7] flex-1 cursor-not-allowed"
                            value={newVacancyForm.empresaNombre}
                            disabled
                          />
                          <button 
                            type="button" 
                            className="border border-gob-border bg-slate-50 p-2.5 rounded hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                          >
                            <Search className="w-4 h-4 text-slate-500" />
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Teléfono Corporativo</label>
                        <input
                          type="text"
                          className="border border-gob-border p-2.5 rounded text-slate-850 bg-[#f5f5f7] cursor-not-allowed font-medium"
                          value={newVacancyForm.empresaTelefono}
                          disabled
                        />
                      </div>
                      
                      <div className="flex flex-col gap-1 md:col-span-3">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Dirección Fiscal</label>
                        <input
                          type="text"
                          className="border border-gob-border p-2.5 rounded text-slate-850 bg-[#f5f5f7] cursor-not-allowed font-medium"
                          value={newVacancyForm.empresaDireccion}
                          disabled
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Contacto de la Vacante</label>
                        <input
                          type="text"
                          className="border border-gob-border p-2.5 rounded text-slate-800 font-medium"
                          value={newVacancyForm.solicitaNombre}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, solicitaNombre: e.target.value })}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Puesto de Contacto</label>
                        <input
                          type="text"
                          className="border border-gob-border p-2.5 rounded text-slate-800 font-medium"
                          value={newVacancyForm.solicitaPuesto}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, solicitaPuesto: e.target.value })}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Persona que Entrevista</label>
                        <input
                          type="text"
                          className="border border-gob-border p-2.5 rounded text-slate-800 font-medium"
                          value={newVacancyForm.entrevistaNombre}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, entrevistaNombre: e.target.value })}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Puesto de Entrevistador</label>
                        <input
                          type="text"
                          className="border border-gob-border p-2.5 rounded text-slate-800 font-medium"
                          value={newVacancyForm.entrevistaPuesto}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, entrevistaPuesto: e.target.value })}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Horario de Entrevista</label>
                        <input
                          type="text"
                          className="border border-gob-border p-2.5 rounded text-slate-800 font-medium"
                          value={newVacancyForm.horarioEntrevista}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, horarioEntrevista: e.target.value })}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Días de Entrevista</label>
                        <input
                          type="text"
                          className="border border-gob-border p-2.5 rounded text-slate-800 font-medium"
                          value={newVacancyForm.diasEntrevista}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, diasEntrevista: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Ubicación de la Vacante */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider border-b border-gob-border pb-1.5">
                      Ubicación de la Vacante (Centro de Trabajo)
                    </h4>

                    {/* Selector: ¿Mismo domicilio o cambia? */}
                    <div className="bg-slate-50/90 border border-gob-border p-3.5 rounded-lg space-y-3 font-sans">
                      <label className="text-slate-700 font-bold uppercase text-[9.5px] tracking-wide block">
                        ¿El centro de trabajo es el mismo domicilio registrado de la empresa?
                      </label>
                      <div className="flex flex-col sm:flex-row gap-3 text-xs font-semibold">
                        <label className={`flex items-center gap-2 cursor-pointer p-2.5 rounded-md border transition-all ${
                          esMismoDomicilio ? 'bg-white border-[#235b4e] shadow-xs text-[#235b4e]' : 'bg-white/60 border-gob-border text-slate-700 hover:border-slate-400'
                        }`}>
                          <input
                            type="radio"
                            name="esMismoDomicilioOferta"
                            checked={esMismoDomicilio}
                            onChange={() => handleSetMismoDomicilio(true)}
                            className="text-[#235b4e] focus:ring-[#235b4e]"
                          />
                          <span>Sí, es el mismo domicilio de la empresa</span>
                        </label>
                        <label className={`flex items-center gap-2 cursor-pointer p-2.5 rounded-md border transition-all ${
                          !esMismoDomicilio ? 'bg-white border-[#235b4e] shadow-xs text-[#235b4e]' : 'bg-white/60 border-gob-border text-slate-700 hover:border-slate-400'
                        }`}>
                          <input
                            type="radio"
                            name="esMismoDomicilioOferta"
                            checked={!esMismoDomicilio}
                            onChange={() => handleSetMismoDomicilio(false)}
                            className="text-[#235b4e] focus:ring-[#235b4e]"
                          />
                          <span>No, cambia domicilio (Nuevo centro de trabajo)</span>
                        </label>
                      </div>

                      {esMismoDomicilio ? (
                        <div className="bg-white p-3 rounded border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5 shadow-2xs mt-2">
                          <Building className="w-4 h-4 text-[#235b4e] shrink-0 mt-0.5" />
                          <div>
                            <p className="font-bold text-slate-800">Domicilio Oficial de la Empresa Se Utilizará Para Esta Vacante:</p>
                            <p className="font-medium text-slate-600 mt-0.5">
                              {[
                                newVacancyForm.ubicacionCalleNum || companyProfile?.direccion || companyProfile?.calleNum,
                                (typeof newVacancyForm.ubicacionColonia === 'object' ? newVacancyForm.ubicacionColonia?.nombre : newVacancyForm.ubicacionColonia) || (typeof companyProfile?.colonia === 'object' ? companyProfile?.colonia?.nombre : companyProfile?.colonia),
                                (typeof newVacancyForm.ubicacionMunicipioNombre === 'object' ? newVacancyForm.ubicacionMunicipioNombre?.nombre : newVacancyForm.ubicacionMunicipioNombre) || (typeof companyProfile?.municipio === 'object' ? companyProfile?.municipio?.nombre : companyProfile?.municipio),
                                (typeof newVacancyForm.ubicacionEstadoNombre === 'object' ? newVacancyForm.ubicacionEstadoNombre?.nombre : newVacancyForm.ubicacionEstadoNombre) || (typeof companyProfile?.estado === 'object' ? companyProfile?.estado?.nombre : companyProfile?.estado),
                                newVacancyForm.ubicacionCP ? `C.P. ${newVacancyForm.ubicacionCP}` : null
                              ].filter(Boolean).map(v => typeof v === 'object' ? (v?.nombre || '') : String(v)).join(', ') || 'Dirección registrada en el perfil de la empresa.'}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="pt-1 text-[11px] text-slate-500 font-medium italic">
                          Ingrese a continuación la información completa de la nueva ubicación donde laborará el candidato.
                        </div>
                      )}
                    </div>

                    {/* Desplegable de Campos de Domicilio */}
                    {(!esMismoDomicilio || true) && (
                      <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-semibold font-sans transition-all ${
                        esMismoDomicilio ? 'opacity-70' : 'opacity-100'
                      }`}>
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-500 uppercase text-[9px] font-bold">Código Postal (C.P.)</label>
                          <div className="relative">
                            <input
                              type="text"
                              maxLength={5}
                              placeholder="Ej. 96400"
                              disabled={esMismoDomicilio}
                              className="w-full border border-gob-border p-2.5 rounded text-slate-800 font-medium disabled:bg-[#f5f5f7] disabled:cursor-not-allowed"
                              value={newVacancyForm.ubicacionCP || ''}
                              onChange={e => setNewVacancyForm({ ...newVacancyForm, ubicacionCP: e.target.value.replace(/\D/g, '') })}
                            />
                            {loadingCP && (
                              <span className="absolute right-3 top-3 text-[10px] text-slate-400 font-mono">Buscando...</span>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-500 uppercase text-[9px] font-bold">Estado</label>
                          <input
                            type="text"
                            className="border border-gob-border p-2.5 rounded text-slate-800 bg-[#f5f5f7] cursor-not-allowed font-medium"
                            value={typeof newVacancyForm.ubicacionEstadoNombre === 'object' ? (newVacancyForm.ubicacionEstadoNombre?.nombre || '') : (newVacancyForm.ubicacionEstadoNombre || '')}
                            disabled
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-500 uppercase text-[9px] font-bold">Municipio</label>
                          <input
                            type="text"
                            className="border border-gob-border p-2.5 rounded text-slate-800 bg-[#f5f5f7] cursor-not-allowed font-medium"
                            value={typeof newVacancyForm.ubicacionMunicipioNombre === 'object' ? (newVacancyForm.ubicacionMunicipioNombre?.nombre || '') : (newVacancyForm.ubicacionMunicipioNombre || '')}
                            disabled
                          />
                        </div>
                        <div className="flex flex-col gap-1 md:col-span-3">
                          <label className="text-slate-500 uppercase text-[9px] font-bold">Colonia</label>
                          <select
                            disabled={esMismoDomicilio}
                            className="border border-gob-border p-2.5 rounded text-slate-800 bg-white flex-1 font-medium cursor-pointer disabled:bg-[#f5f5f7] disabled:cursor-not-allowed"
                            value={typeof newVacancyForm.ubicacionColonia === 'object' ? (newVacancyForm.ubicacionColonia?.nombre || '') : (newVacancyForm.ubicacionColonia || '')}
                            onChange={e => {
                              const val = e.target.value;
                              const col = (colonias || []).find(c => c && c.nombre === val);
                              setNewVacancyForm({
                                ...newVacancyForm,
                                ubicacionColonia: val,
                                ubicacionLocalidad: col ? col.id : null
                              });
                            }}
                          >
                            {(colonias || []).length === 0 ? (
                              <option value={typeof newVacancyForm.ubicacionColonia === 'object' ? (newVacancyForm.ubicacionColonia?.nombre || '') : (newVacancyForm.ubicacionColonia || '')}>
                                {typeof newVacancyForm.ubicacionColonia === 'object' ? (newVacancyForm.ubicacionColonia?.nombre || 'Seleccione...') : (newVacancyForm.ubicacionColonia || 'Seleccione...')}
                              </option>
                            ) : (
                              (colonias || []).map((col, idx) => (
                                <option key={idx} value={col?.nombre}>{col?.nombre}</option>
                              ))
                            )}
                          </select>
                        </div>

                        <div className="flex flex-col gap-1 md:col-span-3">
                          <label className="text-slate-500 uppercase text-[9px] font-bold">Calle y Número</label>
                          <input
                            type="text"
                            disabled={esMismoDomicilio}
                            placeholder="Calle y no. exterior/interior del centro de trabajo"
                            className="border border-gob-border p-2.5 rounded text-slate-800 font-medium disabled:bg-[#f5f5f7] disabled:cursor-not-allowed"
                            value={newVacancyForm.ubicacionCalleNum}
                            onChange={e => setNewVacancyForm({ ...newVacancyForm, ubicacionCalleNum: e.target.value })}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-500 uppercase text-[9px] font-bold">Teléfono de Enlace</label>
                          <input
                            type="text"
                            placeholder="Ej. 921-123-4567"
                            className="border border-gob-border p-2.5 rounded text-slate-800 font-medium"
                            value={newVacancyForm.ubicacionTelefono}
                            onChange={e => setNewVacancyForm({ ...newVacancyForm, ubicacionTelefono: e.target.value })}
                          />
                        </div>
                        <div className="flex flex-col gap-1 md:col-span-2">
                          <label className="text-slate-500 uppercase text-[9px] font-bold">Correo Electrónico de Vacante</label>
                          <input
                            type="email"
                            placeholder="Ej. vacantes@empresa.com"
                            className="border border-gob-border p-2.5 rounded text-slate-800 font-medium"
                            value={newVacancyForm.ubicacionCorreo}
                            onChange={e => setNewVacancyForm({ ...newVacancyForm, ubicacionCorreo: e.target.value })}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Botón de continuación hacia Abriendo Espacios */}
                  <div className="pt-4 border-t border-slate-200 flex justify-between items-center">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('prestaciones');
                        setTimeout(() => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' }), 50);
                      }}
                      className="text-slate-600 hover:text-slate-800 px-4 py-2 text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                      ← Volver a Requisitos
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setScrolledTabs(prev => ({ ...prev, empresa: true }));
                        setActiveTab('abriendo');
                        setTimeout(() => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' }), 50);
                      }}
                      className="bg-[#235b4e] hover:bg-[#1a473d] text-white px-5 py-2.5 rounded shadow text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
                    >
                      Continuar a Abriendo Espacios
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* TAB: ABRIENDO ESPACIOS */}
              {activeTab === 'abriendo' && (
                <div className="space-y-6 animate-fade-in font-sans">
                  <div className="flex items-center justify-between border-b border-gob-border pb-1.5 flex-wrap gap-2">
                    <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider flex items-center gap-1.5">
                      <Briefcase className="w-4 h-4 text-[#bc955c]" />
                      Programa Abriendo Espacios (Inclusión Laboral)
                    </h4>
                  </div>

                  <div className="bg-white p-5 rounded-lg border border-gob-border shadow-xs space-y-4">
                    {/* GRUPO */}
                    <div className="grid grid-cols-1 md:grid-cols-4 items-center gap-2">
                      <label className="text-slate-700 font-bold uppercase text-[10px] md:text-right">
                        Grupo
                      </label>
                      <div className="md:col-span-3">
                        <select
                          value={Number(newVacancyForm.cveGrupoAE) || 0}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            const foundGroup = catGruposAE.find(g => g.cveGrupoAE === val);
                            setNewVacancyForm({
                              ...newVacancyForm,
                              cveGrupoAE: val,
                              cveTipoAE: foundGroup?.cveTipoAE || newVacancyForm.cveTipoAE || 0
                            });
                          }}
                          className="w-full p-2.5 border border-gob-border rounded bg-white text-xs font-medium text-slate-800 focus:outline-none focus:border-[#4a90e2]"
                        >
                          <option value={0}>-- Seleccione Grupo --</option>
                          {catGruposAE.map(g => (
                            <option key={g.cveGrupoAE} value={g.cveGrupoAE}>
                              {g.descripcion}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* SUBGRUPO */}
                    <div className="grid grid-cols-1 md:grid-cols-4 items-center gap-2">
                      <label className="text-slate-700 font-bold uppercase text-[10px] md:text-right">
                        Subgrupo
                      </label>
                      <div className="md:col-span-3">
                        <select
                          value={Number(newVacancyForm.cveTipoAE) || 0}
                          onChange={(e) => setNewVacancyForm({
                            ...newVacancyForm,
                            cveTipoAE: Number(e.target.value)
                          })}
                          className="w-full p-2.5 border border-gob-border rounded bg-white text-xs font-medium text-slate-800 focus:outline-none focus:border-[#4a90e2]"
                        >
                          <option value={0}>-- Seleccione Subgrupo --</option>
                          {catTiposAE.map(t => (
                            <option key={t.cveTipoAE} value={t.cveTipoAE}>
                              {t.descripcion}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* DISCAPACIDAD */}
                    <div className="grid grid-cols-1 md:grid-cols-4 items-center gap-2 pt-2 border-t border-slate-100">
                      <label className="text-slate-700 font-bold uppercase text-[10px] md:text-right">
                        Discapacidad
                      </label>
                      <div className="md:col-span-3 flex items-center gap-3">
                        <select
                          value={selectedDiscapacidadId}
                          onChange={(e) => setSelectedDiscapacidadId(Number(e.target.value))}
                          className="flex-1 p-2.5 border border-gob-border rounded bg-white text-xs font-medium text-slate-800 focus:outline-none focus:border-[#4a90e2]"
                        >
                          <option value={0}>-- Seleccione Discapacidad --</option>
                          {catDiscapacidades.map(d => (
                            <option key={d.cveDiscapacidad} value={d.cveDiscapacidad}>
                              {d.descripcion}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={handleAddDiscapacidad}
                          disabled={selectedDiscapacidadId === 0}
                          className="bg-[#235b4e] hover:bg-[#1a473d] text-white font-bold px-5 py-2.5 rounded text-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-sm min-w-[90px]"
                        >
                          Agregar
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Tabla de Discapacidades */}
                  <div className="border border-slate-300 rounded overflow-hidden shadow-sm bg-white">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-100 border-b border-slate-300 text-slate-700 font-bold uppercase text-[10px]">
                          <th className="p-2.5 border-r border-slate-300 w-12 text-center">#</th>
                          <th className="p-2.5 border-r border-slate-300">DISCAPACIDAD</th>
                          <th className="p-2.5 text-center w-24">ACCIÓN</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 bg-white">
                        {(!newVacancyForm.discapacidades || newVacancyForm.discapacidades.length === 0) ? (
                          <tr>
                            <td colSpan={3} className="p-5 text-center text-slate-400 italic bg-slate-50 text-xs">
                              No hay discapacidades agregadas a la tabla.
                            </td>
                          </tr>
                        ) : (
                          newVacancyForm.discapacidades.map((item: string, idx: number) => (
                            <tr key={idx} className="hover:bg-slate-50 transition-colors">
                              <td className="p-2.5 border-r border-slate-200 text-center font-mono text-slate-500 text-xs font-bold">
                                {idx + 1}
                              </td>
                              <td className="p-2.5 border-r border-slate-200 font-bold text-slate-800 text-xs uppercase">
                                {item}
                              </td>
                              <td className="p-2.5 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveDiscapacidad(item)}
                                  className="bg-red-50 hover:bg-red-100 text-red-700 font-bold px-2 py-1 rounded text-[11px] border border-red-200 transition-all cursor-pointer"
                                  title="Eliminar"
                                >
                                  🗑️
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Observaciones de Inclusión */}
                  <div className="flex flex-col gap-1">
                    <label className="text-slate-700 font-bold uppercase text-[10px]">
                      Observaciones de Inclusión / Adaptaciones del Puesto
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Indique las adaptaciones de accesibilidad, condiciones del espacio físico o especificaciones del puesto..."
                      className="border border-gob-border p-2.5 rounded text-slate-800 text-xs font-medium focus:outline-none focus:border-[#4a90e2]"
                      value={newVacancyForm.observacionDiscapacidad || ''}
                      onChange={e => setNewVacancyForm({ ...newVacancyForm, observacionDiscapacidad: e.target.value })}
                    />
                  </div>

                  {/* Botones de navegación */}
                  <div className="pt-4 border-t border-slate-200 flex justify-between items-center">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('empresa');
                        setTimeout(() => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' }), 50);
                      }}
                      className="text-slate-600 hover:text-slate-800 px-4 py-2 text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                      ← Volver a Empresa
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setScrolledTabs(prev => ({ ...prev, abriendo: true }));
                        setActiveTab('complementaria');
                        setTimeout(() => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' }), 50);
                      }}
                      className="bg-[#235b4e] hover:bg-[#1a473d] text-white px-5 py-2.5 rounded shadow text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
                    >
                      Continuar a Inf. Complementaria
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 4: INF. COMPLEMENTARIA */}
              {activeTab === 'complementaria' && (
                <div className="space-y-6 animate-fade-in font-sans">
                  
                  {/* Info Complementaria inputs */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-extrabold text-[#235b4e] uppercase tracking-wider border-b border-gob-border pb-1.5">
                      Información de Vinculación
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold">
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">¿Cómo se enteró del SNE?</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.comoEnteroSne}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, comoEnteroSne: e.target.value })}
                        >
                          <option value="Redes Sociales">Redes Sociales</option>
                          <option value="Feria de Empleo">Feria de Empleo</option>
                          <option value="Radio/TV">Radio/TV</option>
                          <option value="Periódico">Periódico</option>
                          <option value="Recomendación">Recomendación</option>
                          <option value="Otro">Otro</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Observaciones generales */}
                  <div className="flex flex-col gap-1 text-xs font-semibold">
                    <label className="text-slate-500 uppercase text-[9px] font-bold">Observaciones Internas / Notas</label>
                    <textarea
                      rows={3}
                      placeholder="Ingrese notas internas o especificaciones adicionales del proceso de selección..."
                      className="border border-gob-border p-2.5 rounded text-slate-800 font-medium focus:outline-none focus:border-[#4a90e2]"
                      value={newVacancyForm.observaciones}
                      onChange={e => setNewVacancyForm({ ...newVacancyForm, observaciones: e.target.value })}
                    />
                  </div>

                  {/* Botón de navegación hacia atrás */}
                  <div className="pt-4 border-t border-slate-200 flex justify-start items-center">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('abriendo');
                        setTimeout(() => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' }), 50);
                      }}
                      className="text-slate-600 hover:text-slate-800 px-4 py-2 text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                      ← Volver a Abriendo Espacios
                    </button>
                  </div>
                </div>
              )}

              </fieldset>

              {/* Floating Scroll Indicator if there is more content below */}
              {hasMoreBelow && (
                <div className="sticky bottom-2 left-0 right-0 z-30 flex justify-center pointer-events-none mb-1">
                  <button
                    type="button"
                    onClick={handleScrollToBottom}
                    className="pointer-events-auto bg-[#bc955c] hover:bg-[#9e7b47] text-white text-[11px] font-bold px-4 py-1.5 rounded-full shadow-lg border border-white/40 flex items-center gap-2 transition-all cursor-pointer animate-bounce hover:animate-none"
                    title="Desplazarse hacia abajo"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                    <span>Hay más campos por revisar hacia abajo — Clic para desplazarte</span>
                  </button>
                </div>
              )}
            </div>

        </InstitutionalModal>
      )}

    </>
  );
};