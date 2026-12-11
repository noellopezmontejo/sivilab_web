import React, { useEffect, useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  RefreshCw,
  Calendar,
  AlertCircle,
  Baby,
  HeartHandshake,
  Briefcase,
  Building2,
  Users,
  Sparkles
} from 'lucide-react';
import { api } from '../services/api';
import { useAppContext } from '../context/AppContext';

type ForapeTab =
  | 'primera-infancia'
  | 'abriendo-espacios'
  | 'bolsa-trabajo'
  | 'talleres-empleadores'
  | 'talleres-buscadores'
  | 'ferias-reclutamientos';

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const OFICINAS = [
  'Comitán de Domínguez',
  'Palenque',
  'San Cristóbal de Las Casas',
  'Tapachula',
  'Tuxtla Gutiérrez'
];

const PROGRAMAS_PI = [
  'Apoyos de Capacitación para la Empleabilidad',
  'Movilidad Laboral Interna de Jornaleros Agrícolas',
  'Programa de Trabajadores Agrícolas Temporales (PTAT)',
  'Mecanismo de Movilidad Laboral Externa de Jornaleros Agrícolas',
  'Mecanismo de Movilidad Laboral Externa para Trabajadores no Agrícolas',
  'Servicios de Vinculación Laboral'
];

export default function ReportesForapeView() {
  const { token } = useAppContext();
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const [anio, setAnio] = useState<number>(currentYear);
  const [mesCorte, setMesCorte] = useState<number>(currentMonth);
  const [mesVista, setMesVista] = useState<number>(0); // 0 = Acumulado, 1..12 = Mes específico
  const [activeTab, setActiveTab] = useState<ForapeTab>('primera-infancia');
  const [loading, setLoading] = useState<boolean>(false);
  const [downloading, setDownloading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [data, setData] = useState<any | null>(null);

  const fetchForape = async () => {
    if (!token) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.getForapeReport(token, anio, mesCorte);
      setData(res);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error al consultar reportes FORAPE.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchForape();
  }, [token, anio, mesCorte]);

  const handleDownloadExcel = async () => {
    if (!token) return;
    setDownloading(true);
    setErrorMsg(null);
    try {
      const blob = await api.descargarReporteForapeExcel(token, anio, mesCorte);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Cuaderno_FORAPE_DVIO_${anio}_${MESES[mesCorte - 1].toLowerCase()}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error al descargar el Cuaderno Excel FORAPE.');
    } finally {
      setDownloading(false);
    }
  };

  const tabs: { id: ForapeTab; label: string; icon: any }[] = [
    { id: 'primera-infancia', label: '1. Primera Infancia', icon: Baby },
    { id: 'abriendo-espacios', label: '2. Abriendo Espacios', icon: HeartHandshake },
    { id: 'bolsa-trabajo', label: '3. Bolsa de Trabajo', icon: Briefcase },
    { id: 'talleres-empleadores', label: '4. Talleres Empleadores', icon: Building2 },
    { id: 'talleres-buscadores', label: '5. Talleres Buscadores', icon: Users },
    { id: 'ferias-reclutamientos', label: '6. Ferias y Reclutamientos', icon: Sparkles }
  ];

  const sumBy = (arr: any[], field: string) =>
    arr.reduce((acc, row) => acc + (Number(row?.[field]) || 0), 0);

  const filterMes = (rows: any[]) =>
    (rows || []).filter((r: any) => mesVista === 0 || Number(r.Mes ?? r.mes) === mesVista);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#13322e] to-[#235b4e] rounded-2xl p-6 text-white shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-emerald-200 text-[11px] font-bold uppercase tracking-wider mb-2">
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Dirección de Vinculación e Información Ocupacional</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight">Cuaderno de Reportes FORAPE</h1>
          <p className="text-xs text-emerald-100/80 mt-1">
            Generación mensual y acumulada de los 6 tabulados institucionales (Primera Infancia, Abriendo Espacios, Bolsa de Trabajo, Talleres y Ferias).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-white/10 px-3 py-2 rounded-xl border border-white/15">
            <Calendar className="w-4 h-4 text-amber-300" />
            <select
              value={anio}
              onChange={(e) => setAnio(Number(e.target.value))}
              className="bg-transparent text-white text-xs font-bold focus:outline-none cursor-pointer"
            >
              {[currentYear - 1, currentYear, currentYear + 1].map((y) => (
                <option key={y} value={y} className="text-slate-900">
                  Ejercicio {y}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-white/10 px-3 py-2 rounded-xl border border-white/15">
            <span className="text-[11px] text-emerald-200 font-semibold">Corte:</span>
            <select
              value={mesCorte}
              onChange={(e) => {
                const m = Number(e.target.value);
                setMesCorte(m);
                if (mesVista > m) setMesVista(0);
              }}
              className="bg-transparent text-white text-xs font-bold focus:outline-none cursor-pointer"
            >
              {MESES.map((m, idx) => (
                <option key={m} value={idx + 1} className="text-slate-900">
                  Enero - {m}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={fetchForape}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadExcel}
            disabled={downloading}
            className="px-4 py-2 rounded-xl bg-[#bc955c] hover:bg-[#a6814b] text-white text-xs font-black uppercase tracking-wider inline-flex items-center gap-2 shadow-md transition-colors cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>{downloading ? 'Generando...' : 'Descargar Cuaderno Excel'}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-amber-50 border border-amber-300 text-amber-900 rounded-xl p-4 flex items-start gap-3 text-xs">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Aviso de consulta FORAPE</p>
            <p className="mt-0.5">{errorMsg}</p>
          </div>
        </div>
      )}

      {/* Selector de pestañas + filtro mes de vista */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  active
                    ? 'bg-[#235b4e] text-white shadow-xs'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-slate-500 uppercase">Visualizar:</span>
          <select
            value={mesVista}
            onChange={(e) => setMesVista(Number(e.target.value))}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#235b4e]"
          >
            <option value={0}>Acumulado (Enero - {MESES[mesCorte - 1]})</option>
            {MESES.slice(0, mesCorte).map((m, idx) => (
              <option key={m} value={idx + 1}>
                Solo {m} {anio}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabla de resultados según pestaña */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-black text-[#235b4e] uppercase tracking-wider">
              {tabs.find((t) => t.id === activeTab)?.label}
            </h2>
            <p className="text-[11px] text-slate-500">
              {mesVista === 0
                ? `Avances del periodo enero a ${MESES[mesCorte - 1].toLowerCase()} del ${anio}`
                : `Datos correspondientes al mes de ${MESES[mesVista - 1]} ${anio}`}
            </p>
          </div>
          {loading && <span className="text-xs font-bold text-[#235b4e]">Cargando...</span>}
        </div>

        <div className="overflow-x-auto p-4">
          {activeTab === 'primera-infancia' && (() => {
            const rowsPI = (data?.primeraInfancia || []).filter(
              (r: any) => Number(r.Ejercicio ?? r.ejercicio) === anio && (mesVista === 0 || Number(r.Mes ?? r.mes) === mesVista)
            );
            const vincTrab = sumBy(rowsPI, 'NoTrabajadores') || sumBy(rowsPI, 'noTrabajadores');
            const vincHijos = sumBy(rowsPI, 'NoHijos') || sumBy(rowsPI, 'noHijos');
            const vincM = sumBy(rowsPI, 'Mujeres') || sumBy(rowsPI, 'mujeres');
            const vincH = sumBy(rowsPI, 'Hombres') || sumBy(rowsPI, 'hombres');
            const ed0 = sumBy(rowsPI, 'Edad0') || sumBy(rowsPI, 'edad0');
            const ed1 = sumBy(rowsPI, 'Edad1') || sumBy(rowsPI, 'edad1');
            const ed2 = sumBy(rowsPI, 'Edad2') || sumBy(rowsPI, 'edad2');
            const ed3 = sumBy(rowsPI, 'Edad3') || sumBy(rowsPI, 'edad3');
            const ed4 = sumBy(rowsPI, 'Edad4') || sumBy(rowsPI, 'edad4');
            const ed5 = sumBy(rowsPI, 'Edad5') || sumBy(rowsPI, 'edad5');
            const neee = sumBy(rowsPI, 'NEEE') || sumBy(rowsPI, 'neee');
            const pre = sumBy(rowsPI, 'Preescolar') || sumBy(rowsPI, 'preescolar');
            const pri = sumBy(rowsPI, 'Primaria') || sumBy(rowsPI, 'primaria');

            return (
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#235b4e] text-white">
                    <th className="p-2 border border-emerald-800">No.</th>
                    <th className="p-2 border border-emerald-800 text-left">Programa / Mecanismo</th>
                    <th className="p-2 border border-emerald-800">Trabajadores</th>
                    <th className="p-2 border border-emerald-800">Hijos</th>
                    <th className="p-2 border border-emerald-800">M</th>
                    <th className="p-2 border border-emerald-800">H</th>
                    <th className="p-2 border border-emerald-800">0</th>
                    <th className="p-2 border border-emerald-800">1</th>
                    <th className="p-2 border border-emerald-800">2</th>
                    <th className="p-2 border border-emerald-800">3</th>
                    <th className="p-2 border border-emerald-800">4</th>
                    <th className="p-2 border border-emerald-800">5</th>
                    <th className="p-2 border border-emerald-800">NEEE</th>
                    <th className="p-2 border border-emerald-800">Preescolar</th>
                    <th className="p-2 border border-emerald-800">Primaria</th>
                  </tr>
                </thead>
                <tbody>
                  {PROGRAMAS_PI.map((prog, idx) => {
                    const isVinc = idx === 5;
                    return (
                      <tr key={prog} className={isVinc ? 'bg-emerald-50/60 font-semibold' : 'hover:bg-slate-50'}>
                        <td className="p-2 border border-slate-200 text-center">{idx + 1}</td>
                        <td className="p-2 border border-slate-200">{prog}</td>
                        <td className="p-2 border border-slate-200 text-center">{isVinc ? vincTrab : 0}</td>
                        <td className="p-2 border border-slate-200 text-center">{isVinc ? vincHijos : 0}</td>
                        <td className="p-2 border border-slate-200 text-center">{isVinc ? vincM : 0}</td>
                        <td className="p-2 border border-slate-200 text-center">{isVinc ? vincH : 0}</td>
                        <td className="p-2 border border-slate-200 text-center">{isVinc ? ed0 : 0}</td>
                        <td className="p-2 border border-slate-200 text-center">{isVinc ? ed1 : 0}</td>
                        <td className="p-2 border border-slate-200 text-center">{isVinc ? ed2 : 0}</td>
                        <td className="p-2 border border-slate-200 text-center">{isVinc ? ed3 : 0}</td>
                        <td className="p-2 border border-slate-200 text-center">{isVinc ? ed4 : 0}</td>
                        <td className="p-2 border border-slate-200 text-center">{isVinc ? ed5 : 0}</td>
                        <td className="p-2 border border-slate-200 text-center">{isVinc ? neee : 0}</td>
                        <td className="p-2 border border-slate-200 text-center">{isVinc ? pre : 0}</td>
                        <td className="p-2 border border-slate-200 text-center">{isVinc ? pri : 0}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            );
          })()}

          {activeTab === 'abriendo-espacios' && (() => {
            const rowsAE = filterMes(data?.abriendoEspacios || []);
            return (
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#235b4e] text-white">
                    <th className="p-2 border border-emerald-800">No.</th>
                    <th className="p-2 border border-emerald-800 text-left">Municipio</th>
                    <th className="p-2 border border-emerald-800">AM (M/H)</th>
                    <th className="p-2 border border-emerald-800">Disc. (M/H)</th>
                    <th className="p-2 border border-emerald-800">Mig. (M/H)</th>
                    <th className="p-2 border border-emerald-800">Total Atendidos</th>
                    <th className="p-2 border border-emerald-800">Col. AM (M/H)</th>
                    <th className="p-2 border border-emerald-800">Col. Disc. (M/H)</th>
                    <th className="p-2 border border-emerald-800">Col. Mig. (M/H)</th>
                    <th className="p-2 border border-emerald-800">Total Colocados</th>
                  </tr>
                </thead>
                <tbody>
                  {OFICINAS.map((ofi, idx) => {
                    const mRows = rowsAE.filter((r: any) => (r.Municipio ?? r.municipio) === ofi);
                    const amM = sumBy(mRows, 'AdultosMayoresM') || sumBy(mRows, 'adultosMayoresM');
                    const amH = sumBy(mRows, 'AdultosMayoresH') || sumBy(mRows, 'adultosMayoresH');
                    const diM = sumBy(mRows, 'DiscapacitadosM') || sumBy(mRows, 'discapacitadosM');
                    const diH = sumBy(mRows, 'DiscapacitadosH') || sumBy(mRows, 'discapacitadosH');
                    const miM = sumBy(mRows, 'MigrantesM') || sumBy(mRows, 'migrantesM');
                    const miH = sumBy(mRows, 'MigrantesH') || sumBy(mRows, 'migrantesH');
                    const camM = sumBy(mRows, 'ColAdultosMayoresM') || sumBy(mRows, 'colAdultosMayoresM');
                    const camH = sumBy(mRows, 'ColAdultosMayoresH') || sumBy(mRows, 'colAdultosMayoresH');
                    const cdiM = sumBy(mRows, 'ColDiscapacitadosM') || sumBy(mRows, 'colDiscapacitadosM');
                    const cdiH = sumBy(mRows, 'ColDiscapacitadosH') || sumBy(mRows, 'colDiscapacitadosH');
                    const cmiM = sumBy(mRows, 'ColMigrantesM') || sumBy(mRows, 'colMigrantesM');
                    const cmiH = sumBy(mRows, 'ColMigrantesH') || sumBy(mRows, 'colMigrantesH');
                    return (
                      <tr key={ofi} className="hover:bg-slate-50">
                        <td className="p-2 border border-slate-200 text-center">{idx + 1}</td>
                        <td className="p-2 border border-slate-200 font-semibold">{ofi}</td>
                        <td className="p-2 border border-slate-200 text-center">{amM} / {amH}</td>
                        <td className="p-2 border border-slate-200 text-center">{diM} / {diH}</td>
                        <td className="p-2 border border-slate-200 text-center">{miM} / {miH}</td>
                        <td className="p-2 border border-slate-200 text-center font-bold">{amM + amH + diM + diH + miM + miH}</td>
                        <td className="p-2 border border-slate-200 text-center">{camM} / {camH}</td>
                        <td className="p-2 border border-slate-200 text-center">{cdiM} / {cdiH}</td>
                        <td className="p-2 border border-slate-200 text-center">{cmiM} / {cmiH}</td>
                        <td className="p-2 border border-slate-200 text-center font-bold text-emerald-700">{camM + camH + cdiM + cdiH + cmiM + cmiH}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            );
          })()}

          {activeTab === 'bolsa-trabajo' && (() => {
            const rowsBT = filterMes(data?.bolsaTrabajo || []);
            return (
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#235b4e] text-white">
                    <th className="p-2 border border-emerald-800">No.</th>
                    <th className="p-2 border border-emerald-800 text-left">Municipio</th>
                    <th className="p-2 border border-emerald-800">Vacantes</th>
                    <th className="p-2 border border-emerald-800">Plazas</th>
                    <th className="p-2 border border-emerald-800">Atendidos M</th>
                    <th className="p-2 border border-emerald-800">Atendidos H</th>
                    <th className="p-2 border border-emerald-800">Total Atendidos</th>
                    <th className="p-2 border border-emerald-800">Colocados M</th>
                    <th className="p-2 border border-emerald-800">Colocados H</th>
                    <th className="p-2 border border-emerald-800">Total Colocados</th>
                  </tr>
                </thead>
                <tbody>
                  {OFICINAS.map((ofi, idx) => {
                    const mRows = rowsBT.filter((r: any) => (r.Municipio ?? r.municipio) === ofi);
                    const vac = sumBy(mRows, 'NumVacantes') || sumBy(mRows, 'numVacantes');
                    const plz = sumBy(mRows, 'PlazasAsociadas') || sumBy(mRows, 'plazasAsociadas');
                    const atM = sumBy(mRows, 'AtendidosM') || sumBy(mRows, 'atendidosM');
                    const atH = sumBy(mRows, 'AtendidosH') || sumBy(mRows, 'atendidosH');
                    const colM = sumBy(mRows, 'ColocadosM') || sumBy(mRows, 'colocadosM');
                    const colH = sumBy(mRows, 'ColocadosH') || sumBy(mRows, 'colocadosH');
                    return (
                      <tr key={ofi} className="hover:bg-slate-50">
                        <td className="p-2 border border-slate-200 text-center">{idx + 1}</td>
                        <td className="p-2 border border-slate-200 font-semibold">{ofi}</td>
                        <td className="p-2 border border-slate-200 text-center">{vac}</td>
                        <td className="p-2 border border-slate-200 text-center">{plz}</td>
                        <td className="p-2 border border-slate-200 text-center">{atM}</td>
                        <td className="p-2 border border-slate-200 text-center">{atH}</td>
                        <td className="p-2 border border-slate-200 text-center font-bold">{atM + atH}</td>
                        <td className="p-2 border border-slate-200 text-center">{colM}</td>
                        <td className="p-2 border border-slate-200 text-center">{colH}</td>
                        <td className="p-2 border border-slate-200 text-center font-bold text-emerald-700">{colM + colH}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            );
          })()}

          {(activeTab === 'talleres-empleadores' || activeTab === 'talleres-buscadores') && (() => {
            const raw = activeTab === 'talleres-empleadores' ? data?.talleresEmpleadores : data?.talleresBuscadores;
            const rowsT = filterMes(raw || []);
            return (
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#235b4e] text-white">
                    <th className="p-2 border border-emerald-800">No.</th>
                    <th className="p-2 border border-emerald-800 text-left">Municipio</th>
                    <th className="p-2 border border-emerald-800">No. Talleres</th>
                    <th className="p-2 border border-emerald-800">Atendidos M</th>
                    <th className="p-2 border border-emerald-800">Atendidos H</th>
                    <th className="p-2 border border-emerald-800">Total Atendidos</th>
                    <th className="p-2 border border-emerald-800">Colocados M</th>
                    <th className="p-2 border border-emerald-800">Colocados H</th>
                    <th className="p-2 border border-emerald-800">Total Colocados</th>
                  </tr>
                </thead>
                <tbody>
                  {OFICINAS.map((ofi, idx) => {
                    const mRows = rowsT.filter((r: any) => (r.Municipio ?? r.municipio) === ofi);
                    const tal = sumBy(mRows, 'NumTalleres') || sumBy(mRows, 'numTalleres');
                    const atM = sumBy(mRows, 'AtendidosM') || sumBy(mRows, 'atendidosM');
                    const atH = sumBy(mRows, 'AtendidosH') || sumBy(mRows, 'atendidosH');
                    const colM = sumBy(mRows, 'ColocadosM') || sumBy(mRows, 'colocadosM');
                    const colH = sumBy(mRows, 'ColocadosH') || sumBy(mRows, 'colocadosH');
                    return (
                      <tr key={ofi} className="hover:bg-slate-50">
                        <td className="p-2 border border-slate-200 text-center">{idx + 1}</td>
                        <td className="p-2 border border-slate-200 font-semibold">{ofi}</td>
                        <td className="p-2 border border-slate-200 text-center">{tal}</td>
                        <td className="p-2 border border-slate-200 text-center">{atM}</td>
                        <td className="p-2 border border-slate-200 text-center">{atH}</td>
                        <td className="p-2 border border-slate-200 text-center font-bold">{atM + atH}</td>
                        <td className="p-2 border border-slate-200 text-center">{colM}</td>
                        <td className="p-2 border border-slate-200 text-center">{colH}</td>
                        <td className="p-2 border border-slate-200 text-center font-bold text-emerald-700">{colM + colH}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            );
          })()}

          {activeTab === 'ferias-reclutamientos' && (() => {
            const rowsF = filterMes(data?.feriasEventos || []);
            return (
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#235b4e] text-white">
                    <th className="p-2 border border-emerald-800">No.</th>
                    <th className="p-2 border border-emerald-800 text-left">Evento</th>
                    <th className="p-2 border border-emerald-800 text-left">Municipio</th>
                    <th className="p-2 border border-emerald-800">Atendidos M</th>
                    <th className="p-2 border border-emerald-800">Atendidos H</th>
                    <th className="p-2 border border-emerald-800">Total Atendidos</th>
                    <th className="p-2 border border-emerald-800">Colocados M</th>
                    <th className="p-2 border border-emerald-800">Colocados H</th>
                    <th className="p-2 border border-emerald-800">Total Colocados</th>
                  </tr>
                </thead>
                <tbody>
                  {rowsF.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-6 text-center text-slate-400">
                        Sin eventos registrados para el periodo seleccionado.
                      </td>
                    </tr>
                  ) : (
                    rowsF.map((ev: any, idx: number) => {
                      const atM = Number(ev.AtendidosM ?? ev.atendidosM) || 0;
                      const atH = Number(ev.AtendidosH ?? ev.atendidosH) || 0;
                      const colM = Number(ev.ColocadosM ?? ev.colocadosM) || 0;
                      const colH = Number(ev.ColocadosH ?? ev.colocadosH) || 0;
                      return (
                        <tr key={ev.CveEvento ?? idx} className="hover:bg-slate-50">
                          <td className="p-2 border border-slate-200 text-center">{idx + 1}</td>
                          <td className="p-2 border border-slate-200 font-semibold">{ev.Evento ?? ev.evento}</td>
                          <td className="p-2 border border-slate-200">{ev.Municipio ?? ev.municipio}</td>
                          <td className="p-2 border border-slate-200 text-center">{atM}</td>
                          <td className="p-2 border border-slate-200 text-center">{atH}</td>
                          <td className="p-2 border border-slate-200 text-center font-bold">{atM + atH}</td>
                          <td className="p-2 border border-slate-200 text-center">{colM}</td>
                          <td className="p-2 border border-slate-200 text-center">{colH}</td>
                          <td className="p-2 border border-slate-200 text-center font-bold text-emerald-700">{colM + colH}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
