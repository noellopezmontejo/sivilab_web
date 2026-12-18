import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  Search,
  Download,
  RefreshCw,
  Building2,
  Briefcase,
  Users,
  XCircle,
  Calendar,
  UserCheck,
  Loader2,
  AlertTriangle
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../services/api';
import { InstitutionalModal } from './common/InstitutionalModal';

interface ReporteCertificacionesModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: string;
}

interface CertificacionRow {
  id: number;
  tipoEntidad: 'EMPRESA' | 'OFERTA' | 'CANDIDATO' | string;
  entidadId: number;
  nombreEntidad: string;
  empresaNombre: string;
  certificacion: string;
  accion: string;
  cveUser?: number | null;
  usuarioValidador: string;
  fechaRegistro: string;
}

const formatCertBadge = (cert: string) => {
  switch (cert) {
    case 'BUET':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'BOLSA_INTERNA':
      return 'bg-indigo-50 text-indigo-800 border-indigo-200';
    case 'SOLO_COLOCACION':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'REVOCADA':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
};

const formatCertLabel = (cert: string) => {
  switch (cert) {
    case 'BUET':
      return 'BUET';
    case 'BOLSA_INTERNA':
      return 'Bolsa Interna';
    case 'SOLO_COLOCACION':
      return 'Solo Colocación';
    case 'REVOCADA':
      return 'Revocada';
    default:
      return cert;
  }
};

const formatAccionBadge = (accion: string) => {
  switch (accion) {
    case 'CERTIFICADA':
      return 'bg-emerald-100 text-emerald-900';
    case 'MODIFICADA':
      return 'bg-sky-100 text-sky-900';
    case 'REVOCADA':
      return 'bg-rose-100 text-rose-900';
    default:
      return 'bg-slate-100 text-slate-800';
  }
};

export const ReporteCertificacionesModal: React.FC<ReporteCertificacionesModalProps> = ({
  isOpen,
  onClose,
  token
}) => {
  const [rows, setRows] = useState<CertificacionRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [tipoEntidad, setTipoEntidad] = useState<string>('TODOS');
  const [certificacion, setCertificacion] = useState<string>('TODAS');
  const [busqueda, setBusqueda] = useState<string>('');
  const [fechaInicio, setFechaInicio] = useState<string>('');
  const [fechaFin, setFechaFin] = useState<string>('');

  const fetchData = async () => {
    if (!token) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.getReporteCertificaciones(token, {
        tipoEntidad,
        certificacion,
        busqueda: busqueda.trim() || undefined,
        fechaInicio: fechaInicio || undefined,
        fechaFin: fechaFin || undefined
      });
      setRows(Array.isArray(res) ? res : []);
    } catch (err: any) {
      console.error('Error cargando reporte de certificaciones:', err);
      setErrorMsg(err?.message || 'No se pudo cargar el reporte de certificaciones.');
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchData();
    }
  }, [isOpen, tipoEntidad, certificacion, fechaInicio, fechaFin]);

  const kpis = useMemo(() => {
    return {
      total: rows.length,
      empresas: rows.filter((r) => r.tipoEntidad === 'EMPRESA').length,
      ofertas: rows.filter((r) => r.tipoEntidad === 'OFERTA').length,
      candidatos: rows.filter((r) => r.tipoEntidad === 'CANDIDATO').length,
      revocadas: rows.filter((r) => r.accion === 'REVOCADA' || r.certificacion === 'REVOCADA').length
    };
  }, [rows]);

  const handleExportCsv = () => {
    if (rows.length === 0) {
      toast.info('No hay registros para exportar.');
      return;
    }
    const headers = [
      'Fecha y Hora',
      'Tipo',
      'Folio / ID',
      'Empresa',
      'Oferta / Candidato',
      'Certificación',
      'Acción',
      'Usuario que Certificó / Modificó'
    ];
    const escapeCsv = (val: any) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const lines = rows.map((r) => [
      new Date(r.fechaRegistro).toLocaleString('es-MX'),
      r.tipoEntidad,
      r.entidadId,
      r.tipoEntidad === 'EMPRESA' ? r.nombreEntidad : r.empresaNombre || '—',
      r.tipoEntidad === 'EMPRESA' ? '—' : r.nombreEntidad,
      formatCertLabel(r.certificacion),
      r.accion,
      r.usuarioValidador
    ].map(escapeCsv).join(','));

    const csv = '\uFEFF' + [headers.map(escapeCsv).join(','), ...lines].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Reporte_Certificaciones_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Reporte CSV descargado.');
  };

  if (!isOpen) return null;

  return (
    <InstitutionalModal
      isOpen={isOpen}
      onClose={onClose}
      title="Reporte de Certificaciones"
      subtitle="Trazabilidad de quién certificó o modificó Empresas, Ofertas y Candidatos"
      icon={<ShieldCheck className="w-5 h-5" />}
      maxWidth="max-w-6xl"
    >
      <div className="p-6 space-y-5 font-sans">
        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <p className="text-[10px] font-bold uppercase text-slate-500">Total Movimientos</p>
            <p className="text-xl font-black text-slate-800 mt-0.5">{kpis.total}</p>
          </div>
          <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3">
            <p className="text-[10px] font-bold uppercase text-emerald-700 flex items-center gap-1">
              <Building2 className="w-3 h-3" /> Empresas
            </p>
            <p className="text-xl font-black text-emerald-900 mt-0.5">{kpis.empresas}</p>
          </div>
          <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3">
            <p className="text-[10px] font-bold uppercase text-amber-800 flex items-center gap-1">
              <Briefcase className="w-3 h-3" /> Ofertas
            </p>
            <p className="text-xl font-black text-amber-900 mt-0.5">{kpis.ofertas}</p>
          </div>
          <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-3">
            <p className="text-[10px] font-bold uppercase text-sky-800 flex items-center gap-1">
              <Users className="w-3 h-3" /> Candidatos
            </p>
            <p className="text-xl font-black text-sky-900 mt-0.5">{kpis.candidatos}</p>
          </div>
          <div className="bg-rose-50/70 border border-rose-200 rounded-xl p-3">
            <p className="text-[10px] font-bold uppercase text-rose-700 flex items-center gap-1">
              <XCircle className="w-3 h-3" /> Revocaciones
            </p>
            <p className="text-xl font-black text-rose-900 mt-0.5">{kpis.revocadas}</p>
          </div>
        </div>

        {/* Filtros */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end text-xs">
          <div className="lg:col-span-2">
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Buscar</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Empresa, oferta, candidato, folio o usuario..."
                className="w-full border border-gob-border rounded-lg pl-8 pr-2.5 py-2 bg-white text-slate-800 font-medium focus:outline-none focus:border-[#235b4e]"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') fetchData();
                }}
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Tipo</label>
            <select
              className="w-full border border-gob-border rounded-lg px-2.5 py-2 bg-white text-slate-800 font-semibold"
              value={tipoEntidad}
              onChange={(e) => setTipoEntidad(e.target.value)}
            >
              <option value="TODOS">Todos</option>
              <option value="EMPRESA">Empresas</option>
              <option value="OFERTA">Ofertas</option>
              <option value="CANDIDATO">Candidatos</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Certificación</label>
            <select
              className="w-full border border-gob-border rounded-lg px-2.5 py-2 bg-white text-slate-800 font-semibold"
              value={certificacion}
              onChange={(e) => setCertificacion(e.target.value)}
            >
              <option value="TODAS">Todas</option>
              <option value="BUET">BUET</option>
              <option value="BOLSA_INTERNA">Bolsa Interna</option>
              <option value="SOLO_COLOCACION">Solo Colocación</option>
              <option value="REVOCADA">Revocada</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Desde</label>
            <input
              type="date"
              className="w-full border border-gob-border rounded-lg px-2.5 py-1.5 bg-white text-slate-800 font-medium"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Hasta</label>
            <input
              type="date"
              className="w-full border border-gob-border rounded-lg px-2.5 py-1.5 bg-white text-slate-800 font-medium"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
            />
          </div>
        </div>

        {/* Barra de acciones */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-slate-500 font-medium">
            Mostrando <strong>{rows.length}</strong> movimientos registrados (más recientes primero).
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchData}
              disabled={loading}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Actualizar</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={rows.length === 0}
              className="px-3.5 py-1.5 rounded-lg bg-[#235b4e] hover:bg-[#1a473d] disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar CSV</span>
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="bg-amber-50 border border-amber-300 text-amber-900 rounded-xl p-3.5 text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">No se pudo consultar el reporte</p>
              <p className="mt-0.5">{errorMsg}</p>
            </div>
          </div>
        )}

        {/* Tabla */}
        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-xs">
          <div className="max-h-[420px] overflow-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-100 text-slate-600 uppercase text-[10px] font-extrabold sticky top-0 z-10 border-b border-slate-200">
                <tr>
                  <th className="p-3">Fecha / Hora</th>
                  <th className="p-3">Tipo</th>
                  <th className="p-3">Folio</th>
                  <th className="p-3">Empresa</th>
                  <th className="p-3">Oferta / Candidato</th>
                  <th className="p-3">Certificación</th>
                  <th className="p-3">Acción</th>
                  <th className="p-3">Certificó / Modificó</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="p-10 text-center text-slate-500">
                      <Loader2 className="w-5 h-5 animate-spin inline-block mr-2 text-[#235b4e]" />
                      Cargando historial de certificaciones...
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-10 text-center text-slate-400 italic">
                      No hay movimientos de certificación registrados con los filtros seleccionados.
                    </td>
                  </tr>
                ) : (
                  rows.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3 whitespace-nowrap text-slate-600 font-mono text-[11px]">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          {new Date(r.fechaRegistro).toLocaleString('es-MX')}
                        </span>
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                          r.tipoEntidad === 'EMPRESA'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : r.tipoEntidad === 'OFERTA'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-sky-50 text-sky-800 border-sky-200'
                        }`}>
                          {r.tipoEntidad}
                        </span>
                      </td>
                      <td className="p-3 font-mono font-bold text-slate-700">#{r.entidadId}</td>
                      <td className="p-3 font-semibold text-slate-800 max-w-[220px] truncate" title={r.tipoEntidad === 'EMPRESA' ? r.nombreEntidad : r.empresaNombre}>
                        {r.tipoEntidad === 'EMPRESA' ? r.nombreEntidad : (r.empresaNombre || '—')}
                      </td>
                      <td className="p-3 text-slate-700 max-w-[240px] truncate" title={r.tipoEntidad === 'EMPRESA' ? '' : r.nombreEntidad}>
                        {r.tipoEntidad === 'EMPRESA' ? (
                          <span className="text-slate-400 italic">—</span>
                        ) : (
                          <span className="font-semibold">{r.nombreEntidad}</span>
                        )}
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${formatCertBadge(r.certificacion)}`}>
                          {formatCertLabel(r.certificacion)}
                        </span>
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${formatAccionBadge(r.accion)}`}>
                          {r.accion}
                        </span>
                      </td>
                      <td className="p-3 font-bold text-[#235b4e] whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <UserCheck className="w-3.5 h-3.5 text-[#bc955c]" />
                          {r.usuarioValidador}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </InstitutionalModal>
  );
};
