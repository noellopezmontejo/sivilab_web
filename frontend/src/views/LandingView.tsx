import {
  Briefcase,
  Users,
  Building2,
  Calendar,
  ArrowRight,
  CheckCircle2,
  TrendingUp,
  MapPin,
  Search,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';

import { useAppContext } from '../context/AppContext';

export default function LandingView() {
  const { statsData, handleNavToRole, activeRole, palette } = useAppContext();
  const isInternal = ['CONSEJERO', 'ADMIN', 'ESTADISTICA'].includes(activeRole);
  const isJade = palette === 'jade';

  const stats = [
    { label: 'Buscadores Registrados', value: statsData.totalBuscadores, icon: Users, change: 'En este mes', color: 'text-gob-dark-wine bg-[#f5f5f7] border-gob-border' },
    { label: 'Vacantes Registradas', value: statsData.totalVacantes, icon: Briefcase, change: 'En este mes', color: 'text-gob-dark-wine bg-[#f5f5f7] border-gob-border' },
    { label: 'Colocaciones Certificadas', value: statsData.totalColocados, icon: CheckCircle2, change: 'En este mes', color: 'text-gob-wine bg-[#f5f5f7] border-gob-border' },
    { label: 'Tasa de Colocación PAE', value: statsData.tasaColocacion, icon: TrendingUp, change: 'En este mes', color: 'text-gob-text bg-[#f5f5f7] border-gob-border' }
  ];

  return (
    <div className="space-y-16 animate-fade-in">

      {/* HERO SECTION - LIMPIO SIN FONDO, SIN BORDES Y CON ACENTOS ROSA */}
      <div className="relative py-8 sm:py-12 mb-8 bg-transparent">
        <div className="relative z-10 max-w-4xl mx-auto text-center space-y-4">
          <div className="inline-flex items-center justify-center px-4 py-1.5 rounded-full bg-[#c90166]/10 border border-[#c90166]/30 text-[#c90166] text-[10px] font-extrabold uppercase tracking-widest mb-1 shadow-2xs">
            Portal Oficial de Empleo
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight text-[#c90166] leading-tight drop-shadow-xs">
            Servicio Nacional de Empleo <span className={`${isJade ? 'text-[#009887]' : 'text-[#bc955c]'} block sm:inline transition-colors duration-300`}>Chiapas</span>
          </h1>

          {/* Separador Institucional Rosa y Jade */}
          <div className="flex items-center justify-center gap-3 py-2 max-w-lg mx-auto">
            <div className="h-[2px] flex-1 bg-gradient-to-r from-transparent via-[#c90166] to-[#009887] rounded-full"></div>
            <div className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
              isJade ? 'bg-[#009887] ring-4 ring-[#009887]/25' : 'bg-[#bc955c] ring-4 ring-[#bc955c]/25'
            }`}></div>
            <div className="h-[2px] flex-1 bg-gradient-to-l from-transparent via-[#c90166] to-[#009887] rounded-full"></div>
          </div>

          <p className="text-base sm:text-lg text-[#545454] leading-relaxed font-medium max-w-2xl mx-auto pt-1">
            Regístrate como buscador de trabajo o como empresa empleadora para acceder de manera gratuita a los programas de vinculación, citas de consejería y colocación formal.
          </p>
        </div>
      </div>

      {/* SECCIÓN DE WIDGETS DE ESTADÍSTICAS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        {stats.map((stat, i) => (
          <div
            key={i}
            className={`bg-white rounded-2xl border border-slate-100 p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group relative overflow-hidden ${
              isJade ? 'hover:border-[#009887]/40' : 'hover:border-[#bc955c]/40'
            }`}
          >
            <div className="absolute -right-4 -top-4 w-16 h-16 bg-slate-50 rounded-full transition-transform group-hover:scale-150"></div>
            <div className="relative z-10 flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                {stat.label}
              </span>
              <div className={`p-2.5 bg-slate-50 rounded-xl transition-colors ${
                isJade ? 'group-hover:bg-[#009887]/10 text-[#009887]' : 'group-hover:bg-[#bc955c]/10 text-[#bc955c]'
              }`}>
                <stat.icon className="w-5 h-5" />
              </div>
            </div>
            <div className="relative z-10 mt-6 space-y-1">
              <h3 className={`text-3xl font-black text-slate-800 tracking-tight transition-colors ${
                isJade ? 'group-hover:text-[#009887]' : 'group-hover:text-[#bc955c]'
              }`}>
                {stat.value}
              </h3>
              <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wide">
                {stat.change}
              </span>
            </div>
          </div>
        ))}
      </div>

      {!isInternal ? (
        /* SECCIÓN EXPLICATIVA DE SERVICIOS (Para usuarios públicos/empresas/buscadores) */
        <div className="py-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-black text-[#545454] mb-5 tracking-tight">
              Trámites del Portal de Empleo
            </h2>
            <div className="flex items-center justify-center gap-3 py-1 max-w-xs mx-auto mb-6">
              <div className="h-[2px] flex-1 bg-gradient-to-r from-transparent to-[#c90166] rounded-full"></div>
              <div className="w-2 h-2 rounded-full bg-[#c90166]"></div>
              <div className="h-[2px] flex-1 bg-gradient-to-l from-transparent to-[#009887] rounded-full"></div>
            </div>
            <p className="text-sm sm:text-base text-slate-500 max-w-xl mx-auto font-medium leading-relaxed">
              Selecciona la opción requerida para iniciar tu postulación o registro de manera ágil, segura y totalmente gratuita.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* BUSCADOR CARD */}
            <div className={`bg-white rounded-3xl p-8 border border-slate-200 shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 flex flex-col justify-between group relative overflow-hidden ${
              isJade ? 'hover:border-[#009887]/50' : 'hover:border-[#bc955c]/50'
            }`}>
              <div className={`absolute top-0 right-0 w-32 h-32 rounded-bl-full -mr-8 -mt-8 transition-transform duration-500 group-hover:scale-150 ${
                isJade ? 'bg-gradient-to-bl from-[#009887]/10 to-transparent' : 'bg-gradient-to-bl from-[#bc955c]/10 to-transparent'
              }`}></div>
              <div className="space-y-6 relative z-10">
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-lg group-hover:rotate-6 transition-transform duration-300 ${
                  isJade
                    ? 'bg-gradient-to-br from-[#009887] to-[#007063] shadow-[#009887]/25'
                    : 'bg-gradient-to-br from-[#bc955c] to-[#9c7844] shadow-[#bc955c]/25'
                }`}>
                  <Users className="w-8 h-8" />
                </div>
                <div>
                  <h3 className={`text-2xl font-black text-slate-800 transition-colors mb-3 ${
                    isJade ? 'group-hover:text-[#009887]' : 'group-hover:text-[#bc955c]'
                  }`}>Buscador de Trabajo</h3>
                  <p className="text-sm text-slate-500 leading-relaxed font-medium">
                    Crea tu perfil laboral, postúlate de forma gratuita a vacantes y agenda citas con consejeros autorizados para acelerar tu contratación.
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleNavToRole('BUSCADOR')}
                className={`mt-10 bg-slate-50 font-bold text-xs uppercase tracking-widest px-6 py-4 rounded-xl flex items-center justify-between transition-all duration-300 cursor-pointer w-full relative z-10 shadow-sm group-hover:shadow-md border ${
                  isJade
                    ? 'hover:bg-[#009887] text-[#009887] hover:text-white border-slate-200 hover:border-[#009887]'
                    : 'hover:bg-[#bc955c] text-[#bc955c] hover:text-white border-slate-200 hover:border-[#bc955c]'
                }`}
              >
                <span>Ingresar al Portal</span>
                <ArrowRight className="w-5 h-5 transform group-hover:translate-x-1 transition-transform" />
              </button>
            </div>

            {/* EMPRESA CARD - ROSA SECUNDARIO */}
            <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm hover:shadow-2xl hover:-translate-y-2 hover:border-[#c90166]/50 transition-all duration-500 flex flex-col justify-between group relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-[#c90166]/10 to-transparent rounded-bl-full -mr-8 -mt-8 transition-transform duration-500 group-hover:scale-150"></div>
              <div className="space-y-6 relative z-10">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#c90166] to-[#a00152] flex items-center justify-center text-white shadow-lg shadow-[#c90166]/25 group-hover:rotate-6 transition-transform duration-300">
                  <Building2 className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-slate-800 group-hover:text-[#c90166] transition-colors mb-3">Portal Empresas</h3>
                  <p className="text-sm text-slate-500 leading-relaxed font-medium">
                    Registra tu empresa, publica vacantes autorizadas y gestiona candidatos para tus ofertas laborales de forma centralizada y eficiente.
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleNavToRole('EMPRESA')}
                className="mt-10 bg-slate-50 hover:bg-[#c90166] text-[#c90166] hover:text-white border border-slate-200 hover:border-[#c90166] font-bold text-xs uppercase tracking-widest px-6 py-4 rounded-xl flex items-center justify-between transition-all duration-300 cursor-pointer w-full relative z-10 shadow-sm group-hover:shadow-md"
              >
                <span>Publicar Vacantes</span>
                <ArrowRight className="w-5 h-5 transform group-hover:translate-x-1 transition-transform" />
              </button>
            </div>

            {/* CONSEJERÍA CARD - SECUNDARIO */}
            <div className={`bg-white rounded-3xl p-8 border border-slate-200 shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 flex flex-col justify-between group relative overflow-hidden ${
              isJade ? 'hover:border-[#bc955c]/50' : 'hover:border-[#009887]/50'
            }`}>
              <div className={`absolute top-0 right-0 w-32 h-32 rounded-bl-full -mr-8 -mt-8 transition-transform duration-500 group-hover:scale-150 ${
                isJade ? 'bg-gradient-to-bl from-[#bc955c]/10 to-transparent' : 'bg-gradient-to-bl from-[#009887]/10 to-transparent'
              }`}></div>
              <div className="space-y-6 relative z-10">
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-lg group-hover:rotate-6 transition-transform duration-300 ${
                  isJade
                    ? 'bg-gradient-to-br from-[#bc955c] to-[#9c7844] shadow-[#bc955c]/25'
                    : 'bg-gradient-to-br from-[#009887] to-[#007063] shadow-[#009887]/25'
                }`}>
                  <Calendar className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h3 className={`text-2xl font-black text-slate-800 transition-colors mb-3 ${
                    isJade ? 'group-hover:text-[#bc955c]' : 'group-hover:text-[#009887]'
                  }`}>Consejería Laboral</h3>
                  <p className="text-sm text-slate-500 leading-relaxed font-medium">
                    Atención diaria, asignación de expedientes, registro de notas de sesiones y vinculaciones rápidas a vacantes (Acceso exclusivo a personal).
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleNavToRole('CONSEJERO')}
                className={`mt-10 bg-slate-50 font-bold text-xs uppercase tracking-widest px-6 py-4 rounded-xl flex items-center justify-between transition-all duration-300 cursor-pointer w-full relative z-10 shadow-sm group-hover:shadow-md border ${
                  isJade
                    ? 'hover:bg-[#bc955c] text-[#bc955c] hover:text-white border-slate-200 hover:border-[#bc955c]'
                    : 'hover:bg-[#009887] text-[#009887] hover:text-white border-slate-200 hover:border-[#009887]'
                }`}
              >
                <span>Módulo de Atención</span>
                <ArrowRight className="w-5 h-5 transform group-hover:translate-x-1 transition-transform" />
              </button>
            </div>

          </div>
        </div>
      ) : (
        /* ESTADÍSTICAS PREMIUM Y LOGOS (Para roles internos) */
        <div className="space-y-8 animate-fade-in mt-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Gráfica 1 */}
            <div className="bg-white p-6 rounded-xl border border-gob-border shadow-sm flex flex-col items-center justify-center min-h-[300px]">
              <div className="w-16 h-16 rounded-full bg-blue-50 text-blue-500 flex items-center justify-center mb-4">
                <TrendingUp className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-extrabold text-[#235b4e] mb-2">Evolución de Colocaciones</h3>
              <p className="text-xs text-slate-500 text-center max-w-xs mb-6">Métrica de desempeño mensual por región y efectividad de vinculación directa.</p>
              {/* Gráfica Dinámica */}
              <div className="w-full h-32 flex items-end justify-between gap-2 px-8">
                {statsData.colocacionesMensuales.slice(0, 7).map((h: number, i: number) => {
                  const maxH = Math.max(...statsData.colocacionesMensuales.slice(0, 7), 1);
                  const pct = Math.round((h / maxH) * 100);
                  return (
                    <div key={i} className="w-full bg-[#bc955c] rounded-t-sm group relative" style={{ height: `${pct}%`, minHeight: '4px' }}>
                      <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[10px] py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                        {h}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="w-full flex justify-between px-8 mt-2 text-[10px] text-slate-400 font-bold">
                <span>Ene</span><span>Feb</span><span>Mar</span><span>Abr</span><span>May</span><span>Jun</span><span>Jul</span>
              </div>
            </div>

            {/* Gráfica 2 */}
            <div className="bg-white p-6 rounded-xl border border-gob-border shadow-sm flex flex-col items-center justify-center min-h-[300px]">
              <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center mb-4">
                <Users className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-extrabold text-[#235b4e] mb-2">Demografía de Buscadores</h3>
              <p className="text-xs text-slate-500 text-center max-w-xs mb-6">Distribución por nivel educativo y rango salarial esperado.</p>
              {/* Gráfica circular dinámica con conic-gradient */}
              {(() => {
                const totalDemo = (statsData.demoBasica + statsData.demoMedia + statsData.demoSuperior) || 1;
                const pBasica = (statsData.demoBasica / totalDemo) * 100;
                const pMedia = (statsData.demoMedia / totalDemo) * 100;
                const p1 = pBasica;
                const p2 = p1 + pMedia;
                return (
                  <div className="relative w-32 h-32 rounded-full flex items-center justify-center" style={{
                    background: `conic-gradient(#047857 0% ${p1}%, #10b981 ${p1}% ${p2}%, #a7f3d0 ${p2}% 100%)`
                  }}>
                    <div className="absolute inset-2 bg-white rounded-full flex items-center justify-center">
                      <span className="text-lg font-black text-emerald-700">{statsData.totalBuscadores}</span>
                    </div>
                  </div>
                );
              })()}

              <div className="flex gap-4 mt-6 text-[10px] font-bold text-slate-500">
                <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-700"></div>Básica</div>
                <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-500"></div>Media</div>
                <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-200"></div>Superior</div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* AVISOS DE PRIVACIDAD */}
      <div className="pt-8 mb-16 border-t border-slate-200">
        <div className="flex items-center gap-3 mb-8 justify-center text-center">
          <ShieldCheck className={`w-8 h-8 ${isJade ? 'text-[#009887]' : 'text-[#bc955c]'} transition-colors duration-300`} />
          <h2 className="text-2xl font-black text-[#545454]">Avisos de Privacidad</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
          {/* Tarjeta 1 - Verde Jade #009887 */}
          <div className="bg-white border-l-4 border-[#009887] shadow-md hover:shadow-lg transition-shadow p-6 rounded-r-xl flex flex-col justify-between">
            <div>
              <p className="text-[#009887] text-xs font-bold uppercase tracking-wider mb-2">Aviso de Privacidad</p>
              <h3 className="text-slate-800 font-extrabold text-sm mb-4 leading-tight">
                PERSONAS BUSCADORAS DE TRABAJO EN EL SERVICIO NACIONAL DE EMPLEO
              </h3>
              <p className="text-slate-600 text-sm mb-6">
                Si deseas conocer nuestros avisos de privacidad, simplificado e integral, los podrás consultar en el portal oficial.
              </p>
            </div>
            <a 
              href="https://www.gob.mx/stps/documentos/programa-de-apoyo-al-empleo" 
              target="_blank" 
              rel="noreferrer"
              className="inline-flex items-center justify-center bg-slate-50 hover:bg-[#009887]/15 text-[#545454] font-bold text-xs py-2 px-4 rounded-lg transition-colors border border-[#009887] w-full"
            >
              Consultar Avisos de Privacidad
            </a>
          </div>

          {/* Tarjeta 2 - Magenta #c90166 */}
          <div className="bg-white border-l-4 border-[#c90166] shadow-md hover:shadow-lg transition-shadow p-6 rounded-r-xl flex flex-col justify-between">
            <div>
              <p className="text-[#c90166] text-xs font-bold uppercase tracking-wider mb-2">Aviso de Privacidad</p>
              <h3 className="text-slate-800 font-extrabold text-sm mb-4 leading-tight">
                PERSONAS EMPLEADORAS: FÍSICAS CON ACTIVIDAD EMPRESARIAL O MORALES EN EL SERVICIO NACIONAL DE EMPLEO
              </h3>
              <p className="text-slate-600 text-sm mb-6">
                Si deseas conocer nuestros avisos de privacidad, simplificado e integral, los podrás consultar en el portal oficial.
              </p>
            </div>
            <a 
              href="https://www.gob.mx/stps/documentos/programa-de-apoyo-al-empleo" 
              target="_blank" 
              rel="noreferrer"
              className="inline-flex items-center justify-center bg-slate-50 hover:bg-[#c90166]/15 text-[#545454] font-bold text-xs py-2 px-4 rounded-lg transition-colors border border-[#c90166] w-full"
            >
              Consultar Avisos de Privacidad
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
