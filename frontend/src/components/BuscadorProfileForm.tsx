import React, { useState, useEffect, useRef } from 'react';
import { User, GraduationCap, Users, Briefcase, FileText, Download, Upload, Trash2, Sparkles, CheckCircle, AlertCircle, Save, ArrowDown, ArrowRight, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import { LICENCIAS_MANEJO_MEXICO } from '../utils/vacancyUtils';
import { InclusiveJobTitleInput } from './InclusiveJobTitleInput';
import { useAppContext } from '../context/AppContext';

interface RichTextEditorProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}

const RichTextEditor: React.FC<RichTextEditorProps> = ({ value, onChange, placeholder }) => {
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== (value || '')) {
      editorRef.current.innerHTML = value || '';
    }
  }, [value]);

  const execCmd = (command: string, arg?: string) => {
    document.execCommand(command, false, arg);
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  return (
    <div className="border border-slate-300 rounded-lg overflow-hidden bg-white shadow-xs focus-within:border-[#4a90e2]">
      {/* Toolbar */}
      <div className="bg-slate-100 border-b border-slate-200 p-2 flex flex-wrap items-center gap-1.5 text-xs select-none">
        <button
          type="button"
          onClick={() => execCmd('bold')}
          className="p-1 px-2.5 font-bold hover:bg-slate-200 rounded text-slate-800 transition-colors border border-slate-300 bg-white cursor-pointer"
          title="Negrita (Bold)"
        >
          <strong>B</strong>
        </button>
        <button
          type="button"
          onClick={() => execCmd('italic')}
          className="p-1 px-2.5 italic hover:bg-slate-200 rounded text-slate-800 transition-colors border border-slate-300 bg-white cursor-pointer"
          title="Cursiva (Italic)"
        >
          <em>I</em>
        </button>
        <button
          type="button"
          onClick={() => execCmd('underline')}
          className="p-1 px-2.5 underline hover:bg-slate-200 rounded text-slate-800 transition-colors border border-slate-300 bg-white cursor-pointer"
          title="Subrayado (Underline)"
        >
          <u>U</u>
        </button>

        <span className="w-[1px] h-5 bg-slate-300 mx-1"></span>

        <span className="text-[10px] text-slate-500 font-bold uppercase mr-0.5">Color:</span>
        <button
          type="button"
          onClick={() => execCmd('foreColor', '#235b4e')}
          className="w-5 h-5 rounded-full bg-[#235b4e] border border-white shadow-2xs hover:scale-110 transition-transform cursor-pointer"
          title="Guinda SIVILAB (#235b4e)"
        />
        <button
          type="button"
          onClick={() => execCmd('foreColor', '#bc955c')}
          className="w-5 h-5 rounded-full bg-[#bc955c] border border-white shadow-2xs hover:scale-110 transition-transform cursor-pointer"
          title="Dorado (#bc955c)"
        />
        <button
          type="button"
          onClick={() => execCmd('foreColor', '#059669')}
          className="w-5 h-5 rounded-full bg-[#059669] border border-white shadow-2xs hover:scale-110 transition-transform cursor-pointer"
          title="Esmeralda (#059669)"
        />
        <button
          type="button"
          onClick={() => execCmd('foreColor', '#1e40af')}
          className="w-5 h-5 rounded-full bg-[#1e40af] border border-white shadow-2xs hover:scale-110 transition-transform cursor-pointer"
          title="Azul (#1e40af)"
        />
        <button
          type="button"
          onClick={() => execCmd('foreColor', '#1e293b')}
          className="w-5 h-5 rounded-full bg-[#1e293b] border border-white shadow-2xs hover:scale-110 transition-transform cursor-pointer"
          title="Texto Oscuro (#1e293b)"
        />
        <input
          type="color"
          onChange={(e) => execCmd('foreColor', e.target.value)}
          className="w-5 h-5 rounded cursor-pointer border-none p-0 bg-transparent"
          title="Color personalizado"
        />

        <span className="w-[1px] h-5 bg-slate-300 mx-1"></span>

        <button
          type="button"
          onClick={() => execCmd('insertUnorderedList')}
          className="p-1 px-2.5 hover:bg-slate-200 rounded text-slate-800 transition-colors border border-slate-300 bg-white cursor-pointer"
          title="Lista con Viñetas"
        >
          • Viñetas
        </button>
        <button
          type="button"
          onClick={() => execCmd('insertOrderedList')}
          className="p-1 px-2.5 hover:bg-slate-200 rounded text-slate-800 transition-colors border border-slate-300 bg-white cursor-pointer"
          title="Lista Numerada"
        >
          1. Lista
        </button>

        <span className="w-[1px] h-5 bg-slate-300 mx-1"></span>

        <button
          type="button"
          onClick={() => execCmd('removeFormat')}
          className="p-1 px-2.5 text-[10px] font-bold hover:bg-slate-200 rounded text-slate-600 transition-colors border border-slate-300 bg-white cursor-pointer"
          title="Limpiar Formato"
        >
          Limpiar
        </button>
      </div>

      {/* Editable Area */}
      <div
        ref={editorRef}
        contentEditable
        onInput={() => {
          if (editorRef.current) {
            onChange(editorRef.current.innerHTML);
          }
        }}
        className="p-3 min-h-[130px] max-h-[260px] overflow-y-auto focus:outline-none leading-relaxed text-slate-800 text-xs font-normal"
        placeholder={placeholder}
      />
    </div>
  );
};

interface BuscadorProfileFormProps {
  formData: any;
  setFormData: (data: any) => void;
  token: string;
  isBuscadorView?: boolean;
}

export const BuscadorProfileForm: React.FC<BuscadorProfileFormProps> = ({ formData, setFormData, token, isBuscadorView }) => {
  const { catalogs } = useAppContext();
  const [activeTab, setActiveTab] = useState('datos');
  const [isSavingSol, setIsSavingSol] = useState(false);
  const [solMessage, setSolMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Scroll Detection & Enforcement State
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [hasMoreBelow, setHasMoreBelow] = useState<boolean>(false);
  const [scrolledTabs, setScrolledTabs] = useState<Record<string, boolean>>({});

  const checkScroll = () => {
    const el = scrollContainerRef.current;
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
  }, [activeTab, formData]);

  const handleScrollToBottom = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        top: scrollContainerRef.current.scrollHeight,
        behavior: 'smooth'
      });
      setScrolledTabs(prev => ({ ...prev, [activeTab]: true }));
    }
  };

  // Perfilamiento State: Consulta y Descarga de Documentos PDF
  const [psicometriaList, setPsicometriaList] = useState<any[]>([]);
  const [selectedTestType, setSelectedTestType] = useState<string>('TERMAN');
  const [dictamenText, setDictamenText] = useState<string>('');
  const [loadingPsico, setLoadingPsico] = useState<boolean>(false);

  const loadPsicometria = async () => {
    const sId = formData?.cveSolicitante || formData?.id;
    if (!token || !sId) return;
    try {
      setLoadingPsico(true);
      const res = await api.getPsicometria(token, sId);
      if (Array.isArray(res)) {
        setPsicometriaList(res);
        // Seleccionar por defecto la primera prueba que tenga documento PDF adjunto
        const currentHasDoc = res.some((p: any) => p.tipoPrueba?.toUpperCase() === selectedTestType.toUpperCase() && p.documentoUrl);
        if (!currentHasDoc) {
          const firstWithDoc = res.find((p: any) => !!p.documentoUrl);
          if (firstWithDoc?.tipoPrueba) {
            setSelectedTestType(firstWithDoc.tipoPrueba.toUpperCase());
          }
        }
      }
    } catch (err) {
      console.error('Error al cargar psicometria:', err);
    } finally {
      setLoadingPsico(false);
    }
  };

  useEffect(() => {
    loadPsicometria();
  }, [token, formData?.cveSolicitante, formData?.id]);

  useEffect(() => {
    const current = psicometriaList.find(p => p.tipoPrueba?.toUpperCase() === selectedTestType.toUpperCase());
    setDictamenText(current?.interpretacionProfesional || formData?.dictamenPerfilamiento || '');
  }, [selectedTestType, psicometriaList, formData?.dictamenPerfilamiento]);
  const [catClasificacionOcupaciones, setCatClasificacionOcupaciones] = useState<any[]>([]);
  const [catDetalleOcupaciones, setDetalleOcupaciones] = useState<any[]>([]);
  const [catEstados, setCatEstados] = useState<any[]>([]);
  const [catMunicipios, setCatMunicipios] = useState<any[]>([]);
  const [catColonias, setCatColonias] = useState<any[]>([]);
  const [catEscuelas, setCatEscuelas] = useState<any[]>([]);
  const [catCarreras, setCatCarreras] = useState<any[]>([]);
  const [loadingCP, setLoadingCP] = useState(false);

  // Primera Infancia (< 16 años) State
  const [catEscolaridadPrimeraInfancia, setCatEscolaridadPrimeraInfancia] = useState<any[]>([]);
  const [primeraInfanciaList, setPrimeraInfanciaList] = useState<any[]>([]);
  const [newChildForm, setNewChildForm] = useState({
    cveGenero: 1,
    cveEscolaridad: 1,
    fechaNacimiento: new Date().toISOString().split('T')[0]
  });
  const [loadingChild, setLoadingChild] = useState(false);

  // Abriendo Espacios State
  const [catGruposAE, setCatGruposAE] = useState<any[]>([]);
  const [catTiposAE, setCatTiposAE] = useState<any[]>([]);
  const [catDiscapacidades, setCatDiscapacidades] = useState<any[]>([]);
  const [seekerDiscapacidadesList, setSeekerDiscapacidadesList] = useState<any[]>([]);
  const [selectedDiscapacidadId, setSelectedDiscapacidadId] = useState<number>(0);
  const [loadingDiscapacidad, setLoadingDiscapacidad] = useState<boolean>(false);

  // Cursos, talleres, seminarios y diplomados State
  const [cursosList, setCursosList] = useState<any[]>([]);
  const [cursoForm, setCursoForm] = useState({
    nombreCurso: '',
    escuelaInstitucion: '',
    tieneDocumento: 'NO',
    nombreDocumento: ''
  });

  const handleAddCurso = () => {
    if (!cursoForm.nombreCurso.trim()) {
      alert('El Nombre del curso, seminario o diplomado es requerido.');
      return;
    }

    const newCurso = {
      id: Date.now(),
      nombreCurso: cursoForm.nombreCurso.trim(),
      escuelaInstitucion: cursoForm.escuelaInstitucion ? cursoForm.escuelaInstitucion.trim() : '',
      tieneDocumento: cursoForm.tieneDocumento,
      nombreDocumento: cursoForm.tieneDocumento === 'SÍ' ? 'Constancia / Certificado' : 'Sin documento'
    };

    setCursosList(prev => [...prev, newCurso]);
    setCursoForm({
      nombreCurso: '',
      escuelaInstitucion: '',
      tieneDocumento: 'NO',
      nombreDocumento: ''
    });
  };

  const handleDeleteCurso = (id: number) => {
    setCursosList(prev => prev.filter(c => c.id !== id));
  };

  // Idiomas State
  const [idiomasList, setIdiomasList] = useState<any[]>([]);
  const [idiomaForm, setIdiomaForm] = useState({
    idioma: '',
    nivel: '',
    certificacion: '',
    urlCertificacion: ''
  });

  const handleAddIdioma = () => {
    if (!idiomaForm.idioma || idiomaForm.idioma === '') {
      alert('Por favor selecciona el Idioma.');
      return;
    }
    if (!idiomaForm.nivel || idiomaForm.nivel === '') {
      alert('Por favor selecciona el Nivel.');
      return;
    }

    const newIdioma = {
      id: Date.now(),
      idioma: idiomaForm.idioma,
      nivel: idiomaForm.nivel,
      certificacion: idiomaForm.certificacion.trim(),
      urlCertificacion: idiomaForm.urlCertificacion.trim()
    };

    setIdiomasList(prev => [...prev, newIdioma]);
    setIdiomaForm({
      idioma: '',
      nivel: '',
      certificacion: '',
      urlCertificacion: ''
    });
  };

  const handleDeleteIdioma = (id: number) => {
    setIdiomasList(prev => prev.filter(i => i.id !== id));
  };

  // Fetch AE Catalogs on mount
  useEffect(() => {
    if (token) {
      if (catGruposAE.length === 0) api.getGruposAE(token).then(res => setCatGruposAE(res || [])).catch(console.error);
      if (catTiposAE.length === 0) api.getTiposAE(token).then(res => setCatTiposAE(res || [])).catch(console.error);
      if (catDiscapacidades.length === 0) api.getDiscapacidades(token).then(res => setCatDiscapacidades(res || [])).catch(console.error);
    }
  }, [token, catGruposAE.length, catTiposAE.length, catDiscapacidades.length]);

  // Fetch Seeker Discapacidades list
  useEffect(() => {
    const seekerId = formData?.cveSolicitante || formData?.id;
    if (token && seekerId) {
      api.getSeekerDiscapacidades(token, Number(seekerId))
        .then(res => setSeekerDiscapacidadesList(res || []))
        .catch(console.error);
    }
  }, [token, formData?.cveSolicitante, formData?.id]);

  // Handlers for Discapacidad
  const handleAddDiscapacidad = async () => {
    const seekerId = formData?.cveSolicitante || formData?.id;
    if (!token || !seekerId) {
      alert('Por favor guarde o seleccione primero los datos generales del buscador.');
      return;
    }
    if (!selectedDiscapacidadId || selectedDiscapacidadId === 0) {
      alert('Por favor seleccione una discapacidad.');
      return;
    }
    setLoadingDiscapacidad(true);
    try {
      await api.addSeekerDiscapacidad(token, Number(seekerId), selectedDiscapacidadId);
      const updated = await api.getSeekerDiscapacidades(token, Number(seekerId));
      setSeekerDiscapacidadesList(updated || []);
      setSelectedDiscapacidadId(0);
    } catch (err: any) {
      alert('Error al agregar discapacidad: ' + (err.message || 'Error desconocido'));
    } finally {
      setLoadingDiscapacidad(false);
    }
  };

  const handleDeleteDiscapacidad = async (cveDiscapacidadSol: number) => {
    const seekerId = formData?.cveSolicitante || formData?.id;
    if (!token || !seekerId) return;
    if (!window.confirm('¿Está seguro de eliminar esta discapacidad?')) return;
    try {
      await api.deleteSeekerDiscapacidad(token, Number(seekerId), cveDiscapacidadSol);
      const updated = await api.getSeekerDiscapacidades(token, Number(seekerId));
      setSeekerDiscapacidadesList(updated || []);
    } catch (err: any) {
      alert('Error al eliminar discapacidad: ' + (err.message || 'Error desconocido'));
    }
  };

  // Fetch Escolaridad Primera Infancia on mount
  useEffect(() => {
    if (token && catEscolaridadPrimeraInfancia.length === 0) {
      api.getEscolaridadPrimeraInfancia(token)
        .then(res => setCatEscolaridadPrimeraInfancia(res || []))
        .catch(console.error);
    }
  }, [token, catEscolaridadPrimeraInfancia.length]);

  // Fetch Primera Infancia list for seeker
  useEffect(() => {
    const seekerId = formData?.cveSolicitante || formData?.id;
    if (token && seekerId) {
      api.getPrimeraInfancia(token, Number(seekerId))
        .then(res => {
          setPrimeraInfanciaList(res || []);
          if (res && res.length > 0) {
            handleInputChange('menores', res.length);
            handleInputChange('dependientes', (formData.mayores || 0) + res.length);
          }
        })
        .catch(console.error);
    }
  }, [token, formData?.cveSolicitante, formData?.id]);

  // Handlers for Primera Infancia
  const handleAddChild = async () => {
    const seekerId = formData?.cveSolicitante || formData?.id;
    if (!token || !seekerId) {
      alert('Por favor guarde o seleccione primero los datos generales del buscador.');
      return;
    }
    setLoadingChild(true);
    try {
      await api.addPrimeraInfancia(token, Number(seekerId), newChildForm);
      const updatedList = await api.getPrimeraInfancia(token, Number(seekerId));
      setPrimeraInfanciaList(updatedList || []);
      const newMenores = updatedList ? updatedList.length : (formData.menores || 0) + 1;
      handleInputChange('menores', newMenores);
      handleInputChange('dependientes', (formData.mayores || 0) + newMenores);
      setNewChildForm({
        cveGenero: 1,
        cveEscolaridad: 1,
        fechaNacimiento: new Date().toISOString().split('T')[0]
      });
    } catch (err: any) {
      alert('Error al agregar dependiente menor: ' + (err.message || 'Error desconocido'));
    } finally {
      setLoadingChild(false);
    }
  };

  const handleDeleteChild = async (cvePrimeraInfancia: number) => {
    const seekerId = formData?.cveSolicitante || formData?.id;
    if (!token || !seekerId) return;
    if (!window.confirm('¿Está seguro de eliminar este registro de menor de 16 años?')) return;
    try {
      await api.deletePrimeraInfancia(token, Number(seekerId), cvePrimeraInfancia);
      const updatedList = await api.getPrimeraInfancia(token, Number(seekerId));
      setPrimeraInfanciaList(updatedList || []);
      const newMenores = updatedList ? updatedList.length : 0;
      handleInputChange('menores', newMenores);
      handleInputChange('dependientes', (formData.mayores || 0) + newMenores);
    } catch (err: any) {
      alert('Error al eliminar dependiente menor: ' + (err.message || 'Error desconocido'));
    }
  };

  // Fetch Escuelas on mount
  useEffect(() => {
    if (token && catEscuelas.length === 0) {
      api.getEscuelas(token)
        .then(res => setCatEscuelas(res || []))
        .catch(console.error);
    }
  }, [token, catEscuelas.length]);

  // Fetch Carreras when cveEscuela changes
  useEffect(() => {
    if (token) {
      const selectedSchoolId = Number(formData?.cveEscuela) || 0;
      api.getCarreras(token, selectedSchoolId)
        .then(res => setCatCarreras(res || []))
        .catch(console.error);
    }
  }, [token, formData?.cveEscuela]);

  // Fetch states on mount
  useEffect(() => {
    if (token && catEstados.length === 0) {
      api.getEstados(token)
        .then(res => setCatEstados(res || []))
        .catch(console.error);
    }
  }, [token, catEstados.length]);

  // Fetch municipalities when cveEstado changes
  useEffect(() => {
    if (token && formData?.cveEstado) {
      const selectedEstadoObj = catEstados.find(e =>
        String(e.code) === String(formData.cveEstado) ||
        String(e.id) === String(formData.cveEstado) ||
        e.code === formData.cveEstado
      );
      const estadoCodeParam = selectedEstadoObj ? selectedEstadoObj.code : String(formData.cveEstado);

      api.getMunicipios(token, estadoCodeParam)
        .then(res => setCatMunicipios(res || []))
        .catch(console.error);
    } else {
      setCatMunicipios([]);
    }
  }, [token, formData?.cveEstado, catEstados]);

  // CP watcher for auto-filling Estado, Municipio and Colonias list from c_CP, c_Estado, c_Municipio, and c_Colonia
  useEffect(() => {
    let isMounted = true;
    const cpStr = formData?.cp ? String(formData.cp).trim() : '';
    if (token && cpStr.length === 5) {
      setLoadingCP(true);
      api.lookupCP(token, cpStr)
        .then(res => {
          if (!isMounted) return;
          if (res) {
            const targetStateCode = res.estadoCode || (res.estadoId ? String(res.estadoId) : '');
            const targetMunCode = res.municipioCode || (res.municipioId ? String(res.municipioId) : '');
            const coloniasList: any[] = res.colonias || [];

            setFormData((prev: any) => {
              if (!prev) return prev;
              const rawCol = typeof prev.colonia === 'object' ? (prev.colonia?.nombre || '') : (prev.colonia || '');
              const candidates = [prev.localizacion, rawCol]
                .map(v => String(v || '').trim())
                .filter(Boolean);

              // Escenario 1: La colonia almacenada (Localizacion o colonia) coincide con alguna de c_Colonia para este CP
              let matchingColoniaObj: any = null;
              for (const cand of candidates) {
                const candLower = cand.toLowerCase();
                matchingColoniaObj = coloniasList.find(c =>
                  c.nombre && (
                    c.nombre.trim().toLowerCase() === candLower ||
                    (candLower.length > 2 && c.nombre.trim().toLowerCase().includes(candLower)) ||
                    (candLower.length > 2 && candLower.includes(c.nombre.trim().toLowerCase()))
                  )
                );
                if (matchingColoniaObj) break;
              }

              // Escenario 2: Mantener string plano si no concuerda con el catálogo (nunca objeto)
              const fallbackStr = candidates[0] || '';
              const resolvedColonia = matchingColoniaObj ? matchingColoniaObj.nombre : fallbackStr;

              return {
                ...prev,
                cveEstado: targetStateCode || prev.cveEstado,
                cveMunicipio: targetMunCode || prev.cveMunicipio,
                colonia: resolvedColonia
              };
            });
            if (isMounted) setCatColonias(coloniasList);

            // Fetch municipalities for targetStateCode immediately to populate Municipio select dropdown
            if (targetStateCode) {
              api.getMunicipios(token, targetStateCode)
                .then(mList => {
                  if (isMounted) setCatMunicipios(mList || []);
                })
                .catch(console.error);
            }
          }
        })
        .catch(err => {
          console.warn("CP no encontrado en catálogo:", err);
          if (isMounted) setCatColonias([]);
        })
        .finally(() => {
          if (isMounted) setLoadingCP(false);
        });
    }
    return () => {
      isMounted = false;
    };
  }, [formData?.cp, token]);

  useEffect(() => {
    if (activeTab === 'solicitudes' && catClasificacionOcupaciones.length === 0) {
      api.getCatClasificacionOcupacion(token)
        .then(res => setCatClasificacionOcupaciones(res))
        .catch(console.error);
    }
  }, [activeTab, token, catClasificacionOcupaciones.length]);

  useEffect(() => {
    if (activeTab === 'solicitudes' && formData?.solCveClasificacionOcupacion) {
      api.getDetalleClasificacionOcupacion(token, formData.solCveClasificacionOcupacion)
        .then(res => setDetalleOcupaciones(res))
        .catch(console.error);
    } else {
      setDetalleOcupaciones([]);
    }
  }, [activeTab, token, formData?.solCveClasificacionOcupacion]);

  const handleNuevaSolicitud = () => {
    setFormData({
      ...formData,
      solPuestoSol: '',
      solConocimiento: '',
      solSalario: '',
      solFechaDisponible: '',
      solViajar: 0,
      solRadicar: 0,
      solTipoEmp: 1,
      solTurno: 1,
      solExperiencia: 1,
      solCveClasificacionOcupacion: 0,
      solCveOcupacion: 0,
    });
    setSolMessage(null);
  };

  const handleGuardarSolicitud = async () => {
    if (!formData.id) {
      setSolMessage({ type: 'error', text: 'El buscador no tiene un ID válido. Guarde el perfil primero.' });
      return;
    }
    if (!formData.solPuestoSol) {
      setSolMessage({ type: 'error', text: 'El Puesto Solicitado es obligatorio.' });
      return;
    }

    setIsSavingSol(true);
    setSolMessage(null);
    try {
      const payload = {
        CveSolicitante: formData.id,
        PuestoSol: formData.solPuestoSol,
        ConocimientoyHabilidades: formData.solConocimiento,
        Salario: formData.solSalario || 0,
        FechaDisponible: formData.solFechaDisponible,
        Viajar: formData.solViajar === 1,
        Radicar: formData.solRadicar === 1,
        CveTipoEmp: formData.solTipoEmp,
        CveTurno: formData.solTurno,
        CveExperiencia: formData.solExperiencia,
        CveClasificacionOcupacion: formData.solCveClasificacionOcupacion,
        CveOcupacion: formData.solCveOcupacion
      };

      await api.createSolicitud(token, formData.id, payload);
      setSolMessage({ type: 'success', text: 'Solicitud guardada correctamente. La solicitud previa (si existía) ha sido cerrada.' });
    } catch (err: any) {
      setSolMessage({ type: 'error', text: err.message || 'Error al guardar la solicitud.' });
    } finally {
      setIsSavingSol(false);
    }
  };

  // We could fetch catalogs here, but for now we will just render standard fields
  // since the DB has hardcoded IDs (e.g. CveSexo = 1 (Hombre) / 2 (Mujer))

  const calculateAgeFromDate = (dateStr?: string): number | '' => {
    if (!dateStr) return '';
    const datePart = dateStr.split('T')[0];
    const parts = datePart.split('-');
    if (parts.length !== 3) return '';
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);
    if (!year || !month || !day) return '';
    const today = new Date();
    let age = today.getFullYear() - year;
    const monthDiff = today.getMonth() + 1 - month;
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < day)) {
      age--;
    }
    return age >= 0 && age <= 120 ? age : '';
  };

  const handleInputChange = (field: string, value: any) => {
    if (field === 'fechanac') {
      const computedAge = calculateAgeFromDate(value);
      setFormData((prev: any) => ({ ...prev, fechanac: value, edad: computedAge }));
      return;
    }
    setFormData((prev: any) => ({ ...prev, [field]: value }));
  };

  const handleCheckboxListChange = (field: string, value: string, checked: boolean) => {
    const list = formData[field] || [];
    if (checked) {
      handleInputChange(field, [...list, value]);
    } else {
      handleInputChange(field, list.filter((v: string) => v !== value));
    }
  };

  if (!formData) {
    return (
      <div className="flex flex-col items-center justify-center p-8 h-64 text-slate-500">
        <div className="w-10 h-10 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mb-3"></div>
        <p className="text-xs font-bold uppercase tracking-wider">Cargando perfil del candidato...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Tabs */}
      <div className="flex flex-wrap border-b border-slate-300 bg-slate-100 p-2 sm:p-2.5 gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider shrink-0 shadow-inner">
        <button
          onClick={() => {
            setActiveTab('datos');
            scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`px-4 py-2 rounded-md transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-xs ${
            activeTab === 'datos' 
              ? 'bg-[#235b4e] text-white border border-[#17463b] shadow-sm font-black' 
              : 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 border border-slate-300'
          }`}
        >
          <User className={`w-4 h-4 ${activeTab === 'datos' ? 'text-[#f5d085]' : 'text-slate-500'}`} /> Datos Personales {scrolledTabs['datos'] && <span className="text-[11px] text-emerald-300 ml-0.5 font-black">✓</span>}
        </button>
        <button
          onClick={() => {
            setActiveTab('estudios');
            scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`px-4 py-2 rounded-md transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-xs ${
            activeTab === 'estudios' 
              ? 'bg-[#235b4e] text-white border border-[#17463b] shadow-sm font-black' 
              : 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 border border-slate-300'
          }`}
        >
          <GraduationCap className={`w-4 h-4 ${activeTab === 'estudios' ? 'text-[#f5d085]' : 'text-slate-500'}`} /> Estudios {scrolledTabs['estudios'] && <span className="text-[11px] text-emerald-300 ml-0.5 font-black">✓</span>}
        </button>
        <button
          onClick={() => {
            setActiveTab('socio');
            scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`px-4 py-2 rounded-md transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-xs ${
            activeTab === 'socio' 
              ? 'bg-[#235b4e] text-white border border-[#17463b] shadow-sm font-black' 
              : 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 border border-slate-300'
          }`}
        >
          <Users className={`w-4 h-4 ${activeTab === 'socio' ? 'text-[#f5d085]' : 'text-slate-500'}`} /> E. Socioeconómico y Primera Infancia {scrolledTabs['socio'] && <span className="text-[11px] text-emerald-300 ml-0.5 font-black">✓</span>}
        </button>
        <button
          onClick={() => {
            setActiveTab('abriendo');
            scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`px-4 py-2 rounded-md transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-xs ${
            activeTab === 'abriendo' 
              ? 'bg-[#235b4e] text-white border border-[#17463b] shadow-sm font-black' 
              : 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 border border-slate-300'
          }`}
        >
          <Briefcase className={`w-4 h-4 ${activeTab === 'abriendo' ? 'text-[#f5d085]' : 'text-slate-500'}`} /> Abriendo Espacios {scrolledTabs['abriendo'] && <span className="text-[11px] text-emerald-300 ml-0.5 font-black">✓</span>}
        </button>
        {!isBuscadorView && (
          <button
            onClick={() => {
              setActiveTab('perfilamiento');
              scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`px-4 py-2 rounded-md transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-xs ${
              activeTab === 'perfilamiento' 
                ? 'bg-[#235b4e] text-white border border-[#17463b] shadow-sm font-black' 
                : 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 border border-slate-300'
            }`}
          >
            <FileText className={`w-4 h-4 ${activeTab === 'perfilamiento' ? 'text-[#f5d085]' : 'text-slate-500'}`} /> Perfilamiento {scrolledTabs['perfilamiento'] && <span className="text-[11px] text-emerald-300 ml-0.5 font-black">✓</span>}
          </button>
        )}
      </div>

      {/* Content */}
      <div 
        ref={scrollContainerRef}
        id="buscador-profile-scroll-container"
        onScroll={checkScroll}
        className="flex-1 p-4 overflow-y-auto max-h-[60vh] text-xs font-semibold form-scroll-container relative"
      >

        {/* DATOS PERSONALES */}
        {activeTab === 'datos' && (
          <div className="flex flex-col gap-4">
            {/* Banner Institucional BUET en Datos Personales */}
            {formData.origenBuet ? (
              <div className="bg-indigo-50/80 border border-indigo-200 rounded-xl p-4 flex items-center justify-between gap-4 shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-indigo-700 flex items-center justify-center text-white font-black text-xs shrink-0 shadow-sm">
                    BUET
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-indigo-950 uppercase tracking-wide flex items-center gap-2 flex-wrap">
                      Candidato Procedente de BUET
                      <span className="px-2 py-0.5 text-[9px] bg-indigo-700 text-white font-bold rounded-full">
                        Origen: BUET (Validado en SIVILAB)
                      </span>
                    </h4>
                    <p className="text-[11px] text-indigo-800/80 mt-0.5 font-normal">
                      Este buscador proviene de la Bolsa Única de Empleo (BUET) y ya fue incorporado al padrón de SIVILAB. No requiere sincronizarse nuevamente hacia BUET.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-emerald-50/70 border border-emerald-200/90 rounded-xl p-4 flex items-center justify-between gap-4 shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#235b4e] flex items-center justify-center text-[#f5d085] font-black text-xs shrink-0 shadow-sm">
                    BUET
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                      Publicar en BUET (Bolsa Única de Empleo)
                      {formData.publicarBUE && (
                        <span className="px-2 py-0.5 text-[9px] bg-emerald-700 text-white font-bold rounded-full">
                          Activo para Sincronización
                        </span>
                      )}
                    </h4>
                    <p className="text-[11px] text-slate-600 mt-0.5 font-normal">
                      Permite difundir el perfil del candidato en la Bolsa Única de Empleo y habilitar el intercambio digital de talento.
                    </p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    id="perfilPublicarBUET"
                    checked={Boolean(formData.publicarBUE)}
                    onChange={(e) => handleInputChange('publicarBUE', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#235b4e]"></div>
                </label>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1 md:col-span-1">
                <label className="text-slate-500 uppercase text-[10px]">Folio SILAP</label>
                <input
                  type="text"
                  value={formData.folioSiisne || ''}
                  onChange={(e) => handleInputChange('folioSiisne', e.target.value)}
                  className="p-2.5 border border-gob-border rounded bg-white focus:outline-none focus:border-[#4a90e2]"
                />
              </div>
            <div className="flex flex-col gap-1 md:col-span-1">
              <label className="text-slate-500 uppercase text-[10px]">CURP</label>
              <input
                type="text"
                value={formData.curp || ''}
                onChange={(e) => handleInputChange('curp', e.target.value)}
                className="p-2.5 border border-gob-border rounded bg-white focus:outline-none focus:border-[#4a90e2] uppercase"
              />
            </div>
            <div className="flex flex-col gap-1 md:col-span-1">
              <label className="text-slate-500 uppercase text-[10px]">NSS (Opcional)</label>
              <input
                type="text"
                value={formData.nss || ''}
                onChange={(e) => handleInputChange('nss', e.target.value)}
                className="p-2.5 border border-gob-border rounded bg-white focus:outline-none focus:border-[#4a90e2]"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[10px]">Nombre(s)</label>
              <input
                type="text"
                value={formData.nombre || ''}
                onChange={(e) => handleInputChange('nombre', e.target.value)}
                className="p-2.5 border border-gob-border rounded bg-white focus:outline-none focus:border-[#4a90e2]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[10px]">Primer Apellido</label>
              <input
                type="text"
                value={formData.paterno || ''}
                onChange={(e) => handleInputChange('paterno', e.target.value)}
                className="p-2.5 border border-gob-border rounded bg-white focus:outline-none focus:border-[#4a90e2]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[10px]">Segundo Apellido</label>
              <input
                type="text"
                value={formData.materno || ''}
                onChange={(e) => handleInputChange('materno', e.target.value)}
                className="p-2.5 border border-gob-border rounded bg-white focus:outline-none focus:border-[#4a90e2]"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[10px]">Fecha de Nacimiento</label>
              <input
                type="date"
                value={formData.fechanac ? formData.fechanac.split('T')[0] : ''}
                onChange={(e) => handleInputChange('fechanac', e.target.value)}
                className="p-2.5 border border-gob-border rounded bg-white focus:outline-none focus:border-[#4a90e2]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[10px]">Edad</label>
              <input
                type="number"
                value={formData.edad || ''}
                onChange={(e) => handleInputChange('edad', Number(e.target.value))}
                className="p-2.5 border border-gob-border rounded bg-slate-100"
                readOnly
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[10px]">Email</label>
              <input
                type="email"
                value={formData.email || ''}
                onChange={(e) => handleInputChange('email', e.target.value)}
                className="p-2.5 border border-gob-border rounded bg-white focus:outline-none focus:border-[#4a90e2]"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[10px]">Género</label>
              <select value={formData.cveSexo || 1} onChange={(e) => handleInputChange('cveSexo', Number(e.target.value))} className="p-2.5 border border-gob-border rounded bg-white focus:outline-none focus:border-[#4a90e2]">
                <option value={1}>Hombre</option>
                <option value={2}>Mujer</option>
                <option value={3}>Prefiero no decirlo</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[10px]">Nacionalidad</label>
              <select value={formData.cveNacionalidad || 1} onChange={(e) => handleInputChange('cveNacionalidad', Number(e.target.value))} className="p-2.5 border border-gob-border rounded bg-white focus:outline-none focus:border-[#4a90e2]">
                <option value={1}>Mexicana</option>
                <option value={2}>Extranjera</option>
              </select>
            </div>

            {formData.cveNacionalidad === 2 && (
              <>
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[10px]">País de Origen</label>
                  <select value={formData.cvePaisOrigen || 0} onChange={(e) => handleInputChange('cvePaisOrigen', Number(e.target.value))} className="p-2.5 border border-gob-border rounded bg-white focus:outline-none focus:border-[#4a90e2]">
                    <option value={0}>Seleccionar...</option>
                    <option value={1}>Estados Unidos</option>
                    <option value={2}>Canadá</option>
                    <option value={3}>Guatemala</option>
                    {/* Add more as needed */}
                  </select>
                </div>
                <div className="flex flex-col gap-1 md:col-span-2">
                  <label className="text-slate-500 uppercase text-[10px]">Situación Migratoria</label>
                  <select value={formData.cveSituacionMigratoria || 0} onChange={(e) => handleInputChange('cveSituacionMigratoria', Number(e.target.value))} className="p-2.5 border border-gob-border rounded bg-white focus:outline-none focus:border-[#4a90e2]">
                    <option value={0}>Seleccionar...</option>
                    <option value={1}>Residente Permanente</option>
                    <option value={2}>Residente Temporal</option>
                    <option value={3}>Permiso de Trabajo</option>
                  </select>
                </div>
              </>
            )}

            <div className="col-span-1 md:col-span-3 border-t border-slate-200 mt-2 pt-2">
              <h4 className="text-xs font-black text-[#1b463c] uppercase tracking-wider mb-3 pb-1 border-b border-[#235b4e]/20 flex items-center justify-between">
                <span>Datos de Domicilio</span>
                {loadingCP && <span className="text-[10px] text-amber-600 font-normal animate-pulse">Buscando Código Postal...</span>}
              </h4>
            </div>

            {/* Código Postal */}
            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[10px] font-bold">Código Postal</label>
              <input
                type="text"
                maxLength={5}
                placeholder="Ej. 29000"
                value={formData.cp || ''}
                onChange={(e) => handleInputChange('cp', e.target.value)}
                className="p-2.5 border border-gob-border rounded bg-white font-mono text-sm focus:outline-none focus:border-[#4a90e2]"
              />
            </div>

            {/* Estado Combo */}
            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[10px] font-bold">Estado</label>
              <select
                value={String(formData.cveEstado || '')}
                onChange={(e) => {
                  const val = e.target.value;
                  setFormData({ ...formData, cveEstado: val, cveMunicipio: '' });
                }}
                className="p-2.5 border border-gob-border rounded bg-white text-xs focus:outline-none focus:border-[#4a90e2]"
              >
                <option value="">-- Seleccione Estado --</option>
                {catEstados.map((e: any) => (
                  <option key={e.code || e.id} value={e.code || e.id}>
                    {e.nombre}
                  </option>
                ))}
              </select>
            </div>

            {/* Municipio Combo */}
            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[10px] font-bold">Municipio / Alcaldía</label>
              <select
                value={String(formData.cveMunicipio || '')}
                onChange={(e) => handleInputChange('cveMunicipio', e.target.value)}
                className="p-2.5 border border-gob-border rounded bg-white text-xs focus:outline-none focus:border-[#4a90e2]"
              >
                <option value="">-- Seleccione Municipio --</option>
                {catMunicipios.map((m: any) => (
                  <option key={m.code || m.id} value={m.code || m.id}>
                    {m.nombre}
                  </option>
                ))}
              </select>
            </div>

            {/* Colonia Combo / Selección */}
            <div className="flex flex-col gap-1 md:col-span-2">
              <label className="text-slate-500 uppercase text-[10px] font-bold">Colonia / Asentamiento</label>
              {catColonias.length > 0 ? (
                <select
                  value={typeof formData.colonia === 'string' ? formData.colonia : (formData.colonia?.nombre || formData.localizacion || '')}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormData({ ...formData, colonia: val, localizacion: val });
                  }}
                  className="p-2.5 border border-gob-border rounded bg-white text-xs focus:outline-none focus:border-[#4a90e2]"
                >
                  <option value="">-- Seleccione Colonia --</option>
                  {catColonias.map((c: any) => (
                    <option key={c.id || c.code} value={c.nombre}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  placeholder="Escriba o seleccione colonia"
                  value={formData.colonia || formData.localizacion || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormData({ ...formData, colonia: val, localizacion: val });
                  }}
                  className="p-2.5 border border-gob-border rounded bg-white text-xs focus:outline-none focus:border-[#4a90e2]"
                />
              )}
            </div>

            {/* Dirección (Calle y Número) */}
            <div className="flex flex-col gap-1 md:col-span-3">
              <label className="text-slate-500 uppercase text-[10px] font-bold">Dirección (Calle y Número)</label>
              <input
                type="text"
                placeholder="Calle, número exterior e interior"
                value={formData.direccion || ''}
                onChange={(e) => handleInputChange('direccion', e.target.value)}
                className="p-2.5 border border-gob-border rounded bg-white text-xs focus:outline-none focus:border-[#4a90e2]"
              />
            </div>

            {/* Localización / Entre calles */}
            <div className="flex flex-col gap-1 md:col-span-3">
              <label className="text-slate-500 uppercase text-[10px] font-bold">Localización / Entre Calles / Referencias</label>
              <input
                type="text"
                placeholder="Referencias para llegar al domicilio"
                value={formData.localizacion || ''}
                onChange={(e) => handleInputChange('localizacion', e.target.value)}
                className="p-2.5 border border-gob-border rounded bg-white text-xs focus:outline-none focus:border-[#4a90e2]"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[10px]">Teléfono Principal</label>
              <input
                type="text"
                value={formData.telefono || ''}
                onChange={(e) => handleInputChange('telefono', e.target.value)}
                className="p-2.5 border border-gob-border rounded bg-white focus:outline-none focus:border-[#4a90e2]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[10px]">Licencia de Manejo</label>
              <select value={formData.cveLicenciaManejo || 0} onChange={(e) => handleInputChange('cveLicenciaManejo', Number(e.target.value))} className="p-2.5 border border-gob-border rounded bg-white focus:outline-none focus:border-[#4a90e2]">
                <option value={0}>Ninguna</option>
                <optgroup label="Locales / Estatales">
                  {LICENCIAS_MANEJO_MEXICO.filter(l => l.grupo === 'Locales / Estatales').map(l => (
                    <option key={l.id} value={l.id}>{l.descripcion}</option>
                  ))}
                </optgroup>
                <optgroup label="Federales (SICT)">
                  {LICENCIAS_MANEJO_MEXICO.filter(l => l.grupo === 'Federales (SICT)').map(l => (
                    <option key={l.id} value={l.id}>{l.descripcion}</option>
                  ))}
                </optgroup>
              </select>
            </div>

            {/* Fin de Sección y Continuar */}
            <div className="col-span-1 md:col-span-3 mt-4 pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50 p-3 rounded-lg border">
              <div className="flex items-center gap-2 text-xs text-slate-700 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Has llegado al final de <strong>Datos Personales y Domicilio</strong>.</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('estudios');
                  scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-4 py-2 bg-[#235b4e] hover:bg-[#1a473d] text-white text-xs font-bold rounded-md transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs shrink-0"
              >
                <span>Continuar a Estudios</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

          </div>
            </div>
        )}

        {/* ESTUDIOS */}
        {activeTab === 'estudios' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[10px]">Nivel de Escolaridad</label>
              <select 
                value={formData.cveEscolaridad || 0} 
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (val < 5) {
                    setFormData({ ...formData, cveEscolaridad: val, cveEscuela: 0, cveCarreras: 0 });
                  } else {
                    handleInputChange('cveEscolaridad', val);
                  }
                }} 
                className="p-2.5 border border-gob-border rounded bg-white focus:outline-none focus:border-[#4a90e2]"
              >
                <option value={0}>-- Seleccionar --</option>
                {catalogs.escolaridad.map((e: any) => (
                  <option key={e.id} value={e.id}>{e.descripcion}</option>
                ))}
              </select>
            </div>

            {formData.cveEscolaridad >= 5 && (
              <>
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[10px]">Institución Educativa (Escuela)</label>
                  <select
                    value={Number(formData.cveEscuela) || 0}
                    onChange={(e) => {
                      const val = Number(e.target.value) || 0;
                      setFormData({ ...formData, cveEscuela: val, cveCarreras: 0 });
                    }}
                    className="p-2.5 border border-gob-border rounded bg-white text-xs focus:outline-none focus:border-[#4a90e2]"
                  >
                    <option value={0}>-- Seleccionar Escuela / Universidad --</option>
                    {catEscuelas.map((e: any) => (
                      <option key={e.id} value={e.id}>
                        {e.abreviatura ? `${e.abreviatura} - ${e.nombre}` : e.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[10px]">Carrera</label>
                  <select
                    value={Number(formData.cveCarreras) || 0}
                    onChange={(e) => handleInputChange('cveCarreras', Number(e.target.value) || 0)}
                    className="p-2.5 border border-gob-border rounded bg-white text-xs focus:outline-none focus:border-[#4a90e2]"
                  >
                    <option value={0}>-- Seleccionar Carrera --</option>
                    {catCarreras.map((c: any) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[10px]">Constancia / Documento</label>
                  <select value={formData.constancia || 0} onChange={(e) => handleInputChange('constancia', Number(e.target.value))} className="p-2.5 border border-gob-border rounded bg-white focus:outline-none focus:border-[#4a90e2]">
                    <option value={0}>No cuenta con constancia</option>
                    <option value={1}>Sí cuenta con constancia</option>
                  </select>
                </div>
              </>
            )}

            {/* Semblanza del Candidato (Rich Text Box) */}
            <div className="flex flex-col gap-1.5 md:col-span-2 mt-1">
              <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                <label className="text-slate-700 font-extrabold uppercase text-xs tracking-wider flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#235b4e]"></span>
                  Semblanza del Candidato (Resumen Curricular)
                </label>
                <span className="text-[10px] text-[#bc955c] font-bold">Formato enriquecido (Negritas, colores, viñetas)</span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">
                Redacte o edite la semblanza profesional del candidato resaltando su trayectoria, principales fortalezas y reconocimientos.
              </p>
              <RichTextEditor
                value={formData.otrosestudios || ''}
                onChange={(val) => handleInputChange('otrosestudios', val)}
                placeholder="Escriba o pegue la semblanza del candidato aquí..."
              />
            </div>

            {/* SECTION: Cursos, talleres, seminarios y diplomados */}
            <div className="col-span-1 md:col-span-2 border-t border-slate-200 mt-3 pt-4 space-y-4">
              <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                <div>
                  <h4 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider">
                    Cursos, talleres, seminarios y diplomados
                  </h4>
                  <p className="text-[11px] text-rose-600 font-semibold mt-0.5">
                    (*) Datos requeridos
                  </p>
                </div>
              </div>

              {/* Input Form Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs items-center">
                {/* Nombre del curso */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-700 font-bold uppercase text-[10px]">
                    Nombre del curso, seminario o diplomado <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={cursoForm.nombreCurso}
                    onChange={(e) => setCursoForm({ ...cursoForm, nombreCurso: e.target.value })}
                    placeholder="Curso, taller, seminario o diplomado"
                    className="p-2.5 border border-slate-300 rounded bg-white font-semibold focus:outline-none focus:border-[#4a90e2]"
                  />
                </div>

                {/* ¿Tienes documento probatorio? */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-700 font-bold uppercase text-[10px]">
                    ¿Tienes documento probatorio?
                  </label>
                  <div className="flex items-center gap-5 py-2">
                    <label className="flex items-center gap-1.5 cursor-pointer font-bold text-xs text-slate-700">
                      <input
                        type="radio"
                        name="tieneDocumento"
                        value="SÍ"
                        checked={cursoForm.tieneDocumento === 'SÍ'}
                        onChange={(e) => setCursoForm({ ...cursoForm, tieneDocumento: e.target.value })}
                        className="w-4 h-4 text-[#235b4e] accent-[#235b4e]"
                      />
                      SÍ
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer font-bold text-xs text-slate-700">
                      <input
                        type="radio"
                        name="tieneDocumento"
                        value="NO"
                        checked={cursoForm.tieneDocumento === 'NO'}
                        onChange={(e) => setCursoForm({ ...cursoForm, tieneDocumento: e.target.value })}
                        className="w-4 h-4 text-[#235b4e] accent-[#235b4e]"
                      />
                      NO
                    </label>
                  </div>
                </div>

                <div className="md:col-span-2 flex justify-end">
                  <button
                    type="button"
                    onClick={handleAddCurso}
                    className="bg-[#235b4e] hover:bg-[#4d0e28] text-white text-xs font-bold px-4 py-2 rounded transition-colors uppercase cursor-pointer shadow-xs"
                  >
                    + Agregar Curso / Diplomado
                  </button>
                </div>
              </div>

              {/* Registered Cursos List */}
              {cursosList.length > 0 && (
                <div className="space-y-2">
                  <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Cursos y Diplomados Registrados ({cursosList.length})
                  </h5>
                  <div className="grid grid-cols-1 gap-2">
                    {cursosList.map((curso) => (
                      <div
                        key={curso.id}
                        className="p-3 bg-white border border-slate-200 rounded-lg flex items-center justify-between gap-3 shadow-2xs hover:bg-slate-50 transition-colors"
                      >
                        <div className="space-y-0.5">
                          <h6 className="font-bold text-xs text-slate-800">
                            {curso.nombreCurso}
                          </h6>
                          <p className="text-[10px] text-slate-500">
                            Doc. Probatorio: <span className="font-semibold text-slate-700">{curso.tieneDocumento}</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteCurso(curso.id)}
                          className="text-rose-600 hover:text-rose-800 text-xs font-bold p-1 px-2 rounded hover:bg-rose-50"
                        >
                          Eliminar
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* SECTION: Idiomas */}
            <div className="col-span-1 md:col-span-2 border-t border-slate-200 mt-3 pt-4 space-y-4">
              <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                <div>
                  <h4 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider">
                    Idiomas
                  </h4>
                  <p className="text-[11px] text-rose-600 font-semibold mt-0.5">
                    (*) Datos requeridos
                  </p>
                </div>
              </div>

              {/* Input Form Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
                {/* Idioma */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-700 font-bold uppercase text-[10px]">
                    Idioma <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={idiomaForm.idioma}
                    onChange={(e) => setIdiomaForm({ ...idiomaForm, idioma: e.target.value })}
                    className="p-2.5 border border-slate-300 rounded bg-white font-semibold focus:outline-none focus:border-[#4a90e2]"
                  >
                    <option value="">Selecciona...</option>
                    {catalogs.idiomas.map((idioma: any) => (
                      <option key={idioma.id} value={idioma.descripcion}>{idioma.descripcion}</option>
                    ))}
                  </select>
                </div>

                {/* Nivel */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-700 font-bold uppercase text-[10px]">
                    Nivel <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={idiomaForm.nivel}
                    onChange={(e) => setIdiomaForm({ ...idiomaForm, nivel: e.target.value })}
                    className="p-2.5 border border-slate-300 rounded bg-white font-semibold focus:outline-none focus:border-[#4a90e2]"
                  >
                    <option value="">Selecciona nivel...</option>
                    {catalogs.idiomaNiveles.map((n: any) => (
                      <option key={n.id} value={n.descripcion}>{n.descripcion}</option>
                    ))}
                  </select>
                </div>

                {/* Certificación */}
                <div className="flex flex-col gap-1">
                  <label className="text-slate-700 font-bold uppercase text-[10px]">
                    Certificación
                  </label>
                  <input
                    type="text"
                    value={idiomaForm.certificacion}
                    onChange={(e) => setIdiomaForm({ ...idiomaForm, certificacion: e.target.value })}
                    placeholder="Ej. TOEFL, Cambridge, DELF"
                    className="p-2.5 border border-slate-300 rounded bg-white font-medium focus:outline-none focus:border-[#4a90e2]"
                  />
                </div>

                {/* Dirección electrónica de certificación */}
                <div className="flex flex-col gap-1 md:col-span-3">
                  <label className="text-slate-700 font-bold uppercase text-[10px]">
                    Dirección electrónica de certificación
                  </label>
                  <input
                    type="text"
                    value={idiomaForm.urlCertificacion}
                    onChange={(e) => setIdiomaForm({ ...idiomaForm, urlCertificacion: e.target.value })}
                    placeholder="https://..."
                    className="p-2.5 border border-slate-300 rounded bg-white font-medium focus:outline-none focus:border-[#4a90e2]"
                  />
                </div>

                <div className="md:col-span-3 flex justify-end">
                  <button
                    type="button"
                    onClick={handleAddIdioma}
                    className="bg-[#235b4e] hover:bg-[#4d0e28] text-white text-xs font-bold px-4 py-2 rounded transition-colors uppercase cursor-pointer shadow-xs"
                  >
                    + Agregar Idioma
                  </button>
                </div>
              </div>

              {/* Registered Idiomas List */}
              {idiomasList.length > 0 && (
                <div className="space-y-2">
                  <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Idiomas Registrados ({idiomasList.length})
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {idiomasList.map((item) => (
                      <div
                        key={item.id}
                        className="p-3 bg-white border border-slate-200 rounded-lg flex items-center justify-between gap-3 shadow-2xs hover:bg-slate-50 transition-colors"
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
                              className="text-[10px] text-blue-600 underline font-semibold truncate block max-w-[240px]"
                            >
                              {item.urlCertificacion}
                            </a>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteIdioma(item.id)}
                          className="text-rose-600 hover:text-rose-800 text-xs font-bold p-1 px-2 rounded hover:bg-rose-50"
                        >
                          Eliminar
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="col-span-1 md:col-span-2 border-t border-slate-200 mt-2 pt-4">
              <h4 className="text-slate-700 font-bold uppercase text-xs mb-3">Intereses y Recursos</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                    <input type="checkbox" checked={formData.capacitacion === 1} onChange={(e) => handleInputChange('capacitacion', e.target.checked ? 1 : 0)} className="w-4 h-4 text-[#235b4e]" />
                    ¿Requiere Capacitación?
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                    <input type="checkbox" checked={formData.oficio === 1} onChange={(e) => handleInputChange('oficio', e.target.checked ? 1 : 0)} className="w-4 h-4 text-[#235b4e]" />
                    ¿Desea aprender un oficio?
                  </label>
                </div>
                <div className="flex flex-col gap-2">
                  <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                    <input type="checkbox" checked={formData.recursos === 1} onChange={(e) => handleInputChange('recursos', e.target.checked ? 1 : 0)} className="w-4 h-4 text-[#235b4e]" />
                    ¿Cuenta con recursos propios?
                  </label>
                </div>
              </div>
            </div>

            {/* Fin de Sección y Continuar */}
            <div className="col-span-1 md:col-span-2 mt-4 pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50 p-3 rounded-lg border">
              <div className="flex items-center gap-2 text-xs text-slate-700 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Has llegado al final de <strong>Estudios y Capacitaciones</strong>.</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('socio');
                  scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-4 py-2 bg-[#235b4e] hover:bg-[#1a473d] text-white text-xs font-bold rounded-md transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs shrink-0"
              >
                <span>Continuar a E. Socioeconómico</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

          </div>
        )}

        {/* SOCIOECONÓMICO Y PRIMERA INFANCIA */}
        {activeTab === 'socio' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1 md:col-span-2 mb-2">
                <div className="bg-blue-50 border border-blue-200 text-blue-800 p-3 rounded-lg text-xs leading-relaxed">
                  <strong>Información Socioeconómica:</strong> Esta información es estrictamente confidencial y se utiliza únicamente con fines estadísticos y para programas de apoyo social.
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-slate-500 uppercase text-[10px]">Número total de dependientes económicos</label>
                <input
                  type="number"
                  value={formData.dependientes || 0}
                  onChange={(e) => handleInputChange('dependientes', Number(e.target.value))}
                  className="p-2.5 border border-gob-border rounded bg-white font-mono text-base focus:outline-none focus:border-[#4a90e2]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-slate-500 uppercase text-[10px]">Ingreso Mensual Estimado Familiar (MXN)</label>
                <input
                  type="number"
                  value={formData.ingresomensual || 0}
                  onChange={(e) => handleInputChange('ingresomensual', Number(e.target.value))}
                  className="p-2.5 border border-gob-border rounded bg-white font-mono text-base text-green-700 focus:outline-none focus:border-[#4a90e2]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-slate-500 uppercase text-[10px]">Dependientes Mayores a 16 años</label>
                <input
                  type="number"
                  value={formData.mayores || 0}
                  onChange={(e) => handleInputChange('mayores', Number(e.target.value))}
                  className="p-2.5 border border-gob-border rounded bg-white focus:outline-none focus:border-[#4a90e2]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-slate-500 uppercase text-[10px]">Dependientes Menores de 16 años</label>
                <input
                  type="number"
                  value={formData.menores || 0}
                  onChange={(e) => handleInputChange('menores', Number(e.target.value))}
                  className="p-2.5 border border-gob-border rounded bg-white focus:outline-none focus:border-[#4a90e2]"
                />
              </div>
            </div>

            {/* REGISTRO DE PRIMERA INFANCIA (< 16 AÑOS) */}
            <div className="border border-gob-border rounded bg-[#f5f5f7] p-5 space-y-4 text-left">
              <div className="border-b border-gob-border pb-2 flex justify-between items-center">
                <h4 className="text-xs font-bold text-[#235b4e] uppercase tracking-wider">
                  👶 Registro de Primera Infancia / Dependientes Menores de 16 Años
                </h4>
                <span className="text-[11px] font-bold text-slate-500 bg-white px-2.5 py-0.5 rounded border border-gob-border">
                  {primeraInfanciaList.length} Registrados
                </span>
              </div>

              {/* Fila de Formulario de Captura */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end bg-white p-4 rounded border border-gob-border">
                <div className="sm:col-span-3 flex flex-col gap-1">
                  <label className="text-slate-600 font-bold text-[11px]">Género *</label>
                  <select
                    value={newChildForm.cveGenero}
                    onChange={e => setNewChildForm({ ...newChildForm, cveGenero: Number(e.target.value) })}
                    className="p-2 border border-gob-border rounded text-xs font-semibold bg-white focus:outline-none focus:border-[#4a90e2]"
                  >
                    <option value={1}>Masculino</option>
                    <option value={2}>Femenino</option>
                    <option value={3}>Otro</option>
                  </select>
                </div>

                <div className="sm:col-span-4 flex flex-col gap-1">
                  <label className="text-slate-600 font-bold text-[11px]">Escolaridad *</label>
                  <select
                    value={newChildForm.cveEscolaridad}
                    onChange={e => setNewChildForm({ ...newChildForm, cveEscolaridad: Number(e.target.value) })}
                    className="p-2 border border-gob-border rounded text-xs font-semibold bg-white focus:outline-none focus:border-[#4a90e2]"
                  >
                    {catEscolaridadPrimeraInfancia.map(item => (
                      <option key={item.id} value={item.id}>
                        {item.descripcion}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3 flex flex-col gap-1">
                  <label className="text-slate-600 font-bold text-[11px]">Nacimiento *</label>
                  <input
                    type="date"
                    required
                    value={newChildForm.fechaNacimiento}
                    onChange={e => setNewChildForm({ ...newChildForm, fechaNacimiento: e.target.value })}
                    className="p-2 border border-gob-border rounded text-xs font-semibold bg-white focus:outline-none focus:border-[#4a90e2]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <button
                    type="button"
                    disabled={loadingChild}
                    onClick={handleAddChild}
                    className="w-full bg-[#235b4e] hover:bg-[#4a0d26] text-white font-bold text-xs uppercase py-2 px-3 rounded shadow-sm transition-all cursor-pointer"
                  >
                    {loadingChild ? '...' : '+ Agregar'}
                  </button>
                </div>
              </div>

              {/* Tabla de Menores Registrados */}
              <div className="border border-gob-border rounded overflow-hidden bg-white shadow-sm">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="bg-[#e9ecef] text-[#235b4e] uppercase font-bold border-b border-gob-border">
                    <tr>
                      <th className="p-3">Escolaridad</th>
                      <th className="p-3 w-32">Género</th>
                      <th className="p-3 w-40">Edad / Nacimiento</th>
                      <th className="p-3 text-right w-24">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gob-border">
                    {primeraInfanciaList.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="p-6 text-center text-slate-400 font-semibold">
                          No hay dependientes menores de 16 años registrados en este estudio socioeconómico.
                        </td>
                      </tr>
                    ) : (
                      primeraInfanciaList.map(item => (
                        <tr key={item.cvePrimeraInfancia} className="hover:bg-slate-50 transition-colors">
                          <td className="p-3 font-semibold text-slate-800">{item.escolaridad}</td>
                          <td className="p-3 font-medium text-slate-700">{item.genero}</td>
                          <td className="p-3 text-slate-600 font-mono">
                            {item.edad} años <span className="text-[10px] text-slate-400">({item.fechaNacimiento})</span>
                          </td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteChild(item.cvePrimeraInfancia)}
                              className="bg-red-50 hover:bg-red-100 text-red-700 font-bold px-2.5 py-1 rounded text-[11px] border border-red-200 transition-all cursor-pointer"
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
            </div>

            {/* Fin de Sección y Continuar */}
            <div className="mt-4 pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50 p-3 rounded-lg border">
              <div className="flex items-center gap-2 text-xs text-slate-700 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Has llegado al final de <strong>E. Socioeconómico y Primera Infancia</strong>.</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('abriendo');
                  scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-4 py-2 bg-[#235b4e] hover:bg-[#1a473d] text-white text-xs font-bold rounded-md transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs shrink-0"
              >
                <span>Continuar a Abriendo Espacios</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

          </div>
        )}

        {/* ABRIENDO ESPACIOS */}
        {activeTab === 'abriendo' && (
          <div className="flex flex-col gap-5 p-2">
            {/* Grupo & Subgrupo */}
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-2">
                <label className="text-slate-700 font-bold uppercase text-[10px] md:text-right">Grupo</label>
                <div className="md:col-span-2">
                  <select
                    value={Number(formData.cveGrupoAE) || 0}
                    onChange={(e) => handleInputChange('cveGrupoAE', Number(e.target.value))}
                    className="w-full p-2.5 border border-gob-border rounded bg-white focus:outline-none focus:border-[#4a90e2]"
                  >
                    <option value={0}>-- Seleccione Grupo --</option>
                    {catGruposAE.map(g => (
                      <option key={g.cveGrupoAE} value={g.cveGrupoAE}>{g.descripcion}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-2">
                <label className="text-slate-700 font-bold uppercase text-[10px] md:text-right">Subgrupo</label>
                <div className="md:col-span-2">
                  <select
                    value={Number(formData.cveTipoAE) || 0}
                    onChange={(e) => handleInputChange('cveTipoAE', Number(e.target.value))}
                    className="w-full p-2.5 border border-gob-border rounded bg-white focus:outline-none focus:border-[#4a90e2]"
                  >
                    <option value={0}>-- Seleccione Subgrupo --</option>
                    {catTiposAE.map(t => (
                      <option key={t.cveTipoAE} value={t.cveTipoAE}>{t.descripcion}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Discapacidad & Agregar Button */}
              <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-2 mt-2">
                <label className="text-slate-700 font-bold uppercase text-[10px] md:text-right">Discapacidad</label>
                <div className="md:col-span-2 flex items-center gap-3">
                  <select
                    value={selectedDiscapacidadId}
                    onChange={(e) => setSelectedDiscapacidadId(Number(e.target.value))}
                    className="flex-1 p-2.5 border border-gob-border rounded bg-white focus:outline-none focus:border-[#4a90e2]"
                  >
                    <option value={0}>-- Seleccione Discapacidad --</option>
                    {catDiscapacidades.map(d => (
                      <option key={d.cveDiscapacidad} value={d.cveDiscapacidad}>{d.descripcion}</option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={handleAddDiscapacidad}
                    disabled={loadingDiscapacidad || selectedDiscapacidadId === 0}
                    className="bg-[#235b4e] hover:bg-[#4d0e28] text-white font-bold px-5 py-2.5 rounded text-xs transition-colors disabled:opacity-50 cursor-pointer shadow-sm min-w-[90px]"
                  >
                    {loadingDiscapacidad ? 'Guardando...' : 'Agregar'}
                  </button>
                </div>
              </div>
            </div>

            {/* Discapacidades Grid / Table */}
            <div className="border border-slate-300 rounded overflow-hidden shadow-sm mt-1">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-slate-700 font-bold uppercase text-[10px]">
                    <th className="p-2.5 border-r border-slate-300 w-12 text-center">#</th>
                    <th className="p-2.5 border-r border-slate-300">Discapacidad</th>
                    <th className="p-2.5 text-center w-20">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {seekerDiscapacidadesList.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="p-4 text-center text-slate-400 italic bg-slate-50">
                        No hay discapacidades agregadas a la tabla.
                      </td>
                    </tr>
                  ) : (
                    seekerDiscapacidadesList.map((item, idx) => (
                      <tr key={item.cveDiscapacidadSol} className="hover:bg-slate-50 transition-colors">
                        <td className="p-2.5 border-r border-slate-200 text-center font-mono text-slate-500">{idx + 1}</td>
                        <td className="p-2.5 border-r border-slate-200 font-bold text-slate-800">{item.discapacidad}</td>
                        <td className="p-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleDeleteDiscapacidad(item.cveDiscapacidadSol)}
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

            {/* Observaciones */}
            <div className="flex flex-col gap-1 mt-2">
              <label className="text-slate-700 font-bold uppercase text-[10px]">Observaciones</label>
              <textarea
                value={formData.observacionDiscapacidad || ''}
                onChange={(e) => handleInputChange('observacionDiscapacidad', e.target.value)}
                className="w-full p-2.5 border border-gob-border rounded bg-white min-h-[100px] focus:outline-none focus:border-[#4a90e2] font-medium"
                placeholder="Escriba las observaciones sobre la condición o discapacidad..."
              />
            </div>

            {/* Fin de Sección y Continuar */}
            <div className="mt-4 pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50 p-3 rounded-lg border">
              <div className="flex items-center gap-2 text-xs text-slate-700 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Has llegado al final de <strong>Abriendo Espacios</strong>.</span>
              </div>
              {!isBuscadorView && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('perfilamiento');
                    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-4 py-2 bg-[#235b4e] hover:bg-[#1a473d] text-white text-xs font-bold rounded-md transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs shrink-0"
                >
                  <span>Continuar a Perfilamiento</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

          </div>
        )}

        {/* PERFILAMIENTO: CONSULTA Y DESCARGA DE DOCUMENTOS PDF */}
        {!isBuscadorView && activeTab === 'perfilamiento' && (
          <div className="flex flex-col gap-5 animate-fade-in">
            {/* Cabecera Informativa */}
            <div className="bg-gradient-to-r from-slate-50 to-[#bc955c]/10 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="bg-[#235b4e] text-white p-2.5 rounded-lg shadow-sm">
                  <FileText className="w-5 h-5 text-amber-200" />
                </div>
                <div>
                  <h4 className="text-slate-800 font-extrabold text-sm uppercase tracking-wide">
                    Documentos de Evaluación y Resultados Psicométricos
                  </h4>
                  <p className="text-slate-500 text-xs mt-0.5">
                    Consulte y descargue los archivos oficiales en formato PDF registrados en el expediente del candidato.
                  </p>
                </div>
              </div>

              {loadingPsico && (
                <span className="text-xs text-slate-400 font-semibold flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 border-2 border-[#235b4e] border-t-transparent rounded-full animate-spin"></span>
                  Cargando...
                </span>
              )}
            </div>

            {/* Selector de Pruebas (TERMAN, ZAVIC, LIFO, VALPAR) */}
            <div className="flex items-center gap-2 border-b border-slate-200 pb-3 flex-wrap">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wide mr-1">Prueba:</span>
              {(['TERMAN', 'ZAVIC', 'LIFO', 'VALPAR'] as const).map(tipo => {
                const item = psicometriaList.find(p => p.tipoPrueba?.toUpperCase() === tipo);
                const hasDoc = !!item?.documentoUrl;
                const isSelected = selectedTestType === tipo;
                return (
                  <button
                    key={tipo}
                    type="button"
                    onClick={() => setSelectedTestType(tipo)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold uppercase transition-all cursor-pointer flex items-center gap-2 border shadow-2xs ${
                      isSelected
                        ? 'bg-[#235b4e] text-white border-[#235b4e] shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span>{tipo}</span>
                    {hasDoc ? (
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold ${
                        isSelected ? 'bg-emerald-500 text-white' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        PDF
                      </span>
                    ) : (
                      <span className={`text-[9px] ${isSelected ? 'text-white/60' : 'text-slate-400'}`}>
                        Sin PDF
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Espacio Exclusivo de Visualización y Descarga del Documento PDF */}
            {(() => {
              const currentItem = psicometriaList.find(p => p.tipoPrueba?.toUpperCase() === selectedTestType.toUpperCase());
              const docUrl = currentItem?.documentoUrl;
              const docNombre = currentItem?.documentoNombre || `Resultado_${selectedTestType}.pdf`;

              return (
                <div className="space-y-4">
                  {docUrl ? (
                    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                      {/* Barra Superior con Botón de Descarga */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-emerald-50/80 border-b border-emerald-200 gap-3">
                        <div className="flex items-center gap-3">
                          <div className="bg-emerald-600 text-white p-2 rounded-lg shadow-2xs">
                            <FileText className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="font-bold text-slate-800 text-xs block font-mono">
                              {docNombre}
                            </span>
                            <span className="text-emerald-700 text-[11px] font-semibold flex items-center gap-1.5 mt-0.5">
                              <CheckCircle className="w-3.5 h-3.5" /> Documento Oficial de {selectedTestType} disponible para descarga
                            </span>
                          </div>
                        </div>

                        {/* Botón Descargar PDF */}
                        <a
                          href={docUrl}
                          target="_blank"
                          rel="noreferrer"
                          download={docNombre}
                          className="bg-[#175247] hover:bg-[#0f3830] text-white font-bold px-4 py-2 rounded-lg text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm shrink-0"
                          title={`Descargar archivo PDF de ${selectedTestType}`}
                        >
                          <Download className="w-4 h-4 text-emerald-200" />
                          <span>Descargar PDF</span>
                        </a>
                      </div>

                      {/* Visor PDF embebido */}
                      <div className="w-full h-[580px] bg-slate-100">
                        <iframe
                          src={`${docUrl}#toolbar=1`}
                          className="w-full h-full border-none"
                          title={`Resultado ${selectedTestType}`}
                        />
                      </div>
                    </div>
                  ) : (
                    /* Estado Vacío: Sin Documento (Sin botones ni cajas de subida) */
                    <div className="bg-white p-8 rounded-xl border border-dashed border-slate-300 text-center flex flex-col items-center justify-center gap-2 shadow-2xs">
                      <div className="bg-slate-100 p-3 rounded-full text-slate-400 mb-1">
                        <FileText className="w-8 h-8" />
                      </div>
                      <h5 className="font-bold text-slate-700 text-sm">
                        No hay documento PDF cargado para {selectedTestType}
                      </h5>
                      <p className="text-slate-500 text-xs max-w-md leading-relaxed">
                        Actualmente no se encuentra adjunto ningún archivo PDF formal de resultados para esta evaluación en el expediente.
                      </p>
                    </div>
                  )}

                </div>
              );
            })()}
          </div>
        )}

        {/* Indicador Flotante cuando hay contenido oculto por el scroll */}
        {hasMoreBelow && (
          <div className="sticky bottom-2 z-40 flex justify-center pointer-events-none mt-4 pb-1">
            <button
              type="button"
              onClick={handleScrollToBottom}
              className="pointer-events-auto bg-gradient-to-r from-amber-600 via-[#bc955c] to-amber-700 hover:brightness-110 text-white px-4 py-2 rounded-full shadow-xl border border-amber-300 flex items-center gap-2.5 text-xs font-extrabold cursor-pointer transition-all animate-bounce shadow-amber-600/30"
            >
              <ArrowDown className="w-4 h-4 text-white animate-pulse" />
              <span>Hay más campos por revisar hacia abajo — Clic para desplazarte</span>
              <span className="bg-black/30 text-[9.5px] px-2 py-0.5 rounded-full font-mono uppercase">
                Ver más ↓
              </span>
            </button>
          </div>
        )}

      </div>
    </div>
  );
};
