import React, { useState, useEffect } from 'react';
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
  Users
} from 'lucide-react';
import { api } from '../services/api';
import { useAppContext } from '../context/AppContext';
import { InclusiveJobTitleInput } from './InclusiveJobTitleInput';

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

interface VacanteFormModalProps {
  isReadOnly?: boolean;
}

export const VacanteFormModal: React.FC<VacanteFormModalProps> = ({ isReadOnly = false }) => {
  const {
    newVacancyForm,
    setNewVacancyForm,
    showNewVacancyModal,
    setShowNewVacancyModal,
    handleCreateVacante,
    companyProfile,
    editingVacancyId,
    userInfo,
    token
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
      const clasifId = newVacancyForm.idClasificacionOcupacion || 0;
      api.getDetalleClasificacionOcupacion(token, clasifId)
        .then(res => {
          setCatDetalleOcupaciones(res || []);
          if (!newVacancyForm.idClasificacionOcupacion && newVacancyForm.idOcupacion && res && res.length > 0) {
            const found = res.find((item: any) => item.id === newVacancyForm.idOcupacion);
            if (found && found.cveClasificacion) {
              setNewVacancyForm((prev: any) => ({ ...prev, idClasificacionOcupacion: found.cveClasificacion }));
            }
          }
        })
        .catch(console.error);
    } else {
      setCatDetalleOcupaciones([]);
    }
  }, [showNewVacancyModal, token, newVacancyForm.idClasificacionOcupacion, newVacancyForm.idOcupacion]);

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

  // Tab active states: 'generales' | 'prestaciones' | 'empresa' | 'complementaria'
  const [activeTab, setActiveTab] = useState<'generales' | 'prestaciones' | 'empresa' | 'complementaria'>('generales');
  const [colonias, setColonias] = useState<{ id: number; code: string; nombre: string }[]>([]);
  const [loadingCP, setLoadingCP] = useState(false);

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
    const selected = newVacancyForm.tipoDiscapacidadSeleccionada;
    if (selected && selected !== 'Ninguna') {
      if (!newVacancyForm.discapacidades.includes(selected)) {
        setNewVacancyForm({
          ...newVacancyForm,
          discapacidades: [...newVacancyForm.discapacidades, selected]
        });
      }
    }
  };

  const handleRemoveDiscapacidad = (discapacidad: string) => {
    setNewVacancyForm({
      ...newVacancyForm,
      discapacidades: newVacancyForm.discapacidades.filter((d: string) => d !== discapacidad)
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in text-slate-800 text-left font-sans">
          <div className="bg-white rounded-lg border border-gob-border max-w-4xl w-full flex flex-col shadow-2xl overflow-hidden h-[90vh]">
            
            {/* Modal Header */}
            <div className="bg-[#6f1827] text-white p-4 flex justify-between items-center border-b border-[#bc955c]/30">
              <div>
                <h3 className="text-base font-bold uppercase tracking-wider flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-[#bc955c]" />
                  {isReadOnly ? 'Consulta de Oferta de Empleo' : (editingVacancyId ? 'Edición de Vacante del Sistema Federal (SNE)' : 'Registro de Vacante al Sistema Federal (SNE)')}
                </h3>
                <p className="text-[10px] text-white/70 font-semibold uppercase mt-0.5">
                  Establezca los requisitos, prestaciones e información complementaria
                </p>
              </div>
              <button 
                onClick={() => setShowNewVacancyModal(false)}
                className="text-white/80 hover:text-white text-2xl font-bold cursor-pointer transition-colors"
              >
                &times;
              </button>
            </div>

            {/* Sub-navigation Tabs */}
            <div className="flex border-b border-gob-border bg-[#f5f5f7] p-2 gap-1.5 text-xs font-bold uppercase tracking-wider">
              <button
                onClick={() => setActiveTab('generales')}
                className={`px-4 py-2 rounded transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'generales' 
                    ? 'bg-[#bc955c] text-white' 
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                <FileText className="w-4 h-4" />
                Datos Generales
              </button>
              <button
                onClick={() => setActiveTab('prestaciones')}
                className={`px-4 py-2 rounded transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'prestaciones' 
                    ? 'bg-[#bc955c] text-white' 
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Clock className="w-4 h-4" />
                Requisitos y Actividades
              </button>
              <button
                onClick={() => setActiveTab('empresa')}
                className={`px-4 py-2 rounded transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'empresa' 
                    ? 'bg-[#bc955c] text-white' 
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Building className="w-4 h-4" />
                Empresa / Sucursal
              </button>
              <button
                onClick={() => setActiveTab('complementaria')}
                className={`px-4 py-2 rounded transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'complementaria' 
                    ? 'bg-[#bc955c] text-white' 
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Info className="w-4 h-4" />
                Inf. Complementaria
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
            <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
              <fieldset disabled={isReadOnly} className="contents">
              {activeTab === 'generales' && (
                <div className="space-y-6 animate-fade-in">
                  
                  {/* Datos Personales */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider border-b border-gob-border pb-1.5">
                      Datos Personales y del Puesto
                    </h4>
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
                          <option value="Normal">Normal</option>
                          <option value="Temporal">Temporal</option>
                          <option value="Capacitación">Capacitación mixta</option>
                          <option value="Prácticas">Prácticas profesionales</option>
                        </select>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Tipo de Contrato</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.tipoContrato}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, tipoContrato: e.target.value })}
                        >
                          <option value="Permanente">Permanente</option>
                          <option value="Por Tiempo Determinado">Por Tiempo Determinado</option>
                          <option value="Por Obra Determinada">Por Obra Determinada</option>
                          <option value="Honorarios">Honorarios</option>
                          <option value="Otro">Otro</option>
                        </select>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Causa de Origen</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.causaOrigen}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, causaOrigen: e.target.value })}
                        >
                          <option value="Nueva Creación">Nueva Creación</option>
                          <option value="Vacante por Renuncia">Vacante por Renuncia</option>
                          <option value="Incremento de Producción">Incremento de Producción</option>
                          <option value="Incapacidad">Incapacidad</option>
                          <option value="Jubilación">Jubilación</option>
                          <option value="Otra">Otra</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Descripción de Oferta y Actividades */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider border-b border-gob-border pb-1.5">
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

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold font-sans">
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
                          className="border border-gob-border p-2.5 rounded text-slate-800"
                          value={newVacancyForm.noPlazas}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, noPlazas: parseInt(e.target.value) || 1 })}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: PRESTACIONES Y ACTIVIDADES */}
              {activeTab === 'prestaciones' && (
                <div className="space-y-6 animate-fade-in">
                  
                  {/* Requisitos del Puesto */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider border-b border-gob-border pb-1.5">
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
                          <option value="1">Primaria</option>
                          <option value="2">Secundaria</option>
                          <option value="3">Preparatoria / Bachillerato</option>
                          <option value="4">Técnico Superior</option>
                          <option value="5">Licenciatura / Profesional</option>
                          <option value="6">Maestría / Doctorado</option>
                        </select>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Constancia / Documento</label>
                        <select
                          className="border border-gob-border p-2.5 rounded text-slate-800 bg-white"
                          value={newVacancyForm.constanciaDocumento || 'No cuenta con constancia'}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, constanciaDocumento: e.target.value })}
                        >
                          <option value="No cuenta con constancia">No cuenta con constancia</option>
                          <option value="Constancia">Constancia</option>
                          <option value="Certificado">Certificado</option>
                          <option value="Título">Título</option>
                          <option value="Cédula Profesional">Cédula Profesional</option>
                          <option value="Carta Pasante">Carta Pasante</option>
                          <option value="Boleta de Calificaciones">Boleta de Calificaciones</option>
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
                          <option value="Ninguna">Ninguna / Prácticas</option>
                          <option value="6 meses - 1 año">6 meses - 1 año</option>
                          <option value="1 - 2 años">1 - 2 años</option>
                          <option value="2 - 5 años">2 - 5 años</option>
                          <option value="Más de 5 años">Más de 5 años</option>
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
                          <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider">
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
                        <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider">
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
                            <option value="Inglés">Inglés</option>
                            <option value="Francés">Francés</option>
                            <option value="Alemán">Alemán</option>
                            <option value="Italiano">Italiano</option>
                            <option value="Portugués">Portugués</option>
                            <option value="Chino Mandarín">Chino Mandarín</option>
                            <option value="Japonés">Japonés</option>
                            <option value="Ruso">Ruso</option>
                            <option value="Lengua Indígena">Lengua Indígena (Tzotzil, Tzeltal, Ch'ol, etc.)</option>
                            <option value="Otro">Otro</option>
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
                            <option value="Básico">Básico</option>
                            <option value="Intermedio">Intermedio</option>
                            <option value="Avanzado">Avanzado</option>
                            <option value="Nativo / Fluido">Nativo / Fluido</option>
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
                            className="bg-[#611232] hover:bg-[#4d0e28] text-white text-xs font-bold px-4 py-2 rounded transition-colors uppercase cursor-pointer shadow-xs"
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
                                    <span className="bg-[#bc955c]/20 text-[#611232] text-[10px] font-bold px-2 py-0.5 rounded border border-[#bc955c]/40">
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
                        <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider">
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
                            {LISTA_COMPETENCIAS.filter(c => !(newVacancyForm.competencias || newVacancyForm.competenciasList || []).includes(c)).map((c) => (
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
                          <option value="Tipo A (Particular)">Tipo A (Particular)</option>
                          <option value="Tipo B (Servicio Público)">Tipo B (Servicio Público)</option>
                          <option value="Tipo C (Carga)">Tipo C (Carga)</option>
                          <option value="Tipo D (Motocicleta)">Tipo D (Motocicleta)</option>
                          <option value="Tipo Federal">Tipo Federal</option>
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
                        <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider">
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
                                className="text-[#611232] focus:ring-[#611232]"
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
                          className="rounded text-[#6f1827] focus:ring-[#6f1827]"
                        />
                        Disponibilidad para Viajar
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.disponibilidadRadicarFuera}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, disponibilidadRadicarFuera: e.target.checked })}
                          className="rounded text-[#6f1827] focus:ring-[#6f1827]"
                        />
                        Disponibilidad para Radicar Fuera
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.licenciaMotociclista}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, licenciaMotociclista: e.target.checked })}
                          className="rounded text-[#6f1827] focus:ring-[#6f1827]"
                        />
                        Licencia de Motociclista
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.pasaporte}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, pasaporte: e.target.checked })}
                          className="rounded text-[#6f1827] focus:ring-[#6f1827]"
                        />
                        Pasaporte
                      </label>
                    </div>
                  </div>
                  
                  {/* Prestaciones Ofrecidas */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider border-b border-gob-border pb-1.5">
                      Prestaciones Ofrecidas
                    </h4>
                    <div className="border border-gob-border p-3.5 rounded bg-slate-50/50 flex flex-wrap gap-x-6 gap-y-2 text-xs font-bold font-sans">
                      <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.prestacionesLey}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, prestacionesLey: e.target.checked })}
                          className="rounded text-[#6f1827] focus:ring-[#6f1827]"
                        />
                        Prestaciones de Ley
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.capacitacionEntrenamiento}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, capacitacionEntrenamiento: e.target.checked })}
                          className="rounded text-[#6f1827] focus:ring-[#6f1827]"
                        />
                        Capacitación/Entrenamiento
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.posibilidadesPlanta}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, posibilidadesPlanta: e.target.checked })}
                          className="rounded text-[#6f1827] focus:ring-[#6f1827]"
                        />
                        Posibilidades de Planta
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                        <input
                          type="checkbox"
                          checked={newVacancyForm.posibilidadesPromocion}
                          onChange={e => setNewVacancyForm({ ...newVacancyForm, posibilidadesPromocion: e.target.checked })}
                          className="rounded text-[#6f1827] focus:ring-[#6f1827]"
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

                  {/* Vigencia y Estatus */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-semibold">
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
              )}

              {/* TAB 3: EMPRESA */}
              {activeTab === 'empresa' && (
                <div className="space-y-6 animate-fade-in">
                  
                  {/* Empresa y Enlaces */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-center border-b border-gob-border pb-1.5">
                      <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider">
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
                    <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider border-b border-gob-border pb-1.5">
                      Ubicación de la Vacante (Centro de Trabajo)
                    </h4>

                    {/* Selector: ¿Mismo domicilio o cambia? */}
                    <div className="bg-slate-50/90 border border-gob-border p-3.5 rounded-lg space-y-3 font-sans">
                      <label className="text-slate-700 font-bold uppercase text-[9.5px] tracking-wide block">
                        ¿El centro de trabajo es el mismo domicilio registrado de la empresa?
                      </label>
                      <div className="flex flex-col sm:flex-row gap-3 text-xs font-semibold">
                        <label className={`flex items-center gap-2 cursor-pointer p-2.5 rounded-md border transition-all ${
                          esMismoDomicilio ? 'bg-white border-[#611232] shadow-xs text-[#611232]' : 'bg-white/60 border-gob-border text-slate-700 hover:border-slate-400'
                        }`}>
                          <input
                            type="radio"
                            name="esMismoDomicilioOferta"
                            checked={esMismoDomicilio}
                            onChange={() => handleSetMismoDomicilio(true)}
                            className="text-[#611232] focus:ring-[#611232]"
                          />
                          <span>Sí, es el mismo domicilio de la empresa</span>
                        </label>
                        <label className={`flex items-center gap-2 cursor-pointer p-2.5 rounded-md border transition-all ${
                          !esMismoDomicilio ? 'bg-white border-[#611232] shadow-xs text-[#611232]' : 'bg-white/60 border-gob-border text-slate-700 hover:border-slate-400'
                        }`}>
                          <input
                            type="radio"
                            name="esMismoDomicilioOferta"
                            checked={!esMismoDomicilio}
                            onChange={() => handleSetMismoDomicilio(false)}
                            className="text-[#611232] focus:ring-[#611232]"
                          />
                          <span>No, cambia domicilio (Nuevo centro de trabajo)</span>
                        </label>
                      </div>

                      {esMismoDomicilio ? (
                        <div className="bg-white p-3 rounded border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5 shadow-2xs mt-2">
                          <Building className="w-4 h-4 text-[#611232] shrink-0 mt-0.5" />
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
                </div>
              )}

              {/* TAB 4: INF. COMPLEMENTARIA */}
              {activeTab === 'complementaria' && (
                <div className="space-y-6 animate-fade-in font-sans">
                  
                  {/* Info Complementaria inputs */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-extrabold text-[#611232] uppercase tracking-wider border-b border-gob-border pb-1.5">
                      Información de Vinculación e Inclusión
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
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 uppercase text-[9px] font-bold">Tipo de Discapacidad Admitida (Inclusión)</label>
                        <div className="flex gap-2">
                          <select
                            className="border border-gob-border p-2.5 rounded text-slate-800 bg-white flex-1 font-medium"
                            value={newVacancyForm.tipoDiscapacidadSeleccionada}
                            onChange={e => setNewVacancyForm({ ...newVacancyForm, tipoDiscapacidadSeleccionada: e.target.value })}
                          >
                            <option value="Ninguna">Ninguna / No aplica</option>
                            <option value="Motriz">Motriz (Dificultad de movilidad)</option>
                            <option value="Visual">Visual (Ceguera o debilidad visual)</option>
                            <option value="Auditiva">Auditiva (Sordera o hipoacusia)</option>
                            <option value="Intelectual">Intelectual</option>
                            <option value="Mental">Mental / Psicosocial</option>
                          </select>
                          <button
                            type="button"
                            onClick={handleAddDiscapacidad}
                            className="bg-[#13322e] hover:bg-[#0f2825] text-white font-bold text-xs uppercase px-4 py-2.5 rounded cursor-pointer transition-colors"
                          >
                            Agregar
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Disability Table list */}
                  <div className="space-y-2">
                    <span className="text-slate-500 uppercase text-[9px] font-bold block">Lista de Discapacidades Aceptadas para el Puesto</span>
                    <div className="border border-gob-border rounded overflow-hidden bg-white max-w-lg">
                      <table className="w-full text-left border-collapse text-xs bg-white">
                        <thead>
                          <tr className="bg-[#f5f5f7] border-b border-gob-border text-slate-500 font-bold">
                            <th className="p-3">Discapacidad</th>
                            <th className="p-3 text-right">Acciones</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium">
                          {newVacancyForm.discapacidades && newVacancyForm.discapacidades.length > 0 ? (
                            newVacancyForm.discapacidades.map((dis: string, index: number) => (
                              <tr key={index} className="hover:bg-slate-50">
                                <td className="p-3 text-slate-800">{dis}</td>
                                <td className="p-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveDiscapacidad(dis)}
                                    className="text-red-600 hover:text-red-800 p-1 rounded hover:bg-red-50 cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={2} className="p-4 text-center text-slate-400 italic">
                                Ninguna discapacidad cargada. El puesto no tiene exclusiones ni adecuaciones marcadas.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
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
                </div>
              )}

              </fieldset>
            </div>

            {/* Modal Footer */}
            <div className="bg-[#f5f5f7] p-4 flex justify-between items-center border-t border-gob-border">
              {/* Sección BUE */}
              {!isReadOnly && (
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="publicarBUEVacante"
                    className="h-4 w-4 rounded border-gray-300 text-[#bc955c] focus:ring-[#bc955c] cursor-pointer"
                    checked={newVacancyForm.publicarBUE || false}
                    onChange={e => setNewVacancyForm({ ...newVacancyForm, publicarBUE: e.target.checked })}
                  />
                  <label htmlFor="publicarBUEVacante" className="text-xs font-bold text-slate-700 cursor-pointer flex flex-col">
                    Publicar Oferta en BUE
                    <span className="text-[9px] font-normal text-slate-500 font-mono">Envío automático a Bolsa Única</span>
                  </label>
                </div>
              )}
              {isReadOnly && <div></div>}
              
              <div className="flex gap-3">
                <button 
                  onClick={() => setShowNewVacancyModal(false)}
                  className="border border-gob-border hover:bg-slate-100 font-bold text-xs uppercase tracking-wider px-5 py-2.5 rounded transition-all cursor-pointer text-slate-600 bg-white"
                >
                  {isReadOnly ? 'Cerrar' : 'Cancelar'}
                </button>
                {!isReadOnly && (
                  <button 
                    onClick={handleCreateVacante}
                    className="bg-[#6f1827] hover:bg-[#53111d] text-white cursor-pointer shadow-sm font-bold text-xs uppercase tracking-wider px-5 py-2.5 rounded transition-all flex items-center gap-1.5"
                  >
                    <CheckCircle className="w-4 h-4 text-[#bc955c]" />
                    Guardar Vacante
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

    </>
  );
};