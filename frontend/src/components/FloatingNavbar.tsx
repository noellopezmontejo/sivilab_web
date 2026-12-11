import React, { useEffect, useRef, useState } from 'react';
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
  Award,
  ChevronDown,
  Menu,
  X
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Cerrar menú hamburguesa al cambiar de ruta
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const currentSectionLabel = (() => {
    const p = location.pathname;
    if (p === '/') return 'Inicio';
    if (p.startsWith('/buscador')) return 'Buscador';
    if (p.startsWith('/empresa')) return 'Empresa';
    if (p.startsWith('/consejero')) return 'Panel de Atención';
    if (p.startsWith('/callcenter')) return 'Call Center';
    if (p.startsWith('/estadistica')) return 'Estadística';
    if (p.startsWith('/eventos')) return 'Eventos';
    if (p === '/reportes-forape') return 'Reportes FORAPE';
    if (p.startsWith('/reportes')) return 'Reportes Generales';
    if (p.startsWith('/validacion')) return 'Panel de Validación';
    if (p.startsWith('/buzonbue')) return 'Buzón BUET';
    if (p.startsWith('/admin')) return 'Administración';
    if (p.includes('/atencion-ciudadana')) return 'Atención Ciudadana';
    return 'Navegación';
  })();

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
    `px-2.5 lg:px-3 py-1.5 rounded-md text-[10.5px] lg:text-[11px] font-semibold tracking-wide transition-colors duration-150 cursor-pointer relative flex items-center gap-1.5 whitespace-nowrap shrink-0 select-none ${
      isActive
        ? isJade
          ? 'bg-white text-[#13322e] shadow-xs font-bold'
          : 'bg-white text-[#6e5229] shadow-xs font-bold'
        : 'text-white/80 hover:text-white hover:bg-white/10'
    }`;

  const renderActiveIndicator = (isActive: boolean) =>
    isActive ? (
      <span className={`absolute bottom-0 left-2 right-2 h-[2px] rounded-t-sm ${
        isJade ? 'bg-[#bc955c]' : 'bg-[#13322e]'
      }`} />
    ) : null;

  const isHomeActive = location.pathname === '/' && activeRole !== 'VISITOR';
  const isBuscadorActive = location.pathname === '/buscador';
  const isEmpresaActive = location.pathname === '/empresa';
  const isConsejeroActive = location.pathname === '/consejero';
  const isCallCenterActive = location.pathname === '/callcenter';
  const isEstadisticaActive = location.pathname === '/estadistica';
  const isEventosActive = location.pathname === '/eventos';
  const isReportesActive = location.pathname === '/reportes' || location.pathname === '/reportes-forape';
  const [showReportesMenu, setShowReportesMenu] = useState(false);
  const [reportesMenuPos, setReportesMenuPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const reportesBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setShowReportesMenu(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!showReportesMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (reportesBtnRef.current && !reportesBtnRef.current.contains(e.target as Node)) {
        setShowReportesMenu(false);
      }
    };
    document.addEventListener('click', handleOutside);
    return () => document.removeEventListener('click', handleOutside);
  }, [showReportesMenu]);
  const isAdminActive = location.pathname === '/admin';
  const isBuzonActive = location.pathname === '/buzonbuet' || location.pathname === '/buzonbue';
  const isValidacionActive = location.pathname === '/validacion';
  const isAtencionCiudadanaActive = location.pathname.includes('/atencion-ciudadana');

  return (
    <header className={`sticky top-0 z-30 w-full transition-colors duration-300 border-b ${
      isJade
        ? 'bg-[#102e28] border-[#bc955c]/30 shadow-[0_4px_20px_rgba(10,25,22,0.22)]'
        : 'bg-[#7d6035] border-[#f0dfc2]/30 shadow-[0_4px_20px_rgba(60,44,20,0.20)]'
    }`}>
      <div className="h-[2.5px] w-full bg-gradient-to-r from-[#98733d] via-[#e2c99f] to-[#98733d]" />
      {/* 1. Nivel Superior: Identidad Institucional + Controles de Usuario y Sesión */}
      <div className="w-full px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 sm:gap-4 text-white">
        {/* Identidad SIVILAB */}
        <div className="flex items-center gap-2 min-w-0">
          <div className={`h-7 w-7 rounded-md flex items-center justify-center font-bold border shrink-0 transition-colors duration-200 ${
            isJade
              ? 'bg-[#bc955c]/15 border-[#bc955c]/45 text-[#e8cf9b]'
              : 'bg-white/15 border-white/30 text-white'
          }`}>
            <Briefcase className="w-4 h-4" />
          </div>
          <div className="flex items-baseline gap-1.5 sm:gap-2 min-w-0">
            <span className="text-sm sm:text-base font-extrabold tracking-tight text-white whitespace-nowrap">
              SIVILAB
            </span>
            <span className="text-[9px] font-semibold px-1.5 py-[1px] rounded bg-white/10 text-[#e2c99f] border border-[#bc955c]/35 font-mono uppercase tracking-wider shrink-0">
              v3.0
            </span>
            <span className="hidden xl:inline text-[10.5px] text-white/75 font-medium tracking-wide whitespace-nowrap">
              · Servicio Nacional de Empleo Chiapas
            </span>
          </div>
        </div>

        {/* Controles de Operación y Perfil de Usuario */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5 md:gap-3 text-xs font-semibold ml-auto">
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
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg transition-all border shrink-0 ${
              currentSession
                ? 'bg-emerald-600/30 border-emerald-400/60 text-white hover:bg-emerald-600/50 shadow-md cursor-pointer animate-pulse'
                : 'bg-white/5 border-white/10 text-white/40 cursor-not-allowed'
            }`}
            title={currentSession ? 'Finalizar atención activa' : 'Sin atención activa en curso'}
          >
            <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${currentSession ? 'text-emerald-400' : 'text-white/40'}`} />
            <span className="hidden sm:inline text-[10px] font-bold tracking-tight uppercase whitespace-nowrap">
              Finalizar atención
            </span>
          </button>

          {/* Separador Vertical */}
          <div className="hidden sm:block h-6 w-px bg-white/20"></div>

          {/* Sección de Perfil */}
          {token ? (
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              <NotificacionesWidget />

              <div className="flex items-center gap-1.5 sm:gap-2 pl-1.5 pr-2 sm:pr-2.5 py-1 rounded-xl bg-black/20 border border-white/10 shadow-sm backdrop-blur-sm">
                <div className={`h-7 w-7 rounded-md flex items-center justify-center font-bold text-xs border shrink-0 transition-colors duration-200 ${
                  isJade
                    ? 'bg-[#bc955c]/20 border-[#bc955c]/45 text-[#e8cf9b]'
                    : 'bg-white/15 border-white/30 text-white'
                }`}>
                  <User className="h-4 w-4" />
                </div>

                <div className="flex flex-col text-left leading-tight min-w-0">
                  <span
                    className="hidden sm:block text-[11px] font-extrabold uppercase tracking-wide text-white truncate max-w-[110px] md:max-w-[150px] lg:max-w-[180px]"
                    title={userInfo?.nombre || 'Operador'}
                  >
                    {userInfo?.nombre || 'Operador'}
                  </span>
                  <div className="flex items-center gap-1.5 sm:mt-0.5">
                    {userInfo?.rol && (
                      <span className="hidden md:inline-block text-[8.5px] text-[#d3c2b4] font-extrabold uppercase tracking-wider px-1.5 py-[0.5px] rounded bg-white/10 border border-[#d3c2b4]/40 leading-none truncate max-w-[100px]">
                        {userInfo.rol}
                      </span>
                    )}
                    <button
                      onClick={() => handleRoleSwitch('VISITOR')}
                      className="text-[9.5px] text-white/80 hover:text-red-300 font-bold transition-colors underline cursor-pointer leading-none flex items-center gap-0.5 whitespace-nowrap"
                      title="Cerrar sesión"
                    >
                      <LogOut className="w-3 h-3 sm:w-2.5 sm:h-2.5 inline" />
                      <span className="hidden sm:inline">Cerrar sesión</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* 2. Nivel Inferior: Barra de Menú (Hamburguesa en móvil/tablet, completa en escritorio) */}
      <div className={`border-t border-white/20 px-3 sm:px-6 py-1.5 shadow-inner transition-colors duration-300 ${
        isJade ? 'bg-[#008577]' : 'bg-[#a6824c]'
      }`}>
        {/* Barra compacta hamburguesa (< lg) */}
        <div className="flex lg:hidden items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shadow-xs"
            aria-expanded={mobileMenuOpen}
            aria-label="Abrir menú de navegación"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            <span>{mobileMenuOpen ? 'Cerrar Menú' : 'Menú'}</span>
          </button>

          <span className="text-[11px] font-bold text-white/95 bg-black/20 px-2.5 py-1 rounded-full border border-white/15 truncate max-w-[60%]">
            {currentSectionLabel}
          </span>
        </div>

        <nav
          className={`${
            mobileMenuOpen
              ? 'flex flex-col sm:grid sm:grid-cols-2 md:grid-cols-3 gap-1.5 pt-2.5 pb-1 border-t border-white/15 mt-2'
              : 'hidden'
          } lg:flex lg:flex-row lg:flex-wrap lg:items-center lg:gap-1.5 lg:pt-0 lg:pb-0 lg:border-t-0 lg:mt-0 w-full`}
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
                userInfo?.rol === 'CONSULTOR' ||
                userInfo?.rol?.includes('OSNE')))) && (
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

          {/* Reportes (con submenú: Reportes Generales / Reportes FORAPE) */}
          {token &&
            (userInfo?.idRol === 1 ||
              hasPermission('VER_REPORTES') ||
              hasPermission('REPORTE_ATENCION') ||
              hasPermission('REPORTES_FORAPE')) && (
              <>
                <button
                  ref={(el) => {
                    reportesBtnRef.current = el;
                    if (isReportesActive) activeBtnRef.current = el;
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    const rect = e.currentTarget.getBoundingClientRect();
                    setReportesMenuPos({ top: rect.bottom + 6, left: rect.left });
                    setShowReportesMenu((prev) => !prev);
                  }}
                  className={getButtonClass(isReportesActive)}
                  title="Reportes"
                >
                  {renderActiveIndicator(isReportesActive)}
                  <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
                  <span>Reportes</span>
                  <ChevronDown className={`w-3 h-3 transition-transform ${showReportesMenu ? 'rotate-180' : ''}`} />
                </button>
                {showReportesMenu && (
                  <div
                    style={{ top: reportesMenuPos.top, left: reportesMenuPos.left }}
                    className="fixed z-50 w-52 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 text-slate-800"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {(userInfo?.idRol === 1 || hasPermission('VER_REPORTES') || hasPermission('REPORTE_ATENCION')) && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowReportesMenu(false);
                          navigate('/reportes');
                        }}
                        className={`w-full text-left px-3.5 py-2 text-xs font-semibold flex items-center gap-2 hover:bg-emerald-50 hover:text-[#235b4e] cursor-pointer ${
                          location.pathname === '/reportes' ? 'bg-emerald-50/80 text-[#235b4e] font-bold' : ''
                        }`}
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 text-[#235b4e]" />
                        <span>Reportes Generales</span>
                      </button>
                    )}
                    {(userInfo?.idRol === 1 || userInfo?.rol === 'ADMINISTRADOR' || userInfo?.rol === 'ADMIN' || hasPermission('REPORTES_FORAPE')) && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowReportesMenu(false);
                          navigate('/reportes-forape');
                        }}
                        className={`w-full text-left px-3.5 py-2 text-xs font-semibold flex items-center gap-2 hover:bg-emerald-50 hover:text-[#235b4e] cursor-pointer ${
                          location.pathname === '/reportes-forape' ? 'bg-emerald-50/80 text-[#235b4e] font-bold' : ''
                        }`}
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 text-[#bc955c]" />
                        <span>Reportes FORAPE</span>
                      </button>
                    )}
                  </div>
                )}
              </>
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

          {/* Buzón SIVILAB */}
          {token &&
            (activeRole === 'ADMIN' ||
              userInfo?.idRol === 1 ||
              userInfo?.rol === 'ADMINISTRADOR' ||
              userInfo?.rol === 'ADMIN' ||
              hasPermission('BUZON_SIVILAB')) && (
            <button
              ref={isBuzonActive ? activeBtnRef : null}
              onClick={() => {
                navigate('/buzonbuet');
              }}
              className={getButtonClass(isBuzonActive)}
              title="Buzón SIVILAB"
            >
              {renderActiveIndicator(isBuzonActive)}
              <Inbox className="w-3.5 h-3.5 shrink-0" />
              <span>Buzón SIVILAB</span>
            </button>
          )}

          {/* Validación BUET */}
          {token &&
            (activeRole === 'ADMIN' ||
              userInfo?.idRol === 1 ||
              userInfo?.rol === 'ADMINISTRADOR' ||
              userInfo?.rol === 'ADMIN' ||
              hasPermission('VALIDACION_BUET')) && (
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
