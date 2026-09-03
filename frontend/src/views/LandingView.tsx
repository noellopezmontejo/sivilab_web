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
  ChevronRight
} from 'lucide-react';

import { useAppContext } from '../context/AppContext';

export default function LandingView() {
  const { statsData, handleNavToRole, activeRole } = useAppContext();
  const isInternal = ['CONSEJERO', 'ADMIN', 'ESTADISTICA'].includes(activeRole);

  const stats = [
    { label: 'Buscadores Registrados', value: statsData.totalBuscadores, icon: Users, change: 'En el año actual', color: 'text-gob-dark-wine bg-[#f5f5f7] border-gob-border' },
    { label: 'Vacantes Registradas', value: statsData.totalVacantes, icon: Briefcase, change: `${statsData.totalVacantesActivas} Al día de hoy`, color: 'text-gob-dark-wine bg-[#f5f5f7] border-gob-border' },
    { label: 'Colocaciones Certificadas', value: statsData.totalColocados, icon: CheckCircle2, change: `${statsData.totalColocadosMes} en este mes`, color: 'text-gob-wine bg-[#f5f5f7] border-gob-border' },
    { label: 'Tasa de Colocación PAE', value: statsData.tasaColocacion, icon: TrendingUp, change: 'En el año actual', color: 'text-gob-text bg-[#f5f5f7] border-gob-border' }
  ];

  return (
    <div className="space-y-16 animate-fade-in">

      {/* HERO SECTION - GRÁFICA BASE V3 */}
      <div className="max-w-3xl mx-auto space-y-6">
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#611232] leading-tight pb-4 border-b border-gob-border">
          Servicio Nacional de Empleo Chiapas
        </h1>
        <p className="text-sm sm:text-base text-gob-text leading-relaxed font-normal">
          Regístrate como buscador de trabajo o como empresa empleadora para acceder de manera gratuita a los programas de vinculación, citas de consejería y colocación formal del Servicio Nacional de Empleo.
        </p>

        {/* BARRA DE BÚSQUEDA INTEGRADA (Estilo gob.mx v3) */}
        <div className="bg-white p-3 rounded border border-gob-border shadow-sm flex flex-col sm:flex-row gap-3">
          <div className="flex-1 flex items-center gap-2 px-3">
            <Search className="w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Puesto, ocupación o clave..."
              className="w-full bg-transparent border-none outline-none text-sm text-gob-text placeholder:text-slate-400 font-medium"
            />
          </div>
          <div className="h-px sm:h-8 w-full sm:w-px bg-slate-200"></div>
          <div className="flex items-center gap-2 px-3">
            <MapPin className="w-5 h-5 text-slate-400" />
            <select className="bg-transparent text-sm text-slate-600 border-none outline-none cursor-pointer font-medium">
              <option value="all">Todo el Estado</option>
              <option value="1">Zona Centro</option>
              <option value="2">Zona Norte</option>
              <option value="3">Zona Sur</option>
            </select>
          </div>
          {/* Botón Primario Azul Oficial Gob.mx v3 (#4A90E2) */}
          <button className="bg-[#4a90e2] hover:bg-[#357abd] text-white font-bold text-xs uppercase tracking-wider px-6 py-3 rounded transition-all duration-200 flex items-center justify-center gap-2">
            Buscar Trabajo <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* SECCIÓN DE WIDGETS DE ESTADÍSTICAS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <div
            key={i}
            className="gob-card p-6 hover:bg-slate-50/50 transition-all duration-200 group"
          >
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                {stat.label}
              </span>
              <div className="p-2 bg-slate-100 rounded text-[#9d2449]">
                <stat.icon className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4 space-y-1">
              <h3 className="text-3xl font-extrabold text-[#611232] tracking-tight">
                {stat.value}
              </h3>
              <span className="text-xs font-bold text-slate-400 block font-mono">
                {stat.change}
              </span>
            </div>
          </div>
        ))}
      </div>

      {!isInternal ? (
        /* SECCIÓN EXPLICATIVA DE SERVICIOS (Para usuarios públicos/empresas/buscadores) */
        <div className="bg-[#f5f5f7] rounded-lg p-8 border border-gob-border">
          <h2 className="text-xl font-extrabold text-center text-[#611232] mb-2">
            Trámites del Portal de Empleo
          </h2>
          <p className="text-xs text-center text-slate-500 mb-8 max-w-lg mx-auto">
            Selecciona la opción requerida para iniciar tu postulación o registro.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

            {/* BUSCADOR CARD */}
            <div className="gob-card p-6 flex flex-col justify-between group hover:border-[#4a90e2] transition-all duration-200">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded bg-[#9d2449]/5 flex items-center justify-center border border-[#9d2449]/15 text-[#9d2449]">
                  <Users className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-[#611232] group-hover:text-[#4a90e2] transition-colors">Buscador de Trabajo</h3>
                <p className="text-xs text-gob-text leading-relaxed font-normal">
                  Crea tu perfil laboral, postúlate de forma gratuita a vacantes y agenda citas con consejeros autorizados.
                </p>
              </div>
              <button
                onClick={() => handleNavToRole('BUSCADOR')}
                className="mt-6 text-xs font-bold text-[#4a90e2] hover:text-[#357abd] flex items-center gap-1.5 transition-colors uppercase tracking-wider cursor-pointer"
              >
                Ingresar al Portal <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* EMPRESA CARD */}
            <div className="gob-card p-6 flex flex-col justify-between group hover:border-[#4a90e2] transition-all duration-200">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded bg-[#9d2449]/5 flex items-center justify-center border border-[#9d2449]/15 text-[#9d2449]">
                  <Building2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-[#611232] group-hover:text-[#4a90e2] transition-colors">Portal Empresas</h3>
                <p className="text-xs text-gob-text leading-relaxed font-normal">
                  Registra tu empresa, publica vacantes autorizadas y gestiona candidatos para tus ofertas laborales.
                </p>
              </div>
              <button
                onClick={() => handleNavToRole('EMPRESA')}
                className="mt-6 text-xs font-bold text-[#4a90e2] hover:text-[#357abd] flex items-center gap-1.5 transition-colors uppercase tracking-wider cursor-pointer"
              >
                Publicar Vacantes <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* CONSEJERÍA CARD */}
            <div className="gob-card p-6 flex flex-col justify-between group hover:border-[#4a90e2] transition-all duration-200">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded bg-[#9d2449]/5 flex items-center justify-center border border-[#9d2449]/15 text-[#9d2449]">
                  <Calendar className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-[#611232] group-hover:text-[#4a90e2] transition-colors">Consejería Laboral</h3>
                <p className="text-xs text-gob-text leading-relaxed font-normal">
                  Atención diaria, asignación de expedientes, registro de notas de sesiones y vinculaciones rápidas a vacantes.
                </p>
              </div>
              <button
                onClick={() => handleNavToRole('CONSEJERO')}
                className="mt-6 text-xs font-bold text-[#4a90e2] hover:text-[#357abd] flex items-center gap-1.5 transition-colors uppercase tracking-wider cursor-pointer"
              >
                Módulo de Atención <ChevronRight className="w-4 h-4" />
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
              <h3 className="text-lg font-extrabold text-[#611232] mb-2">Evolución de Colocaciones</h3>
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
              <h3 className="text-lg font-extrabold text-[#611232] mb-2">Demografía de Buscadores</h3>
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
    </div>
  );
}
