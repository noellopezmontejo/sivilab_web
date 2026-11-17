import React, { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  Search,
  Building2,
  Headphones,
  PhoneCall,
  BarChart3,
  Calendar,
  FileSpreadsheet,
  ShieldCheck,
  Inbox,
  HeartHandshake,
  CheckCircle2,
  User,
  LogOut,
  Briefcase,
  Award
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { NotificacionesWidget } from './NotificacionesWidget';

export function FloatingNavbar() {
  const {
    token,
    userInfo,
    activeRole,
    handleRoleSwitch,
    currentSession,
    handleFinalizeAttention,
    palette,
    setPalette
  } = useAppContext();

  const isJade = palette === 'jade';

  const navigate = useNavigate();
  const location = useLocation();
  const activeBtnRef = useRef<HTMLButtonElement | null>(null);

  const hasPermission = (tarea: string) => {
    if (userInfo?.idRol === 1 || userInfo?.rol === 'ADMINISTRADOR' || userInfo?.rol === 'ADMIN') return true;
    return userInfo?.tareas?.includes(tarea) ?? false;
  };

  // Mantener el botón activo enfocado si la pantalla es muy angosta
  useEffect(() => {
    if (activeBtnRef.current) {
      activeBtnRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'center'
      });
    }
  }, [location.pathname]);

  const handleWheel = (e: React.WheelEvent<HTMLElement>) => {
    if (e.deltaY !== 0) {
      e.currentTarget.scrollLeft += e.deltaY;
    }
  };

  const getButtonClass = (isActive: boolean) =>
    `px-2.5 lg:px-3 py-1.5 rounded-lg text-[10px] sm:text-[10.5px] lg:text-[11px] font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer relative flex items-center gap-1.5 whitespace-nowrap shrink-0 select-none ${
      isActive
        ? isJade
          ? 'bg-white text-[#009887] shadow-[0_2px_10px_rgba(0,0,0,0.25)] font-black scale-[1.02]'
          : 'bg-white text-[#bc955c] shadow-[0_2px_10px_rgba(0,0,0,0.25)] font-black scale-[1.02]'
        : 'text-white/85 hover:text-white hover:bg-white/15 active:scale-95'
    }`;

  const renderActiveIndicator = (isActive: boolean) =>
    isActive ? (
      <span className={`absolute bottom-0 left-2 right-2 h-[2.5px] rounded-t-sm shadow-sm ${
        isJade
          ? 'bg-gradient-to-r from-[#c90166] via-[#d3c2b4] to-[#c90166]'
          : 'bg-gradient-to-r from-[#009887] via-[#c90166] to-[#009887]'
      }`} />
    ) : null;

  const isHomeActive = location.pathname === '/' && activeRole !== 'VISITOR';
  const isBuscadorActive = location.pathname === '/buscador';
  const isEmpresaActive = location.pathname === '/empresa';
  const isConsejeroActive = location.pathname === '/consejero';
  const isCallCenterActive = location.pathname === '/callcenter';
  const isEstadisticaActive = location.pathname === '/estadistica';
  const isEventosActive = location.pathname === '/eventos';
  const isReportesActive = location.pathname === '/reportes';
  const isAdminActive = location.pathname === '/admin';
  const isBuzonActive = location.pathname === '/buzonbuet' || location.pathname === '/buzonbue';
  const isValidacionActive = location.pathname === '/validacion';
  const isAtencionCiudadanaActive = location.pathname.includes('/atencion-ciudadana');

  return (
    <header className={`sticky top-0 z-30 w-full backdrop-blur-md transition-all duration-300 border-b border-white/15 ${
      isJade
        ? 'bg-[#009887] shadow-[0_8px_30px_rgba(0,152,135,0.25)]'
        : 'bg-[#bc955c] shadow-[0_8px_30px_rgba(188,149,92,0.25)]'
    }`}>
      {/* 1. Nivel Superior: Identidad Institucional + Controles de Usuario y Sesión */}
      <div className="w-full px-4 sm:px-6 py-2 flex items-center justify-between gap-4 text-white">
        {/* Identidad SIVILAB */}
        <div className="flex items-center gap-2.5">
          <div className={`h-7 w-7 rounded-lg text-white flex items-center justify-center font-black shadow-md border border-white/20 transition-all duration-300 ${
            isJade
              ? 'bg-gradient-to-tr from-[#c90166] to-[#e6368d]'
              : 'bg-gradient-to-tr from-[#009887] to-[#00b39f]'
          }`}>
            <Briefcase className="w-4 h-4 text-white" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-black tracking-tight text-white drop-shadow-sm">
              SIVILAB
            </span>
            <span className="text-[9px] font-bold px-1.5 py-[1px] rounded bg-white/20 text-[#d3c2b4] border border-white/30 font-mono uppercase tracking-wider">
              v3.0
            </span>
            <span className="hidden md:inline text-[10px] text-white/80 font-semibold uppercase tracking-wider">
              • Bolsa Digital de Empleo
            </span>
          </div>
        </div>

        {/* Controles de Operación y Perfil de Usuario */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 text-xs font-semibold">
          {/* Selector de Paleta / Tema Dinámico */}
          <div className="flex items-center bg-black/20 backdrop-blur-md rounded-xl p-1 border border-white/20 shadow-xs" title="Elige la paleta visual">
            <button
              type="button"
              onClick={() => setPalette('jade')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
                isJade
                  ? 'bg-white text-[#009887] shadow-sm font-black scale-[1.02]'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
              title="Cambiar a Tema Verde Jade"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-[#009887] ring-1 ring-white/60"></span>
              <span className="hidden sm:inline">Jade</span>
            </button>
            <button
              type="button"
              onClick={() => setPalette('beige')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
                !isJade
                  ? 'bg-white text-[#bc955c] shadow-sm font-black scale-[1.02]'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
              title="Cambiar a Tema Beige"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-[#bc955c] ring-1 ring-white/60"></span>
              <span className="hidden sm:inline">Beige</span>
            </button>
          </div>

          {/* Finalizar Atención */}
          <button
            disabled={!currentSession}
            onClick={() => {
              if (currentSession) {
                handleFinalizeAttention(currentSession.citaId);
              }
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all border ${
              currentSession
                ? 'bg-emerald-600/30 border-emerald-400/60 text-white hover:bg-emerald-600/50 shadow-md cursor-pointer animate-pulse'
                : 'bg-white/5 border-white/10 text-white/40 cursor-not-allowed'
            }`}
            title={currentSession ? 'Finalizar atención activa' : 'Sin atención activa en curso'}
          >
            <CheckCircle2 className={`w-3.5 h-3.5 ${currentSession ? 'text-emerald-400' : 'text-white/40'}`} />
            <span className="text-[10px] font-bold tracking-tight uppercase">
              Finalizar atención
            </span>
          </button>

          {/* Separador Vertical */}
          <div className="hidden sm:block h-6 w-px bg-white/20"></div>

          {/* Sección de Perfil */}
          {token ? (
            <div className="flex items-center gap-2.5">
              <NotificacionesWidget />

              <div className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl bg-black/20 border border-white/10 shadow-sm backdrop-blur-sm">
                <div className={`h-7 w-7 rounded-lg text-white flex items-center justify-center font-black text-xs shadow-inner ring-1 ring-white/30 shrink-0 transition-all duration-300 ${
                  isJade
                    ? 'bg-gradient-to-tr from-[#c90166] to-[#e6368d]'
                    : 'bg-gradient-to-tr from-[#009887] to-[#00b39f]'
                }`}>
                  <User className="h-4 w-4 text-white" />
                </div>

                <div className="flex flex-col text-left leading-tight">
                  <span
                    className="text-[11px] font-extrabold uppercase tracking-wide text-white line-clamp-1 max-w-[130px] lg:max-w-[180px]"
                    title={userInfo?.nombre || 'Operador'}
                  >
                    {userInfo?.nombre || 'Operador'}
                  </span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    {userInfo?.rol && (
                      <span className="text-[8.5px] text-[#d3c2b4] font-extrabold uppercase tracking-wider px-1.5 py-[0.5px] rounded bg-white/10 border border-[#d3c2b4]/40 leading-none">
                        {userInfo.rol}
                      </span>
                    )}
                    <button
                      onClick={() => handleRoleSwitch('VISITOR')}
                      className="text-[9.5px] text-white/70 hover:text-red-300 font-bold transition-colors underline cursor-pointer leading-none flex items-center gap-0.5"
                      title="Cerrar sesión"
                    >
                      <LogOut className="w-2.5 h-2.5 inline" />
                      Cerrar sesión
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* 2. Nivel Inferior: Barra de Menú Completa que abarca el 100% del ancho */}
      <div className={`border-t border-white/20 px-3 sm:px-6 py-1.5 shadow-inner transition-colors duration-300 ${
        isJade ? 'bg-[#008577]' : 'bg-[#a6824c]'
      }`}>
        <nav
          onWheel={handleWheel}
          className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar scroll-smooth w-full"
        >
          {/* Inicio */}
          <button
            ref={isHomeActive ? activeBtnRef : null}
            onClick={() => {
              if (!token) return;
              navigate('/');
            }}
            className={getButtonClass(isHomeActive)}
            title="Inicio"
          >
            {renderActiveIndicator(isHomeActive)}
            <Home className="w-3.5 h-3.5 shrink-0" />
            <span>Inicio</span>
          </button>

          {/* Buscador */}
          {!userInfo?.rol?.includes('CALL CENTER') &&
            (userInfo?.idRol === 1 ||
              userInfo?.rol === 'ADMINISTRADOR' ||
              userInfo?.rol === 'ADMIN' ||
              userInfo?.rol === 'BUSCADOR') && (
              <button
                ref={isBuscadorActive ? activeBtnRef : null}
                onClick={() => {
                  if (activeRole !== 'BUSCADOR') {
                    handleRoleSwitch('BUSCADOR');
                  }
                  navigate('/buscador');
                }}
                className={getButtonClass(isBuscadorActive)}
                title="Buscador"
              >
                {renderActiveIndicator(isBuscadorActive)}
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span>Buscador</span>
              </button>
            )}

          {/* Empresa */}
          {(userInfo?.idRol === 1 ||
            userInfo?.rol === 'ADMINISTRADOR' ||
            userInfo?.rol === 'ADMIN' ||
            userInfo?.rol === 'EMPRESA' ||
            hasPermission('ADMIN_OFERTAS') ||
            hasPermission('ADMIN_EMPRESAS') ||
            (!userInfo?.rol?.includes('CALL CENTER') && (userInfo?.idRol === 1 || (userInfo?.idRol ?? 0) >= 2))) && (
              <button
                ref={isEmpresaActive ? activeBtnRef : null}
                onClick={() => {
                  if (activeRole !== 'EMPRESA') {
                    handleRoleSwitch('EMPRESA');
                  }
                  navigate('/empresa');
                }}
                className={getButtonClass(isEmpresaActive)}
                title="Empresa"
              >
                {renderActiveIndicator(isEmpresaActive)}
                <Building2 className="w-3.5 h-3.5 shrink-0" />
                <span>Empresa</span>
              </button>
            )}

          {/* Panel de Atención */}
          {(userInfo?.idRol === 1 ||
            userInfo?.rol === 'ADMINISTRADOR' ||
            userInfo?.rol === 'ADMIN' ||
            hasPermission('PANEL_ATENCION') ||
            userInfo?.rol?.includes('CONSEJERO')) && (
            <button
              ref={isConsejeroActive ? activeBtnRef : null}
              onClick={() => {
                if (activeRole !== 'CONSEJERO') {
                  handleRoleSwitch('CONSEJERO');
                }
                navigate('/consejero');
              }}
              className={getButtonClass(isConsejeroActive)}
              title="Panel de Atención"
            >
              {renderActiveIndicator(isConsejeroActive)}
              <Headphones className="w-3.5 h-3.5 shrink-0" />
              <span>Panel de Atención</span>
            </button>
          )}

          {/* Call Center */}
          {(userInfo?.idRol === 1 ||
            userInfo?.rol === 'ADMINISTRADOR' ||
            userInfo?.rol === 'ADMIN' ||
            userInfo?.rol?.includes('CALL CENTER') ||
            hasPermission('PANEL_CALL_CENTER')) && (
            <button
              ref={isCallCenterActive ? activeBtnRef : null}
              onClick={() => {
                if (activeRole !== 'CALL_CENTER') {
                  handleRoleSwitch('CALL_CENTER');
                }
                navigate('/callcenter');
              }}
              className={getButtonClass(isCallCenterActive)}
              title="Panel de Call Center"
            >
              {renderActiveIndicator(isCallCenterActive)}
              <PhoneCall className="w-3.5 h-3.5 shrink-0" />
              <span>Call Center</span>
            </button>
          )}

          {/* Estadística */}
          {(userInfo?.idRol === 1 ||
            hasPermission('VER_DASHBOARD') ||
            (!userInfo?.rol?.includes('CALL CENTER') &&
              ((userInfo?.idRol ?? 0) >= 2 ||
                userInfo?.rol?.includes('CONSEJERO') ||
                userInfo?.rol === 'OPERADOR OFICINA' ||
                userInfo?.rol === 'ADMIN' ||
                userInfo?.rol === 'ESTADISTICA' ||
                userInfo?.rol === 'CONSULTOR'))) && (
              <button
                ref={isEstadisticaActive ? activeBtnRef : null}
                onClick={() => {
                  if (activeRole !== 'ESTADISTICA') {
                    handleRoleSwitch('ESTADISTICA');
                  }
                  navigate('/estadistica');
                }}
                className={getButtonClass(isEstadisticaActive)}
                title="Estadística"
              >
                {renderActiveIndicator(isEstadisticaActive)}
                <BarChart3 className="w-3.5 h-3.5 shrink-0" />
                <span>Estadística</span>
              </button>
            )}

          {/* Eventos */}
          {(userInfo?.idRol === 1 ||
            userInfo?.rol === 'ADMINISTRADOR' ||
            userInfo?.rol === 'ADMIN' ||
            hasPermission('CONSULTA_EVENTOS') ||
            hasPermission('REGISTRO_EVENTOS') ||
            !userInfo?.rol?.includes('CALL CENTER')) && (
            <button
              ref={isEventosActive ? activeBtnRef : null}
              onClick={() => {
                navigate('/eventos');
              }}
              className={getButtonClass(isEventosActive)}
              title="Eventos"
            >
              {renderActiveIndicator(isEventosActive)}
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              <span>Eventos</span>
            </button>
          )}

          {/* Reportes */}
          {token &&
            (userInfo?.idRol === 1 ||
              hasPermission('VER_REPORTES') ||
              hasPermission('REPORTE_ATENCION') ||
              (!userInfo?.rol?.includes('CALL CENTER') && (hasPermission('VER_REPORTES') || hasPermission('REPORTE_ATENCION')))) && (
              <button
                ref={isReportesActive ? activeBtnRef : null}
                onClick={() => {
                  navigate('/reportes');
                }}
                className={getButtonClass(isReportesActive)}
                title="Reportes"
              >
                {renderActiveIndicator(isReportesActive)}
                <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
                <span>Reportes</span>
              </button>
            )}

          {/* Panel Admin */}
          {(userInfo?.idRol === 1 ||
            userInfo?.rol === 'ADMINISTRADOR' ||
            userInfo?.rol === 'ADMIN') && (
            <button
              ref={isAdminActive ? activeBtnRef : null}
              onClick={() => {
                if (activeRole !== 'ADMIN') {
                  handleRoleSwitch('ADMIN');
                }
                navigate('/admin');
              }}
              className={getButtonClass(isAdminActive)}
              title="Panel Admin"
            >
              {renderActiveIndicator(isAdminActive)}
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Panel Admin</span>
            </button>
          )}

          {/* Buzón BUET */}
          {token && activeRole === 'ADMIN' && (
            <button
              ref={isBuzonActive ? activeBtnRef : null}
              onClick={() => {
                navigate('/buzonbuet');
              }}
              className={getButtonClass(isBuzonActive)}
              title="Buzón BUET (Bolsa Única de Empleo del Trabajo)"
            >
              <Inbox className="w-3.5 h-3.5 shrink-0" />
              <span>Buzón BUET</span>
            </button>
          )}

          {/* Validación BUET */}
          {token &&
            (userInfo?.idRol === 1 ||
              userInfo?.rol === 'ADMINISTRADOR' ||
              userInfo?.rol === 'ADMIN' ||
              userInfo?.rol?.includes('CONSEJERO') ||
              hasPermission('ADMIN_EMPRESAS') ||
              hasPermission('ADMIN_OFERTAS')) && (
              <button
                ref={isValidacionActive ? activeBtnRef : null}
                onClick={() => {
                  navigate('/validacion');
                }}
                className={getButtonClass(isValidacionActive)}
                title="Módulo de Validación Institucional (Empresas, Ofertas y Candidatos BUET)"
              >
                {renderActiveIndicator(isValidacionActive)}
                <Award className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                <span>Validación BUET</span>
              </button>
            )}

          {/* Atención Ciudadana */}
          {token &&
            (userInfo?.idRol === 1 ||
              userInfo?.rol === 'ADMINISTRADOR' ||
              userInfo?.rol === 'ADMIN' ||
              hasPermission('ATENCION_CIUDADANA')) && (
              <button
                ref={isAtencionCiudadanaActive ? activeBtnRef : null}
                onClick={() => {
                  navigate('/atencion-ciudadana');
                }}
                className={getButtonClass(isAtencionCiudadanaActive)}
                title="Atención Ciudadana"
              >
                {renderActiveIndicator(isAtencionCiudadanaActive)}
                <HeartHandshake className="w-3.5 h-3.5 shrink-0" />
                <span>Atención Ciudadana</span>
              </button>
            )}
        </nav>
      </div>

      {/* Franja de Acento Institucional Dinámica */}
      <div className={`h-[3.5px] w-full transition-all duration-300 ${
        isJade
          ? 'bg-gradient-to-r from-[#c90166] via-[#d3c2b4] to-[#c90166] shadow-[0_2px_8px_rgba(201,1,102,0.4)]'
          : 'bg-gradient-to-r from-[#009887] via-[#c90166] to-[#009887] shadow-[0_2px_8px_rgba(0,152,135,0.4)]'
      }`}></div>
    </header>
  );
}
