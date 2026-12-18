import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { EscuelasCarrerasAdmin } from '../components/EscuelasCarrerasAdmin';
import { ReportesConfigModal } from '../components/ReportesConfigModal';
import { ConfiguracionPortalModal } from '../components/ConfiguracionPortalModal';
import { SmtpConfigModal } from '../components/SmtpConfigModal';
import { GestorTareasRol } from '../components/GestorTareasRol';
import { UsuarioFormModal } from '../components/UsuarioFormModal';
import { AdminGamificacionModal } from '../components/AdminGamificacionModal';
import { AdminPoliticasModal } from '../components/AdminPoliticasModal';
import { FuncionariosAdmin } from '../components/FuncionariosAdmin';
import { AuditoriaSistemaModal } from '../components/AuditoriaSistemaModal';
import { FormatoAtencionConfigModal } from '../components/FormatoAtencionConfigModal';
import { DatosClavesModal } from '../components/DatosClavesModal';
import { ReporteCertificacionesModal } from '../components/ReporteCertificacionesModal';
import { api } from '../services/api';
import Swal from 'sweetalert2';

export default function AdminView() {
  const {
    token,
    usersList,
    setUsersList,
    userSearchQuery,
    setUserSearchQuery,
    userTypeFilter,
    setUserTypeFilter,
    showResetPasswordModal,
    setShowResetPasswordModal,
    resetPasswordForm,
    setResetPasswordForm,
    handleToggleUserStatus,
    handleResetPassword,
    fetchUsers,
    userInfo,
    activeRole,
    handleRoleSwitch
  } = useAppContext();

  const navigate = useNavigate();

  const [showEscuelasModal, setShowEscuelasModal] = useState(false);
  const [showReportesModal, setShowReportesModal] = useState(false);
  const [showConfigPortalModal, setShowConfigPortalModal] = useState(false);
  const [showSmtpModal, setShowSmtpModal] = useState(false);
  const [showGestorTareasModal, setShowGestorTareasModal] = useState(false);
  const [showAdminGamificacionModal, setShowAdminGamificacionModal] = useState(false);
  const [showAdminPoliticasModal, setShowAdminPoliticasModal] = useState(false);
  const [showFormatoAtencionAdminModal, setShowFormatoAtencionAdminModal] = useState(false);
  const [showDatosClavesModal, setShowDatosClavesModal] = useState(false);
  const [showReporteCertificacionesModal, setShowReporteCertificacionesModal] = useState(false);
  const [showFuncionariosAdmin, setShowFuncionariosAdmin] = useState(false);
  const [showAuditoriaModal, setShowAuditoriaModal] = useState(false);
  const [recentAuditLogs, setRecentAuditLogs] = useState<any[]>([]);
  const [isLoadingRecentAudit, setIsLoadingRecentAudit] = useState(false);
  const [userFormState, setUserFormState] = useState<{isOpen: boolean, mode: 'create' | 'edit' | 'migrate', user?: any}>({ isOpen: false, mode: 'create' });

  useEffect(() => {
    if (token) {
      setIsLoadingRecentAudit(true);
      api.getAuditoriaLogs(token, { pageSize: 4 })
        .then((res) => {
          if (res && res.items) setRecentAuditLogs(res.items);
        })
        .catch((err) => console.error("Error cargando auditoría en vivo:", err))
        .finally(() => setIsLoadingRecentAudit(false));
    }
  }, [token, showAuditoriaModal]);

  useEffect(() => {
    if (token && fetchUsers) {
      fetchUsers();
    }
  }, [token, fetchUsers]);

  const hasPermission = (tarea: string) => {
    if (userInfo?.idRol === 1 || userInfo?.rol === 'ADMINISTRADOR' || userInfo?.rol === 'ADMIN') return true;
    return userInfo?.tareas?.includes(tarea) ?? false;
  };

  return (
    <div className="space-y-8 animate-fade-in gob-card p-8 bg-white text-left">
      <div className="pb-6 border-b border-gob-border">
        <h2 className="text-2xl font-bold text-[#545454]">Panel de Administración</h2>
        <p className="text-xs text-slate-500 mt-1">Configuración global del portal y auditorías de seguridad.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        <div className="bg-[#f5f5f7] p-6 rounded border border-gob-border space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-gob-border pb-1.5">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Auditoría del Sistema en Vivo</h3>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">Tiempo Real</span>
            </div>

            <div className="bg-white p-3 rounded-lg text-xs font-mono space-y-2 border border-gob-border min-h-[140px] flex flex-col justify-center">
              {isLoadingRecentAudit ? (
                <p className="text-slate-400 italic text-center py-4">Cargando eventos recientes...</p>
              ) : recentAuditLogs.length > 0 ? (
                recentAuditLogs.map((log) => (
                  <div key={log.id} className="flex items-center justify-between gap-2 border-b border-slate-50 pb-1.5 last:border-0 last:pb-0">
                    <div className="min-w-0">
                      <span className="text-slate-400 text-[10px] block">[{new Date(log.fechaRegistro).toLocaleTimeString('es-MX')}] {log.nombreUsuario || log.userName}</span>
                      <span className="font-semibold text-slate-700 text-[11px] truncate block" title={log.accion}>
                        {log.accion}
                      </span>
                    </div>
                    {(() => {
                      const isConsulta = log.tipoOperacion === 'CONSULTA' || log.accion?.includes('[GET]');
                      const isCreacion = !isConsulta && (log.tipoOperacion === 'CREACION' || log.accion?.includes('[POST]'));
                      const isModificacion = !isConsulta && !isCreacion && (log.tipoOperacion === 'MODIFICACION' || log.accion?.includes('[PUT]') || log.accion?.includes('[PATCH]'));
                      const isEliminacion = !isConsulta && !isCreacion && !isModificacion && (log.tipoOperacion === 'ELIMINACION' || log.accion?.includes('[DELETE]'));

                      return (
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 ${
                          isConsulta ? 'bg-indigo-50 text-indigo-700' :
                          isCreacion ? 'bg-emerald-100 text-emerald-800' :
                          isModificacion ? 'bg-amber-100 text-amber-800' :
                          isEliminacion ? 'bg-rose-100 text-rose-800' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {isConsulta ? 'CONSULTA' : isCreacion ? 'ALTA' : isModificacion ? 'CAMBIO' : isEliminacion ? 'BAJA' : 'ACCIÓN'}
                        </span>
                      );
                    })()}
                  </div>
                ))
              ) : (
                <p className="text-slate-400 italic text-center py-4">No hay eventos recientes registrados.</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAuditoriaModal(true)}
            className="w-full bg-[#c90166] hover:bg-[#a60154] text-white font-bold text-xs uppercase tracking-wider py-3 px-4 rounded-lg transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer mt-2"
          >
            <span>🛡️ Abrir Centro de Auditoría Completo (360°)</span>
          </button>
        </div>

        <div className="bg-[#f5f5f7] p-6 rounded border border-gob-border space-y-4">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider border-b border-gob-border pb-1">Catálogos de Parámetros y Validación</h3>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => navigate('/validacion')}
              className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white p-4 rounded border border-amber-600 transition-all text-xs font-bold uppercase tracking-wider text-left cursor-pointer col-span-2 flex items-center justify-between shadow-md"
            >
              <div className="flex items-center gap-2.5">
                <span className="text-lg">🎖️</span>
                <div>
                  <div className="font-black text-[11px] tracking-wide">Módulo de Validación Institucional (BUET)</div>
                  <div className="text-[10px] text-amber-100 font-medium normal-case">Auditoría de empresas, sello oficial a vacantes y verificación de candidatos</div>
                </div>
              </div>
              <span className="text-[10px] bg-white/25 text-white px-2.5 py-1 rounded-md font-mono font-extrabold uppercase tracking-wider">ACCEDER</span>
            </button>

            {hasPermission('ADMIN_CATALOGOS') && (
              <button
                onClick={() => setShowEscuelasModal(true)}
                className="bg-[#009887] text-white p-4 rounded border border-[#009887] hover:bg-[#007063] transition-all text-xs font-bold uppercase tracking-wider text-left cursor-pointer col-span-2 flex items-center justify-between shadow-sm"
              >
                <span>🏛️ Escuelas y Carreras (CRUD)</span>
                <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded font-mono">ADMIN</span>
              </button>
            )}
            
            {hasPermission('CONFIG_REPORTES') && (
              <button 
                onClick={() => setShowReportesModal(true)}
                className="bg-white p-4 rounded border border-gob-border hover:border-[#4a90e2] hover:bg-slate-50 transition-all text-xs font-bold uppercase tracking-wider text-left text-slate-600 cursor-pointer col-span-2 sm:col-span-1"
              >
                📄 Config. de Reportes (Logos)
              </button>
            )}
            {hasPermission('CONFIG_REPORTES') && (
              <button 
                onClick={() => setShowFormatoAtencionAdminModal(true)}
                className="bg-white p-4 rounded border border-gob-border hover:border-[#c90166] hover:bg-[#c90166]/10 transition-all text-xs font-bold uppercase tracking-wider text-left text-[#545454] cursor-pointer col-span-2 sm:col-span-1 shadow-xs flex items-center justify-between"
              >
                <span>📋 Formato de Atención</span>
                <span className="text-[10px] bg-[#c90166] text-white px-2 py-0.5 rounded font-mono font-bold">OFICIAL</span>
              </button>
            )}
            <button 
              onClick={() => setShowConfigPortalModal(true)}
              className="bg-white p-4 rounded border border-gob-border hover:border-[#4a90e2] hover:bg-slate-50 transition-all text-xs font-bold uppercase tracking-wider text-left text-slate-600 cursor-pointer col-span-2 sm:col-span-1"
            >
              ⚙️ Config. del Portal
            </button>
            <button
              onClick={() => setShowDatosClavesModal(true)}
              className="bg-white p-4 rounded border border-gob-border hover:border-[#bc955c] hover:bg-amber-50/40 transition-all text-xs font-bold uppercase tracking-wider text-left text-[#235b4e] cursor-pointer col-span-2 sm:col-span-1 shadow-xs flex items-center justify-between"
            >
              <span>🔑 Datos Claves</span>
              <span className="text-[10px] bg-[#bc955c]/20 text-[#235b4e] border border-[#bc955c]/40 px-2 py-0.5 rounded font-mono font-bold">CONFIG</span>
            </button>
            <button
              onClick={() => setShowReporteCertificacionesModal(true)}
              className="bg-white p-4 rounded border border-gob-border hover:border-[#235b4e] hover:bg-emerald-50/40 transition-all text-xs font-bold uppercase tracking-wider text-left text-[#235b4e] cursor-pointer col-span-2 sm:col-span-1 shadow-xs flex items-center justify-between"
            >
              <span>🛡️ Reporte Certificaciones</span>
              <span className="text-[10px] bg-emerald-100 text-[#235b4e] border border-emerald-300 px-2 py-0.5 rounded font-mono font-bold">REPORTE</span>
            </button>
            <button 
              onClick={() => setShowAdminPoliticasModal(true)}
              className="bg-white p-4 rounded border border-gob-border hover:border-[#4a90e2] hover:bg-slate-50 transition-all text-xs font-bold uppercase tracking-wider text-left text-slate-600 cursor-pointer col-span-2 sm:col-span-1"
            >
              📝 Editar Políticas (HTML)
            </button>

            <button 
              onClick={() => setShowSmtpModal(true)}
              className="bg-white p-4 rounded border border-gob-border hover:border-[#4a90e2] hover:bg-slate-50 transition-all text-xs font-bold uppercase tracking-wider text-left text-slate-600 cursor-pointer col-span-2 sm:col-span-1"
            >
              📧 Configuración SMTP
            </button>
            {hasPermission('GESTOR_TAREAS_ROL') && (
              <button 
                onClick={() => setShowGestorTareasModal(true)}
                className="bg-white p-4 rounded border border-gob-border hover:border-[#4a90e2] hover:bg-slate-50 transition-all text-xs font-bold uppercase tracking-wider text-left text-slate-600 cursor-pointer col-span-2 sm:col-span-1"
              >
                🛡️ Gestor Tareas y Roles
              </button>
            )}
            {hasPermission('ADMIN_CATALOGOS') && (
              <button 
                onClick={() => setShowAdminGamificacionModal(true)}
                className="bg-white p-4 rounded border border-gob-border hover:border-[#009887] hover:bg-[#009887]/10 transition-all text-xs font-bold uppercase tracking-wider text-left text-[#545454] cursor-pointer col-span-2 shadow-sm flex items-center justify-between"
              >
                <span>🏆 Progreso de Gamificación (Consejeros)</span>
                <span className="text-[10px] bg-[#009887] text-white px-2 py-0.5 rounded font-mono font-bold">NUEVO</span>
              </button>
            )}
            {hasPermission('ADMIN_CATALOGOS') && (
              <>
                <button 
                  onClick={() => setShowFuncionariosAdmin(true)}
                  className="bg-white p-4 rounded border border-gob-border hover:border-[#c90166] hover:bg-[#c90166]/10 transition-all text-xs font-bold uppercase tracking-wider text-left text-[#545454] cursor-pointer"
                >
                  👥 Funcionarios y Emisores
                </button>
                <button className="bg-white p-4 rounded border border-gob-border hover:border-[#4a90e2] hover:bg-slate-50 transition-all text-xs font-bold uppercase tracking-wider text-left text-slate-600 cursor-pointer">
                  Ocupaciones (SINCO)
                </button>
                <button className="bg-white p-4 rounded border border-gob-border hover:border-[#4a90e2] hover:bg-slate-50 transition-all text-xs font-bold uppercase tracking-wider text-left text-slate-600 cursor-pointer">
                  Oficinas de Enlace
                </button>
                <button className="bg-white p-4 rounded border border-gob-border hover:border-[#4a90e2] hover:bg-slate-50 transition-all text-xs font-bold uppercase tracking-wider text-left text-slate-600 cursor-pointer">
                  Grados Escolares
                </button>
                <button className="bg-white p-4 rounded border border-gob-border hover:border-[#4a90e2] hover:bg-slate-50 transition-all text-xs font-bold uppercase tracking-wider text-left text-slate-600 cursor-pointer">
                  Tipos de Causa
                </button>
              </>
            )}
          </div>
        </div>

        {/* CONTENEDOR MODULAR FUNCIONARIOS */}
        {showFuncionariosAdmin && (
          <div className="md:col-span-2 mb-6 animate-fade-in">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-[#545454]">Gestión de Catálogos</h3>
              <button 
                onClick={() => setShowFuncionariosAdmin(false)}
                className="text-xs font-bold uppercase tracking-wider text-slate-500 hover:text-slate-800"
              >
                Ocultar
              </button>
            </div>
            <FuncionariosAdmin token={token} />
          </div>
        )}

        {/* Demo Switcher - Solo Administradores Principales (Rol=1) */}
        {(userInfo?.idRol === 1 || userInfo?.rol === 'ADMINISTRADOR' || userInfo?.rol === 'ADMIN') && (
          <div className="md:col-span-2 bg-gradient-to-r from-[#1e293b] to-[#334155] p-6 rounded border border-slate-700 shadow-md">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-2 flex items-center gap-2">
              <span className="text-[#bc955c]">⭐</span> Modo Prototipo (Demo Switcher)
            </h3>
            <p className="text-xs text-slate-300 mb-4">
              Use estos botones para cambiar de rol y visualizar la plataforma desde la perspectiva de diferentes usuarios.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => navigate('/')}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded text-xs font-bold uppercase transition-colors"
              >
                Inicio
              </button>
              {(['BUSCADOR', 'EMPRESA', 'CONSEJERO', 'ESTADISTICA', 'ADMIN'] as const).map(role => (
                <button
                  key={role}
                  onClick={() => {
                    if (activeRole === role) {
                      navigate(`/${role.toLowerCase()}`);
                    } else {
                      handleRoleSwitch(role);
                    }
                  }}
                  className={`px-4 py-2 rounded text-xs font-bold uppercase transition-colors ${
                    activeRole === role 
                      ? 'bg-[#bc955c] text-slate-900 shadow-sm'
                      : 'bg-white/10 hover:bg-white/20 text-white'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>
        )}

      </div>

      {showEscuelasModal && (
        <EscuelasCarrerasAdmin
          token={token || ''}
          onClose={() => setShowEscuelasModal(false)}
        />
      )}

      {showReportesModal && (
        <ReportesConfigModal
          token={token || ''}
          onClose={() => setShowReportesModal(false)}
        />
      )}

      {showConfigPortalModal && (
        <ConfiguracionPortalModal
          token={token || ''}
          onClose={() => setShowConfigPortalModal(false)}
        />
      )}

      {showSmtpModal && (
        <SmtpConfigModal
          token={token || ''}
          onClose={() => setShowSmtpModal(false)}
        />
      )}

      {showGestorTareasModal && (
        <GestorTareasRol
          onClose={() => setShowGestorTareasModal(false)}
        />
      )}

      {showAdminGamificacionModal && (
        <AdminGamificacionModal
          token={token || ''}
          onClose={() => setShowAdminGamificacionModal(false)}
        />
      )}

      {/* Gestión de Usuarios de la Plataforma */}
      <div className="pt-8 border-t border-gob-border space-y-6 text-slate-800 text-left">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h3 className="text-lg font-bold text-[#545454]">Gestión de Usuarios</h3>
            <p className="text-xs text-slate-500">Cuentas internas y accesos web de buscadores y empresas.</p>
          </div>
          <button 
            onClick={() => setUserFormState({ isOpen: true, mode: 'create' })}
            className="bg-[#009887] hover:bg-[#007063] text-white font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded transition-all cursor-pointer shadow-sm"
          >
            + Registrar Nuevo Usuario
          </button>
        </div>

        {/* Barra de Filtros */}
        <div className="flex flex-col sm:flex-row gap-4 bg-[#f5f5f7] p-4 rounded border border-gob-border">
          <div className="flex-1">
            <input 
              type="text" 
              placeholder="Buscar por usuario, nombre o email..." 
              value={userSearchQuery}
              onChange={(e) => setUserSearchQuery(e.target.value)}
              className="w-full p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] text-xs font-semibold bg-white text-slate-800 animate-fade-in"
            />
          </div>
          <div className="w-full sm:w-48">
            <select 
              value={userTypeFilter}
              onChange={(e) => setUserTypeFilter(e.target.value)}
              className="w-full p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] text-xs font-semibold bg-white text-slate-800"
            >
              <option value="all">Todos los Tipos</option>
              <option value="INTERNAL">Interno</option>
              <option value="BUSCADOR">Buscador</option>
              <option value="EMPRESA">Empresa</option>
            </select>
          </div>
        </div>

        {/* Tabla de Usuarios */}
        <div className="border border-gob-border rounded overflow-hidden shadow-sm">
          <table className="w-full text-left border-collapse text-xs sm:text-sm bg-white">
            <thead>
              <tr className="bg-[#f5f5f7] text-slate-500 border-b border-gob-border font-bold text-[10px] sm:text-xs">
                <th className="p-4 uppercase tracking-wider">Usuario / CURP</th>
                <th className="p-4 uppercase tracking-wider">Nombre Completo</th>
                <th className="p-4 uppercase tracking-wider">Correo Electrónico</th>
                <th className="p-4 uppercase tracking-wider">Tipo / Rol</th>
                <th className="p-4 uppercase tracking-wider text-center">Estado</th>
                <th className="p-4 uppercase tracking-wider text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gob-border font-medium text-slate-700">
              {usersList
                .filter((u: any) => {
                  const nombre = u.nombre?.trim() || '';
                  const paterno = u.paterno?.trim() || '';
                  const materno = u.materno?.trim() || '';
                  const hasPaterno = paterno && nombre.toLowerCase().includes(paterno.toLowerCase());
                  const fullNombre = (paterno || materno) && !hasPaterno
                    ? `${nombre} ${paterno} ${materno}`.replace(/\s+/g, ' ').trim()
                    : nombre;

                  const usernameStr = u.username || '';
                  const emailStr = u.email || '';
                  const matchesSearch = usernameStr.toLowerCase().includes(userSearchQuery.toLowerCase()) || 
                                        fullNombre.toLowerCase().includes(userSearchQuery.toLowerCase()) ||
                                        emailStr.toLowerCase().includes(userSearchQuery.toLowerCase());
                  const matchesType = userTypeFilter === 'all' || u.userType === userTypeFilter;
                  return matchesSearch && matchesType;
                })
                .map((usr: any) => {
                  const nombre = usr.nombre?.trim() || '';
                  const paterno = usr.paterno?.trim() || '';
                  const materno = usr.materno?.trim() || '';
                  const hasPaterno = paterno && nombre.toLowerCase().includes(paterno.toLowerCase());
                  const fullNombre = (paterno || materno) && !hasPaterno
                    ? `${nombre} ${paterno} ${materno}`.replace(/\s+/g, ' ').trim()
                    : (nombre || usr.username || '—');

                  return (
                    <tr key={`${usr.userType}-${usr.id}`} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-4 font-mono font-bold text-slate-900">{usr.username}</td>
                      <td className="p-4 font-semibold text-slate-900 uppercase">{fullNombre}</td>
                      <td className="p-4">{usr.email || 'N/D'}</td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 text-[9px] font-bold rounded ${
                        usr.userType === 'INTERNAL' 
                          ? 'bg-blue-50 text-blue-800 border border-blue-200' 
                          : usr.userType === 'BUSCADOR' 
                            ? 'bg-amber-50 text-amber-800 border border-amber-200' 
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      }`}>
                        {usr.role.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <span className={`px-2 py-0.5 text-[9px] font-bold rounded ${
                        usr.activo 
                          ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' 
                          : 'bg-slate-100 text-slate-500 border border-slate-200'
                      }`}>
                        {usr.activo ? 'ACTIVO' : 'INACTIVO'}
                      </span>
                    </td>
                    <td className="p-4 text-center flex items-center justify-center gap-2">
                      {usr.needsMigration ? (
                        <button 
                          onClick={() => setUserFormState({ isOpen: true, mode: 'migrate', user: usr })}
                          className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded transition-all cursor-pointer border bg-orange-50 hover:bg-orange-100 text-orange-700 border-orange-300"
                        >
                          Completar Perfil
                        </button>
                      ) : (
                        <>
                          <button 
                            onClick={() => setUserFormState({ isOpen: true, mode: 'edit', user: usr })}
                            className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded transition-all cursor-pointer border bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-300"
                          >
                            Editar
                          </button>
                          <button 
                            onClick={() => handleToggleUserStatus(usr.userType, usr.id, usr.activo)}
                            className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded transition-all cursor-pointer border ${
                              usr.activo 
                                ? 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-300' 
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-300'
                            }`}
                          >
                            {usr.activo ? 'Desactivar' : 'Activar'}
                          </button>
                          <button 
                            onClick={() => {
                              setResetPasswordForm({ id: usr.id, userType: usr.userType, username: usr.username, newPassword: '' });
                              setShowResetPasswordModal(true);
                            }}
                            className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded transition-all cursor-pointer border bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-300"
                          >
                            Reset Pass
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
              {usersList.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400 italic">No se encontraron usuarios en el sistema.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {userFormState.isOpen && (
        <UsuarioFormModal
          token={token || ''}
          mode={userFormState.mode}
          user={userFormState.user}
          onClose={() => setUserFormState({ ...userFormState, isOpen: false })}
          onSuccess={async () => {
            const mode = userFormState.mode;
            setUserFormState({ ...userFormState, isOpen: false });
            
            if (token) {
              try {
                const refreshed = await api.getUsuarios(token);
                setUsersList(refreshed || []);
              } catch (e) {
                console.error('Error al actualizar usuarios tras guardar:', e);
              }
            }
            if (fetchUsers) {
              fetchUsers();
            }
            
            const actionText = mode === 'create' 
              ? 'registrado' 
              : mode === 'migrate' 
              ? 'migrado' 
              : 'actualizado';
              
            Swal.fire({
              title: '¡Operación Exitosa!',
              text: `El usuario se ha ${actionText} correctamente en el sistema.`,
              icon: 'success',
              confirmButtonColor: '#235b4e',
              confirmButtonText: 'Aceptar',
              customClass: {
                popup: 'rounded-xl',
                title: 'text-slate-800 font-bold',
                confirmButton: 'px-6 py-2 rounded-lg shadow-md hover:bg-opacity-90 transition-all'
              }
            });
          }}
        />
      )}

      {/* MODAL RESET PASSWORD */}
      {showResetPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in text-slate-800 text-left">
          <div className="bg-white rounded-lg border border-gob-border max-w-sm w-full p-6 space-y-4 shadow-xl">
            <div className="flex justify-between items-center border-b border-gob-border pb-3">
              <h3 className="text-lg font-bold text-[#235b4e]">Restablecer Contraseña</h3>
              <button 
                onClick={() => setShowResetPasswordModal(false)}
                className="text-slate-400 hover:text-slate-600 text-xl font-bold cursor-pointer"
              >
                &times;
              </button>
            </div>

            <div className="space-y-3 text-xs font-semibold">
              <p className="text-slate-600">
                Restableciendo contraseña para el usuario: <span className="font-mono font-bold text-slate-900">{resetPasswordForm.username}</span>
              </p>
              <div className="flex flex-col gap-1">
                <label className="text-slate-500 uppercase text-[10px]">Nueva Contraseña</label>
                <input 
                  type="password" 
                  value={resetPasswordForm.newPassword}
                  onChange={(e) => setResetPasswordForm({ ...resetPasswordForm, newPassword: e.target.value })}
                  className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#235b4e] text-slate-800"
                  placeholder="Mínimo 6 caracteres"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-gob-border">
              <button 
                onClick={() => setShowResetPasswordModal(false)}
                className="border border-gob-border hover:bg-slate-50 font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded transition-all cursor-pointer text-slate-600"
              >
                Cancelar
              </button>
              <button 
                onClick={handleResetPassword}
                className="bg-[#235b4e] hover:bg-[#1a473d] text-white font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded transition-all cursor-pointer shadow-sm"
              >
                Guardar Nueva Clave
              </button>
            </div>
          </div>
        </div>
      )}
    
      {showAdminPoliticasModal && (
        <AdminPoliticasModal onClose={() => setShowAdminPoliticasModal(false)} />
      )}

      <AuditoriaSistemaModal
        isOpen={showAuditoriaModal}
        onClose={() => setShowAuditoriaModal(false)}
        token={token}
      />

      {showFormatoAtencionAdminModal && (
        <FormatoAtencionConfigModal
          token={token || ''}
          isOpen={showFormatoAtencionAdminModal}
          onClose={() => setShowFormatoAtencionAdminModal(false)}
        />
      )}

      <DatosClavesModal
        isOpen={showDatosClavesModal}
        onClose={() => setShowDatosClavesModal(false)}
        token={token || ''}
      />

      <ReporteCertificacionesModal
        isOpen={showReporteCertificacionesModal}
        onClose={() => setShowReporteCertificacionesModal(false)}
        token={token || ''}
      />

</div>
  );
}
