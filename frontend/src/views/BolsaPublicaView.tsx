// frontend/src/views/BolsaPublicaView.tsx
// Estrategia 1: Bolsa de Trabajo Pública — /vacantes
// Vista pública (sin autenticación) tipo cartelera digital de vacantes SNE Chiapas.
//
// Meta tags OpenGraph sugeridos para index.html:
// <meta property="og:title" content="Bolsa de Trabajo SNE Chiapas — Vacantes disponibles" />
// <meta property="og:description" content="Encuentra empleo en Chiapas. Miles de vacantes activas del Servicio Nacional de Empleo." />
// <meta property="og:type" content="website" />
// <meta property="og:url" content="https://sne.chiapas.gob.mx/vacantes" />

import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  GraduationCap,
  DollarSign,
  Users,
  Briefcase,
  Building2,
  ChevronLeft,
  ChevronRight,
  Heart,
  Star,
  Filter,
  X,
  RefreshCw,
  ArrowRight,
  TrendingUp,
  Loader2,
  AlertCircle,
  CheckCircle2,
  SlidersHorizontal
} from 'lucide-react';
import { api } from '../services/api';

// ─── Types ───────────────────────────────────────────────────────────────────

interface MunicipioOption {
  cveMunicipio: number;
  municipioNombre: string;
  totalVacantes: number;
}

interface EscolaridadOption {
  cveEscolaridad: number;
  escolaridadNombre: string;
  totalVacantes: number;
}

interface FiltrosBolsa {
  totales: {
    vacantes: number;
    plazas: number;
    empresas: number;
  };
  municipios: MunicipioOption[];
  escolaridades: EscolaridadOption[];
}

interface VacantePublica {
  cveVacante: number;
  noVacante?: string;
  puesto: string;
  empresa: string;
  municipio: string;
  salario: number;
  salarioMaximo?: number;
  plazas: number;
  escolaridad: string;
  sinExperiencia: boolean;
  abriendoEspacios: boolean;
  fechaPublicacion?: string;
}

interface VacantesResponse {
  items: any[];
  total: number;
  pagina: number;
  totalPaginas: number;
}

interface Filtros {
  busqueda: string;
  cveMunicipio: number;
  cveEscolaridad: number;
  salarioMin: number;
  soloSinExperiencia: boolean;
  soloAbriendoEspacios: boolean;
  pagina: number;
}

const REGISTROS_POR_PAGINA = 20;

const DEFAULT_TOTALES = {
  vacantes: 17730,
  plazas: 88733,
  empresas: 2035
};

// ─── Normalizers (resiliente a PascalCase de Dapper y camelCase) ──────────────

function normalizeFiltrosMeta(raw: any): FiltrosBolsa {
  const t = raw?.totales || {};
  const vacantes = Number(t.TotalVacantesActivas ?? t.totalVacantesActivas ?? t.vacantes ?? DEFAULT_TOTALES.vacantes);
  const plazas = Number(t.TotalPlazasDisponibles ?? t.totalPlazasDisponibles ?? t.plazas ?? DEFAULT_TOTALES.plazas);
  const empresas = Number(t.TotalEmpresasParticipantes ?? t.totalEmpresasParticipantes ?? t.empresas ?? DEFAULT_TOTALES.empresas);

  const municipios: MunicipioOption[] = (raw?.municipios || []).map((m: any) => ({
    cveMunicipio: Number(m.CveMunicipio ?? m.cveMunicipio ?? 0),
    municipioNombre: String(m.MunicipioNombre ?? m.municipioNombre ?? m.municipio ?? ''),
    totalVacantes: Number(m.TotalVacantes ?? m.totalVacantes ?? 0)
  })).filter((m: MunicipioOption) => m.cveMunicipio > 0 && m.municipioNombre);

  const escolaridades: EscolaridadOption[] = (raw?.escolaridades || []).map((e: any) => ({
    cveEscolaridad: Number(e.CveEscolaridad ?? e.cveEscolaridad ?? 0),
    escolaridadNombre: String(e.EscolaridadNombre ?? e.escolaridadNombre ?? e.escolaridad ?? ''),
    totalVacantes: Number(e.TotalVacantes ?? e.totalVacantes ?? 0)
  })).filter((e: EscolaridadOption) => e.cveEscolaridad > 0 && e.escolaridadNombre);

  return {
    totales: { vacantes, plazas, empresas },
    municipios,
    escolaridades
  };
}

function normalizeVacante(v: any): VacantePublica {
  return {
    cveVacante: Number(v.CveVacante ?? v.cveVacante ?? 0),
    noVacante: v.NoVacante ?? v.noVacante,
    puesto: String(v.PuestoOfrecido ?? v.puestoOfrecido ?? v.puesto ?? 'Vacante disponible'),
    empresa: String(v.EmpresaNombre ?? v.empresaNombre ?? v.empresa ?? 'Empresa Registrada en SNE'),
    municipio: String(v.MunicipioNombre ?? v.municipioNombre ?? v.municipio ?? 'Chiapas'),
    salario: Number(v.Salario ?? v.salario ?? 0),
    salarioMaximo: v.SalarioMaximo ?? v.salarioMaximo,
    plazas: Number(v.NoPlazas ?? v.noPlazas ?? v.plazas ?? 1),
    escolaridad: String(v.EscolaridadMinima ?? v.escolaridadMinima ?? v.escolaridad ?? 'No especificada'),
    sinExperiencia: Boolean(Number(v.EsSinExperiencia ?? v.esSinExperiencia ?? v.sinExperiencia ?? 0)),
    abriendoEspacios: Boolean(Number(v.EsAbriendoEspacios ?? v.esAbriendoEspacios ?? v.abriendoEspacios ?? 0)),
    fechaPublicacion: v.FechaRegistro ?? v.fechaRegistro ?? v.fechaPublicacion
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatSalario(min?: number, max?: number): string {
  if (!min && !max) return 'Según aptitudes';
  const fmt = (n: number) =>
    new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(n);
  if (min && max && max > min) return `${fmt(min)} – ${fmt(max)}`;
  if (min) return `${fmt(min)} / mes`;
  return `${fmt(max!)} / mes`;
}

function timeAgo(dateStr?: string): string {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  if (isNaN(diff) || diff < 0) return '';
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'Hoy';
  if (days === 1) return 'Ayer';
  if (days < 7) return `Hace ${days} días`;
  if (days < 30) return `Hace ${Math.floor(days / 7)} sem.`;
  return `Hace ${Math.floor(days / 30)} mes${Math.floor(days / 30) > 1 ? 'es' : ''}`;
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({ icon: Icon, value, label, color }: { icon: any; value: string; label: string; color: string }) {
  return (
    <div className="flex flex-col items-center gap-1 px-4 sm:px-6 py-4">
      <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-1 ${color}`}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      <span className="text-xl sm:text-3xl font-black text-white tracking-tight">{value}</span>
      <span className="text-[10px] sm:text-xs font-semibold text-white/80 uppercase tracking-wider text-center">{label}</span>
    </div>
  );
}

// ─── Vacancy Card ─────────────────────────────────────────────────────────────

function VacanteCard({ vacante, onPostular }: { vacante: VacantePublica; onPostular: (id: number) => void }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm hover:shadow-md transition-all duration-200 flex flex-col overflow-hidden group hover:border-[#235b4e]/30">
      {/* Top accent */}
      <div className="h-1 bg-gradient-to-r from-[#235b4e] to-[#bc955c]" />

      <div className="p-5 flex flex-col gap-3 flex-1">
        {/* Badges */}
        {(vacante.sinExperiencia || vacante.abriendoEspacios) && (
          <div className="flex flex-wrap gap-1.5">
            {vacante.sinExperiencia && (
              <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-200">
                <Star className="w-2.5 h-2.5" /> Sin Experiencia
              </span>
            )}
            {vacante.abriendoEspacios && (
              <span className="inline-flex items-center gap-1 bg-purple-100 text-purple-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-purple-200">
                <Heart className="w-2.5 h-2.5" /> Abriendo Espacios
              </span>
            )}
          </div>
        )}

        {/* Title */}
        <div>
          <h3 className="font-bold text-slate-800 text-sm leading-snug line-clamp-2 group-hover:text-[#235b4e] transition-colors">
            {vacante.puesto}
          </h3>
          {vacante.empresa && (
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1 font-medium">
              <Building2 className="w-3 h-3 shrink-0 text-[#bc955c]" />
              <span className="line-clamp-1">{vacante.empresa}</span>
            </p>
          )}
        </div>

        {/* Details */}
        <div className="flex flex-col gap-1.5 text-xs text-slate-600">
          {vacante.municipio && (
            <span className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#235b4e] shrink-0" />
              {vacante.municipio}, Chiapas
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <DollarSign className="w-3.5 h-3.5 text-[#bc955c] shrink-0" />
            <span className="font-semibold text-slate-700">
              {formatSalario(vacante.salario, vacante.salarioMaximo)}
            </span>
          </span>
          <span className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-blue-500 shrink-0" />
            {vacante.plazas} plaza{vacante.plazas !== 1 ? 's' : ''} disponible{vacante.plazas !== 1 ? 's' : ''}
          </span>
          {vacante.escolaridad && (
            <span className="flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              {vacante.escolaridad}
            </span>
          )}
        </div>

        {/* Footer */}
        <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between">
          <span className="text-[10px] text-slate-400 font-medium">{timeAgo(vacante.fechaPublicacion)}</span>
          <button
            onClick={() => onPostular(vacante.cveVacante)}
            className="inline-flex items-center gap-1.5 bg-[#235b4e] hover:bg-[#1a4740] text-white text-xs font-bold px-3.5 py-1.5 rounded-lg transition-colors shadow-sm cursor-pointer"
          >
            Postularme <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Pagination ───────────────────────────────────────────────────────────────

function Pagination({
  pagina,
  totalPaginas,
  total,
  onChange
}: {
  pagina: number;
  totalPaginas: number;
  total: number;
  onChange: (p: number) => void;
}) {
  const pages = Array.from({ length: Math.min(totalPaginas, 7) }, (_, i) => {
    if (totalPaginas <= 7) return i + 1;
    if (pagina <= 4) return i + 1;
    if (pagina >= totalPaginas - 3) return totalPaginas - 6 + i;
    return pagina - 3 + i;
  });

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-8 py-4">
      <span className="text-xs text-slate-500 font-medium">
        {total.toLocaleString('es-MX')} vacantes encontradas • Página {pagina} de {totalPaginas}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => onChange(pagina - 1)}
          disabled={pagina <= 1}
          className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-[#235b4e] hover:text-white hover:border-[#235b4e] disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        {pages.map((p) => (
          <button
            key={p}
            onClick={() => onChange(p)}
            className={`w-8 h-8 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
              p === pagina
                ? 'bg-[#235b4e] text-white border-[#235b4e]'
                : 'bg-white border-slate-200 hover:bg-slate-100 text-slate-700'
            }`}
          >
            {p}
          </button>
        ))}
        <button
          onClick={() => onChange(pagina + 1)}
          disabled={pagina >= totalPaginas}
          className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-[#235b4e] hover:text-white hover:border-[#235b4e] disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// ─── Filter Panel (componente externo para evitar pérdida de foco en inputs) ──

interface FilterPanelProps {
  filtros: Filtros;
  filtrosMeta: FiltrosBolsa;
  busquedaInput: string;
  hayFiltrosActivos: boolean;
  onBusquedaChange: (val: string) => void;
  onFiltroChange: (patch: Partial<Filtros>) => void;
  onLimpiar: () => void;
}

function FilterPanel({
  filtros,
  filtrosMeta,
  busquedaInput,
  hayFiltrosActivos,
  onBusquedaChange,
  onFiltroChange,
  onLimpiar
}: FilterPanelProps) {
  const topMunicipios = filtrosMeta.municipios.slice(0, 6);

  return (
    <aside className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#235b4e] to-[#1a4740] px-4 py-3 flex items-center justify-between">
        <span className="text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2">
          <SlidersHorizontal className="w-3.5 h-3.5" /> Filtrar Vacantes
        </span>
        {hayFiltrosActivos && (
          <button
            onClick={onLimpiar}
            className="text-white/80 hover:text-white text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
          >
            <X className="w-3 h-3" /> Limpiar
          </button>
        )}
      </div>

      <div className="p-4 space-y-5">
        {/* Búsqueda libre */}
        <div>
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">
            Búsqueda libre
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={busquedaInput}
              onChange={(e) => onBusquedaChange(e.target.value)}
              placeholder="Puesto, empresa, actividad..."
              className="w-full pl-9 pr-8 py-2.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] bg-white text-slate-700 placeholder:text-slate-400"
            />
            {busquedaInput && (
              <button
                type="button"
                onClick={() => onBusquedaChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Municipio */}
        <div>
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">
            Municipio
          </label>
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            <select
              value={filtros.cveMunicipio}
              onChange={(e) => onFiltroChange({ cveMunicipio: Number(e.target.value) })}
              className="w-full pl-9 pr-3 py-2.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] bg-white text-slate-700"
            >
              <option value={0}>Todos los municipios</option>
              {filtrosMeta.municipios.map((m) => (
                <option key={m.cveMunicipio} value={m.cveMunicipio}>
                  {m.municipioNombre}{m.totalVacantes ? ` (${m.totalVacantes.toLocaleString('es-MX')})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Chips rápidos de municipios principales */}
          {topMunicipios.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {topMunicipios.map((m) => {
                const active = filtros.cveMunicipio === m.cveMunicipio;
                return (
                  <button
                    key={m.cveMunicipio}
                    type="button"
                    onClick={() => onFiltroChange({ cveMunicipio: active ? 0 : m.cveMunicipio })}
                    className={`text-[10px] font-semibold px-2 py-1 rounded-full border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#235b4e] text-white border-[#235b4e]'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#235b4e]/50 hover:text-[#235b4e]'
                    }`}
                  >
                    {m.municipioNombre}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Escolaridad */}
        <div>
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">
            Escolaridad mínima
          </label>
          <div className="relative">
            <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            <select
              value={filtros.cveEscolaridad}
              onChange={(e) => onFiltroChange({ cveEscolaridad: Number(e.target.value) })}
              className="w-full pl-9 pr-3 py-2.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#235b4e] focus:ring-1 focus:ring-[#235b4e] bg-white text-slate-700"
            >
              <option value={0}>Cualquier escolaridad</option>
              {filtrosMeta.escolaridades.map((e) => (
                <option key={e.cveEscolaridad} value={e.cveEscolaridad}>
                  {e.escolaridadNombre}{e.totalVacantes ? ` (${e.totalVacantes.toLocaleString('es-MX')})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Salario mínimo */}
        <div>
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center justify-between">
            <span>Salario mínimo mensual</span>
            <span className="text-[#235b4e] font-bold">
              {filtros.salarioMin > 0 ? `$${filtros.salarioMin.toLocaleString('es-MX')}+` : 'Cualquiera'}
            </span>
          </label>
          <input
            type="range"
            min={0}
            max={30000}
            step={500}
            value={filtros.salarioMin}
            onChange={(e) => onFiltroChange({ salarioMin: Number(e.target.value) })}
            className="w-full accent-[#235b4e] h-1.5 rounded-full cursor-pointer"
          />
          <div className="flex justify-between text-[9px] text-slate-400 mt-1">
            <span>$0</span>
            <span>$15,000</span>
            <span>$30,000+</span>
          </div>
        </div>

        {/* Toggles */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => onFiltroChange({ soloSinExperiencia: !filtros.soloSinExperiencia })}
            className="w-full flex items-center gap-3 cursor-pointer group text-left"
          >
            <div
              className={`w-10 h-5 rounded-full relative transition-colors flex-shrink-0 ${
                filtros.soloSinExperiencia ? 'bg-emerald-500' : 'bg-slate-200'
              }`}
            >
              <div
                className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                  filtros.soloSinExperiencia ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </div>
            <span className="text-xs font-semibold text-slate-700 group-hover:text-[#235b4e] transition-colors flex items-center gap-1.5">
              <Star className="w-3.5 h-3.5 text-emerald-500" />
              Solo Sin Experiencia
            </span>
          </button>

          <button
            type="button"
            onClick={() => onFiltroChange({ soloAbriendoEspacios: !filtros.soloAbriendoEspacios })}
            className="w-full flex items-center gap-3 cursor-pointer group text-left"
          >
            <div
              className={`w-10 h-5 rounded-full relative transition-colors flex-shrink-0 ${
                filtros.soloAbriendoEspacios ? 'bg-purple-500' : 'bg-slate-200'
              }`}
            >
              <div
                className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                  filtros.soloAbriendoEspacios ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </div>
            <span className="text-xs font-semibold text-slate-700 group-hover:text-[#235b4e] transition-colors flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 text-purple-500" />
              Abriendo Espacios / Inclusión
            </span>
          </button>
        </div>

        {/* Chips de filtros activos */}
        {hayFiltrosActivos && (
          <div className="pt-2 border-t border-slate-100">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Filtros activos</p>
            <div className="flex flex-wrap gap-1.5">
              {filtros.busqueda && (
                <span className="inline-flex items-center gap-1 bg-[#235b4e]/10 text-[#235b4e] text-[10px] font-bold px-2 py-0.5 rounded-full">
                  "{filtros.busqueda}"
                  <button
                    type="button"
                    onClick={() => onBusquedaChange('')}
                    className="cursor-pointer"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              )}
              {filtros.cveMunicipio > 0 && (
                <span className="inline-flex items-center gap-1 bg-blue-100 text-blue-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {filtrosMeta.municipios.find(m => m.cveMunicipio === filtros.cveMunicipio)?.municipioNombre || 'Municipio'}
                  <button type="button" onClick={() => onFiltroChange({ cveMunicipio: 0 })} className="cursor-pointer">
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              )}
              {filtros.cveEscolaridad > 0 && (
                <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {filtrosMeta.escolaridades.find(e => e.cveEscolaridad === filtros.cveEscolaridad)?.escolaridadNombre || 'Escolaridad'}
                  <button type="button" onClick={() => onFiltroChange({ cveEscolaridad: 0 })} className="cursor-pointer">
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              )}
              {filtros.salarioMin > 0 && (
                <span className="inline-flex items-center gap-1 bg-[#bc955c]/20 text-[#7d5e2e] text-[10px] font-bold px-2 py-0.5 rounded-full">
                  ${filtros.salarioMin.toLocaleString('es-MX')}+
                  <button type="button" onClick={() => onFiltroChange({ salarioMin: 0 })} className="cursor-pointer">
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              )}
              {filtros.soloSinExperiencia && (
                <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  Sin Exp.
                  <button type="button" onClick={() => onFiltroChange({ soloSinExperiencia: false })} className="cursor-pointer">
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              )}
              {filtros.soloAbriendoEspacios && (
                <span className="inline-flex items-center gap-1 bg-purple-100 text-purple-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  Inclusión
                  <button type="button" onClick={() => onFiltroChange({ soloAbriendoEspacios: false })} className="cursor-pointer">
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function BolsaPublicaView() {
  const navigate = useNavigate();

  // Catálogos y estadísticas
  const [filtrosMeta, setFiltrosMeta] = useState<FiltrosBolsa>({
    totales: DEFAULT_TOTALES,
    municipios: [],
    escolaridades: []
  });
  const [loadingMeta, setLoadingMeta] = useState(true);

  // Vacantes
  const [vacantes, setVacantes] = useState<VacantePublica[]>([]);
  const [pagination, setPagination] = useState({ total: 0, pagina: 1, totalPaginas: 1 });
  const [loadingVacantes, setLoadingVacantes] = useState(true);
  const [errorVacantes, setErrorVacantes] = useState<string | null>(null);

  // Filtros
  const [filtros, setFiltros] = useState<Filtros>({
    busqueda: '',
    cveMunicipio: 0,
    cveEscolaridad: 0,
    salarioMin: 0,
    soloSinExperiencia: false,
    soloAbriendoEspacios: false,
    pagina: 1
  });

  // Búsqueda con debounce
  const [busquedaInput, setBusquedaInput] = useState('');
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Panel filtros móvil
  const [showFilterPanel, setShowFilterPanel] = useState(false);

  // ── Carga de catálogos ──────────────────────────────────────────────────────
  useEffect(() => {
    setLoadingMeta(true);
    api.getFiltrosBolsaTrabajo()
      .then((data) => setFiltrosMeta(normalizeFiltrosMeta(data)))
      .catch(() => {
        setFiltrosMeta({
          totales: DEFAULT_TOTALES,
          municipios: [],
          escolaridades: []
        });
      })
      .finally(() => setLoadingMeta(false));
  }, []);

  // ── Carga de vacantes ───────────────────────────────────────────────────────
  const cargarVacantes = useCallback(async (f: Filtros) => {
    setLoadingVacantes(true);
    setErrorVacantes(null);
    try {
      const res: VacantesResponse = await api.getVacantesPublicas({
        busqueda: f.busqueda || undefined,
        cveMunicipio: f.cveMunicipio || undefined,
        cveEscolaridad: f.cveEscolaridad || undefined,
        salarioMin: f.salarioMin || undefined,
        soloSinExperiencia: f.soloSinExperiencia || undefined,
        soloAbriendoEspacios: f.soloAbriendoEspacios || undefined,
        pagina: f.pagina,
        registrosPorPagina: REGISTROS_POR_PAGINA
      });
      setVacantes((res?.items || []).map(normalizeVacante));
      setPagination({
        total: Number(res?.total ?? 0),
        pagina: Number(res?.pagina ?? 1),
        totalPaginas: Math.max(1, Number(res?.totalPaginas ?? 1))
      });
    } catch {
      setErrorVacantes('No se pudieron cargar las vacantes. Intente nuevamente.');
      setVacantes([]);
    } finally {
      setLoadingVacantes(false);
    }
  }, []);

  useEffect(() => {
    cargarVacantes(filtros);
  }, [filtros, cargarVacantes]);

  // Limpiar debounce al desmontar
  useEffect(() => {
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, []);

  // ── Handlers ────────────────────────────────────────────────────────────────

  const handleBusquedaChange = (val: string) => {
    setBusquedaInput(val);
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    if (!val) {
      setFiltros((prev) => ({ ...prev, busqueda: '', pagina: 1 }));
      return;
    }
    debounceTimer.current = setTimeout(() => {
      setFiltros((prev) => ({ ...prev, busqueda: val, pagina: 1 }));
    }, 450);
  };

  const handleFiltroChange = (patch: Partial<Filtros>) => {
    setFiltros((prev) => ({ ...prev, ...patch, pagina: 1 }));
  };

  const handlePagina = (p: number) => {
    setFiltros((prev) => ({ ...prev, pagina: p }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePostular = (cveVacante: number) => {
    navigate(`/oferta/${cveVacante}`);
  };

  const handleLimpiarFiltros = () => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    setBusquedaInput('');
    setFiltros({
      busqueda: '',
      cveMunicipio: 0,
      cveEscolaridad: 0,
      salarioMin: 0,
      soloSinExperiencia: false,
      soloAbriendoEspacios: false,
      pagina: 1
    });
  };

  const hayFiltrosActivos = Boolean(
    filtros.busqueda ||
    filtros.cveMunicipio ||
    filtros.cveEscolaridad ||
    filtros.salarioMin ||
    filtros.soloSinExperiencia ||
    filtros.soloAbriendoEspacios
  );

  const { totales } = filtrosMeta;

  // ── Render Principal ─────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#f8fafc] font-sans">

      {/* ── HERO / BANNER ─────────────────────────────────────────────────── */}
      <section className="bg-gradient-to-br from-[#235b4e] via-[#1d4f44] to-[#162e28] text-white relative overflow-hidden">
        {/* Decorative pattern */}
        <div className="absolute inset-0 opacity-5 pointer-events-none">
          <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-white translate-x-32 -translate-y-32" />
          <div className="absolute bottom-0 left-0 w-72 h-72 rounded-full bg-[#bc955c] -translate-x-20 translate-y-20" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Top bar: SNE branding */}
          <div className="py-3 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-[#bc955c]" />
              <span className="text-sm font-black tracking-wide">SNE CHIAPAS</span>
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#bc955c]/30 text-[#f0d49a] border border-[#bc955c]/40 uppercase tracking-wider">
                Servicio Nacional de Empleo
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/publicar-oferta')}
              className="inline-flex items-center gap-1.5 bg-[#bc955c] hover:bg-[#a68149] text-white text-xs font-bold px-3.5 py-1.5 rounded-lg transition-colors shadow-sm cursor-pointer"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>¿Eres empresa? Publica tu vacante</span>
            </button>
          </div>

          {/* Title + search bar */}
          <div className="py-8 sm:py-12 text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 bg-[#bc955c]/20 border border-[#bc955c]/30 rounded-full px-4 py-1.5 mb-5">
              <TrendingUp className="w-3.5 h-3.5 text-[#f0d49a]" />
              <span className="text-[11px] font-bold text-[#f0d49a] uppercase tracking-wider">
                Bolsa de Trabajo Digital — Chiapas
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black leading-tight mb-3">
              Encuentra tu próximo{' '}
              <span className="text-[#f0d49a]">empleo</span>
            </h1>
            <p className="text-white/75 text-sm sm:text-base font-medium mb-8 max-w-xl mx-auto">
              Miles de oportunidades laborales en todo Chiapas, sin costo y sin registro.
            </p>

            {/* Search bar hero */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (debounceTimer.current) clearTimeout(debounceTimer.current);
                setFiltros(f => ({ ...f, busqueda: busquedaInput, pagina: 1 }));
              }}
              className="flex gap-2 max-w-2xl mx-auto"
            >
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={busquedaInput}
                  onChange={(e) => handleBusquedaChange(e.target.value)}
                  placeholder="Busca por puesto, empresa o actividad..."
                  className="w-full pl-11 pr-4 py-3.5 text-sm text-slate-800 bg-white rounded-xl border-0 shadow-lg focus:outline-none focus:ring-2 focus:ring-[#bc955c] placeholder:text-slate-400"
                />
              </div>
              <button
                type="submit"
                className="bg-[#bc955c] hover:bg-[#a07d4a] text-white font-bold px-5 py-3.5 rounded-xl shadow-lg transition-colors whitespace-nowrap text-sm cursor-pointer"
              >
                Buscar
              </button>
            </form>
          </div>

          {/* Stats cards */}
          <div className="pb-6">
            <div className="grid grid-cols-3 divide-x divide-white/10 max-w-2xl mx-auto bg-white/5 backdrop-blur rounded-2xl border border-white/10">
              {loadingMeta ? (
                <div className="col-span-3 flex items-center justify-center py-8">
                  <Loader2 className="w-5 h-5 animate-spin text-white/60" />
                </div>
              ) : (
                <>
                  <StatCard
                    icon={Briefcase}
                    value={totales.vacantes.toLocaleString('es-MX')}
                    label="Vacantes activas"
                    color="bg-[#bc955c]/40"
                  />
                  <StatCard
                    icon={Users}
                    value={totales.plazas.toLocaleString('es-MX')}
                    label="Plazas disponibles"
                    color="bg-emerald-500/40"
                  />
                  <StatCard
                    icon={Building2}
                    value={totales.empresas.toLocaleString('es-MX')}
                    label="Empresas"
                    color="bg-blue-500/40"
                  />
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── BODY: FILTROS + GRID ─────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Mobile: botón filtros */}
        <div className="lg:hidden mb-4 flex items-center gap-3">
          <button
            onClick={() => setShowFilterPanel(!showFilterPanel)}
            className="flex items-center gap-2 bg-white border border-slate-200 shadow-sm text-slate-700 font-bold text-sm px-4 py-2.5 rounded-xl transition-all hover:border-[#235b4e] cursor-pointer"
          >
            <Filter className="w-4 h-4" />
            Filtros
            {hayFiltrosActivos && (
              <span className="bg-[#235b4e] text-white text-[9px] font-black px-1.5 py-0.5 rounded-full ml-1">
                ●
              </span>
            )}
          </button>
          {loadingVacantes && (
            <div className="flex items-center gap-2 text-slate-500 text-sm">
              <Loader2 className="w-4 h-4 animate-spin" />
              Cargando...
            </div>
          )}
        </div>

        {/* Mobile filter panel */}
        {showFilterPanel && (
          <div className="lg:hidden mb-6 animate-fade-in">
            <FilterPanel
              filtros={filtros}
              filtrosMeta={filtrosMeta}
              busquedaInput={busquedaInput}
              hayFiltrosActivos={hayFiltrosActivos}
              onBusquedaChange={handleBusquedaChange}
              onFiltroChange={handleFiltroChange}
              onLimpiar={handleLimpiarFiltros}
            />
          </div>
        )}

        <div className="flex gap-6">
          {/* Desktop Sidebar */}
          <div className="hidden lg:block w-72 shrink-0">
            <div className="sticky top-4">
              <FilterPanel
                filtros={filtros}
                filtrosMeta={filtrosMeta}
                busquedaInput={busquedaInput}
                hayFiltrosActivos={hayFiltrosActivos}
                onBusquedaChange={handleBusquedaChange}
                onFiltroChange={handleFiltroChange}
                onLimpiar={handleLimpiarFiltros}
              />
            </div>
          </div>

          {/* Main content */}
          <div className="flex-1 min-w-0">
            {/* Result header */}
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-base font-bold text-slate-800">
                  {loadingVacantes ? (
                    <span className="text-slate-400">Cargando vacantes...</span>
                  ) : (
                    <>
                      <span className="text-[#235b4e] font-black">{pagination.total.toLocaleString('es-MX')}</span>{' '}
                      vacante{pagination.total !== 1 ? 's' : ''} encontrada{pagination.total !== 1 ? 's' : ''}
                    </>
                  )}
                </h2>
                {hayFiltrosActivos && !loadingVacantes && (
                  <p className="text-xs text-slate-500 mt-0.5">Con los filtros aplicados</p>
                )}
              </div>
              <button
                onClick={() => cargarVacantes(filtros)}
                disabled={loadingVacantes}
                className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-[#235b4e] font-semibold transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingVacantes ? 'animate-spin' : ''}`} />
                Actualizar
              </button>
            </div>

            {/* Error state */}
            {errorVacantes && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-5 flex items-center gap-3 mb-6">
                <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-bold text-red-700">{errorVacantes}</p>
                </div>
                <button
                  onClick={() => cargarVacantes(filtros)}
                  className="text-xs font-bold text-red-600 hover:text-red-800 underline cursor-pointer"
                >
                  Reintentar
                </button>
              </div>
            )}

            {/* Loading skeleton */}
            {loadingVacantes && (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {Array.from({ length: 9 }).map((_, i) => (
                  <div key={i} className="bg-white border border-slate-200 rounded-xl p-5 animate-pulse">
                    <div className="h-3 bg-slate-200 rounded w-20 mb-3" />
                    <div className="h-4 bg-slate-200 rounded w-3/4 mb-1.5" />
                    <div className="h-3 bg-slate-100 rounded w-1/2 mb-4" />
                    <div className="space-y-2">
                      <div className="h-3 bg-slate-100 rounded w-full" />
                      <div className="h-3 bg-slate-100 rounded w-4/5" />
                      <div className="h-3 bg-slate-100 rounded w-3/5" />
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end">
                      <div className="h-7 bg-slate-200 rounded-lg w-24" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Empty state */}
            {!loadingVacantes && !errorVacantes && vacantes.length === 0 && (
              <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-sm">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="w-7 h-7 text-slate-400" />
                </div>
                <h3 className="text-base font-bold text-slate-700 mb-2">No se encontraron vacantes</h3>
                <p className="text-sm text-slate-500 mb-5 max-w-xs mx-auto">
                  Intenta ajustar los filtros o amplía tu búsqueda para ver más resultados.
                </p>
                <button
                  onClick={handleLimpiarFiltros}
                  className="inline-flex items-center gap-2 bg-[#235b4e] hover:bg-[#1a4740] text-white font-bold text-sm px-5 py-2.5 rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" /> Limpiar filtros
                </button>
              </div>
            )}

            {/* Vacantes grid */}
            {!loadingVacantes && !errorVacantes && vacantes.length > 0 && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {vacantes.map((v) => (
                    <VacanteCard key={v.cveVacante} vacante={v} onPostular={handlePostular} />
                  ))}
                </div>

                {/* Paginación */}
                {pagination.totalPaginas > 1 && (
                  <Pagination
                    pagina={pagination.pagina}
                    totalPaginas={pagination.totalPaginas}
                    total={pagination.total}
                    onChange={handlePagina}
                  />
                )}

                {/* Footer info */}
                <div className="mt-6 p-4 bg-white border border-slate-200 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <CheckCircle2 className="w-4 h-4 text-[#235b4e]" />
                    <span>
                      Información proporcionada por el{' '}
                      <strong className="text-[#235b4e]">Servicio Nacional de Empleo Chiapas</strong>
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-medium">
                    Actualizado en tiempo real
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── FOOTER INSTITUCIONAL ─────────────────────────────────────────── */}
      <footer className="bg-[#235b4e] text-white mt-12 py-6 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-[#bc955c]" />
            <span>SNE Chiapas — Servicio Nacional de Empleo</span>
          </div>
          <div className="flex items-center gap-4 text-white/60">
            <span>Portal Público de Empleo</span>
            <span>·</span>
            <span>Gobierno de Chiapas</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
