// frontend/src/services/api.ts

const API_BASE_URL = import.meta.env.PROD ? '/sivilab/backend/api' : 'http://localhost:5128/api';

let isRefreshing = false;
let refreshSubscribers: ((newToken: string | null) => void)[] = [];

function onTokenRefreshed(newToken: string | null) {
  refreshSubscribers.forEach((cb) => cb(newToken));
  refreshSubscribers = [];
}

function addRefreshSubscriber(cb: (newToken: string | null) => void) {
  refreshSubscribers.push(cb);
}

async function tryRefreshToken(): Promise<string | null> {
  const currentToken = localStorage.getItem('sivilab_token');
  const currentRefreshToken = localStorage.getItem('sivilab_refresh_token');

  if (!currentToken || !currentRefreshToken) {
    return null;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        accessToken: currentToken,
        refreshToken: currentRefreshToken
      })
    });

    if (!res.ok) {
      return null;
    }

    const data = await res.json();
    if (data.accessToken && data.refreshToken) {
      localStorage.setItem('sivilab_token', data.accessToken);
      localStorage.setItem('sivilab_refresh_token', data.refreshToken);
      window.dispatchEvent(new CustomEvent('auth_token_refreshed', { detail: { token: data.accessToken } }));
      return data.accessToken;
    }
    return null;
  } catch (err) {
    console.warn('[Auth] Error al renovar token:', err);
    return null;
  }
}

// Helper genérico para peticiones HTTP reales con auto-renovación silenciosa
async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {},
  isRetry = false
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  let headers = {
    'Content-Type': 'application/json',
    ...options.headers
  } as Record<string, string>;

  // Inyectar token de autenticación automáticamente desde localStorage si no viene explícito
  if (!headers['Authorization']) {
    const savedToken = localStorage.getItem('sivilab_token');
    if (savedToken) {
      headers['Authorization'] = `Bearer ${savedToken}`;
    }
  }

  if (isRetry) {
    const freshToken = localStorage.getItem('sivilab_token');
    if (freshToken) {
      headers['Authorization'] = `Bearer ${freshToken}`;
    }
  }

  const response = await fetch(url, {
    ...options,
    headers
  });

  if (!response.ok) {
    // Si la sesión expiró (401) y no es una ruta de auth o un reintento, intentamos renovar silenciosamente
    if (response.status === 401 && !isRetry && !endpoint.includes('/auth/login') && !endpoint.includes('/auth/refresh')) {
      const refreshToken = localStorage.getItem('sivilab_refresh_token');
      if (refreshToken) {
        if (!isRefreshing) {
          isRefreshing = true;
          const newToken = await tryRefreshToken();
          isRefreshing = false;
          onTokenRefreshed(newToken);

          if (newToken) {
            return fetchApi<T>(endpoint, options, true);
          } else {
            // El refresh token tampoco es válido o la sesión fue invalidada en otro dispositivo
            localStorage.removeItem('sivilab_token');
            localStorage.removeItem('sivilab_refresh_token');
            window.dispatchEvent(new Event('auth_unauthorized'));
          }
        } else {
          return new Promise<T>((resolve, reject) => {
            addRefreshSubscriber((newToken) => {
              if (newToken) {
                fetchApi<T>(endpoint, options, true).then(resolve).catch(reject);
              } else {
                reject(new Error('Sesión expirada. Inicia sesión nuevamente.'));
              }
            });
          });
        }
      } else {
        localStorage.removeItem('sivilab_token');
        localStorage.removeItem('sivilab_refresh_token');
        window.dispatchEvent(new Event('auth_unauthorized'));
      }
    }

    const errText = await response.text();
    throw new Error(`API Error (${response.status}): ${errText || response.statusText}`);
  }

  if (response.status === 204) {
    return {} as T;
  }

  const text = await response.text();
  if (!text || text.trim() === '') {
    return {} as T;
  }

  try {
    return JSON.parse(text);
  } catch {
    return text as unknown as T;
  }
}

// ----------------------------------------------------
// EXPORTACIÓN DE SERVICIOS
// ----------------------------------------------------

export const api = {
  baseUrl: API_BASE_URL,
  assetsUrl: API_BASE_URL.replace('/api', ''),
  
  // Renovación de sesión en segundo plano
  async refreshToken() {
    return tryRefreshToken();
  },
  // 1. Estadísticas y KPIs
  async getKPIs(token?: string) {
    if (token) {
      return fetchApi<any>('/estadistica/kpis', {
        headers: { Authorization: `Bearer ${token}` }
      });
    }
    return fetchApi<any>('/estadistica/kpis');
  },

  async getReports(token: string) {
    return fetchApi<any>('/estadistica/reports', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  // 1.2 Gamificación
  async getGamificationProfile(token: string) {
    return fetchApi<any>('/gamificacion/me', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async getGamificationLeaderboard(token: string) {
    return fetchApi<any[]>('/gamificacion/leaderboard', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async getAdminGamificacionStats(token: string, params?: { startDate?: string; endDate?: string; activo?: string }) {
    let query = '';
    if (params) {
      const urlParams = new URLSearchParams();
      if (params.startDate) urlParams.append('startDate', params.startDate);
      if (params.endDate) urlParams.append('endDate', params.endDate);
      if (params.activo) urlParams.append('activo', params.activo);
      query = '?' + urlParams.toString();
    }
    return fetchApi<any>(`/gamificacion/admin/consejeros${query}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  // 1.3 Notificaciones
  async getNotificacionesConsejero(token: string) {
    return fetchApi<any[]>('/notificaciones/consejeros', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async markNotificacionLeida(token: string, id: number) {
    return fetchApi<any>(`/notificaciones/consejeros/${id}/leer`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async markTodasNotificacionesLeidas(token: string) {
    return fetchApi<any>('/notificaciones/consejeros/leer-todas', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async getNotificacionesResumen(token?: string, filters?: {
    periodo?: string;
    mes?: string;
    fechaInicio?: string;
    fechaFin?: string;
    consejeroId?: number;
  }) {
    const params = new URLSearchParams();
    if (filters?.periodo) params.append('periodo', filters.periodo);
    if (filters?.mes) params.append('mes', filters.mes);
    if (filters?.fechaInicio) params.append('fechaInicio', filters.fechaInicio);
    if (filters?.fechaFin) params.append('fechaFin', filters.fechaFin);
    if (filters?.consejeroId) params.append('consejeroId', filters.consejeroId.toString());
    const query = params.toString() ? `?${params.toString()}` : '';

    return fetchApi<{
      citasVencidas: number;
      postulacionesSinSeg: number;
      ofertasSinPostulantes: number;
      psicometriaCount: number;
      notificacionesNoLeidas?: number;
      totalAlertas: number;
      esAdmin?: boolean;
      consejeroId?: number | null;
      fechaInicio?: string;
      fechaFin?: string;
    }>(`/notificaciones/resumen-alertas${query}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined
    });
  },
  async getAlertasSistema(token?: string, filters?: {
    tipo?: string;
    periodo?: string;
    mes?: string;
    fechaInicio?: string;
    fechaFin?: string;
    consejeroId?: number;
    consejero?: string;
    top?: number;
  }) {
    const params = new URLSearchParams();
    if (filters?.tipo && filters.tipo !== 'ALL') params.append('tipo', filters.tipo);
    if (filters?.periodo) params.append('periodo', filters.periodo);
    if (filters?.mes) params.append('mes', filters.mes);
    if (filters?.fechaInicio) params.append('fechaInicio', filters.fechaInicio);
    if (filters?.fechaFin) params.append('fechaFin', filters.fechaFin);
    if (filters?.consejeroId) params.append('consejeroId', filters.consejeroId.toString());
    if (filters?.consejero) params.append('consejero', filters.consejero);
    if (filters?.top) params.append('top', filters.top.toString());
    const queryString = params.toString() ? `?${params.toString()}` : '';
    return fetchApi<any[]>(`/notificaciones/alertas-sistema${queryString}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined
    });
  },
  async enviarGuiaPsicometria(token: string, payload: { seekerId: number; email?: string; tipoPrueba?: string }) {
    return fetchApi<{ message: string; destinatario: string; candidato: string }>('/notificaciones/enviar-guia-psicometria', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });
  },
  async marcarGuiaEnviada(token: string, payload: { seekerId: number; email?: string }) {
    return fetchApi<{ message: string; seekerId: number }>('/notificaciones/marcar-guia-enviada', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });
  },

  // 1.4 Chat Interno y Retroalimentación entre Consejeros
  async getChatMensajes(token: string, filters?: { destinatarioId?: number; canal?: string; top?: number }) {
    const params = new URLSearchParams();
    if (filters?.destinatarioId !== undefined && filters.destinatarioId !== null) {
      params.append('destinatarioId', filters.destinatarioId.toString());
    }
    if (filters?.canal) params.append('canal', filters.canal);
    if (filters?.top) params.append('top', filters.top.toString());
    const query = params.toString() ? `?${params.toString()}` : '';

    return fetchApi<any[]>(`/chat/mensajes${query}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async sendChatMensaje(token: string, data: { destinatarioId?: number; asunto?: string; mensaje: string }) {
    return fetchApi<any>('/chat/mensajes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
  },

  async markChatMensajeLeido(token: string, id: number) {
    return fetchApi<any>(`/chat/mensajes/${id}/leer`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async markChatConversacionLeida(token: string, remitenteId: number) {
    return fetchApi<any>(`/chat/conversacion/${remitenteId}/leer`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getChatConsejeros(token: string) {
    return fetchApi<any[]>('/chat/consejeros', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getChatResumenNoLeidos(token: string) {
    return fetchApi<{ totalNoLeidos: number; ultimosMensajes: any[] }>('/chat/resumen-no-leidos', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  // 1.5 Catálogos Generales
  async getCatPaises() {
    return fetchApi<any[]>('/catalogos-generales/paises');
  },
  async getCatEscolaridad() {
    return fetchApi<any[]>('/catalogos-generales/escolaridad');
  },
  async getCatSituacionMigratoria() {
    return fetchApi<any[]>('/catalogos-generales/situacion-migratoria');
  },
  async getCatCompetencias() {
    return fetchApi<any[]>('/catalogos-generales/competencias');
  },
  async getCatExperiencias() {
    return fetchApi<any[]>('/catalogos-generales/experiencia');
  },
  async getCatIdiomas() {
    return fetchApi<any[]>('/catalogos-generales/idiomas');
  },
  async getCatIdiomaNiveles() {
    return fetchApi<any[]>('/catalogos-generales/idioma-niveles');
  },
  async getCatDiscapacidades() {
    return fetchApi<any[]>('/catalogos-generales/discapacidades');
  },
  async getCatTipoVacantes() {
    return fetchApi<any[]>('/catalogos-generales/tipo-vacante');
  },
  async getCatOrigenVacantes() {
    return fetchApi<any[]>('/catalogos-generales/origen-vacante');
  },
  async getCatTurnos() {
    return fetchApi<any[]>('/catalogos-generales/turnos');
  },
  async getCatTipoContratos() {
    return fetchApi<any[]>('/catalogos-generales/tipo-contrato');
  },
  async getCatConstancias() {
    return fetchApi<any[]>('/catalogos-generales/constancia-documento');
  },
  async getCatExperienciaPuestos() {
    return fetchApi<any[]>('/catalogos-generales/experiencia-puesto');
  },


  // 2. Autenticación
  async requestAdminCode(email: string) {
    const response = await fetch(`${API_BASE_URL}/adminauth/request-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    if (!response.ok) {
      const errText = await response.text();
      let errMsg = 'Error al enviar código.';
      try { const p = JSON.parse(errText); if (p.error) errMsg = p.error; } catch {}
      throw new Error(errMsg);
    }
    return response.json();
  },

  async verifyAdminCode(email: string, code: string) {
    const response = await fetch(`${API_BASE_URL}/adminauth/verify-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code })
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const errMsg = data?.message || data?.error || 'Código incorrecto.';
      const err: any = new Error(errMsg);
      if (response.status === 403 || errMsg.toLowerCase().includes('horario')) {
        err.isScheduleRestriction = true;
      }
      throw err;
    }
    if (data && data.success === false) {
      const err: any = new Error(data.message || 'Acceso fuera de horario.');
      err.isScheduleRestriction = data.isScheduleRestriction ?? true;
      throw err;
    }
    return data;
  },

  async login(usernameOrEmail: string, password: string, type: 'internal' | 'buscador' | 'empresa') {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usernameOrEmail, password, type: type.toUpperCase() })
    });

    if (!response.ok) {
      const errText = await response.text();
      let errMsg = 'Credenciales inválidas';
      try {
        const parsed = JSON.parse(errText);
        if (parsed.error) errMsg = parsed.error;
      } catch {}
      throw new Error(errMsg);
    }

    return await response.json();
  },

  // 3. Buscador
  async getBuscadorProfile(token: string, seekerId?: number) {
    let url = '/buscadores/profile';
    if (seekerId) url += `?seekerId=${seekerId}`;
    return fetchApi<any>(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getSeekerProfileById(token: string, id: number) {
    return this.getBuscadorProfile(token, id);
  },

  async getBuscadorRecommendedForConsejero(token: string, seekerId: number) {
    return fetchApi<any[]>(`/consejeros/buscadores/${seekerId}/recommended`, {
      headers: { Authorization: `Bearer ${token}` }
    }).catch(() => []);
  },

  async getBuscadorMatchSpecificVacancy(token: string, seekerId: number, folio: string) {
    return fetchApi<any>(`/consejeros/buscadores/${seekerId}/match-vacante/${folio}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async buscarVacantesMatch(token: string, seekerId: number, query: string) {
    return fetchApi<any[]>(`/consejeros/buscadores/${seekerId}/buscar-vacantes-match?q=${encodeURIComponent(query)}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getBuscadorPostulacionesForConsejero(token: string, seekerId: number) {
    return fetchApi<any[]>(`/consejeros/buscadores/${seekerId}/postulaciones`, {
      headers: { Authorization: `Bearer ${token}` }
    }).catch(() => []);
  },

  async updateProfile(token: string, data: any) {
    const sanitizeNum = (val: any) => {
      if (val === '' || val === null || val === undefined) return null;
      const num = Number(val);
      return isNaN(num) ? null : num;
    };

    const sanitizedData = {
      ...data,
      publicarBUE: data.publicarBUE !== undefined ? Boolean(data.publicarBUE) : false,
      cveEstado: sanitizeNum(data.cveEstado),
      cveMunicipio: sanitizeNum(data.cveMunicipio),
      cveEscolaridad: sanitizeNum(data.cveEscolaridad),
      ingresomensual: sanitizeNum(data.ingresomensual),
      cveSexo: sanitizeNum(data.cveSexo),
      cveEdoCivil: sanitizeNum(data.cveEdoCivil),
      cveNacionalidad: sanitizeNum(data.cveNacionalidad),
      cvePaisOrigen: sanitizeNum(data.cvePaisOrigen),
      cveSituacionMigratoria: sanitizeNum(data.cveSituacionMigratoria),
      cveLicenciaManejo: sanitizeNum(data.cveLicenciaManejo),
      cveEscuela: sanitizeNum(data.cveEscuela),
      cveCarreras: sanitizeNum(data.cveCarreras),
      edad: sanitizeNum(data.edad),
      dependientes: sanitizeNum(data.dependientes),
      mayores: sanitizeNum(data.mayores),
      menores: sanitizeNum(data.menores),
      cveTipoAE: sanitizeNum(data.cveTipoAE),
      cveGrupoAE: sanitizeNum(data.cveGrupoAE)
    };

    const response = await fetch(`${API_BASE_URL}/buscadores/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(sanitizedData)
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al actualizar el perfil.');
    }
    return await response.json();
  },

  async getBuscadorByCurp(token: string, curp: string) {
    return fetchApi<any>(`/buscadores/curp/${curp}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async createBuscadorPreRegistro(token: string, data: any) {
    const sanitizeNum = (val: any) => {
      if (val === '' || val === null || val === undefined) return null;
      const num = Number(val);
      return isNaN(num) ? null : num;
    };

    const payload = {
      ...data,
      publicarBUE: data.publicarBUE !== undefined ? Boolean(data.publicarBUE) : false,
      cveNacionalidad: sanitizeNum(data.cveNacionalidad),
      cvePaisOrigen: sanitizeNum(data.cvePaisOrigen),
      cveSituacionMigratoria: sanitizeNum(data.cveSituacionMigratoria),
      cveSexo: sanitizeNum(data.cveSexo),
      cveEscolaridad: sanitizeNum(data.cveEscolaridad)
    };

    const response = await fetch(`${API_BASE_URL}/buscadores/preregistro`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'Error al registrar candidato');
    }
    return response.json();
  },

  async updateBuscador(token: string, id: number, data: any) {
    const sanitizeNum = (val: any) => {
      if (val === '' || val === null || val === undefined) return null;
      const num = Number(val);
      return isNaN(num) ? null : num;
    };

    const sanitizedData = {
      ...data,
      publicarBUE: data.publicarBUE !== undefined ? Boolean(data.publicarBUE) : false,
      cveEstado: sanitizeNum(data.cveEstado),
      cveMunicipio: sanitizeNum(data.cveMunicipio),
      cveEscolaridad: sanitizeNum(data.cveEscolaridad),
      ingresomensual: sanitizeNum(data.ingresomensual),
      cveSexo: sanitizeNum(data.cveSexo),
      cveEdoCivil: sanitizeNum(data.cveEdoCivil),
      cveNacionalidad: sanitizeNum(data.cveNacionalidad),
      cvePaisOrigen: sanitizeNum(data.cvePaisOrigen),
      cveSituacionMigratoria: sanitizeNum(data.cveSituacionMigratoria),
      cveLicenciaManejo: sanitizeNum(data.cveLicenciaManejo),
      cveEscuela: sanitizeNum(data.cveEscuela),
      cveCarreras: sanitizeNum(data.cveCarreras),
      edad: sanitizeNum(data.edad),
      dependientes: sanitizeNum(data.dependientes),
      mayores: sanitizeNum(data.mayores),
      menores: sanitizeNum(data.menores),
      cveTipoAE: sanitizeNum(data.cveTipoAE),
      cveGrupoAE: sanitizeNum(data.cveGrupoAE)
    };

    const response = await fetch(`${API_BASE_URL}/buscadores/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(sanitizedData)
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al actualizar el buscador.');
    }
    return await response.json();
  },

  async getRecommendedJobs(token: string) {
    return fetchApi<any[]>('/buscadores/recommended', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async postularse(token: string, vacanteId: number) {
    const response = await fetch(`${API_BASE_URL}/buscadores/postular`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ vacanteId })
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al postularse.');
    }
    return await response.json();
  },

  async getCatClasificacionOcupacion(token: string) {
    const response = await fetch(`${API_BASE_URL}/catalogos/clasificacion-ocupaciones`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!response.ok) throw new Error("Error fetching clasificaciones");
    return response.json();
  },

  async getDetalleClasificacionOcupacion(token: string, cveClasificacion: number) {
    const response = await fetch(`${API_BASE_URL}/catalogos/detalle-ocupaciones/${cveClasificacion}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!response.ok) throw new Error("Error fetching detalles de ocupacion");
    return response.json();
  },

  async getInclusividadSugerencia(token: string, query: string) {
    const response = await fetch(`${API_BASE_URL}/inclusividad/sugerir-titulo?query=${encodeURIComponent(query)}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!response.ok) throw new Error("Error fetching sugerencia inclusiva");
    return response.json();
  },

  async getOcupacionDiccionario(token: string, cveOcupacion: number, query?: string) {
    let url = `${API_BASE_URL}/catalogos/ocupaciones/${cveOcupacion}/sugerencias`;
    if (query) {
      url += `?query=${encodeURIComponent(query)}`;
    }
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!response.ok) throw new Error("Error fetching diccionario ocupacion");
    return response.json();
  },

  async getPostulaciones(token: string) {
    return fetchApi<any[]>('/buscadores/postulaciones', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getSolicitudes(token: string, seekerId: number) {
    return fetchApi<any[]>(`/buscadores/${seekerId}/solicitudes`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async createSolicitud(token: string, seekerId: number, data: any) {
    const response = await fetch(`${API_BASE_URL}/buscadores/${seekerId}/solicitudes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al generar la solicitud.');
    }
    return await response.json();
  },

  // 4. Empresa
  async getVacantes(token: string) {
    return fetchApi<any[]>('/empresas/vacantes', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async cancelVacante(token: string, id: number, data: { fechaCancelacion?: string; usuarioCancelacion?: string; motivoCancelacion: string }) {
    const response = await fetch(`${API_BASE_URL}/empresas/vacantes/${id}/cancelar`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al cancelar la vacante.');
    }
    return await response.json();
  },

  async reactivarVacante(token: string, id: number, data: { usuario: string }) {
    const response = await fetch(`${API_BASE_URL}/empresas/vacantes/${id}/reactivar`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al reactivar la vacante.');
    }
    return await response.json();
  },

  async getVacancyMatchingCandidates(token: string, vacancyId: number) {
    return fetchApi<any[]>(`/empresas/vacantes/${vacancyId}/matching-candidates`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async vincularCandidatoToVacante(token: string, vacancyId: number, seekerId: number) {
    const response = await fetch(`${API_BASE_URL}/empresas/vacantes/${vacancyId}/vincular-candidato`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ seekerId })
    });
    if (!response.ok) {
      const errText = await response.text();
      let parsedMsg = errText;
      try {
        const errJson = JSON.parse(errText);
        parsedMsg = errJson.error || errJson.message || errText;
      } catch {
        // plain text fallback
      }
      throw new Error(parsedMsg || 'Error al vincular el candidato a la vacante.');
    }
    return await response.json();
  },

  async vincularCandidatosBatch(token: string, vacancyId: number, seekerIds: number[]) {
    const response = await fetch(`${API_BASE_URL}/empresas/vacantes/${vacancyId}/vincular-candidatos-batch`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ SeekerIds: seekerIds })
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al vincular lote de candidatos.');
    }
    return await response.json();
  },

  async getCompanyProfileById(token: string, id: number) {
    return fetchApi<any>(`/empresas/${id}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getCompanyProfile(token: string) {
    return fetchApi<any>('/empresas/profile', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async createCompany(token: string, data: any) {
    const response = await fetch(`${API_BASE_URL}/empresas`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al crear la empresa.');
    }
    return await response.json();
  },

  async updateCompanyProfile(token: string, id: number, data: any) {
    const response = await fetch(`${API_BASE_URL}/empresas/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al actualizar la empresa.');
    }
    return await response.json();
  },

  async getRecentEmpresas(token: string) {
    return fetchApi<any[]>('/empresas/recientes', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getRecentBuscadores(token: string) {
    return fetchApi<any[]>('/buscadores/recientes', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async updateOwnCompanyProfile(token: string, data: any) {
    const response = await fetch(`${API_BASE_URL}/empresas/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al actualizar el perfil de empresa.');
    }
    return await response.json();
  },

  async deleteCompany(token: string, id: number) {
    const response = await fetch(`${API_BASE_URL}/empresas/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al eliminar la empresa.');
    }
    return await response.json();
  },

  async getVacanteById(token: string, id: number) {
    return fetchApi<any>(`/empresas/vacantes/${id}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async updateVacante(token: string, id: number, data: any) {
    const response = await fetch(`${API_BASE_URL}/empresas/vacantes/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al actualizar la vacante.');
    }
    return await response.json();
  },

  async deleteVacante(token: string, id: number) {
    const response = await fetch(`${API_BASE_URL}/empresas/vacantes/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al eliminar la vacante.');
    }
    return await response.json();
  },

  async updateVacanteStatus(token: string, id: number, estatus: number) {
    const response = await fetch(`${API_BASE_URL}/empresas/vacantes/${id}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ estatus })
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al actualizar el estatus de la vacante.');
    }
    return await response.json();
  },

  async createVacante(token: string, data: any) {
    const response = await fetch(`${API_BASE_URL}/empresas/vacantes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al crear la vacante.');
    }
    return await response.json();
  },

  async getPostulantes(token: string) {
    return fetchApi<any[]>('/empresas/postulantes', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async updatePostulacionEstatus(token: string, canalizacionId: number, status: number, observacion?: string) {
    const response = await fetch(`${API_BASE_URL}/empresas/postulantes/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ canalizacionId, status, observacion })
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al actualizar el estatus.');
    }
    return await response.json();
  },

  // 5. Consejero
  async getCitas(token: string, filters?: { cveUnOperativa?: number; fechaInicio?: string; fechaFin?: string; seekerId?: number; cveConsejeroAsignado?: number; soloCanalizadas?: boolean }) {
    const params = new URLSearchParams();
    if (filters) {
      if (filters.cveUnOperativa !== undefined && filters.cveUnOperativa > 0) params.append('cveUnOperativa', filters.cveUnOperativa.toString());
      if (filters.fechaInicio) params.append('fechaInicio', filters.fechaInicio);
      if (filters.fechaFin) params.append('fechaFin', filters.fechaFin);
      if (filters.seekerId !== undefined && filters.seekerId > 0) params.append('seekerId', filters.seekerId.toString());
      if (filters.cveConsejeroAsignado !== undefined && filters.cveConsejeroAsignado > 0) params.append('cveConsejero', filters.cveConsejeroAsignado.toString());
      if (filters.soloCanalizadas) params.append('soloCanalizadas', 'true');
    }
    const query = params.toString() ? `?${params.toString()}` : '';
    return fetchApi<any[]>(`/consejeros/citas${query}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getConsejerosEmpleo(token: string, cveUnOperativa?: number, forSupervisors: boolean = false) {
    let query = cveUnOperativa ? `?cveUnOperativa=${cveUnOperativa}` : '?';
    if (forSupervisors) {
      query += query === '?' ? 'forSupervisors=true' : '&forSupervisors=true';
    }
    query = query === '?' ? '' : query;
    return fetchApi<any[]>(`/consejeros/empleo${query}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async searchBuscadores(token: string, query: string) {
    return fetchApi<any[]>(`/consejeros/buscadores?query=${encodeURIComponent(query)}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async createCita(token: string, data: { 
    buscadorId: number; 
    cveHorario: number; 
    fecha: string; 
    cveOrigen: number; 
    cveUserConsejero?: number;
    cveUnOperativa: number;
    cveTipoCita: number;
    chkEvento: number;
    cveEvento?: number;
    cveEstatus: number;
    observaciones?: string;
  }) {
    const response = await fetch(`${API_BASE_URL}/consejeros/citas`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al programar la cita');
    }
    return await response.json();
  },

  async getCentrosAtencion(token: string) {
    return fetchApi<any[]>('/consejeros/catalogos/centros', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getProgramasCitas(token: string) {
    return fetchApi<any[]>('/consejeros/catalogos/programas', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getEventosCitas(token: string, cveUnOperativa?: number, cvePrograma?: number) {
    const params = new URLSearchParams();
    if (cveUnOperativa !== undefined && cveUnOperativa > 0) params.append('cveUnOperativa', cveUnOperativa.toString());
    if (cvePrograma !== undefined && cvePrograma > 0) params.append('cvePrograma', cvePrograma.toString());
    const query = params.toString() ? `?${params.toString()}` : '';
    return fetchApi<any[]>(`/consejeros/catalogos/eventos${query}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getOrigenesCitas(token: string) {
    return fetchApi<any[]>('/consejeros/catalogos/origenes', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getEstatusCitas(token: string) {
    return fetchApi<any[]>('/consejeros/catalogos/estatus', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async updateCitaEstatus(token: string, citaId: number, estatus: string, observaciones?: string) {
    const response = await fetch(`${API_BASE_URL}/consejeros/citas/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ citaId, estatus, observaciones })
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al actualizar el estatus de la cita.');
    }
    return await response.json();
  },

  async cancelarCita(token: string, citaId: number, motivo?: string) {
    const response = await fetch(`${API_BASE_URL}/consejeros/citas/${citaId}/cancelar`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ motivo: motivo || 'Cancelación de cita' })
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al cancelar la cita.');
    }
    return await response.json();
  },

  async eliminarCita(token: string, citaId: number, motivo?: string) {
    const query = motivo ? `?motivo=${encodeURIComponent(motivo)}` : '';
    const response = await fetch(`${API_BASE_URL}/consejeros/citas/${citaId}${query}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al eliminar la cita.');
    }
    return await response.json();
  },

  async startAttention(token: string, buscadorId: number, citaId?: number) {
    const response = await fetch(`${API_BASE_URL}/consejeros/attention/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ buscadorId, citaId })
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al iniciar la atención.');
    }
    return await response.json();
  },

  async saveNotasSession(token: string, atencionId: number, comentarios: string) {
    const response = await fetch(`${API_BASE_URL}/consejeros/attention/notes`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ atencionId, comentarios })
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al guardar notas de sesión.');
    }
    return await response.json();
  },

  async updateMessageConfig(token: string, message: string, enable: boolean) {
    return fetchApi<any>('/configuracion/mensaje-postulacion', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ mensaje: message, habilitarPostulacion: enable })
    });
  },

  async getSmtpConfig(token: string) {
    return fetchApi<any>('/smtp/configuracion', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async updateSmtpConfig(token: string, payload: any) {
    return fetchApi<any>('/smtp/configuracion', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload)
    });
  },

  async testSmtpConfig(token: string, destinatario: string) {
    return fetchApi<any>('/smtp/test', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ destinatario })
    });
  },

  async registrarSeguimientoCandidato(token: string, payload: any) {
    const response = await fetch(`${API_BASE_URL}/consejeros/seguimiento/registrar`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al registrar seguimiento');
    }
    return await response.json();
  },

  async resetUserPassword(token: string, userType: string, id: number, newPassword: string) {
    return fetchApi<any>(`/usuarios/${userType}/${id}/reset-password`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ newPassword })
    });
  },

  async migrarUsuarioLegacy(token: string, id: number, email: string, role: string, supervisorId?: number, nombre?: string, paterno?: string, materno?: string) {
    return fetchApi<any>(`/usuarios/legacy/${id}/migrar`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ email, role, supervisorId, nombre, paterno, materno })
    });
  },

  async updateUsuario(token: string, id: number, userType: string, data: any) {
    const response = await fetch(`${API_BASE_URL}/usuarios/${userType}/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al actualizar usuario');
    }
    return await response.json();
  },

  // Modo Demo DB API
  async getModoDemoConfig(token: string) {
    return fetchApi<any>('/Configuracion/sistema/modo-demo', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async setModoDemoConfig(token: string, modoDemo: boolean) {
    return fetchApi<any>('/Configuracion/sistema/modo-demo', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ modoDemo })
    });
  },

  // PDF Headers Config API
  async getPdfHeadersConfig(token: string) {
    return fetchApi<any>('/Configuracion/pdf-encabezado', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async setPdfHeadersConfig(token: string, payload: { secretaria: string, dependencia: string, direccion: string, formatoAtencionParrafo?: string }) {
    return fetchApi<any>('/Configuracion/pdf-encabezado', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload)
    });
  },

  async getFormatoAtencionConfig(token?: string) {
    return fetchApi<{ secretaria: string, dependencia: string, direccion: string, parrafo: string }>('/Configuracion/formato-atencion', {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
  },

  async setFormatoAtencionConfig(token: string, payload: { parrafo: string, secretaria?: string, dependencia?: string, direccion?: string }) {
    return fetchApi<any>('/Configuracion/formato-atencion', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload)
    });
  },

  async getDatosClaves(token?: string) {
    return fetchApi<{ salarioMinimoMensual: number; horasMinimasColocacion: number }>('/Configuracion/datos-claves', {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
  },

  async updateDatosClaves(token: string, payload: { salarioMinimoMensual: number; horasMinimasColocacion: number }) {
    return fetchApi<{ success: boolean; salarioMinimoMensual: number; horasMinimasColocacion: number }>('/Configuracion/datos-claves', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload)
    });
  },

  async getReporteCertificaciones(
    token: string,
    params?: {
      tipoEntidad?: string;
      certificacion?: string;
      busqueda?: string;
      fechaInicio?: string;
      fechaFin?: string;
    }
  ) {
    const qs = new URLSearchParams();
    if (params?.tipoEntidad && params.tipoEntidad !== 'TODOS') qs.set('tipoEntidad', params.tipoEntidad);
    if (params?.certificacion && params.certificacion !== 'TODAS') qs.set('certificacion', params.certificacion);
    if (params?.busqueda) qs.set('busqueda', params.busqueda);
    if (params?.fechaInicio) qs.set('fechaInicio', params.fechaInicio);
    if (params?.fechaFin) qs.set('fechaFin', params.fechaFin);
    const query = qs.toString();
    return fetchApi<any[]>(`/validacion/reporte-certificaciones${query ? `?${query}` : ''}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async canalizarManual(token: string, buscadorId: number, vacanteId: number) {
    try {
      return await fetchApi<any>('/consejeros/canalizar', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ buscadorId, vacanteId })
      });
    } catch (err: any) {
      let friendlyMessage = err.message;
      if (err.message && err.message.includes('{')) {
        try {
          const parsed = JSON.parse(err.message.substring(err.message.indexOf('{')));
          if (parsed.error) friendlyMessage = parsed.error;
        } catch {}
      }
      throw new Error(friendlyMessage);
    }
  },

  // 6. Call Center
  async registrarLlamada(token: string, payload: {
    tipoAtencion: string;
    solicitanteId?: number;
    citaId?: number;
    vacanteId?: number;
    duracionMinutos?: number;
    observaciones?: string;
  }) {
    const response = await fetch(`${API_BASE_URL}/callcenter/registrar-llamada`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al registrar llamada.');
    }
    return await response.json();
  },

  async registrarLlamadaExpediente(token: string, payload: {
    solicitanteId: number;
    idResultadoInteraccion: number;
    cveOrigenAtencion?: number;
    duracionMinutos?: number;
    observaciones: string;
  }) {
    const response = await fetch(`${API_BASE_URL}/callcenter/registrar-llamada-expediente`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });
    if (!response.ok) {
      const errText = await response.text();
      let errorMsg = 'Error al registrar la llamada en el expediente.';
      try {
        const errObj = JSON.parse(errText);
        if (errObj.error) errorMsg = errObj.error;
      } catch {
        if (errText) errorMsg = errText;
      }
      throw new Error(errorMsg);
    }
    return await response.json();
  },

  async getCallCenterCitasList(token: string, consejeroCapturaId?: number, consejeroCanalizadoId?: number, fechaInicio?: string, fechaFin?: string) {
    const params = new URLSearchParams();
    if (consejeroCapturaId) params.append('consejeroCapturaId', consejeroCapturaId.toString());
    if (consejeroCanalizadoId) params.append('consejeroCanalizadoId', consejeroCanalizadoId.toString());
    if (fechaInicio) params.append('fechaInicio', fechaInicio);
    if (fechaFin) params.append('fechaFin', fechaFin);
    const query = params.toString() ? `?${params.toString()}` : '';
    
    return fetchApi<any>(`/callcenter/citas-list${query}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
  },

  async getCallCenterEstadisticas(token: string, fechaInicio?: string, fechaFin?: string) {
    const params = new URLSearchParams();
    if (fechaInicio) params.append('fechaInicio', fechaInicio);
    if (fechaFin) params.append('fechaFin', fechaFin);
    const query = params.toString() ? `?${params.toString()}` : '';
    return fetchApi<any>(`/callcenter/estadisticas${query}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getTalonCanalizacion(token: string, envioId: number) {
    return fetchApi<any>(`/consejeros/canalizar/${envioId}/talon`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async searchEmpresas(token: string, query: string) {
    return fetchApi<any[]>(`/consejeros/empresas?query=${encodeURIComponent(query)}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getBuscadorProfileById(token: string, seekerId: number) {
    return fetchApi<any>(`/buscadores/profile?seekerId=${seekerId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  
  async getExpedienteBuscador(token: string, seekerId: number) {
    return fetchApi<any[]>(`/buscadores/${seekerId}/expediente`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getExpedienteBuscadorPdf(token: string, seekerId: number) {
    return fetch(`${API_BASE_URL}/buscadores/${seekerId}/expediente/pdf`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getEmpresaVacantesById(token: string, empresaId: number) {
    return fetchApi<any[]>(`/empresas/vacantes?empresaId=${empresaId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getEmpresaPostulantesById(token: string, empresaId: number) {
    return fetchApi<any[]>(`/empresas/postulantes?empresaId=${empresaId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  // 5.5 Seguimiento de Buscadores y Ofertas
  async getSeguimientoBuscadores(token: string, subTab?: string, cveUnOperativa?: number, mesAtencion?: string) {
    const params = new URLSearchParams();
    if (subTab) params.append('subTab', subTab);
    if (cveUnOperativa && cveUnOperativa > 0) params.append('cveUnOperativa', cveUnOperativa.toString());
    if (mesAtencion) params.append('mesAtencion', mesAtencion);
    
    const queryStr = params.toString();
    const url = queryStr ? `/consejeros/seguimiento/buscadores?${queryStr}` : '/consejeros/seguimiento/buscadores';
    return fetchApi<any[]>(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async inactivarBuscadorSolicitud(token: string, buscadorId: number, data: { desactivarSolicitud?: boolean; inactivarBuscador?: boolean; motivo?: string }) {
    return fetchApi<any>(`/consejeros/buscadores/${buscadorId}/desactivar-inactivar`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        desactivarSolicitud: data.desactivarSolicitud ?? true,
        inactivarBuscador: data.inactivarBuscador ?? true,
        motivo: data.motivo || ''
      })
    });
  },

  async inhabilitarExpediente(token: string, buscadorId: number, data: {
    motivo: string;
    observaciones?: string;
    cveOrigenAtencion?: number;
  }) {
    return fetchApi<any>(`/consejeros/buscadores/${buscadorId}/inhabilitar-expediente`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
  },

  async aperturaExpediente(token: string, buscadorId: number, data: {
    motivo: string;
    observaciones?: string;
    cveOrigenAtencion?: number;
    reactivarSolicitud?: boolean;
    puestoSol?: string;
    salario?: number;
  }) {
    return fetchApi<any>(`/consejeros/buscadores/${buscadorId}/apertura-expediente`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
  },

  async getSeguimientoOfertas(token: string, subTab?: string, cveUnOperativa?: number, mesAtencion?: string) {
    const params = new URLSearchParams();
    if (subTab) params.append('subTab', subTab);
    if (cveUnOperativa && cveUnOperativa > 0) params.append('cveUnOperativa', cveUnOperativa.toString());
    if (mesAtencion) params.append('mesAtencion', mesAtencion);
    
    const queryStr = params.toString();
    const url = queryStr ? `/consejeros/seguimiento/ofertas?${queryStr}` : '/consejeros/seguimiento/ofertas';
    return fetchApi<any[]>(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getOfertaPostulados(token: string, vacanteId: number) {
    return fetchApi<any[]>(`/consejeros/seguimiento/ofertas/${vacanteId}/postulados`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getSeguimientoVinculados(token: string, cveUnOperativa?: number, mesAtencion?: string) {
    const params = new URLSearchParams();
    if (cveUnOperativa && cveUnOperativa > 0) params.append('cveUnOperativa', cveUnOperativa.toString());
    if (mesAtencion) params.append('mesAtencion', mesAtencion);
    
    const queryStr = params.toString();
    const url = queryStr ? `/consejeros/seguimiento/vinculados?${queryStr}` : '/consejeros/seguimiento/vinculados';
    return fetchApi<any[]>(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async updateCita(token: string, citaId: number, data: { fecha: string; cveTipoCita: number; cveOrigenAtencion?: number; cveEstatusCita?: number }) {
    const response = await fetch(`${API_BASE_URL}/consejeros/citas/${citaId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to update cita');
    }
    return response.json();
  },

  async createObservacionCita(token: string, citaId: number, data: { observacion: string }) {
    const response = await fetch(`${API_BASE_URL}/consejeros/citas/${citaId}/observaciones`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to create observacion');
    }
    return response.json();
  },

  async addObservacionCita(token: string, citaId: number, data: { observacion: string }) {
    return this.createObservacionCita(token, citaId, data);
  },

  async updateObservacion(token: string, observacionId: number, data: { observacion: string }) {
    const response = await fetch(`${API_BASE_URL}/consejeros/observaciones/${observacionId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to update observacion');
    }
    return response.json();
  },

  async getSeguimientoSinVinculacion(token: string, cveUnOperativa?: number, mesAtencion?: string) {
    const params = new URLSearchParams();
    if (cveUnOperativa && cveUnOperativa > 0) params.append('cveUnOperativa', cveUnOperativa.toString());
    if (mesAtencion) params.append('mesAtencion', mesAtencion);

    const queryStr = params.toString();
    const url = queryStr ? `/consejeros/seguimiento/sin-vinculacion?${queryStr}` : '/consejeros/seguimiento/sin-vinculacion';
    return fetchApi<any[]>(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getSeguimientoCitadosSinAtencion(token: string, cveUnOperativa?: number, mesAtencion?: string) {
    const params = new URLSearchParams();
    if (cveUnOperativa && cveUnOperativa > 0) params.append('cveUnOperativa', cveUnOperativa.toString());
    if (mesAtencion) params.append('mesAtencion', mesAtencion);

    const queryStr = params.toString();
    const url = queryStr ? `/consejeros/seguimiento/citados-sin-atencion?${queryStr}` : '/consejeros/seguimiento/citados-sin-atencion';
    return fetchApi<any[]>(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getSeguimientoMas1MesSinVinculacion(token: string, cveUnOperativa?: number, mesAtencion?: string) {
    const params = new URLSearchParams();
    if (cveUnOperativa && cveUnOperativa > 0) params.append('cveUnOperativa', cveUnOperativa.toString());
    if (mesAtencion) params.append('mesAtencion', mesAtencion);

    const queryStr = params.toString();
    const url = queryStr ? `/consejeros/seguimiento/mas-1-mes-sin-vinculacion?${queryStr}` : '/consejeros/seguimiento/mas-1-mes-sin-vinculacion';
    return fetchApi<any[]>(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  // 6. Gestión de Usuarios
  async getUsuarios(token: string) {
    return fetchApi<any[]>('/usuarios', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async createUsuario(token: string, data: any) {
    const response = await fetch(`${API_BASE_URL}/usuarios`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al registrar usuario');
    }
    return await response.json();
  },

  async toggleUsuarioStatus(token: string, userType: string, id: number, activo: boolean) {
    const response = await fetch(`${API_BASE_URL}/usuarios/${userType}/${id}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ activo })
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al cambiar estatus del usuario');
    }
    return await response.json();
  },

  async resetUsuarioPassword(token: string, userType: string, id: number, newPassword: string) {
    const response = await fetch(`${API_BASE_URL}/usuarios/${userType}/${id}/reset-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ newPassword })
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || 'Error al restablecer contraseña');
    }
    return await response.json();
  },

  async lookupCP(token: string, cp: string) {
    return fetchApi<any>(`/catalogos/ubicacion/cp/${cp}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getEstados(token: string) {
    return fetchApi<any[]>('/catalogos/ubicacion/estados', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getMunicipios(token: string, estadoCode?: string) {
    const url = estadoCode ? `/catalogos/ubicacion/municipios?estado=${estadoCode}` : '/catalogos/ubicacion/municipios';
    return fetchApi<any[]>(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getUnidadesOperativas(token: string) {
    return fetchApi<any[]>(`/catalogos/ubicacion/unidades-operativas`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getColonias(token: string, cp: string) {
    return fetchApi<any[]>(`/catalogos/ubicacion/colonias?cp=${cp}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getCatViaSeguimiento(token: string) {
    return fetchApi<any[]>('/consejeros/catalogos/viaseguimiento', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getCatClasificCausa(token: string, tipoCausa: number = 1) {
    return fetchApi<any[]>(`/consejeros/catalogos/clasificcausa?tipoCausa=${tipoCausa}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getCatCausa(token: string, cveClasificCausa: number) {
    return fetchApi<any[]>(`/consejeros/catalogos/causas?cveClasificCausa=${cveClasificCausa}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },


  async getEscuelas(token: string) {
    return fetchApi<any[]>(`/catalogos/escuelas`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getCarreras(token: string, cveEscuela?: number) {
    const param = cveEscuela && cveEscuela > 0 ? `?cveEscuela=${cveEscuela}` : '';
    return fetchApi<any[]>(`/catalogos/carreras${param}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  // Admin CRUD - Escuelas & Carreras
  async createEscuela(token: string, data: { descripcion: string; abreviatura?: string }) {
    return fetchApi<any>(`/catalogos/admin/escuelas`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
  },

  async updateEscuela(token: string, id: number, data: { descripcion: string; abreviatura?: string }) {
    return fetchApi<any>(`/catalogos/admin/escuelas/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
  },

  async deleteEscuela(token: string, id: number) {
    return fetchApi<any>(`/catalogos/admin/escuelas/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async createCarrera(token: string, data: { descripcion: string }) {
    return fetchApi<any>(`/catalogos/admin/carreras`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
  },

  async updateCarrera(token: string, id: number, data: { descripcion: string }) {
    return fetchApi<any>(`/catalogos/admin/carreras/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
  },

  async deleteCarrera(token: string, id: number) {
    return fetchApi<any>(`/catalogos/admin/carreras/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getEscuelaCarreraIds(token: string, escuelaId: number) {
    return fetchApi<number[]>(`/catalogos/admin/escuelas/${escuelaId}/carreras`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async syncEscuelaCarreras(token: string, escuelaId: number, carreraIds: number[]) {
    return fetchApi<any>(`/catalogos/admin/escuelas/${escuelaId}/carreras`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ carreraIds })
    });
  },

  // Primera Infancia (< 16 Años)
  async getEscolaridadPrimeraInfancia(token: string) {
    return fetchApi<any[]>(`/catalogos/escolaridad-primera-infancia`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getPrimeraInfancia(token: string, seekerId: number) {
    return fetchApi<any[]>(`/buscadores/${seekerId}/primera-infancia`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async addPrimeraInfancia(token: string, seekerId: number, data: { cveGenero: number; cveEscolaridad: number; fechaNacimiento: string }) {
    return fetchApi<any>(`/buscadores/${seekerId}/primera-infancia`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
  },

  async deletePrimeraInfancia(token: string, seekerId: number, cvePrimeraInfancia: number) {
    return fetchApi<any>(`/buscadores/${seekerId}/primera-infancia/${cvePrimeraInfancia}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  // Abriendo Espacios
  async getGruposAE(token: string) {
    return fetchApi<any[]>(`/catalogos/grupos-ae`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getTiposAE(token: string) {
    return fetchApi<any[]>(`/catalogos/tipos-ae`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getDiscapacidades(token: string) {
    return fetchApi<any[]>(`/catalogos/discapacidades`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getSeekerDiscapacidades(token: string, seekerId: number) {
    return fetchApi<any[]>(`/buscadores/${seekerId}/discapacidades`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async addSeekerDiscapacidad(token: string, seekerId: number, cveDiscapacidad: number) {
    return fetchApi<any>(`/buscadores/${seekerId}/discapacidades`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ cveDiscapacidad })
    });
  },

  async deleteSeekerDiscapacidad(token: string, seekerId: number, cveDiscapacidadSol: number) {
    return fetchApi<any>(`/buscadores/${seekerId}/discapacidades/${cveDiscapacidadSol}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  // Módulo de Evaluaciones Psicométricas (TERMAN, ZAVIC, LIFO, VALPAR)
  async getPsicometria(token: string, seekerId: number) {
    return fetchApi<any[]>(`/buscadores/${seekerId}/psicometria`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getPsicometriaByTipo(token: string, seekerId: number, tipo: string) {
    return fetchApi<any>(`/buscadores/${seekerId}/psicometria/${tipo}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async savePsicometria(token: string, seekerId: number, data: any) {
    return fetchApi<any>(`/buscadores/${seekerId}/psicometria`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
  },

  async uploadPsicometriaDoc(token: string, seekerId: number, tipoPrueba: string, file: File) {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE_URL}/buscadores/${seekerId}/psicometria/${tipoPrueba.toLowerCase()}/upload`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`
      },
      body: formData
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || `Error al subir documento ${tipoPrueba}`);
    }

    return response.json();
  },

  async uploadValparDoc(token: string, seekerId: number, file: File) {
    return this.uploadPsicometriaDoc(token, seekerId, 'valpar', file);
  },

  async deletePsicometria(token: string, seekerId: number, tipo: string) {
    return fetchApi<any>(`/buscadores/${seekerId}/psicometria/${tipo}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async deletePsicometriaDoc(token: string, seekerId: number, tipo: string) {
    return fetchApi<any>(`/buscadores/${seekerId}/psicometria/${tipo}/documento`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  // Buscador OTP Login (Email + CURP -> 6-digit Code)
  async requestBuscadorCode(email: string, curp: string) {
    const response = await fetch(`${API_BASE_URL}/auth/buscador/request-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, curp })
    });
    if (!response.ok) {
      const err = await response.json().catch(() => null);
      throw new Error(err?.error || 'No se encontró un buscador registrado con el Correo y CURP indicados.');
    }
    return response.json();
  },

  async verifyBuscadorCode(email: string, curp: string, code: string) {
    const response = await fetch(`${API_BASE_URL}/auth/buscador/verify-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, curp, code })
    });
    if (!response.ok) {
      const err = await response.json().catch(() => null);
      throw new Error(err?.error || 'Código de verificación incorrecto o expirado.');
    }
    return response.json();
  },


  async updateSolicitud(token: string, seekerId: number, cveSolicitud: number, data: any) {
    return fetchApi<any>(`/buscadores/${seekerId}/solicitudes/${cveSolicitud}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
  },

  async closeSolicitud(token: string, seekerId: number, cveSolicitud: number, notasCierre?: string) {
    return fetchApi<any>(`/buscadores/${seekerId}/solicitudes/${cveSolicitud}/cerrar`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ notasCierre })
    });
  },

  // Módulo de Experiencia Laboral del Buscador
  async getExperiencias(token: string, seekerId: number) {
    return fetchApi<any[]>(`/buscadores/${seekerId}/experiencias`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async createExperiencia(token: string, seekerId: number, data: any) {
    return fetchApi<any>(`/buscadores/${seekerId}/experiencias`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
  },

  async activarExperiencia(token: string, seekerId: number, expId: number) {
    return fetchApi<any>(`/buscadores/${seekerId}/experiencias/${expId}/activar`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async deleteExperiencia(token: string, seekerId: number, expId: number) {
    return fetchApi<any>(`/buscadores/${seekerId}/experiencias/${expId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  // === REPORTES CONFIG ===
  async getReportesConfig(token: string) {
    return fetchApi<any[]>('/reportesconfig', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async updateReporteConfig(token: string, clave: string, usaLogos: boolean, plecaPosicion: string) {
    return fetchApi<any>(`/reportesconfig/${clave}`, {
      method: 'PUT',
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ usaLogos, plecaPosicion })
    });
  },

  async uploadReporteLogos(token: string, logoIzq: File | null, logoDer: File | null, pleca: File | null = null, favicon: File | null = null) {
    const formData = new FormData();
    if (logoIzq) formData.append('logoIzquierdo', logoIzq);
    if (logoDer) formData.append('logoDerecho', logoDer);
    if (pleca) formData.append('pleca', pleca);
    if (favicon) formData.append('favicon', favicon);
    
    // We don't use fetchApi because of FormData Content-Type handled by fetch automatically
    const res = await fetch(`${API_BASE_URL}/reportesconfig/logos`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`
        // Do NOT set Content-Type, fetch sets it automatically with boundary for FormData
      },
      body: formData
    });
    
    if (!res.ok) {
      throw new Error('Error al subir los logos');
    }
    
    return res.json();
  },

  // 17. Tareas Roles
  async getTareas(token: string) {
    return fetchApi<any[]>('/tareasroles/tareas', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getTareasPorRol(token: string, roleId: number) {
    return fetchApi<any[]>(`/tareasroles/${roleId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async asignarTareaRol(token: string, roleId: number, tareaId: number) {
    return fetchApi<any>(`/tareasroles/${roleId}/asignar/${tareaId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async removerTareaRol(token: string, roleId: number, tareaId: number) {
    return fetchApi<any>(`/tareasroles/${roleId}/remover/${tareaId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  // === EVENTOS ===
  async getEventos(token: string, soloVigentes: boolean = false) {
    const url = soloVigentes ? '/eventos?soloVigentes=true' : '/eventos';
    return fetchApi<any[]>(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  
  async getEvento(token: string, id: number) {
    return fetchApi<any>(`/eventos/${id}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async uploadEventoImagen(token: string, file: File) {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await fetch(`${API_BASE_URL}/eventos/upload-imagen`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`
      },
      body: formData
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Upload Error (${response.status}): ${errText}`);
    }

    const text = await response.text();
    if (!text || text.trim() === '') {
      return {} as any;
    }
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  },

  async createEvento(token: string, data: any) {
    return fetchApi<any>('/eventos', {
      method: 'POST',
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
  },

  async updateEvento(token: string, id: number, data: any) {
    return fetchApi<any>(`/eventos/${id}`, {
      method: 'PUT',
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
  },

  async inscribirBuscadorEvento(token: string, idEvento: number, cveSolicitante: number) {
    return fetchApi<any>(`/eventos/${idEvento}/inscribir-buscador`, {
      method: 'POST',
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(cveSolicitante)
    });
  },

  async inscribirOfertasEvento(token: string, idEvento: number, idsVacantes: number[]) {
    return fetchApi<any>(`/eventos/${idEvento}/inscribir-ofertas`, {
      method: 'POST',
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(idsVacantes)
    });
  },

  async getOfertasDisponibles(token: string, idEvento: number) {
    return fetchApi<any[]>(`/eventos/${idEvento}/ofertas-disponibles`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async descargarReporteEvento(token: string, idEvento: number) {
    const response = await fetch(`${API_BASE_URL}/eventos/${idEvento}/reporte-excel`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Error al descargar el reporte');
    return await response.blob();
  },

  async descargarReporteGlobal(token: string, fechaInicio?: string, fechaFin?: string) {
    let url = `${API_BASE_URL}/eventos/reporte-excel?`;
    if (fechaInicio) url += `fechaInicio=${fechaInicio}&`;
    if (fechaFin) url += `fechaFin=${fechaFin}&`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Error al descargar el reporte global');
    return await response.blob();
  },

  async eliminarInscripcionBuscador(token: string, idEvento: number, cveSolicitante: number) {
    return fetchApi<any>(`/eventos/${idEvento}/inscripcion-buscador/${cveSolicitante}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async eliminarInscripcionOferta(token: string, idEvento: number, cveVacante: number) {
    return fetchApi<any>(`/eventos/${idEvento}/inscripcion-oferta/${cveVacante}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getInscritosBuscadores(token: string, idEvento: number) {
    return fetchApi<any[]>(`/eventos/${idEvento}/inscritos-buscadores`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getInscritosOfertas(token: string, idEvento: number) {
    return fetchApi<any[]>(`/eventos/${idEvento}/inscritos-ofertas`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  // ==========================================
  // BUZÓN BUET (Microservicio & Staging)
  // ==========================================
  async getBuzonBuetConfig(token: string) {
    return fetchApi<{ 
      baseUrl: string; 
      hasServiceToken: boolean; 
      activeTokenMasked: string; 
      activeToken: string; 
      syncEndpoint: string; 
      source: string;
      tokens: Array<{
        id: string;
        nombre: string;
        token: string;
        prefijo: string;
        fechaCreacion: string;
        activo: boolean;
        creadoPor: string;
        ultimoUso?: string;
      }>;
      autoSync: {
        autoSyncHabilitado: boolean;
        intervaloMinutos: number;
        ultimaEjecucion?: string;
        proximaEjecucion?: string;
        ultimoResultado: string;
        ultimaEjecucionExitosa: boolean;
        totalCiclosCompletados: number;
        estadoConexion: string;
      };
    }>('/buzonbuet/config', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async updateBuzonBuetConfig(token: string, data: { baseUrl?: string; activeToken?: string }) {
    return fetchApi<any>('/buzonbuet/config', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    });
  },
  async getBuzonBuetTokens(token: string) {
    return fetchApi<any[]>('/buzonbuet/tokens', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async generarBuzonBuetToken(token: string, data: { nombre?: string; establecerComoActivo?: boolean }) {
    return fetchApi<any>('/buzonbuet/tokens/generar', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    });
  },
  async guardarBuzonBuetToken(token: string, data: { id?: string; nombre: string; token: string; activo: boolean; establecerComoActivo: boolean }) {
    return fetchApi<any>('/buzonbuet/tokens', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    });
  },
  async activarBuzonBuetToken(token: string, id: string) {
    return fetchApi<any>(`/buzonbuet/tokens/${id}/activar`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async eliminarBuzonBuetToken(token: string, id: string) {
    return fetchApi<any>(`/buzonbuet/tokens/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async getBuzonBuetAutoSyncStatus(token: string) {
    return fetchApi<any>('/buzonbuet/autosync/status', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async configurarBuzonBuetAutoSync(token: string, data: { habilitado: boolean; intervaloMinutos: number }) {
    return fetchApi<any>('/buzonbuet/autosync/config', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    });
  },
  async sincronizarBuzonBuet(token: string) {
    return fetchApi<{ exitoso: boolean; mensaje: string; totalDescargados: number; empresasProcesadas: number; vacantesProcesadas: number; solicitantesProcesados: number; detalles: string[] }>('/buzonbuet/sincronizar', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async probarConexionBuet(token: string) {
    return fetchApi<{
      exitoso: boolean;
      urlProbada: string;
      codigoHttp: number;
      mensaje: string;
      respuestaRaw?: string;
      latenciaMs: number;
      fechaPrueba: string;
    }>('/buzonbuet/probar-conexion', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async getBuzonEmpresas(token: string) {
    return fetchApi<any[]>('/buzonbuet/empresas', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async updateBuzonEmpresa(token: string, id: number, estatus: string) {
    return fetchApi<any>(`/buzonbuet/empresas/${id}/estatus`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ estatus })
    });
  },
  async getBuzonVacantes(token: string) {
    return fetchApi<any[]>('/buzonbuet/vacantes', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async updateBuzonVacante(token: string, id: number, estatus: string) {
    return fetchApi<any>(`/buzonbuet/vacantes/${id}/estatus`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ estatus })
    });
  },
  async getBuzonSolicitantes(token: string) {
    return fetchApi<any[]>('/buzonbuet/solicitantes', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async updateBuzonSolicitante(token: string, id: number, estatus: string) {
    return fetchApi<any>(`/buzonbuet/solicitantes/${id}/estatus`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ estatus })
    });
  },
  async getBuzonBuetSalud(token: string) {
    return fetchApi<{
      totalPendientes: number;
      empresasPendientes: number;
      vacantesPendientes: number;
      solicitantesPendientes: number;
      totalAtorados: number;
      empresasAtoradas: number;
      vacantesAtoradas: number;
      solicitantesAtoradas: number;
      totalBackups: number;
      estadoSalud: string;
      reintentosActivos: number;
      ultimaFalla?: string;
      fechaConsulta: string;
    }>('/buzonbuet/salud', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async getBuzonBuetBackups(token: string, tipoEntidad?: string, top: number = 50) {
    const qs = new URLSearchParams();
    if (tipoEntidad) qs.append('tipoEntidad', tipoEntidad);
    if (top) qs.append('top', top.toString());
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return fetchApi<any[]>(`/buzonbuet/backups${query}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async crearBuzonBuetBackupManual(token: string, motivo?: string) {
    return fetchApi<any>('/buzonbuet/backups/manual', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ motivo: motivo || 'Respaldo manual preventivo' })
    });
  },
  async restaurarBuzonBuetBackup(token: string, idBackup: number | string) {
    return fetchApi<any>(`/buzonbuet/backups/${idBackup}/restaurar`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async getBuzonBuetAtorados(token: string) {
    return fetchApi<any[]>('/buzonbuet/atorados', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async reintentarBuzonBuetAtorados(token: string) {
    return fetchApi<{ success: boolean; message: string; total: number }>('/buzonbuet/atorados/reintentar', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async getBuzonBuetEnviados(token: string, top: number = 100) {
    return fetchApi<any[]>(`/buzonbuet/enviados?top=${top}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async limpiarBuzonBuetEnviados(token: string) {
    return fetchApi<{ success: boolean; message: string }>('/buzonbuet/enviados/limpiar', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async eliminarBuzonBuetEnviado(token: string, id: number) {
    return fetchApi<{ success: boolean; message: string }>(`/buzonbuet/enviados/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async eliminarBuzonBuetBackup(token: string, idBackup: number) {
    return fetchApi<{ success: boolean; message: string }>(`/buzonbuet/backups/${idBackup}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async eliminarBuzonBuetBackupsLote(token: string, ids: number[]) {
    return fetchApi<{ success: boolean; eliminados: number; message: string }>('/buzonbuet/backups/eliminar-lote', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ids })
    });
  },

  // ==========================================
  // API endpoints para Funcionarios (Admin)
  // ==========================================
  async getFuncionarios(token: string, incluirInactivos: boolean = true) {
    return fetchApi<any[]>(`/funcionario?incluirInactivos=${incluirInactivos}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async createFuncionario(token: string, data: any) {
    return fetchApi<any>('/funcionario', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    });
  },
  async updateFuncionario(token: string, id: number, data: any) {
    return fetchApi<any>(`/funcionario/${id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    });
  },
  async toggleFuncionarioEstado(token: string, id: number) {
    return fetchApi<any>(`/funcionario/${id}/toggle-estado`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` }
    });
  },


  // ==========================================
  // API endpoints para Memorandums y Atencion Ciudadana
  // ==========================================
  async getMemorandums(token: string) {
    return fetchApi<any[]>('/callcenter/memorandums', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async createMemorandum(token: string, data: any) {
    return fetchApi<any>('/callcenter/memorandums', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    });
  },
  async updateMemorandumStatus(token: string, id: number, estatus: number) {
    return fetchApi<any>(`/callcenter/memorandums/${id}/estatus`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(estatus)
    });
  },
  async getAtencionesByMemo(token: string, memoId: number) {
    return fetchApi<any[]>(`/callcenter/memorandums/${memoId}/atenciones`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async saveAtencionCiudadana(token: string, data: any) {
    return fetchApi<any>('/callcenter/memorandums/atenciones', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    });
  },
  downloadMemorandumPdfUrl(memoId: number) {
    return `${API_BASE_URL}/callcenter/memorandums/${memoId}/pdf`;
  },

  // ==========================================
  // API endpoints para Prospectos (Call Center)
  // ==========================================
  async insertarProspecto(token: string, data: any) {
    return fetchApi<any>('/callcenter/prospectos', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    });
  },
  async getProspectos(token: string, idConsejeroAsignado?: number, soloActivos: boolean = true) {
    let url = `/callcenter/prospectos?soloActivos=${soloActivos}`;
    if (idConsejeroAsignado) url += `&idConsejeroAsignado=${idConsejeroAsignado}`;
    return fetchApi<any>(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async registrarInteraccionProspecto(token: string, idProspecto: number, data: any) {
    return fetchApi<any>(`/callcenter/prospectos/${idProspecto}/interacciones`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    });
  },
  async getInteraccionesProspecto(token: string, idProspecto: number) {
    return fetchApi<any>(`/callcenter/prospectos/${idProspecto}/interacciones`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async getInteraccionesProspectoPdf(token: string, idProspecto: number) {
    return fetch(`${API_BASE_URL}/callcenter/prospectos/${idProspecto}/interacciones/pdf`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async convertirProspecto(token: string, idProspecto: number, idBuscadorConvertido: number) {
    return fetchApi<any>(`/callcenter/prospectos/${idProspecto}/convertir`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ idBuscadorConvertido })
    });
  },
  
  // Portal
  async getPoliticas() {
    return fetchApi<any>(`/portal/politicas`, { method: 'GET' });
  },
  async updatePoliticas(token: string, valorHTML: string) {
    return fetchApi<any>(`/portal/politicas`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ valorHTML })
    });
  },
  async registrarAyuda(data: any) {
    return fetchApi<any>(`/portal/ayuda`, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  // ----------------------------------------------------
  // Atención Ciudadana
  // ----------------------------------------------------
  async atencionCrearApertura(token: string, data: any) {
    return fetchApi<any>('/AtencionCiudadana/memorandum/apertura', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    });
  },
  async atencionVincularElemento(token: string, idMemorandum: number, data: any) {
    return fetchApi<any>(`/AtencionCiudadana/memorandum/${idMemorandum}/elementos`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    });
  },
  async atencionCerrarMemorandum(token: string, data: any) {
    return fetchApi<any>('/AtencionCiudadana/memorandum/cierre', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    });
  },
  async atencionReaperturarMemorandum(token: string, idMemorandum: number) {
    return fetchApi<any>(`/AtencionCiudadana/memorandum/${idMemorandum}/reaperturar`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async atencionObtenerListado(token: string, estado?: string) {
    let url = '/AtencionCiudadana/memorandum/dashboard';
    if (estado) url += `?estado=${encodeURIComponent(estado)}`;
    return fetchApi<any>(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async atencionObtenerDetalle(token: string, idMemorandum: number) {
    return fetchApi<any>(`/AtencionCiudadana/memorandum/${idMemorandum}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async atencionDescargarPdf(token: string, idMemorandum: number) {
    const url = `${API_BASE_URL}/AtencionCiudadana/memorandum/${idMemorandum}/pdf`;
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Error al generar PDF');
    return await response.blob();
  },

  // ─── AUDITORÍA INTEGRAL DEL SISTEMA ───
  async getAuditoriaLogs(token: string, params: {
    fechaInicio?: string;
    fechaFin?: string;
    tipoAccion?: string;
    modulo?: string;
    usuarioId?: number;
    busqueda?: string;
    page?: number;
    pageSize?: number;
  } = {}) {
    const q = new URLSearchParams();
    if (params.fechaInicio) q.append('fechaInicio', params.fechaInicio);
    if (params.fechaFin) q.append('fechaFin', params.fechaFin);
    if (params.tipoAccion && params.tipoAccion !== 'TODOS') q.append('tipoAccion', params.tipoAccion);
    if (params.modulo && params.modulo !== 'TODOS') q.append('modulo', params.modulo);
    if (params.usuarioId) q.append('usuarioId', params.usuarioId.toString());
    if (params.busqueda) q.append('busqueda', params.busqueda);
    if (params.page) q.append('page', params.page.toString());
    if (params.pageSize) q.append('pageSize', params.pageSize.toString());

    const url = `/auditoria?${q.toString()}`;
    return fetchApi<{
      items: any[];
      total: number;
      page: number;
      pageSize: number;
      totalPages: number;
    }>(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getAuditoriaResumen(token: string, params: { fechaInicio?: string; fechaFin?: string } = {}) {
    const q = new URLSearchParams();
    if (params.fechaInicio) q.append('fechaInicio', params.fechaInicio);
    if (params.fechaFin) q.append('fechaFin', params.fechaFin);

    const url = `/auditoria/resumen?${q.toString()}`;
    return fetchApi<{
      kpis: any;
      topUsuarios: any[];
      topModulos: any[];
    }>(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getAuditoriaDetalle(token: string, id: number) {
    return fetchApi<any>(`/auditoria/${id}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  // ==========================================
  // MÓDULO INTEGRAL DE REPORTES
  // ==========================================
  async getReportesResumen(token: string, params: { fechaInicio?: string; fechaFin?: string; cveUnOperativa?: number } = {}) {
    const q = new URLSearchParams();
    if (params.fechaInicio) q.append('fechaInicio', params.fechaInicio);
    if (params.fechaFin) q.append('fechaFin', params.fechaFin);
    if (params.cveUnOperativa) q.append('cveUnOperativa', params.cveUnOperativa.toString());
    return fetchApi<any>(`/reportes/resumen?${q.toString()}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getReporteBuscadores(token: string, params: any = {}) {
    const q = new URLSearchParams();
    Object.keys(params).forEach(k => {
      if (params[k] !== undefined && params[k] !== null && params[k] !== '') q.append(k, params[k].toString());
    });
    return fetchApi<any[]>(`/reportes/buscadores?${q.toString()}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getReporteEmpresas(token: string, params: any = {}) {
    const q = new URLSearchParams();
    Object.keys(params).forEach(k => {
      if (params[k] !== undefined && params[k] !== null && params[k] !== '') q.append(k, params[k].toString());
    });
    return fetchApi<any[]>(`/reportes/empresas?${q.toString()}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getReporteVacantes(token: string, params: any = {}) {
    const q = new URLSearchParams();
    Object.keys(params).forEach(k => {
      if (params[k] !== undefined && params[k] !== null && params[k] !== '') q.append(k, params[k].toString());
    });
    return fetchApi<any[]>(`/reportes/vacantes?${q.toString()}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getReportePostulaciones(token: string, params: any = {}) {
    const q = new URLSearchParams();
    Object.keys(params).forEach(k => {
      if (params[k] !== undefined && params[k] !== null && params[k] !== '') q.append(k, params[k].toString());
    });
    return fetchApi<any[]>(`/reportes/postulaciones?${q.toString()}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getReporteColocaciones(token: string, params: any = {}) {
    const q = new URLSearchParams();
    Object.keys(params).forEach(k => {
      if (params[k] !== undefined && params[k] !== null && params[k] !== '') q.append(k, params[k].toString());
    });
    return fetchApi<any[]>(`/reportes/colocaciones?${q.toString()}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getReporteRechazados(token: string, params: any = {}) {
    const q = new URLSearchParams();
    Object.keys(params).forEach(k => {
      if (params[k] !== undefined && params[k] !== null && params[k] !== '') q.append(k, params[k].toString());
    });
    return fetchApi<any[]>(`/reportes/rechazados?${q.toString()}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getReporteSinSeguimiento(token: string, params: any = {}) {
    const q = new URLSearchParams();
    Object.keys(params).forEach(k => {
      if (params[k] !== undefined && params[k] !== null && params[k] !== '') q.append(k, params[k].toString());
    });
    return fetchApi<any[]>(`/reportes/sin-seguimiento?${q.toString()}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getReporteCitas(token: string, params: any = {}) {
    const q = new URLSearchParams();
    Object.keys(params).forEach(k => {
      if (params[k] !== undefined && params[k] !== null && params[k] !== '') q.append(k, params[k].toString());
    });
    return fetchApi<any[]>(`/reportes/citas?${q.toString()}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getReporteEventos(token: string, params: any = {}) {
    const q = new URLSearchParams();
    Object.keys(params).forEach(k => {
      if (params[k] !== undefined && params[k] !== null && params[k] !== '') q.append(k, params[k].toString());
    });
    return fetchApi<any[]>(`/reportes/eventos?${q.toString()}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getReporteSeguimiento(token: string, params: any = {}) {
    const q = new URLSearchParams();
    Object.keys(params).forEach(k => {
      if (params[k] !== undefined && params[k] !== null && params[k] !== '') q.append(k, params[k].toString());
    });
    return fetchApi<any[]>(`/reportes/seguimiento?${q.toString()}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getReporteDependientes(token: string, params: any = {}) {
    const q = new URLSearchParams();
    Object.keys(params).forEach(k => {
      if (params[k] !== undefined && params[k] !== null && params[k] !== '') q.append(k, params[k].toString());
    });
    return fetchApi<any[]>(`/reportes/dependientes?${q.toString()}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async descargarReporteExcel(token: string, tipo: string, params: any = {}) {
    const q = new URLSearchParams();
    Object.keys(params).forEach(k => {
      if (params[k] !== undefined && params[k] !== null && params[k] !== '') q.append(k, params[k].toString());
    });
    const response = await fetch(`${API_BASE_URL}/reportes/exportar-excel/${tipo}?${q.toString()}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Error al descargar el reporte en Excel');
    return await response.blob();
  },

  async descargarReporteConsolidado(token: string, params: any = {}) {
    const q = new URLSearchParams();
    if (params.fechaInicio) q.append('fechaInicio', params.fechaInicio);
    if (params.fechaFin) q.append('fechaFin', params.fechaFin);
    if (params.cveUnOperativa) q.append('cveUnOperativa', params.cveUnOperativa.toString());
    const response = await fetch(`${API_BASE_URL}/reportes/exportar-excel/consolidado?${q.toString()}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Error al descargar el cuaderno consolidado en Excel');
    return await response.blob();
  },

  async getForapeReport(token: string, fechaInicio: string, fechaFin: string) {
    return fetchApi<any>(`/reportes/forape?fechaInicio=${encodeURIComponent(fechaInicio)}&fechaFin=${encodeURIComponent(fechaFin)}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async descargarReporteForapeExcel(token: string, fechaInicio: string, fechaFin: string) {
    const response = await fetch(`${API_BASE_URL}/reportes/exportar-excel/forape?fechaInicio=${encodeURIComponent(fechaInicio)}&fechaFin=${encodeURIComponent(fechaFin)}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!response.ok) {
      let msg = 'Error al descargar el cuaderno FORAPE en Excel';
      try {
        const errJson = await response.json();
        msg = errJson.error || errJson.message || msg;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
    return await response.blob();
  },

  async getMunicipiosUnidades(token: string) {
    return fetchApi<any>('/reportes/municipios-unidades', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async guardarMunicipiosUnidades(token: string, asignaciones: { cveMunicipio: number; cveUnOperativa: number | null }[]) {
    return fetchApi<{ success: boolean; message: string }>('/reportes/municipios-unidades', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(asignaciones)
    });
  },

  // 17. Chat Interno y Retroalimentación entre Consejeros
  async getChatMensajes(token: string, params: { destinatarioId?: number; canal?: string; top?: number } = {}) {
    const q = new URLSearchParams();
    if (params.destinatarioId !== undefined && params.destinatarioId !== null) q.append('destinatarioId', params.destinatarioId.toString());
    if (params.canal) q.append('canal', params.canal);
    if (params.top) q.append('top', params.top.toString());

    const res = await fetchApi<any[]>(`/chat/mensajes?${q.toString()}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    // Normalizar a camelCase por si Dapper o SP devuelve PascalCase
    return (res || []).map((m: any) => ({
      id: m.id ?? m.Id,
      remitenteId: m.remitenteId ?? m.RemitenteId,
      remitenteNombre: m.remitenteNombre ?? m.RemitenteNombre,
      remitenteUserName: m.remitenteUserName ?? m.RemitenteUserName,
      remitenteRol: m.remitenteRol ?? m.RemitenteRol,
      destinatarioId: m.destinatarioId ?? m.DestinatarioId,
      destinatarioNombre: m.destinatarioNombre ?? m.DestinatarioNombre,
      asunto: m.asunto ?? m.Asunto ?? 'GENERAL',
      mensaje: m.mensaje ?? m.Mensaje ?? '',
      leido: m.leido ?? m.Leido ?? false,
      fechaRegistro: m.fechaRegistro ?? m.FechaRegistro,
      esMio: Boolean(m.esMio ?? m.EsMio)
    }));
  },

  async sendChatMensaje(token: string, payload: { destinatarioId?: number | null; asunto?: string; mensaje: string }) {
    const m = await fetchApi<any>('/chat/mensajes', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload)
    });
    return {
      id: m.id ?? m.Id,
      remitenteId: m.remitenteId ?? m.RemitenteId,
      remitenteNombre: m.remitenteNombre ?? m.RemitenteNombre,
      remitenteUserName: m.remitenteUserName ?? m.RemitenteUserName,
      remitenteRol: m.remitenteRol ?? m.RemitenteRol,
      destinatarioId: m.destinatarioId ?? m.DestinatarioId,
      destinatarioNombre: m.destinatarioNombre ?? m.DestinatarioNombre,
      asunto: m.asunto ?? m.Asunto ?? 'GENERAL',
      mensaje: m.mensaje ?? m.Mensaje ?? '',
      leido: m.leido ?? m.Leido ?? false,
      fechaRegistro: m.fechaRegistro ?? m.FechaRegistro,
      esMio: Boolean(m.esMio ?? m.EsMio ?? true)
    };
  },

  async markChatMensajeLeido(token: string, id: number) {
    return fetchApi<any>(`/chat/mensajes/${id}/leer`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async markChatConversacionLeida(token: string, remitenteId: number) {
    return fetchApi<any>(`/chat/conversacion/${remitenteId}/leer`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getChatConsejeros(token: string) {
    const list = await fetchApi<any[]>('/chat/consejeros', {
      headers: { Authorization: `Bearer ${token}` }
    });
    return (list || []).map((c: any) => ({
      cveUser: c.cveUser ?? c.CveUser,
      nombre: c.nombre ?? c.Nombre,
      userName: c.userName ?? c.UserName,
      email: c.email ?? c.Email ?? '',
      rol: c.rol ?? c.Rol ?? 'Consejero',
      cveUnOperativa: c.cveUnOperativa ?? c.CveUnOperativa,
      mensajesNoLeidos: c.mensajesNoLeidos ?? c.MensajesNoLeidos ?? 0
    }));
  },

  async getChatResumenNoLeidos(token: string) {
    return fetchApi<{ totalNoLeidos: number; ultimosMensajes: any[] }>('/chat/resumen-no-leidos', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  // 12. Módulo de Validación Institucional y BUET
  async getValidacionResumen(token: string) {
    return fetchApi<any>('/validacion/resumen', {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async buscarCandidatosValidacion(token: string, q: string) {
    return fetchApi<any[]>(`/validacion/candidatos/buscar?q=${encodeURIComponent(q)}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async verificarEmpresa(
    token: string,
    id: number,
    verificada: boolean,
    certificacionTipo?: 'BUET' | 'BOLSA_INTERNA' | 'REVOCAR'
  ) {
    return fetchApi<any>(`/validacion/empresa/${id}/verificar`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ verificada, certificacionTipo })
    });
  },

  async enviarEmpresaAlMicroservicio(token: string, id: number) {
    return fetchApi<any>(`/validacion/empresa/${id}/enviar-microservicio`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      }
    });
  },

  async enviarVacanteAlMicroservicio(token: string, id: number) {
    return fetchApi<any>(`/validacion/vacante/${id}/enviar-microservicio`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      }
    });
  },

  async enviarCandidatoAlMicroservicio(token: string, id: number) {
    return fetchApi<any>(`/validacion/candidato/${id}/enviar-microservicio`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      }
    });
  },

  async updateOfertaEstatus(token: string, id: number, estatus: number, publicarBUE?: boolean) {
    return fetchApi<any>(`/validacion/vacante/${id}/estatus`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ estatus, publicarBUE })
    });
  },

  async actualizarEstatusOferta(token: string, id: number, estatus: number, publicarBUE?: boolean) {
    return this.updateOfertaEstatus(token, id, estatus, publicarBUE);
  },

  async guardarObservacionesOferta(token: string, id: number, observaciones: string, usuario?: string) {
    return fetchApi<{ success: boolean; id: number; observaciones: string; message?: string }>(
      `/validacion/vacante/${id}/observaciones`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ observaciones, usuario })
      }
    );
  },

  async verificarCandidato(token: string, id: number, verificada: boolean) {
    return fetchApi<any>(`/validacion/candidato/${id}/verificar`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ verificada })
    });
  },

  async enviarLoteAlBuzonSivilab(
    token: string,
    tipo: 'EMPRESA' | 'VACANTE' | 'CANDIDATO',
    ids: number[]
  ) {
    return fetchApi<{ success: boolean; procesados: number; message?: string }>('/validacion/enviar-buzon-lote', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ tipo, ids })
    });
  },

  // 13. Incorporación desde Buzón BUET hacia SIVILAB
  async getPendientesIncorporacion(token: string, todos: boolean = true) {
    return fetchApi<any[]>(`/buzonbuet/pendientes-incorporacion${todos ? '?todos=true' : ''}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async incorporarItemBuet(
    token: string,
    tipo: string,
    id: number,
    estadoValidacion: string = 'APROBADA',
    motivoRechazo?: string
  ) {
    return fetchApi<{
      success: boolean;
      resultado?: any;
      validacionResponse?: {
        correlationId: string;
        estadoValidacion: string;
        entidadIdSivilab?: string;
        motivoRechazo?: string;
      };
      mensaje?: string;
    }>('/buzonbuet/incorporar', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ tipo, id, estadoValidacion, motivoRechazo })
    });
  },

  async descartarItemBuet(
    token: string,
    tipo: string,
    id: number,
    motivoRechazo?: string,
    estadoValidacion: string = 'RECHAZADA'
  ) {
    return fetchApi<{
      success: boolean;
      validacionResponse?: {
        correlationId: string;
        estadoValidacion: string;
        entidadIdSivilab?: string;
        motivoRechazo?: string;
      };
      message?: string;
    }>('/buzonbuet/descartar', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ tipo, id, estadoValidacion, motivoRechazo })
    });
  },

  async getResumenEstadosBuzon(token: string, top: number = 150) {
    return fetchApi<{
      errores: any[];
      reintentos: any[];
      recibidosExito: any[];
      spWarning?: string;
    }>(`/buzonbuet/resumen-estados?top=${top}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async descartarLoteBuet(
    token: string,
    tipo: string,
    ids: number[]
  ) {
    return fetchApi<{
      success: boolean;
      descartados: number;
      message?: string;
    }>('/buzonbuet/descartar-lote', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ tipo, ids })
    });
  },

  async probarWebhookPing() {
    return fetchApi<any>('/buzonbuet/webhook/ping');
  },

  // 14. Portal Público de Ofertas y Postulaciones (QR y Enlace Web Abierto)
  async getOfertaPublica(identificador: string) {
    return fetchApi<any>(`/portal-publico/oferta/${encodeURIComponent(identificador)}`);
  },

  async getEmpresaPublicaConOfertas(identificador: string) {
    return fetchApi<{ empresa: any; ofertas: any[] }>(`/portal-publico/empresa/${encodeURIComponent(identificador)}`);
  },

  async registrarPostulacionPublica(formData: FormData) {
    const response = await fetch(`${API_BASE_URL}/portal-publico/postular`, {
      method: 'POST',
      body: formData
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || data.details || 'Error al procesar la postulación.');
    }
    return data;
  },

  async getPostulacionesPorVacante(token: string, cveVacante: number | string) {
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return fetchApi<any[]>(`/portal-publico/postulaciones/vacante/${cveVacante}`, {
      headers
    });
  },

  async actualizarEstatusPostulacion(token: string, id: number, data: { estatus: string; atendidoPor?: string; observaciones?: string }) {
    return fetchApi<any>(`/portal-publico/postulaciones/${id}/estatus`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
  },

  async getMunicipiosPublicos() {
    return fetchApi<any[]>('/catalogos/ubicacion/municipios?estado=07');
  },

  // ── Bolsa de Trabajo Pública (Portal Público) ──────────────────────────────
  async getFiltrosBolsaTrabajo() {
    return fetchApi<any>('/portal-publico/filtros-bolsa', { headers: {} });
  },

  async getVacantesPublicas(params: {
    busqueda?: string;
    cveMunicipio?: number;
    cveEscolaridad?: number;
    salarioMin?: number;
    soloSinExperiencia?: boolean;
    soloAbriendoEspacios?: boolean;
    pagina?: number;
    registrosPorPagina?: number;
  }) {
    const qs = new URLSearchParams();
    if (params.busqueda) qs.set('busqueda', params.busqueda);
    if (params.cveMunicipio) qs.set('cveMunicipio', String(params.cveMunicipio));
    if (params.cveEscolaridad) qs.set('cveEscolaridad', String(params.cveEscolaridad));
    if (params.salarioMin) qs.set('salarioMin', String(params.salarioMin));
    if (params.soloSinExperiencia) qs.set('soloSinExperiencia', 'true');
    if (params.soloAbriendoEspacios) qs.set('soloAbriendoEspacios', 'true');
    if (params.pagina) qs.set('pagina', String(params.pagina));
    if (params.registrosPorPagina) qs.set('registrosPorPagina', String(params.registrosPorPagina));
    return fetchApi<any>(`/portal-publico/vacantes?${qs.toString()}`, { headers: {} });
  },

  async registrarSolicitudEmpresa(dto: { nombreEmpresa: string; contactoNombre?: string; telefono: string; email?: string; municipio?: string; puestoOfrecido?: string; salario?: number; noPlazas?: number; descripcion?: string; giro?: string }) {
    return fetchApi<any>('/portal-publico/solicitud-empresa', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dto) });
  },

  async getSolicitudesEmpresaPublica(estatus?: string, pagina = 1) {
    const qs = new URLSearchParams();
    if (estatus && estatus !== 'Todas') qs.set('estatus', estatus);
    qs.set('pagina', String(pagina));
    return fetchApi<{ items: any[]; spPendiente?: boolean; mensaje?: string }>(`/portal-publico/solicitudes-empresa?${qs.toString()}`, { headers: {} });
  },

  async actualizarEstatusSolicitudEmpresa(
    id: number,
    estatus: string,
    atendidoPor?: string,
    cveVacante?: number,
    cveEmpresa?: number,
    observaciones?: string
  ) {
    return fetchApi<any>(`/portal-publico/solicitudes-empresa/${id}/estatus`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estatus, atendidoPor, cveVacante, cveEmpresa, observaciones })
    });
  },

  async consultarSeguimientoEmpresa(folio: string) {
    return fetchApi<any>(`/portal-publico/seguimiento-empresa/${encodeURIComponent(folio.trim())}`, { headers: {} });
  },

  async getCandidatosCompatibles(params: { cveMunicipio?: number; cveEscolaridad?: number; puestoKeyword?: string }) {
    const qs = new URLSearchParams();
    if (params.cveMunicipio) qs.set('cveMunicipio', String(params.cveMunicipio));
    if (params.cveEscolaridad) qs.set('cveEscolaridad', String(params.cveEscolaridad));
    if (params.puestoKeyword) qs.set('puestoKeyword', params.puestoKeyword);
    return fetchApi<any>(`/portal-publico/candidatos-compatibles?${qs.toString()}`, { headers: {} });
  }
};


