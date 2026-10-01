import React from 'react';
import { useAppContext } from '../context/AppContext';
import { BuscadorOtpLoginForm } from '../components/BuscadorOtpLoginForm';
import { AdminOtpLoginForm } from '../components/AdminOtpLoginForm';
import { ChevronRight, Briefcase, Users, Building2, Calendar, ArrowRight } from 'lucide-react';

export default function LoginView() {
  const {
    loginForm,
    setLoginForm,
    handleLoginSubmit,
    handleBuscadorOtpSuccess,
    handleAdminOtpSuccess,
    loginError,
    loginLoading,
    setLoginError
  } = useAppContext();

  if (loginForm.type === '') {
    return (
      <div className="w-full space-y-16 animate-fade-in max-w-7xl mx-auto">
        {/* HERO SECTION - PREMIUM */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#611232] via-[#7a163e] to-[#3a0a1e] p-10 sm:p-16 shadow-xl mt-4 mb-12">
          <div className="relative z-10 max-w-4xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center justify-center px-4 py-1.5 rounded-full bg-white/10 border border-white/20 text-white/90 text-[10px] font-bold uppercase tracking-widest mb-2 backdrop-blur-sm">
              Portal Oficial de Empleo
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight text-white leading-tight">
              Servicio Nacional de Empleo <span className="text-[#bc955c] block sm:inline">Chiapas</span>
            </h1>
            <p className="text-base sm:text-lg text-white/80 leading-relaxed font-medium max-w-2xl mx-auto">
              Regístrate como buscador de trabajo o como empresa empleadora para acceder de manera gratuita a los programas de vinculación, citas de consejería y colocación formal.
            </p>
          </div>
          {/* Decoraciones de fondo */}
          <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none opacity-30">
            <div className="absolute -top-[50%] -right-[10%] w-[70%] h-[200%] bg-gradient-to-l from-[#bc955c]/30 to-transparent transform rotate-12 blur-3xl"></div>
            <div className="absolute -bottom-[50%] -left-[10%] w-[70%] h-[200%] bg-gradient-to-r from-white/10 to-transparent transform -rotate-12 blur-3xl"></div>
          </div>
        </div>

        <div className="py-4 mb-12">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-black text-[#611232] mb-5 tracking-tight">
              Trámites del Portal de Empleo
            </h2>
            <div className="h-1.5 w-24 bg-gradient-to-r from-[#611232] to-[#bc955c] mx-auto rounded-full mb-6"></div>
            <p className="text-sm sm:text-base text-slate-500 max-w-xl mx-auto font-medium leading-relaxed">
              Selecciona la opción requerida para iniciar tu postulación o registro de manera ágil, segura y totalmente gratuita.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* BUSCADOR CARD */}
            <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm hover:shadow-2xl hover:-translate-y-2 hover:border-[#bc955c]/50 transition-all duration-500 flex flex-col justify-between group relative overflow-hidden text-left">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-[#bc955c]/10 to-transparent rounded-bl-full -mr-8 -mt-8 transition-transform duration-500 group-hover:scale-150"></div>
              <div className="space-y-6 relative z-10">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#611232] to-[#9d2449] flex items-center justify-center text-white shadow-lg shadow-[#611232]/20 group-hover:rotate-6 transition-transform duration-300">
                  <Users className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-slate-800 group-hover:text-[#611232] transition-colors mb-3">Buscador de Trabajo</h3>
                  <p className="text-sm text-slate-500 leading-relaxed font-medium">
                    Crea tu perfil laboral, postúlate de forma gratuita a vacantes y agenda citas con consejeros autorizados para acelerar tu contratación.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setLoginForm({ ...loginForm, type: 'buscador' })}
                className="mt-10 bg-slate-50 hover:bg-[#611232] text-[#611232] hover:text-white border border-slate-200 hover:border-[#611232] font-bold text-xs uppercase tracking-widest px-6 py-4 rounded-xl flex items-center justify-between transition-all duration-300 cursor-pointer w-full relative z-10 shadow-sm group-hover:shadow-md"
              >
                <span>Ingresar al Portal</span>
                <ArrowRight className="w-5 h-5 transform group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
            
            {/* EMPRESA CARD */}
            <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm hover:shadow-2xl hover:-translate-y-2 hover:border-[#bc955c]/50 transition-all duration-500 flex flex-col justify-between group relative overflow-hidden text-left">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-[#175247]/10 to-transparent rounded-bl-full -mr-8 -mt-8 transition-transform duration-500 group-hover:scale-150"></div>
              <div className="space-y-6 relative z-10">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#175247] to-[#20695b] flex items-center justify-center text-white shadow-lg shadow-[#175247]/20 group-hover:rotate-6 transition-transform duration-300">
                  <Building2 className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-slate-800 group-hover:text-[#175247] transition-colors mb-3">Portal Empresas</h3>
                  <p className="text-sm text-slate-500 leading-relaxed font-medium">
                    Registra tu empresa, publica vacantes autorizadas y gestiona candidatos para tus ofertas laborales de forma centralizada y eficiente.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setLoginForm({ ...loginForm, type: 'empresa' })}
                className="mt-10 bg-slate-50 hover:bg-[#175247] text-[#175247] hover:text-white border border-slate-200 hover:border-[#175247] font-bold text-xs uppercase tracking-widest px-6 py-4 rounded-xl flex items-center justify-between transition-all duration-300 cursor-pointer w-full relative z-10 shadow-sm group-hover:shadow-md"
              >
                <span>Publicar Vacantes</span>
                <ArrowRight className="w-5 h-5 transform group-hover:translate-x-1 transition-transform" />
              </button>
            </div>

            {/* CONSEJERÍA CARD */}
            <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm hover:shadow-2xl hover:-translate-y-2 hover:border-[#bc955c]/50 transition-all duration-500 flex flex-col justify-between group relative overflow-hidden text-left">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-amber-500/10 to-transparent rounded-bl-full -mr-8 -mt-8 transition-transform duration-500 group-hover:scale-150"></div>
              <div className="space-y-6 relative z-10">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#bc955c] to-[#d4b078] flex items-center justify-center text-white shadow-lg shadow-[#bc955c]/20 group-hover:rotate-6 transition-transform duration-300">
                  <Calendar className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-slate-800 group-hover:text-[#bc955c] transition-colors mb-3">Consejería Laboral</h3>
                  <p className="text-sm text-slate-500 leading-relaxed font-medium">
                    Atención diaria, asignación de expedientes, registro de notas de sesiones y vinculaciones rápidas a vacantes (Acceso exclusivo a personal).
                  </p>
                </div>
              </div>
              <button
                onClick={() => setLoginForm({ ...loginForm, type: 'internal' })}
                className="mt-10 bg-slate-50 hover:bg-[#bc955c] text-[#bc955c] hover:text-white border border-slate-200 hover:border-[#bc955c] font-bold text-xs uppercase tracking-widest px-6 py-4 rounded-xl flex items-center justify-between transition-all duration-300 cursor-pointer w-full relative z-10 shadow-sm group-hover:shadow-md"
              >
                <span>Módulo de Atención</span>
                <ArrowRight className="w-5 h-5 transform group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4 animate-fade-in text-slate-800 text-left w-full">
      <div className="bg-white rounded-lg border border-gob-border max-w-sm w-full p-6 space-y-4 shadow-xl relative">
        <button 
          onClick={() => setLoginForm({ ...loginForm, type: '' })}
          className="absolute -top-12 left-0 text-slate-500 hover:text-slate-800 flex items-center gap-1 text-xs font-bold transition-colors"
        >
          <ChevronRight size={14} className="rotate-180" /> VOLVER
        </button>

        <div className="flex justify-between items-center border-b border-gob-border pb-3">
          <h3 className="text-lg font-bold text-[#611232]">Iniciar Sesión</h3>
        </div>

        <div className="space-y-4 text-xs font-semibold">
          <div className="flex flex-col gap-1 mb-4 hidden">
            <label className="text-slate-500 uppercase text-[10px] font-bold">Tipo de Cuenta</label>
            <select 
              value={loginForm.type}
              onChange={(e) => setLoginForm({ ...loginForm, type: e.target.value as any })}
              className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] bg-white text-slate-800 font-semibold"
            >
              <option value="internal">Interno (Consejero / Administrador / Estadística)</option>
              <option value="buscador">Externo - Buscador de Empleo (Código por Correo + CURP)</option>
              <option value="empresa">Externo - Empresa Empleadora</option>
            </select>
          </div>

          {loginForm.type === 'buscador' ? (
            <BuscadorOtpLoginForm
              onSuccess={handleBuscadorOtpSuccess}
              onCancel={() => setLoginError(null)}
            />
          ) : loginForm.type === 'internal' ? (
            <AdminOtpLoginForm
              onSuccess={handleAdminOtpSuccess}
              onCancel={() => setLoginError(null)}
            />
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs font-semibold">
              {loginError && (
                <div className="bg-red-50 text-red-700 p-2.5 rounded border border-red-200 text-xs font-medium">
                  {loginError}
                </div>
              )}

              <div className="flex flex-col gap-1">
                <label className="text-slate-500 uppercase text-[10px]">Usuario / Correo / CURP</label>
                <input 
                  type="text" 
                  value={loginForm.username}
                  onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                  className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                  placeholder={loginForm.type === 'empresa' ? 'RFC o correo de empresa' : 'Ej. admin o correo'}
                  required
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-slate-500 uppercase text-[10px]">Contraseña</label>
                <input 
                  type="password" 
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                  placeholder="••••••••"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-gob-border">
                <button 
                  type="submit"
                  disabled={loginLoading}
                  className="w-full bg-[#6f1827] hover:bg-[#53111d] disabled:bg-[#6f1827]/50 text-white font-bold text-xs uppercase tracking-wider px-4 py-3 rounded transition-all cursor-pointer shadow-sm flex items-center justify-center gap-2"
                >
                  {loginLoading ? (
                    <>
                      <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      <span>Ingresando...</span>
                    </>
                  ) : <span>Ingresar al Portal</span>}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
