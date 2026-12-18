import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { api } from '../services/api';
import Swal from 'sweetalert2';

const AppContext = createContext<any>(null);

export const AppProvider = ({ children }: { children: React.ReactNode }) => {
  const [token, setToken] = useState<string>(() => localStorage.getItem('sivilab_token') || '');
  const [userInfo, setUserInfo] = useState<{ id: number; rol: string; idRol?: number; nombre: string; email: string; tareas?: string[] } | null>(() => {
    const saved = localStorage.getItem('sivilab_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [activeRole, setActiveRole] = useState<'VISITOR' | 'BUSCADOR' | 'EMPRESA' | 'CONSEJERO' | 'ESTADISTICA' | 'ADMIN' | 'CALL_CENTER'>(() => {
    return (localStorage.getItem('sivilab_role') as any) || 'VISITOR';
  });

  // Selector de Paleta de Colores ('jade' o 'beige')
  const [palette, setPalette] = useState<'jade' | 'beige'>(() => {
    return (localStorage.getItem('sivilab_palette') as 'jade' | 'beige') || 'beige';
  });

  useEffect(() => {
    localStorage.setItem('sivilab_palette', palette);
    document.documentElement.setAttribute('data-theme', palette);
  }, [palette]);

  // Estado del Modal de Login
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginForm, setLoginForm] = useState({
    username: '',
    password: '',
    type: '' as '' | 'internal' | 'buscador' | 'empresa'
  });
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginForm.username.trim() || !loginForm.password.trim()) {
      setLoginError('Por favor complete todos los campos.');
      return;
    }
    setLoginLoading(true);
    setLoginError(null);

    api.login(loginForm.username, loginForm.password, loginForm.type)
      .then((res) => {
        setToken(res.accessToken);
        localStorage.setItem('sivilab_token', res.accessToken);
        if (res.refreshToken) {
          localStorage.setItem('sivilab_refresh_token', res.refreshToken);
        }

        const rawRole = res.user.rol.toUpperCase();
        let mappedRole = rawRole as 'VISITOR' | 'BUSCADOR' | 'EMPRESA' | 'CONSEJERO' | 'ESTADISTICA' | 'ADMIN' | 'CALL_CENTER';
        if (res.user.idRol === 1 || rawRole === 'ADMINISTRADOR') {
          mappedRole = 'ADMIN';
        } else if (rawRole === 'CALL CENTER' || rawRole === 'CALL_CENTER') {
          mappedRole = 'CALL_CENTER';
        } else if (res.user.idRol === 8 || rawRole === 'CONSULTOR' || res.user.idRol === 9 || rawRole.includes('OSNE')) {
          mappedRole = 'ESTADISTICA';
        } else if ((res.user.idRol && res.user.idRol >= 2 && res.user.idRol <= 6) || rawRole.includes('CONSEJERO') || rawRole === 'OPERADOR OFICINA') {
          mappedRole = 'CONSEJERO';
        }

        const loggedUser = {
          id: res.user.id,
          rol: rawRole,
          idRol: res.user.idRol,
          nombre: res.user.nombre,
          email: res.user.email,
          cveUnOperativa: res.user.cveUnOperativa,
          userType: res.user.userType || (rawRole === 'BUSCADOR' ? 'BUSCADOR' : rawRole === 'EMPRESA' ? 'EMPRESA' : 'INTERNAL'),
          tareas: res.user.tareas || []
        };

        setUserInfo(loggedUser);
        localStorage.setItem('sivilab_user', JSON.stringify(loggedUser));

        setActiveRole(mappedRole);
        localStorage.setItem('sivilab_role', mappedRole);

        // Resetear bandera de recordatorio de notificaciones para nueva sesión
        sessionStorage.removeItem('sivilab_notif_reminder_dismissed');

        setShowLoginModal(false);
        setLoginForm({ username: '', password: '', type: '' });
      })
      .catch((err) => {
        setLoginError(err.message || 'Error al iniciar sesión.');
      })
      .finally(() => {
        setLoginLoading(false);
      });
  };

  const handleAdminOtpSuccess = (data: { accessToken: string; refreshToken?: string; user: any }) => {
    setToken(data.accessToken);
    localStorage.setItem('sivilab_token', data.accessToken);
    if (data.refreshToken) {
      localStorage.setItem('sivilab_refresh_token', data.refreshToken);
    }

    const rawRole = (data.user.rol || 'INTERNAL').toUpperCase();
    let mappedRole: 'VISITOR' | 'BUSCADOR' | 'EMPRESA' | 'CONSEJERO' | 'ESTADISTICA' | 'ADMIN' | 'CALL_CENTER' = 'CONSEJERO';
    if (data.user.idRol === 1 || rawRole === 'ADMINISTRADOR') {
      mappedRole = 'ADMIN';
    } else if (rawRole === 'CALL CENTER' || rawRole === 'CALL_CENTER' || data.user.idRol === 5) {
      mappedRole = 'CALL_CENTER';
    } else if (data.user.idRol === 8 || rawRole === 'CONSULTOR' || data.user.idRol === 9 || rawRole.includes('OSNE')) {
      mappedRole = 'ESTADISTICA';
    } else if ((data.user.idRol && data.user.idRol >= 2 && data.user.idRol <= 6) || rawRole.includes('CONSEJERO') || rawRole === 'OPERADOR OFICINA') {
      mappedRole = 'CONSEJERO';
    }

    const loggedUser = {
      id: data.user.id,
      rol: data.user.rol || 'INTERNAL',
      idRol: data.user.idRol,
      nombre: data.user.nombre,
      email: data.user.email,
      responsableId: data.user.responsableId,
      userType: 'INTERNAL',
      tareas: data.user.tareas || []
    };

    setUserInfo(loggedUser);
    localStorage.setItem('sivilab_user', JSON.stringify(loggedUser));

    setActiveRole(mappedRole);
    localStorage.setItem('sivilab_role', mappedRole);

    // Resetear bandera de recordatorio de notificaciones para nueva sesión
    sessionStorage.removeItem('sivilab_notif_reminder_dismissed');

    setShowLoginModal(false);
    setLoginForm({ username: '', password: '', type: '' });
  };

  const handleBuscadorOtpSuccess = (data: { accessToken: string; refreshToken?: string; user: any; seekerProfile: any }) => {
    setToken(data.accessToken);
    localStorage.setItem('sivilab_token', data.accessToken);
    if (data.refreshToken) {
      localStorage.setItem('sivilab_refresh_token', data.refreshToken);
    }

    const loggedUser = {
      id: data.user.id,
      rol: 'BUSCADOR',
      nombre: (data.seekerProfile.nombre || '') + ' ' + (data.seekerProfile.paterno || ''),
      email: data.seekerProfile.email || data.user.email
    };

    setUserInfo(loggedUser);
    localStorage.setItem('sivilab_user', JSON.stringify(loggedUser));

    setSeekerProfile(data.seekerProfile);

    setActiveRole('BUSCADOR');
    localStorage.setItem('sivilab_role', 'BUSCADOR');

    setShowLoginModal(false);
    setLoginForm({ username: '', password: '', type: 'internal' });
  };

  const handleRoleSwitch = (role: 'VISITOR' | 'BUSCADOR' | 'EMPRESA' | 'CONSEJERO' | 'ESTADISTICA' | 'ADMIN' | 'CALL_CENTER') => {
    if (role === 'VISITOR') {
      setActiveRole('VISITOR');
      localStorage.setItem('sivilab_role', 'VISITOR');
      setToken('');
      setUserInfo(null);
      localStorage.removeItem('sivilab_token');
      localStorage.removeItem('sivilab_refresh_token');
      localStorage.removeItem('sivilab_user');
      localStorage.removeItem('sivilab_role');
      return;
    }

    const currentToken = localStorage.getItem('sivilab_token');
    if (currentToken && currentToken !== 'mock_jwt_token_for_sivilab_demo') {
      setActiveRole(role);
      localStorage.setItem('sivilab_role', role);
      return;
    }

    // Si no hay sesión iniciada, forzamos login para el tipo de rol seleccionado
    const targetType = role === 'BUSCADOR' ? 'buscador' : role === 'EMPRESA' ? 'empresa' : 'internal';
    setLoginForm({ username: '', password: '', type: targetType });
    setLoginError(null);
    setShowLoginModal(true);
  };

  useEffect(() => {
    const handleUnauthorized = () => {
      handleRoleSwitch('VISITOR');
      setShowLoginModal(true);
      setLoginError('Tu sesión ha expirado o es inválida. Por favor inicia sesión nuevamente.');
    };
    const handleRefreshed = (e: any) => {
      if (e.detail?.token) {
        setToken(e.detail.token);
      }
    };

    window.addEventListener('auth_unauthorized', handleUnauthorized);
    window.addEventListener('auth_token_refreshed', handleRefreshed);

    return () => {
      window.removeEventListener('auth_unauthorized', handleUnauthorized);
      window.removeEventListener('auth_token_refreshed', handleRefreshed);
    };
  }, []);

  // Renovación proactiva silenciosa en segundo plano cada 45 minutos si el usuario está en el sistema
  useEffect(() => {
    if (!token) return;

    const interval = setInterval(async () => {
      const rf = localStorage.getItem('sivilab_refresh_token');
      if (rf) {
        await api.refreshToken();
      }
    }, 45 * 60 * 1000);

    return () => clearInterval(interval);
  }, [token]);
  const handleDownloadReport = async (format: 'excel' | 'pdf') => {
    try {
      const response = await fetch(`${api.baseUrl}/estadistica/export/${format}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (!response.ok) {
        throw new Error('Fallo al descargar el reporte del servidor.');
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = format === 'excel' ? 'Sivilab_ReporteGeneral.xlsx' : 'Sivilab_ReporteEjecutivo.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const handleNavToRole = (targetRole: 'BUSCADOR' | 'EMPRESA' | 'CONSEJERO') => {
    if (token) {
      setActiveRole(targetRole);
    } else {
      const targetType = targetRole === 'BUSCADOR' ? 'buscador' : targetRole === 'EMPRESA' ? 'empresa' : 'internal';
      setLoginForm({ username: '', password: '', type: targetType });
      setLoginError(null);
      setShowLoginModal(true);
    }
  };

  // Estados para datos de la API
  const [statsData, setStatsData] = useState({
    totalBuscadores: '0',
    totalVacantes: '0',
    totalVacantesActivas: '0',
    totalColocados: '0',
    totalColocadosMes: '0',
    tasaColocacion: '0%',
    demoBasica: 0,
    demoMedia: 0,
    demoSuperior: 0,
    colocacionesMensuales: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
  });

  useEffect(() => {
    // Evitar el 'flash' de datos globales previos reseteando temporalmente mientras carga
    setStatsData(prev => ({
      ...prev,
      totalBuscadores: '0',
      totalVacantes: '0',
      totalVacantesActivas: '0',
      totalColocados: '0',
      totalColocadosMes: '0',
      tasaColocacion: '0%',
    }));

    api.getKPIs(token).then((kpis: any) => {
      setStatsData({
        totalBuscadores: kpis.totalBuscadores?.toLocaleString() || '0',
        totalVacantes: kpis.totalVacantes?.toLocaleString() || '0',
        totalVacantesActivas: kpis.totalVacantesActivas?.toLocaleString() || '0',
        totalColocados: kpis.totalColocados?.toLocaleString() || '0',
        totalColocadosMes: kpis.totalColocadosMes?.toLocaleString() || '0',
        tasaColocacion: `${kpis.tasaColocacion || 0}%`,
        demoBasica: kpis.demoBasica || 0,
        demoMedia: kpis.demoMedia || 0,
        demoSuperior: kpis.demoSuperior || 0,
        colocacionesMensuales: kpis.colocacionesMensuales || [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
      });
    }).catch((err: any) => console.error("Error fetching KPIs:", err));
  }, [token]);

  const [seekerProfile, setSeekerProfile] = useState<any>(null);
  const [seekerJobs, setSeekerJobs] = useState<any[]>([]);
  const [seekerApplications, setSeekerApplications] = useState<any[]>([]);

  // Catálogos dinámicos
  const [catalogs, setCatalogs] = useState<{
    competencias: any[];
    experiencias: any[];
    idiomas: any[];
    idiomaNiveles: any[];
    discapacidades: any[];
    tipoVacantes: any[];
    origenVacantes: any[];
    turnos: any[];
    tipoContratos: any[];
    constancias: any[];
    experienciaPuestos: any[];
    paises: any[];
    escolaridad: any[];
    situacionMigratoria: any[];
  }>({
    competencias: [],
    experiencias: [],
    idiomas: [],
    idiomaNiveles: [],
    discapacidades: [],
    tipoVacantes: [],
    origenVacantes: [],
    turnos: [],
    tipoContratos: [],
    constancias: [],
    experienciaPuestos: [],
    paises: [],
    escolaridad: [],
    situacionMigratoria: []
  });

  const loadCatalogs = async () => {
    try {
      const [
        competencias,
        experiencias,
        idiomas,
        idiomaNiveles,
        discapacidades,
        tipoVacantes,
        origenVacantes,
        turnos,
        tipoContratos,
        constancias,
        experienciaPuestos,
        paises,
        escolaridad,
        situacionMigratoria
      ] = await Promise.all([
        api.getCatCompetencias().catch(() => []),
        api.getCatExperiencias().catch(() => []),
        api.getCatIdiomas().catch(() => []),
        api.getCatIdiomaNiveles().catch(() => []),
        api.getCatDiscapacidades().catch(() => []),
        api.getCatTipoVacantes().catch(() => []),
        api.getCatOrigenVacantes().catch(() => []),
        api.getCatTurnos().catch(() => []),
        api.getCatTipoContratos().catch(() => []),
        api.getCatConstancias().catch(() => []),
        api.getCatExperienciaPuestos().catch(() => []),
        api.getCatPaises().catch(() => []),
        api.getCatEscolaridad().catch(() => []),
        api.getCatSituacionMigratoria().catch(() => [])
      ]);
      setCatalogs({
        competencias,
        experiencias,
        idiomas,
        idiomaNiveles,
        discapacidades,
        tipoVacantes,
        origenVacantes,
        turnos,
        tipoContratos,
        constancias,
        experienciaPuestos,
        paises,
        escolaridad,
        situacionMigratoria
      });
    } catch (e) {
      console.error('Error loading catalogs:', e);
    }
  };

  useEffect(() => {
    loadCatalogs();
  }, []);

  const [companyVacancies, setCompanyVacancies] = useState<any[]>([]);
  const [companyApplicants, setCompanyApplicants] = useState<any[]>([]);

  const [empresaTab, setEmpresaTab] = useState<'ofertas' | 'perfil'>('ofertas');
  const [companyProfile, setCompanyProfile] = useState(() => {
    const saved = localStorage.getItem('sivilab_company_profile');
    if (saved) return JSON.parse(saved);
    return {
      nombre: 'Logística de México S.A.',
      rfc: 'LMX950412KH2',
      folioSne: 'EMP-2409',
      telefono: '55-1234-5678',
      direccion: 'Av. Paseo de la Reforma 250, Juárez, CDMX',
      sector: 'Logística y Transporte',
      correo: 'contacto@logisticademexico.com',
      contactoNombre: 'Juan Pérez',
      contactoPuesto: 'Gerente de Recursos Humanos',
      entrevistaNombre: 'Ana Gómez',
      entrevistaPuesto: 'Coordinadora de Selección',
      horarioEntrevista: '09:00 a 13:00',
      diasEntrevista: 'Lunes a Viernes',
      estado: 'Veracruz',
      municipio: 'Coatzacoalcos',
      colonia: 'Centro',
      calleNum: 'Juárez 123',
      telVacante: '921-123-4567',
      correoVacante: 'reclutamiento@logisticademexico.com'
    };
  });

  const [editingVacancyId, setEditingVacancyId] = useState<number | null>(null);

  const [newVacancyForm, setNewVacancyForm] = useState<any>({
    puestoOfrecido: '',
    idClasificacionOcupacion: 0,
    idOcupacion: 0,
    noPlazas: 1,
    maxPostulaciones: '' as number | string,
    salario: 15000,
    idEscolaridadMin: 5,
    idEscolaridadMax: 5,
    edadMin: 18,
    edadMax: 60,
    idMunicipio: 1,
    idEstado: 30,
    horarioDe: '09:00',
    horarioA: '18:00',
    habilidades: '',
    habilidadesList: [] as string[],
    competencias: [] as string[],
    competenciasList: [] as string[],
    idiomasList: [] as any[],
    constanciaDocumento: 'No cuenta con constancia',
    modalidades: ['Presencial'] as string[],

    // New detailed fields from screenshots
    fechaRegistro: new Date().toISOString().split('T')[0],
    folioSilap: '',
    tipoVacante: 'Normal',
    tipoContrato: 'Permanente',
    turnoLaboral: 'Matutino',
    causaOrigen: 'Nueva Creación',
    escolaridad: 'Licenciatura / Ingeniería',
    edoCivil: 'Indistinto',
    genero: 'Indistinto',
    licenciaManejo: 'No requerida',
    cartilla: 'No requerida',
    disponibilidadViajar: false,
    disponibilidadRadicarFuera: false,
    licenciaMotociclista: false,
    pasaporte: false,

    // Prestaciones y Actividades
    prestacionesLey: true,
    capacitacionEntrenamiento: false,
    posibilidadesPlanta: false,
    posibilidadesPromocion: false,
    otrasPrestaciones: '',
    vigencia: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    estatus: 1, // 1 = Vigente
    experienciaPuesto: 'Ninguna',
    describeOferta: '',
    actividadesRealizar: '',
    jornadaLaboral: 'Tiempo completo',
    diasLaboralesTipo: 'Sólo algunos días',
    diasSeleccionados: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
    aclaracionesHorario: '',

    // Empresa (will be set dynamically or defaulted)
    empresaNombre: 'Logística de México S.A.',
    empresaDireccion: 'Av. Paseo de la Reforma 250, Juárez, CDMX',
    empresaTelefono: '55-1234-5678',
    solicitaNombre: 'Juan Pérez',
    solicitaPuesto: 'Gerente de Recursos Humanos',
    entrevistaNombre: 'Ana Gómez',
    entrevistaPuesto: 'Coordinadora de Selección',
    horarioEntrevista: '09:00 a 13:00',
    diasEntrevista: 'Lunes a Viernes',

    // Ubicación Vacante
    ubicacionCP: '',
    ubicacionEstado: 30, // Veracruz
    ubicacionMunicipio: 1, // Coatzacoalcos
    ubicacionEstadoNombre: 'Veracruz',
    ubicacionMunicipioNombre: 'Coatzacoalcos',
    ubicacionColonia: 'Centro',
    ubicacionNuevaColonia: '',
    isNuevaColoniaChecked: false,
    ubicacionCalleNum: 'Juárez 123',
    ubicacionTelefono: '921-123-4567',
    ubicacionCorreo: 'reclutamiento@logisticademexico.com',
    ubicacionLocalidad: null as number | null,

    // Inf Complementaria & Abriendo Espacios
    comoEnteroSne: 'Redes Sociales',
    discapacidades: [] as string[],
    tipoDiscapacidadSeleccionada: 'Ninguna',
    cveGrupoAE: 0,
    cveTipoAE: 0,
    observacionDiscapacidad: '',
    observaciones: ''
  });
  const [showNewVacancyModal, setShowNewVacancyModal] = useState(false);

  const [counselorAppointments, setCounselorAppointments] = useState<any[]>([]);
  const [citasFilterOffice, setCitasFilterOffice] = useState<number>(0);
  const [citasFilterConsejero, setCitasFilterConsejero] = useState<number | undefined>(undefined);
  const [citasFilterSoloCanalizadas, setCitasFilterSoloCanalizadas] = useState<boolean>(false);
  const [citasFilterDateStart, setCitasFilterDateStart] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [citasFilterDateEnd, setCitasFilterDateEnd] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [currentSession, setCurrentSession] = useState<any>(null);
  const [seguimientoVinculados, setSeguimientoVinculados] = useState<any[]>([]);
  const [seguimientoSinVinculacion, setSeguimientoSinVinculacion] = useState<any[]>([]);
  const [seguimientoSinAtencion, setSeguimientoSinAtencion] = useState<any[]>([]);
  const [seguimientoMas1MesSinVinculacion, setSeguimientoMas1MesSinVinculacion] = useState<any[]>([]);
  const [seguimientoFilterOffice, setSeguimientoFilterOffice] = useState<number>(0);
  const [seguimientoFilterMonth, setSeguimientoFilterMonth] = useState<string>('');
  const [sessionNotes, setSessionNotes] = useState<string>('');
  const [sessionAtencionId, setSessionAtencionId] = useState<number | null>(null);
  const [sessionRecommendations, setSessionRecommendations] = useState<any[]>([]);
  const [sessionApplications, setSessionApplications] = useState<any[]>([]);

  const [reportsData, setReportsData] = useState<any>(null);
  const [gamificationProfile, setGamificationProfile] = useState<any>(null);
  const [gamificationLeaderboard, setGamificationLeaderboard] = useState<any[]>([]);
  const [allVacancies, setAllVacancies] = useState<any[]>([]);

  // Estados y acciones del Buscador
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [editProfileForm, setEditProfileForm] = useState({
    nombre: '',
    paterno: '',
    materno: '',
    telefono: '',
    email: '',
    cveOcupacion: '',
    cveEscolaridad: 5,
    ingresomensual: 15000,
    cveEstado: 30,
    cveMunicipio: 44,
    habilidades: '',
    habilidadesIds: [] as number[],
    modalidades: [] as string[]
  });

  // Estados para Agendamiento de Citas
  const [showNewCitaModal, setShowNewCitaModal] = useState(false);
  const [citaForm, setCitaForm] = useState({
    buscadorId: 0,
    cveHorario: 1,
    fecha: new Date(Date.now() + 86400000).toISOString().split('T')[0], // tomorrow
    cveOrigen: 1,
    cveUserConsejero: 0,
    cveUnOperativa: 1,
    cveTipoCita: 1,
    chkEvento: 0,
    cveEvento: 0,
    cveEstatus: 1,
    observaciones: ''
  });
  const [isCreatingCita, setIsCreatingCita] = useState(false);
  const [buscadorSearch, setBuscadorSearch] = useState('');
  const [buscadorSearchResults, setBuscadorSearchResults] = useState<any[]>([]);
  const [availableCounselors, setAvailableCounselors] = useState<any[]>([]);
  const [centrosAtencion, setCentrosAtencion] = useState<any[]>([]);
  const [programasCitas, setProgramasCitas] = useState<any[]>([]);
  const [eventosCitas, setEventosCitas] = useState<any[]>([]);
  const [origenesCitas, setOrigenesCitas] = useState<any[]>([]);
  const [estatusCitas, setEstatusCitas] = useState<any[]>([]);
  const [consejeroTab, setConsejeroTab] = useState<'dashboard' | 'agenda' | 'asignar' | 'gestion' | 'seguimiento' | 'prospectos' | 'ofertas-vigentes' | 'atencion-ciudadana'>('agenda');

  // Estados para gestión de expedientes por el Consejero (modo proxy)
  const [consejeroSubView, setConsejeroSubView] = useState<'menu' | 'buscador' | 'empresa'>('menu');
  const [proxyBuscador, setProxyBuscador] = useState<any>(null);
  const [proxyBuscadorJobs, setProxyBuscadorJobs] = useState<any[]>([]);
  const [proxyBuscadorApplications, setProxyBuscadorApplications] = useState<any[]>([]);
  const [proxyBuscadorAppointments, setProxyBuscadorAppointments] = useState<any[]>([]);
  const [proxyEmpresa, setProxyEmpresa] = useState<any>(null);
  const [proxyEmpresaVacancies, setProxyEmpresaVacancies] = useState<any[]>([]);
  const [proxyEmpresaApplicants, setProxyEmpresaApplicants] = useState<any[]>([]);
  const [isLoadingProxyEmpresa, setIsLoadingProxyEmpresa] = useState(false);
  const [isLoadingProxyBuscador, setIsLoadingProxyBuscador] = useState(false);
  const [empresaSearch, setEmpresaSearch] = useState('');
  const [empresaSearchResults, setEmpresaSearchResults] = useState<any[]>([]);
  const [recentBuscadores, setRecentBuscadores] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('sivilab_recent_buscadores');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [recentEmpresas, setRecentEmpresas] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('sivilab_recent_empresas');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const searchBuscadorReqId = useRef<number>(0);
  const handleSearchBuscadores = (query: string) => {
    setBuscadorSearch(query);
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setBuscadorSearchResults([]);
      return;
    }
    const currentId = ++searchBuscadorReqId.current;
    api.searchBuscadores(token, trimmed).then(res => {
      if (currentId === searchBuscadorReqId.current) {
        setBuscadorSearchResults(Array.isArray(res) ? res : []);
      }
    }).catch(() => {
      if (currentId === searchBuscadorReqId.current) {
        setBuscadorSearchResults([]);
      }
    });
  };

  const searchEmpresaReqId = useRef<number>(0);
  const handleSearchEmpresas = (query: string) => {
    setEmpresaSearch(query);
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setEmpresaSearchResults([]);
      return;
    }
    const currentId = ++searchEmpresaReqId.current;
    api.searchEmpresas(token, trimmed).then(res => {
      if (currentId === searchEmpresaReqId.current) {
        setEmpresaSearchResults(Array.isArray(res) ? res : []);
      }
    }).catch(() => {
      if (currentId === searchEmpresaReqId.current) {
        setEmpresaSearchResults([]);
      }
    });
  };

  const handleSelectProxyBuscador = async (buscador: any) => {
    setIsLoadingProxyBuscador(true);
    setProxyBuscador(buscador);
    setBuscadorSearch('');
    setBuscadorSearchResults([]);
    setConsejeroSubView('buscador');

    setRecentBuscadores(prev => {
      const filtered = prev.filter(b => (b.id || b.cveSolicitante) !== (buscador.id || buscador.cveSolicitante));
      const next = [buscador, ...filtered].slice(0, 8);
      try {
        localStorage.setItem('sivilab_recent_buscadores', JSON.stringify(next));
      } catch {}
      return next;
    });

    if (activeRole === 'CALL_CENTER') {
      api.registrarLlamada(token, {
        tipoAtencion: 'Perfil Candidato',
        solicitanteId: buscador.id,
        observaciones: 'Consulta de perfil'
      }).catch(err => console.error("Error registrando llamada:", err));
    }

    try {
      const [profileRes, jobsRes, appsRes, appointmentsRes] = await Promise.allSettled([
        api.getSeekerProfileById(token, buscador.id),
        api.getBuscadorRecommendedForConsejero(token, buscador.id),
        api.getBuscadorPostulacionesForConsejero(token, buscador.id),
        api.getCitas(token, { seekerId: buscador.id })
      ]);

      const profile = profileRes.status === 'fulfilled' ? profileRes.value : null;
      const jobs = jobsRes.status === 'fulfilled' && Array.isArray(jobsRes.value) ? jobsRes.value : [];
      const apps = appsRes.status === 'fulfilled' && Array.isArray(appsRes.value) ? appsRes.value : [];
      const appointments = appointmentsRes.status === 'fulfilled' && Array.isArray(appointmentsRes.value) ? appointmentsRes.value : [];

      setProxyBuscador(profile || buscador);
      setProxyBuscadorJobs(jobs);
      setProxyBuscadorApplications(apps);
      setProxyBuscadorAppointments(appointments);
    } catch (err) {
      console.error("AppContext: Error loading proxy buscador details:", err);
    } finally {
      setIsLoadingProxyBuscador(false);
    }
  };

  const handleSelectProxyEmpresa = async (empresa: any) => {
    setIsLoadingProxyEmpresa(true);
    setProxyEmpresa(empresa);
    setEmpresaSearch('');
    setEmpresaSearchResults([]);
    setConsejeroSubView('empresa');

    setRecentEmpresas(prev => {
      const filtered = prev.filter(e => (e.id || e.cveEmpresa) !== (empresa.id || empresa.cveEmpresa));
      const next = [empresa, ...filtered].slice(0, 8);
      try {
        localStorage.setItem('sivilab_recent_empresas', JSON.stringify(next));
      } catch {}
      return next;
    });

    if (activeRole === 'CALL_CENTER') {
      api.registrarLlamada(token, {
        tipoAtencion: 'Perfil Empresa',
        observaciones: 'Consulta de perfil de empresa'
      }).catch(err => console.error("Error registrando llamada:", err));
    }

    try {
      const [fullProfileRes, vacantesRes, postulantesRes] = await Promise.allSettled([
        api.getCompanyProfileById(token, empresa.id),
        api.getEmpresaVacantesById(token, empresa.id),
        api.getEmpresaPostulantesById(token, empresa.id)
      ]);

      const fullProfile = fullProfileRes.status === 'fulfilled' ? fullProfileRes.value : null;
      const vacantes = vacantesRes.status === 'fulfilled' && Array.isArray(vacantesRes.value) ? vacantesRes.value : [];
      const postulantes = postulantesRes.status === 'fulfilled' && Array.isArray(postulantesRes.value) ? postulantesRes.value : [];

      setProxyEmpresa(fullProfile || empresa);
      setProxyEmpresaVacancies(vacantes);
      setProxyEmpresaApplicants(postulantes);
    } catch (err) {
      console.error("AppContext: Error loading proxy company details:", err);
    } finally {
      setIsLoadingProxyEmpresa(false);
    }
  };

  const handleNavigateToManageBuscador = (buscadorId: number) => {
    setConsejeroTab('gestion');
    handleSelectProxyBuscador({ id: buscadorId });
  };

  const handleCreateCitaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isCreatingCita) return;

    const targetBuscadorId = activeRole === 'BUSCADOR'
      ? seekerProfile?.id
      : citaForm.buscadorId;

    if (!targetBuscadorId) {
      Swal.fire({
        icon: 'warning',
        title: 'Atención',
        text: 'Por favor seleccione un buscador de empleo.',
        confirmButtonColor: '#235b4e'
      });
      return;
    }

    setIsCreatingCita(true);
    try {
      const res: any = await api.createCita(token, { ...citaForm, buscadorId: targetBuscadorId });
      
      Swal.fire({
        icon: 'success',
        title: 'Cita Agendada con Éxito',
        text: 'La cita ha sido programada correctamente.',
        timer: 2000,
        showConfirmButton: false
      });

      window.dispatchEvent(new CustomEvent('on_cita_created', { detail: res.citaId || res.id }));

      if (activeRole === 'CALL_CENTER') {
        api.registrarLlamada(token, {
          tipoAtencion: 'Generacion Cita',
          solicitanteId: targetBuscadorId,
          citaId: res.citaId || res.id || undefined,
          observaciones: 'Cita generada'
        }).catch(err => console.error("Error registrando llamada:", err));
      }

      setShowNewCitaModal(false);
      setBuscadorSearch('');
      setBuscadorSearchResults([]);
      // Reset form
      setCitaForm({
        buscadorId: 0,
        cveHorario: 1,
        fecha: new Date(Date.now() + 86400000).toISOString().split('T')[0],
        cveOrigen: 1,
        cveUserConsejero: 0,
        cveUnOperativa: centrosAtencion[0]?.id || 1,
        cveTipoCita: programasCitas[0]?.id || 1,
        chkEvento: 0,
        cveEvento: 0,
        cveEstatus: 1,
        observaciones: ''
      });

      // Si estamos en modo proxy de consejero, recargamos la lista proxy
      if (activeRole === 'CONSEJERO' && proxyBuscador) {
        api.getCitas(token, { seekerId: proxyBuscador.id }).then(setProxyBuscadorAppointments);
      } else {
        api.getCitas(token).then(setCounselorAppointments);
      }
    } catch (err: any) {
      console.error("Error creating appointment:", err);
      let errorMsg = err?.message || 'Error al programar la cita.';
      try {
        const parsed = JSON.parse(errorMsg);
        if (parsed.error) errorMsg = parsed.error;
      } catch {}
      Swal.fire({
        icon: 'error',
        title: 'No se pudo agendar la cita',
        text: errorMsg,
        confirmButtonColor: '#b91c1c'
      });
    } finally {
      setIsCreatingCita(false);
    }
  };

  useEffect(() => {
    if (seekerProfile) {
      setEditProfileForm({
        ...seekerProfile,
        nombre: seekerProfile.nombre || '',
        paterno: seekerProfile.paterno || '',
        materno: seekerProfile.materno || '',
        telefono: seekerProfile.telefono || '',
        email: seekerProfile.email || '',
        cveOcupacion: seekerProfile.cveOcupacion || '',
        cveEscolaridad: seekerProfile.cveEscolaridad || 5,
        ingresomensual: seekerProfile.ingresomensual || 15000,
        cveEstado: seekerProfile.cveEstado || 30,
        cveMunicipio: seekerProfile.cveMunicipio || 44,
        habilidades: seekerProfile.habilidades || '',
        habilidadesIds: seekerProfile.habilidadesIds || [],
        modalidades: seekerProfile.modalidades || []
      });
    }
  }, [seekerProfile]);

  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [appToastMessage, setAppToastMessage] = useState<{ title: string; text: string } | null>(null);

  const showAppToast = (title: string, text: string) => {
    setAppToastMessage({ title, text });
    setTimeout(() => {
      setAppToastMessage(null);
    }, 4000);
  };

  const handleUpdateProfile = async () => {
    if (!editProfileForm.nombre?.trim()) {
      alert('Por favor introduzca su nombre.');
      return;
    }
    setIsSavingProfile(true);
    try {
      await api.updateProfile(token, editProfileForm);
      showAppToast('¡Información Guardada!', 'Tus datos del perfil se han actualizado exitosamente en el sistema.');
      setShowEditProfileModal(false);
      api.getBuscadorProfile(token).then(setSeekerProfile);
      api.getRecommendedJobs(token).then(setSeekerJobs);
    } catch (err: any) {
      alert(err.message || 'Error al actualizar el perfil.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Estados y acciones de administración de usuarios
  const [usersList, setUsersList] = useState<any[]>([]);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userTypeFilter, setUserTypeFilter] = useState('all');
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [createUserForm, setCreateUserForm] = useState({
    username: '',
    password: '',
    nombre: '',
    paterno: '',
    materno: '',
    email: '',
    userType: 'INTERNAL',
    role: 'Consejero'
  });
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false);
  const [resetPasswordForm, setResetPasswordForm] = useState({
    id: 0,
    userType: '',
    username: '',
    newPassword: ''
  });

  const fetchUsers = useCallback(async () => {
    if (!token) return;
    try {
      const data = await api.getUsuarios(token);
      setUsersList(data || []);
    } catch (err) {
      console.error('Error al recargar usuarios:', err);
    }
  }, [token]);

  const handleCreateUser = () => {
    if (!createUserForm.username.trim() || !createUserForm.password.trim() || !createUserForm.nombre.trim() || !createUserForm.email.trim()) {
      alert('Por favor complete todos los campos obligatorios.');
      return;
    }
    api.createUsuario(token, createUserForm).then(() => {
      alert('Usuario registrado exitosamente.');
      setShowCreateUserModal(false);
      setCreateUserForm({ username: '', password: '', nombre: '', paterno: '', materno: '', email: '', userType: 'INTERNAL', role: 'Consejero' });
      fetchUsers();
    });
  };

  const handleToggleUserStatus = async (userType: string, id: number, currentActive: boolean) => {
    // Actualización optimista inmediata en la UI sin esperar
    setUsersList(prev => prev.map(u => (u.userType === userType && u.id === id) ? { ...u, activo: !currentActive } : u));
    try {
      await api.toggleUsuarioStatus(token, userType, id, !currentActive);
      const updated = await api.getUsuarios(token);
      setUsersList(updated || []);
    } catch (err: any) {
      console.error('Error al cambiar estatus del usuario:', err);
      // Revertir optimismo en caso de error
      setUsersList(prev => prev.map(u => (u.userType === userType && u.id === id) ? { ...u, activo: currentActive } : u));
      alert(err?.message || 'Error al cambiar estatus del usuario');
    }
  };

  const handleResetPassword = async () => {
    if (!resetPasswordForm.newPassword.trim()) {
      alert('Por favor ingrese la nueva contraseña.');
      return;
    }
    try {
      await api.resetUsuarioPassword(token, resetPasswordForm.userType, resetPasswordForm.id, resetPasswordForm.newPassword);
      alert('Contraseña restablecida correctamente.');
      setShowResetPasswordModal(false);
      setResetPasswordForm({ id: 0, userType: '', username: '', newPassword: '' });
      fetchUsers();
    } catch (err: any) {
      console.error('Error al restablecer contraseña:', err);
      alert(err?.message || 'Error al restablecer la contraseña.');
    }
  };

  // Acciones de la Empresa
  const handleUpdatePostulacionEstatus = (canalizacionId: number, status: number) => {
    api.updatePostulacionEstatus(token, canalizacionId, status).then(() => {
      alert('Estatus de la postulación actualizado exitosamente.');
      api.getPostulantes(token).then(setCompanyApplicants);
      api.getKPIs(token).then(kpis => {
        setStatsData(prev => ({ ...prev, totalBuscadores: kpis.totalBuscadores?.toLocaleString() || '0', totalVacantes: kpis.totalVacantes?.toLocaleString() || '0', totalVacantesActivas: kpis.totalVacantesActivas?.toLocaleString() || '0', totalColocados: kpis.totalColocados?.toLocaleString() || '0', totalColocadosMes: kpis.totalColocadosMes?.toLocaleString() || '0', tasaColocacion: `${kpis.tasaColocacion || 0}%`, demoBasica: kpis.demoBasica || 0, demoMedia: kpis.demoMedia || 0, demoSuperior: kpis.demoSuperior || 0, colocacionesMensuales: kpis.colocacionesMensuales || prev.colocacionesMensuales }));
      });
    });
  };

  const resetNewVacancyForm = () => {
    setNewVacancyForm({
      puestoOfrecido: '',
      idClasificacionOcupacion: 0,
      idOcupacion: 0,
      noPlazas: 1,
      maxPostulaciones: '' as number | string,
      salario: 15000,
      idEscolaridadMin: 5,
      idEscolaridadMax: 5,
      edadMin: 18,
      edadMax: 60,
      idMunicipio: 1,
      idEstado: 30,
      horarioDe: '09:00',
      horarioA: '18:00',
      habilidades: '',
      habilidadesList: [] as string[],
      competencias: [] as string[],
      competenciasList: [] as string[],
      idiomasList: [] as any[],
      constanciaDocumento: 'No cuenta con constancia',
      modalidades: ['Presencial'] as string[],
      fechaRegistro: new Date().toISOString().split('T')[0],
      folioSilap: '',
      tipoVacante: 'Normal',
      tipoContrato: 'Permanente',
      turnoLaboral: 'Matutino',
      causaOrigen: 'Nueva Creación',
      escolaridad: 'Licenciatura / Ingeniería',
      edoCivil: 'Indistinto',
      genero: 'Indistinto',
      licenciaManejo: 'No requerida',
      cartilla: 'No requerida',
      disponibilidadViajar: false,
      disponibilidadRadicarFuera: false,
      licenciaMotociclista: false,
      pasaporte: false,
      prestacionesLey: true,
      capacitacionEntrenamiento: false,
      posibilidadesPlanta: false,
      posibilidadesPromocion: false,
      otrasPrestaciones: '',
      vigencia: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      estatus: 1,
      experienciaPuesto: 'Ninguna',
      describeOferta: '',
      actividadesRealizar: '',
      jornadaLaboral: 'Tiempo completo',
      diasLaboralesTipo: 'Sólo algunos días',
      diasSeleccionados: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
      aclaracionesHorario: '',
      empresaNombre: companyProfile.nombre,
      empresaDireccion: companyProfile.direccion,
      empresaTelefono: companyProfile.telefono,
      solicitaNombre: companyProfile.contactoNombre,
      solicitaPuesto: companyProfile.contactoPuesto,
      entrevistaNombre: companyProfile.entrevistaNombre,
      entrevistaPuesto: companyProfile.entrevistaPuesto,
      horarioEntrevista: companyProfile.horarioEntrevista,
      diasEntrevista: companyProfile.diasEntrevista,
      ubicacionCP: companyProfile.cp || companyProfile.codigoPostal || '',
      ubicacionEstado: Number(companyProfile.cveEstados) || 30,
      ubicacionMunicipio: Number(companyProfile.cveMunicipios) || 1,
      ubicacionEstadoNombre: companyProfile.estado || 'Veracruz',
      ubicacionMunicipioNombre: companyProfile.municipio || 'Coatzacoalcos',
      ubicacionColonia: companyProfile.colonia || 'Centro',
      ubicacionNuevaColonia: '',
      isNuevaColoniaChecked: false,
      ubicacionCalleNum: (companyProfile.calleNum || companyProfile.direccion || '') + (companyProfile.numExterior ? ' ' + companyProfile.numExterior : ''),
      ubicacionTelefono: companyProfile.telVacante || companyProfile.telefono || '',
      ubicacionCorreo: companyProfile.correoVacante || companyProfile.correo || companyProfile.email || '',
      ubicacionLocalidad: Number(companyProfile.cveLocalidad) || null,
      comoEnteroSne: 'Redes Sociales',
      discapacidades: [] as string[],
      tipoDiscapacidadSeleccionada: 'Ninguna',
      cveGrupoAE: 0,
      cveTipoAE: 0,
      observacionDiscapacidad: '',
      observaciones: ''
    });
  };

  const handleUpdateCompanyProfile = async (profile: any) => {
    setCompanyProfile(profile);
    localStorage.setItem('sivilab_company_profile', JSON.stringify(profile));

    const payload = {
      nombre: profile.nombre,
      rfc: profile.rfc,
      email: profile.correo,
      telefono: profile.telefono,
      password: profile.password || '123456',
      cveEstados: Number(profile.cveEstados) || 30,
      cveMunicipios: Number(profile.cveMunicipios) || 1,
      cveLocalidad: Number(profile.cveLocalidad) || 1,
      direccion: profile.direccion || '',
      numExterior: profile.numExterior || '',
      codigoPostal: profile.cp || profile.codigoPostal || '',
      cveActividad: Number(profile.cveActividad) || 1,
      cveNoTrab: Number(profile.cveNoTrab) || 1,
      psServicio: profile.contactoNombre || '',
      puestoPSS: profile.contactoPuesto || '',
      entrevistador: profile.entrevistaNombre || '',
      puestoEntr: profile.entrevistaPuesto || '',
      horarioEntr: profile.horarioEntrevista || '',
      diaEntr: profile.diasEntrevista || '',
      folioSIISNE: profile.folioSne || profile.folioSIISNE || ''
    };

    try {
      if (proxyEmpresa) {
        await api.updateCompanyProfile(token, proxyEmpresa.id, payload);
        // Refresh proxyEmpresa
        const updated = await api.getCompanyProfileById(token, proxyEmpresa.id);
        setProxyEmpresa(updated);
      } else {
        await api.updateOwnCompanyProfile(token, payload);
      }
    } catch (err: any) {
      console.error("Error updating company profile:", err);
      alert(err.message || "Error al actualizar la empresa en el servidor.");
    }
  };

  const handleCreateVacante = () => {
    if (!newVacancyForm.puestoOfrecido.trim()) {
      alert('Por favor introduzca el puesto ofrecido.');
      return;
    }

    const modalities: string[] = [];
    if (newVacancyForm.disponibilidadViajar) modalities.push('Disponibilidad para Viajar');
    if (newVacancyForm.disponibilidadRadicarFuera) modalities.push('Disponibilidad para Radicar Fuera');
    if (newVacancyForm.licenciaMotociclista) modalities.push('Licencia de Motociclista');
    if (newVacancyForm.pasaporte) modalities.push('Pasaporte');
    if (newVacancyForm.jornadaLaboral) {
      const jornadaMod = newVacancyForm.jornadaLaboral.startsWith('Modalidad mixta')
        ? 'Modalidad mixta'
        : newVacancyForm.jornadaLaboral;
      modalities.push(jornadaMod);
    }
    modalities.push('Presencial');

    const payload: any = {
      puestoOfrecido: newVacancyForm.puestoOfrecido,
      cveOcupacion: Number(newVacancyForm.idOcupacion) > 0 ? Number(newVacancyForm.idOcupacion) : null,
      noPlazas: Number(newVacancyForm.noPlazas) > 0 ? Number(newVacancyForm.noPlazas) : 1,
      maxPostulaciones: Number(newVacancyForm.maxPostulaciones) > 0 ? Number(newVacancyForm.maxPostulaciones) : null,
      salario: newVacancyForm.salario,
      cveEscolaridadMin: newVacancyForm.idEscolaridadMin,
      cveEscolaridadMax: newVacancyForm.idEscolaridadMax || 5,
      cveEstado: newVacancyForm.ubicacionEstado || 30,
      cveMunicipio: Number(newVacancyForm.ubicacionMunicipio || newVacancyForm.idMunicipio) || 1,
      modalidades: modalities,
      habilidades: [
        newVacancyForm.habilidades,
        ((newVacancyForm.competencias && newVacancyForm.competencias.length > 0)
          ? `Competencias: ${newVacancyForm.competencias.join(', ')}`
          : ((newVacancyForm.competenciasList && newVacancyForm.competenciasList.length > 0)
            ? `Competencias: ${newVacancyForm.competenciasList.join(', ')}`
            : '')),
        (newVacancyForm.habilidadesList && newVacancyForm.habilidadesList.length > 0)
          ? `Habilidades: ${newVacancyForm.habilidadesList.join(', ')}`
          : ''
      ].filter(Boolean).join('\n\n'),

      competencias: (newVacancyForm.competencias || newVacancyForm.competenciasList || []).join(', '),
      competenciasList: newVacancyForm.competencias || newVacancyForm.competenciasList || [],

      folioSilap: newVacancyForm.folioSilap,
      tipoVacante: newVacancyForm.tipoVacante,
      tipoContrato: newVacancyForm.tipoContrato,
      turnoLaboral: newVacancyForm.turnoLaboral,
      causaOrigen: newVacancyForm.causaOrigen,
      edoCivil: newVacancyForm.edoCivil,
      genero: newVacancyForm.genero,
      licenciaManejo: newVacancyForm.licenciaManejo,
      cartilla: newVacancyForm.cartilla,
      edadMin: newVacancyForm.edadMin,
      edadMax: newVacancyForm.edadMax,
      constanciaDocumento: newVacancyForm.constanciaDocumento || 'No cuenta con constancia',
      documentoAcredita: newVacancyForm.constanciaDocumento || 'No cuenta con constancia',
      idiomas: newVacancyForm.idiomasList || [],

      prestacionesLey: newVacancyForm.prestacionesLey,
      capacitacionEntrenamiento: newVacancyForm.capacitacionEntrenamiento,
      posibilidadesPlanta: newVacancyForm.posibilidadesPlanta,
      posibilidadesPromocion: newVacancyForm.posibilidadesPromocion,
      otrasPrestaciones: newVacancyForm.otrasPrestaciones || '',
      describeOferta: newVacancyForm.describeOferta || '',
      resumenOferta: newVacancyForm.describeOferta || '',
      actividadesRealizar: newVacancyForm.actividadesRealizar || '',
      aclaracionesHorario: newVacancyForm.aclaracionesHorario || '',
      observaciones: newVacancyForm.observaciones || '',

      solicitaNombre: newVacancyForm.solicitaNombre,
      solicitaPuesto: newVacancyForm.solicitaPuesto,
      entrevistaNombre: newVacancyForm.entrevistaNombre,
      entrevistaPuesto: newVacancyForm.entrevistaPuesto,
      horarioEntrevista: (newVacancyForm.horarioDe && newVacancyForm.horarioA) ? `${newVacancyForm.horarioDe} - ${newVacancyForm.horarioA}` : newVacancyForm.horarioEntrevista || '',
      diasEntrevista: (newVacancyForm.diasSeleccionados && newVacancyForm.diasSeleccionados.length > 0) ? newVacancyForm.diasSeleccionados.join(', ') : (newVacancyForm.diasLaboralesTipo || newVacancyForm.diasEntrevista || ''),
      diasLaboralesTipo: newVacancyForm.diasLaboralesTipo || 'Lunes a Viernes',

      ubicacionCalleNum: newVacancyForm.ubicacionCalleNum,
      ubicacionTelefono: newVacancyForm.ubicacionTelefono,
      ubicacionCorreo: newVacancyForm.ubicacionCorreo,
      comoEnteroSne: newVacancyForm.comoEnteroSne,
      discapacidades: newVacancyForm.discapacidades,
      cveGrupoAE: newVacancyForm.cveGrupoAE || null,
      cveTipoAE: newVacancyForm.cveTipoAE || null,
      observacionDiscapacidad: newVacancyForm.observacionDiscapacidad || '',
      vigencia: newVacancyForm.vigencia,
      estatus: newVacancyForm.estatus,
      experienciaPuesto: newVacancyForm.experienciaPuesto,
      cpUbicacion: newVacancyForm.ubicacionCP ? parseInt(newVacancyForm.ubicacionCP) || null : null,
      cveLocalidad: newVacancyForm.ubicacionLocalidad
    };

    const isProxyMode = activeRole === 'CONSEJERO' && proxyEmpresa;
    if (isProxyMode) {
      payload.cveEmpresa = proxyEmpresa.id;
    }

    const savedVacancySnapshot = {
      id: editingVacancyId || undefined,
      cveVacante: editingVacancyId || undefined,
      puestoOfrecido: newVacancyForm.puestoOfrecido,
      cveMunicipio: Number(newVacancyForm.ubicacionMunicipio || newVacancyForm.idMunicipio) || undefined,
      cveEscolaridad: Number(newVacancyForm.idEscolaridadMin) || undefined,
      salario: newVacancyForm.salario,
      municipio: { nombre: newVacancyForm.ubicacionMunicipioNombre || proxyEmpresa?.municipio || 'Chiapas' },
      empresa: proxyEmpresa ? { id: proxyEmpresa.id, cveEmpresa: proxyEmpresa.id, nombre: proxyEmpresa.nombre || proxyEmpresa.razonSocial } : undefined,
      cveEmpresa: proxyEmpresa?.id
    };

    if (editingVacancyId) {
      api.updateVacante(token, editingVacancyId, payload).then((res: any) => {
        alert('Vacante actualizada con éxito ante el Servicio Nacional de Empleo.');
        setShowNewVacancyModal(false);
        setEditingVacancyId(null);
        resetNewVacancyForm();
        if (isProxyMode) {
          api.getEmpresaVacantesById(token, proxyEmpresa.id).then(setProxyEmpresaVacancies);
        } else {
          api.getVacantes(token).then(setCompanyVacancies);
        }
        window.dispatchEvent(new CustomEvent('sivilab:vacante-guardada', {
          detail: {
            ...savedVacancySnapshot,
            id: res?.id || savedVacancySnapshot.id,
            cveVacante: res?.id || savedVacancySnapshot.cveVacante
          }
        }));
      }).catch(err => alert(err.message || 'Error al actualizar la vacante.'));
    } else {
      api.createVacante(token, payload).then((res: any) => {
        alert('Vacante registrada con éxito ante el Servicio Nacional de Empleo.');
        setShowNewVacancyModal(false);
        resetNewVacancyForm();
        if (isProxyMode) {
          api.getEmpresaVacantesById(token, proxyEmpresa.id).then(setProxyEmpresaVacancies);
        } else {
          api.getVacantes(token).then(setCompanyVacancies);
        }
        window.dispatchEvent(new CustomEvent('sivilab:vacante-guardada', {
          detail: {
            ...savedVacancySnapshot,
            id: res?.id || savedVacancySnapshot.id,
            cveVacante: res?.id || savedVacancySnapshot.cveVacante
          }
        }));
      }).catch(err => alert(err.message || 'Error al registrar la vacante.'));
    }
  };

  const handleCancelVacante = async (vacanteId: number, cancelData: { fechaCancelacion?: string; usuarioCancelacion?: string; motivoCancelacion: string }) => {
    const isProxyMode = activeRole === 'CONSEJERO' && proxyEmpresa;
    try {
      await api.cancelVacante(token, vacanteId, cancelData);
      alert('Oferta de Empleo cancelada exitosamente.');
      if (isProxyMode) {
        const vacs = await api.getEmpresaVacantesById(token, proxyEmpresa.id);
        setProxyEmpresaVacancies(vacs);
      } else {
        const vacs = await api.getVacantes(token);
        setCompanyVacancies(vacs);
      }
    } catch (err: any) {
      alert(err.message || 'Error al cancelar la vacante.');
    }
  };

  const handleReactivarVacante = async (vacanteId: number, reactivarData: { usuario: string }) => {
    const isProxyMode = activeRole === 'CONSEJERO' && proxyEmpresa;
    try {
      await api.reactivarVacante(token, vacanteId, reactivarData);
      alert('Oferta de Empleo reactivada exitosamente.');
      if (isProxyMode) {
        const vacs = await api.getEmpresaVacantesById(token, proxyEmpresa.id);
        setProxyEmpresaVacancies(vacs);
      } else {
        const vacs = await api.getVacantes(token);
        setCompanyVacancies(vacs);
      }
    } catch (err: any) {
      alert(err.message || 'Error al reactivar la vacante.');
    }
  };

  // Acciones del Consejero
  const handleStartAttention = (buscadorId: number, citaId: number) => {
    api.startAttention(token, buscadorId, citaId).then((res) => {
      setCurrentSession({
        ...res,
        citaId
      });
      setSessionAtencionId(res.atencionId);
      setSessionNotes('');
      api.getBuscadorRecommendedForConsejero(token, buscadorId).then(setSessionRecommendations);
      api.getBuscadorPostulacionesForConsejero(token, buscadorId).then(setSessionApplications);
      handleNavigateToManageBuscador(buscadorId);
    });
  };

  const handleFinalizeAttention = (citaId?: number) => {
    if (citaId) {
      api.updateCitaEstatus(token, citaId, 'Atendido').then(() => {
        alert('Atención del buscador finalizada y expediente registrado.');
        setCurrentSession(null);
        setSessionAtencionId(null);
        setSessionNotes('');
        setSessionRecommendations([]);
        setSessionApplications([]);
        api.getCitas(token).then(setCounselorAppointments);
        api.getKPIs(token).then(kpis => {
          setStatsData(prev => ({ ...prev, totalBuscadores: kpis.totalBuscadores?.toLocaleString() || '0', totalVacantes: kpis.totalVacantes?.toLocaleString() || '0', totalVacantesActivas: kpis.totalVacantesActivas?.toLocaleString() || '0', totalColocados: kpis.totalColocados?.toLocaleString() || '0', totalColocadosMes: kpis.totalColocadosMes?.toLocaleString() || '0', tasaColocacion: `${kpis.tasaColocacion || 0}%`, demoBasica: kpis.demoBasica || 0, demoMedia: kpis.demoMedia || 0, demoSuperior: kpis.demoSuperior || 0, colocacionesMensuales: kpis.colocacionesMensuales || prev.colocacionesMensuales }));
        });
      });
    } else {
      setCurrentSession(null);
      setSessionAtencionId(null);
      setSessionNotes('');
      setSessionRecommendations([]);
      setSessionApplications([]);
    }
  };

  

  // Resetear filtros al cambiar de rol
  useEffect(() => {
    setCitasFilterOffice(0);
    setCitasFilterConsejero(undefined);
    setCitasFilterSoloCanalizadas(false);
    const today = new Date().toISOString().split('T')[0];
    setCitasFilterDateStart(today);
    setCitasFilterDateEnd(today);
  }, [activeRole]);

  // Función para recargar citas respetando los filtros activos
  const refreshAppointments = async () => {
    if (!token || activeRole === 'VISITOR') return;
    if (activeRole !== 'CONSEJERO' && activeRole !== 'BUSCADOR' && activeRole !== 'CALL_CENTER' && activeRole !== 'ADMIN') return;

    const filters: any = {};
    if (activeRole === 'CONSEJERO' || activeRole === 'CALL_CENTER' || activeRole === 'ADMIN') {
      filters.cveUnOperativa = citasFilterOffice !== undefined ? citasFilterOffice : 0;
      
      const defaultConsejero = (userInfo?.idRol && userInfo?.idRol >= 2 && userInfo?.idRol <= 6) ? userInfo?.id : 0;
      filters.cveConsejeroAsignado = citasFilterConsejero !== undefined ? citasFilterConsejero : defaultConsejero;
      filters.soloCanalizadas = citasFilterSoloCanalizadas;
      
      if (citasFilterDateStart) filters.fechaInicio = citasFilterDateStart;
      if (citasFilterDateEnd) filters.fechaFin = citasFilterDateEnd;
    }

    try {
      const data = await api.getCitas(token, filters);
      setCounselorAppointments(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error("Error loading appointments:", e);
      setCounselorAppointments([]);
    }
  };

  // Cargar citas de forma reactiva según los filtros
  useEffect(() => {
    refreshAppointments();
  }, [activeRole, token, citasFilterOffice, citasFilterConsejero, citasFilterSoloCanalizadas, citasFilterDateStart, citasFilterDateEnd, userInfo]);

  // Cargar datos según el rol activo
  useEffect(() => {
    const p = window.location.pathname;
    const isPublicRoute =
      p.includes('/oferta/') ||
      p.includes('/postulacion/') ||
      p.includes('/vacantes') ||
      p.includes('/publicar-oferta') ||
      p.includes('/seguimiento-empresa') ||
      p.includes('/imprimir-talon/');

    if (!token || activeRole === 'VISITOR' || isPublicRoute) {
      setSeekerProfile(null);
      setSeekerJobs([]);
      setSeekerApplications([]);
      setCompanyVacancies([]);
      setCompanyApplicants([]);
      setCounselorAppointments([]);
      setAllVacancies([]);
      setReportsData(null);
      setGamificationProfile(null);
      setGamificationLeaderboard([]);
      setUsersList([]);
      setSessionRecommendations([]);
      setSessionApplications([]);
      return;
    }

    // Cargar catálogos para el agendamiento de citas con validación de arreglos
    api.getCentrosAtencion(token)
      .then(data => setCentrosAtencion(Array.isArray(data) ? data.filter(Boolean) : []))
      .catch(e => { console.error("Error loading centers", e); setCentrosAtencion([]); });
    api.getProgramasCitas(token)
      .then(data => setProgramasCitas(Array.isArray(data) ? data.filter(Boolean) : []))
      .catch(e => { console.error("Error loading programs", e); setProgramasCitas([]); });
    api.getOrigenesCitas(token)
      .then(data => setOrigenesCitas(Array.isArray(data) ? data.filter(Boolean) : []))
      .catch(e => { console.error("Error loading origins", e); setOrigenesCitas([]); });
    api.getEstatusCitas(token)
      .then(data => setEstatusCitas(Array.isArray(data) ? data.filter(Boolean) : []))
      .catch(e => { console.error("Error loading status", e); setEstatusCitas([]); });

    if (activeRole === 'BUSCADOR') {
      api.getBuscadorProfile(token).then(setSeekerProfile);
      api.getRecommendedJobs(token).then(setSeekerJobs);
      api.getPostulaciones(token).then(setSeekerApplications);
    } else if (activeRole === 'EMPRESA') {
      let jwtRole = '';
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        jwtRole = String(
          payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ||
          payload.role ||
          payload.rol ||
          ''
        ).toUpperCase();
      } catch {
        jwtRole = '';
      }
      const userRoleUpper = (jwtRole || userInfo?.rol || userInfo?.role || '').toUpperCase();
      const isEmpresaReal = userRoleUpper === 'EMPRESA';
      if (proxyEmpresa) {
        api.getEmpresaVacantesById(token, proxyEmpresa.id || proxyEmpresa.cveEmpresa).then(setCompanyVacancies).catch(e => console.error(e));
        api.getEmpresaPostulantesById(token, proxyEmpresa.id || proxyEmpresa.cveEmpresa).then(setCompanyApplicants).catch(e => console.error(e));
      } else if (isEmpresaReal) {
        api.getCompanyProfile(token)
          .then(profile => {
            if (profile) {
              const mapped = {
                id: profile.cveEmpresa,
                nombre: profile.nombre || '',
                rfc: profile.rfc || '',
                correo: profile.email || '',
                telefono: profile.telefono || '',
                password: profile.password || '',
                cveEstados: profile.cveEstados || 30,
                cveMunicipios: profile.cveMunicipios || 1,
                cveLocalidad: profile.cveLocalidad || 1,
                direccion: profile.direccion || '',
                numExterior: profile.numExterior || '',
                cp: profile.codigoPostal || '',
                codigoPostal: profile.codigoPostal || '',
                cveActividad: profile.cveActividad || 1,
                cveNoTrab: profile.cveNoTrab || 1,
                contactoNombre: profile.psServicio || '',
                contactoPuesto: profile.puestoPSS || '',
                entrevistaNombre: profile.entrevistador || '',
                entrevistaPuesto: profile.puestoEntr || '',
                horarioEntrevista: profile.horarioEntr || '',
                diasEntrevista: profile.diaEntr || '',
                folioSne: profile.folioSIISNE || '',
                folioSIISNE: profile.folioSIISNE || '',
                estado: profile.estado || '',
                municipio: profile.municipio || '',
                colonia: profile.colonia || ''
              };
              setCompanyProfile(mapped);
              localStorage.setItem('sivilab_company_profile', JSON.stringify(mapped));
            }
          })
          .catch(e => console.error("Error loading own company profile:", e));
        api.getVacantes(token).then(setCompanyVacancies).catch(e => console.error(e));
        api.getPostulantes(token).then(setCompanyApplicants).catch(e => console.error(e));
      }
    } else if (activeRole === 'CONSEJERO' || activeRole === 'COORDINADOR') {
      api.getVacantes(token).then(setAllVacancies).catch(e => console.error(e));
      api.getRecentBuscadores(token).then(setRecentBuscadores).catch(e => console.error(e));
      api.getRecentEmpresas(token).then(setRecentEmpresas).catch(e => console.error(e));
      api.getGamificationProfile(token).then(setGamificationProfile).catch(e => console.error(e));
      api.getGamificationLeaderboard(token).then(setGamificationLeaderboard).catch(e => console.error(e));
      setCurrentSession(null);
      setSessionRecommendations([]);
      setSessionApplications([]);
    } else if (activeRole === 'ESTADISTICA') {
      api.getReports(token).then(setReportsData).catch(e => console.error(e));
    } else if (activeRole === 'ADMIN') {
      api.getUsuarios(token).then(setUsersList).catch(e => console.error(e));
    }
  }, [activeRole, token, proxyEmpresa]);

  // Sync companyProfile and fetch vacancies when proxyEmpresa changes
  useEffect(() => {
    if (proxyEmpresa) {
      setCompanyProfile({
        id: proxyEmpresa.cveEmpresa || proxyEmpresa.id,
        nombre: proxyEmpresa.nombre || proxyEmpresa.razonSocial || '',
        rfc: proxyEmpresa.rfc || '',
        correo: proxyEmpresa.email || proxyEmpresa.correo || '',
        telefono: proxyEmpresa.telefono || '',
        password: proxyEmpresa.password || '',
        cveEstados: proxyEmpresa.cveEstados || 30,
        cveMunicipios: proxyEmpresa.cveMunicipios || 1,
        cveLocalidad: proxyEmpresa.cveLocalidad || 1,
        direccion: proxyEmpresa.direccion || '',
        numExterior: proxyEmpresa.numExterior || '',
        cp: proxyEmpresa.codigoPostal || proxyEmpresa.cp || '',
        codigoPostal: proxyEmpresa.codigoPostal || proxyEmpresa.cp || '',
        cveActividad: proxyEmpresa.cveActividad || 1,
        cveNoTrab: proxyEmpresa.cveNoTrab || 1,
        contactoNombre: proxyEmpresa.psServicio || '',
        contactoPuesto: proxyEmpresa.puestoPSS || '',
        entrevistaNombre: proxyEmpresa.entrevistador || '',
        entrevistaPuesto: proxyEmpresa.puestoEntr || '',
        horarioEntrevista: proxyEmpresa.horarioEntr || '',
        diasEntrevista: proxyEmpresa.diaEntr || '',
        folioSne: proxyEmpresa.folioSIISNE || '',
        folioSIISNE: proxyEmpresa.folioSIISNE || '',
        estado: proxyEmpresa.estado || '',
        municipio: proxyEmpresa.municipio || '',
        colonia: proxyEmpresa.colonia || ''
      });
      api.getEmpresaVacantesById(token, proxyEmpresa.id || proxyEmpresa.cveEmpresa).then(setCompanyVacancies).catch(e => console.error(e));
      api.getEmpresaPostulantesById(token, proxyEmpresa.id || proxyEmpresa.cveEmpresa).then(setCompanyApplicants).catch(e => console.error(e));
    } else {
      const saved = localStorage.getItem('sivilab_company_profile');
      if (saved) {
        setCompanyProfile(JSON.parse(saved));
      } else {
        setCompanyProfile({
          nombre: 'Logística de México S.A.',
          rfc: 'LMX950412KH2',
          folioSne: 'EMP-2409',
          telefono: '55-1234-5678',
          direccion: 'Av. Paseo de la Reforma 250, Juárez, CDMX',
          sector: 'Logística y Transporte',
          correo: 'contacto@logisticademexico.com',
          contactoNombre: 'Juan Pérez',
          contactoPuesto: 'Gerente de Recursos Humanos',
          entrevistaNombre: 'Ana Gómez',
          entrevistaPuesto: 'Coordinadora de Selección',
          horarioEntrevista: '09:00 a 13:00',
          diasEntrevista: 'Lunes a Viernes',
          estado: 'Veracruz',
          municipio: 'Coatzacoalcos',
          colonia: 'Centro',
          calleNum: 'Juárez 123',
          telVacante: '921-123-4567',
          correoVacante: 'reclutamiento@logisticademexico.com'
        });
      }
    }
  }, [proxyEmpresa, token, activeRole]);

  const refreshSeguimientoData = (officeId?: number, monthStr?: string) => {
    if (!token || (activeRole !== 'CONSEJERO' && activeRole !== 'CALL_CENTER')) return;
    const targetOffice = officeId !== undefined ? officeId : seguimientoFilterOffice;
    const targetMonth = monthStr !== undefined ? monthStr : seguimientoFilterMonth;
    api.getSeguimientoVinculados(token, targetOffice, targetMonth).then(setSeguimientoVinculados).catch(e => console.error("Error refreshing vinculados:", e));
    api.getSeguimientoSinVinculacion(token, targetOffice, targetMonth).then(setSeguimientoSinVinculacion).catch(e => console.error("Error refreshing sin vinculacion:", e));
    api.getSeguimientoMas1MesSinVinculacion(token, targetOffice, targetMonth).then(setSeguimientoMas1MesSinVinculacion).catch(e => console.error("Error refreshing mas 1 mes sin vinculacion:", e));
    
    api.getSeguimientoCitadosSinAtencion(token, targetOffice, targetMonth).then(setSeguimientoSinAtencion).catch(e => console.error("Error refreshing citados sin atencion:", e));
  };

  // Cargar eventos dinámicamente según el centro de atención y programa elegidos
  useEffect(() => {
    if (!token || activeRole === 'VISITOR') return;

    api.getEventosCitas(token, citaForm.cveUnOperativa, citaForm.cveTipoCita)
      .then(setEventosCitas)
      .catch(e => console.error("Error loading events dynamically", e));
  }, [token, activeRole, citaForm.cveUnOperativa, citaForm.cveTipoCita]);

  // Cargar consejeros dinámicamente según el centro de atención elegido
  useEffect(() => {
    if (!token || activeRole === 'VISITOR') return;
    if (activeRole !== 'CONSEJERO' && activeRole !== 'BUSCADOR' && activeRole !== 'CALL_CENTER') return;

    api.getConsejerosEmpleo(token, citaForm.cveUnOperativa)
      .then((counselors) => {
        setAvailableCounselors(counselors || []);
        if (counselors && counselors.length > 0) {
          const exists = counselors.some(c => c.id === citaForm.cveUserConsejero);
          if (!exists) {
            setCitaForm(prev => ({ ...prev, cveUserConsejero: 0 }));
          }
        } else {
          setCitaForm(prev => ({ ...prev, cveUserConsejero: 0 }));
        }
      })
      .catch(e => {
        console.error("Error loading counselors dynamically", e);
        setAvailableCounselors([]);
        setCitaForm(prev => ({ ...prev, cveUserConsejero: 0 }));
      });
  }, [token, activeRole, citaForm.cveUnOperativa]);

  const calculatedUserType = userInfo?.userType || (activeRole === 'BUSCADOR' ? 'BUSCADOR' : activeRole === 'EMPRESA' ? 'EMPRESA' : (activeRole !== 'VISITOR' ? 'INTERNAL' : 'VISITOR'));

  return (
    <AppContext.Provider value={{
      token, setToken,
      userInfo, setUserInfo,
      userType: calculatedUserType,
      activeRole, setActiveRole,
      showLoginModal, setShowLoginModal,
      loginForm, setLoginForm,
      loginError, setLoginError,
      loginLoading, setLoginLoading,
      handleLoginSubmit,
      handleBuscadorOtpSuccess,
      handleAdminOtpSuccess,
      handleRoleSwitch,
      handleDownloadReport,
      handleNavToRole,
      statsData, setStatsData,
      seekerProfile, setSeekerProfile,
      seekerJobs, setSeekerJobs,
      seekerApplications, setSeekerApplications,
      companyVacancies, setCompanyVacancies,
      companyApplicants, setCompanyApplicants,
      newVacancyForm, setNewVacancyForm,
      showNewVacancyModal, setShowNewVacancyModal,
      counselorAppointments, setCounselorAppointments,
      refreshAppointments,
      citasFilterOffice, setCitasFilterOffice,
      citasFilterConsejero, setCitasFilterConsejero,
      citasFilterSoloCanalizadas, setCitasFilterSoloCanalizadas,
      citasFilterDateStart, setCitasFilterDateStart,
      citasFilterDateEnd, setCitasFilterDateEnd,
      currentSession, setCurrentSession,
      sessionNotes, setSessionNotes,
      sessionAtencionId, setSessionAtencionId,
      sessionRecommendations, setSessionRecommendations,
      sessionApplications, setSessionApplications,
      reportsData, setReportsData,
      gamificationProfile, setGamificationProfile,
      gamificationLeaderboard, setGamificationLeaderboard,
      allVacancies, setAllVacancies,
      showEditProfileModal, setShowEditProfileModal,
      editProfileForm, setEditProfileForm,
      showNewCitaModal, setShowNewCitaModal,
      citaForm, setCitaForm,
      buscadorSearch, setBuscadorSearch,
      buscadorSearchResults, setBuscadorSearchResults,
      availableCounselors, setAvailableCounselors,
      centrosAtencion, setCentrosAtencion,
      programasCitas, setProgramasCitas,
      eventosCitas, setEventosCitas,
      origenesCitas, setOrigenesCitas,
      estatusCitas, setEstatusCitas,
      consejeroTab, setConsejeroTab,
      consejeroSubView, setConsejeroSubView,
      proxyBuscador, setProxyBuscador,
      proxyBuscadorJobs, setProxyBuscadorJobs,
      proxyBuscadorApplications, setProxyBuscadorApplications,
      proxyBuscadorAppointments, setProxyBuscadorAppointments,
      proxyEmpresa, setProxyEmpresa,
      proxyEmpresaVacancies, setProxyEmpresaVacancies,
      proxyEmpresaApplicants, setProxyEmpresaApplicants,
      empresaSearch, setEmpresaSearch,
      empresaSearchResults, setEmpresaSearchResults,
      recentBuscadores, setRecentBuscadores,
      recentEmpresas, setRecentEmpresas,
      handleSearchBuscadores,
      handleSearchEmpresas,
      handleSelectProxyBuscador,
      handleSelectProxyEmpresa,
      isLoadingProxyEmpresa,
      isLoadingProxyBuscador,
      handleNavigateToManageBuscador,
      handleCreateCitaSubmit,
      isCreatingCita,
      handleUpdateProfile,
      isSavingProfile,
      appToastMessage,
      usersList, setUsersList, fetchUsers,
      userSearchQuery, setUserSearchQuery,
      userTypeFilter, setUserTypeFilter,
      showCreateUserModal, setShowCreateUserModal,
      createUserForm, setCreateUserForm,
      showResetPasswordModal, setShowResetPasswordModal,
      resetPasswordForm, setResetPasswordForm,
      handleCreateUser,
      handleToggleUserStatus,
      handleResetPassword,
      handleUpdatePostulacionEstatus,
      editingVacancyId, setEditingVacancyId,
      handleCancelVacante,
      handleReactivarVacante,
      handleCreateVacante,
      handleStartAttention,
      empresaTab,
      setEmpresaTab,
      companyProfile,
      setCompanyProfile,
      handleUpdateCompanyProfile,
      resetNewVacancyForm,
      handleFinalizeAttention,
      seguimientoVinculados, setSeguimientoVinculados,
      seguimientoSinVinculacion, setSeguimientoSinVinculacion,
      seguimientoSinAtencion, setSeguimientoSinAtencion,
      seguimientoMas1MesSinVinculacion, setSeguimientoMas1MesSinVinculacion,
      refreshSeguimientoData,
      seguimientoFilterOffice, setSeguimientoFilterOffice,
      seguimientoFilterMonth, setSeguimientoFilterMonth,
      catalogs, loadCatalogs,
      palette, setPalette,
      hasPermission: (tarea: string) => {
        if (userInfo?.idRol === 1 || userInfo?.rol === 'ADMINISTRADOR' || userInfo?.rol === 'ADMIN') return true;
        return userInfo?.tareas?.includes(tarea) ?? false;
      }
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => useContext(AppContext);

