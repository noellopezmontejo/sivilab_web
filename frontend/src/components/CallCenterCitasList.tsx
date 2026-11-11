import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Calendar, User, Search, RefreshCw, FileText, Printer, XCircle, Trash2 } from 'lucide-react';
import Swal from 'sweetalert2';
import { FormatoAtencionModal, type FormatoAtencionData } from './FormatoAtencionModal';

export default function CallCenterCitasList() {
  const [citas, setCitas] = useState<any[]>([]);
  const [consejeros, setConsejeros] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFormatoModal, setShowFormatoModal] = useState(false);
  const [formatoModalData, setFormatoModalData] = useState<FormatoAtencionData | null>(null);
  
  // Filters
  const [capturaId, setCapturaId] = useState<number>(0);
  const [canalizadoId, setCanalizadoId] = useState<number>(0);
  const [fechaInicio, setFechaInicio] = useState<string>(new Date().toISOString().split('T')[0]);
  const [fechaFin, setFechaFin] = useState<string>(new Date().toISOString().split('T')[0]);

  const fetchConsejeros = async () => {
    try {
      const token = localStorage.getItem('sivilab_token') || '';
      const data = await api.getConsejerosEmpleo(token);
      setConsejeros(data || []);
    } catch (err) {
      console.error('Error fetching consejeros', err);
    }
  };

  const fetchCitas = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('sivilab_token') || '';
      const data = await api.getCallCenterCitasList(
        token, 
        capturaId > 0 ? capturaId : undefined, 
        canalizadoId > 0 ? canalizadoId : undefined,
        fechaInicio || undefined,
        fechaFin || undefined
      );
      setCitas(data || []);
    } catch (err) {
      console.error('Error fetching call center citas', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelarCita = async (citaId: number) => {
    const { value: motivo, isConfirmed } = await Swal.fire({
      title: '¿Cancelar Cita?',
      text: 'Indique el motivo de la cancelación (opcional):',
      input: 'textarea',
      inputPlaceholder: 'Escriba aquí el motivo...',
      showCancelButton: true,
      confirmButtonText: 'Sí, Cancelar Cita',
      cancelButtonText: 'Regresar',
      confirmButtonColor: '#e11d48',
      cancelButtonColor: '#64748b'
    });

    if (isConfirmed) {
      try {
        const token = localStorage.getItem('sivilab_token') || '';
        await api.cancelarCita(token, citaId, motivo || 'Cancelada desde Call Center');
        await Swal.fire({
          icon: 'success',
          title: 'Cita Cancelada',
          text: 'La cita ha sido marcada como cancelada.',
          confirmButtonColor: '#235b4e'
        });
        fetchCitas();
      } catch (err: any) {
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: err.message || 'No se pudo cancelar la cita',
          confirmButtonColor: '#235b4e'
        });
      }
    }
  };

  const handleEliminarCita = async (citaId: number) => {
    const { isConfirmed } = await Swal.fire({
      title: '¿Eliminar Cita?',
      text: 'Esta acción dará de baja la cita permanentemente. ¿Desea continuar?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, Eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#64748b'
    });

    if (isConfirmed) {
      try {
        const token = localStorage.getItem('sivilab_token') || '';
        await api.eliminarCita(token, citaId, 'Eliminada desde Call Center');
        await Swal.fire({
          icon: 'success',
          title: 'Cita Eliminada',
          text: 'La cita ha sido eliminada exitosamente.',
          confirmButtonColor: '#235b4e'
        });
        fetchCitas();
      } catch (err: any) {
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: err.message || 'No se pudo eliminar la cita',
          confirmButtonColor: '#235b4e'
        });
      }
    }
  };

  useEffect(() => {
    fetchConsejeros();
  }, []);

  useEffect(() => {
    fetchCitas();
  }, [capturaId, canalizadoId, fechaInicio, fechaFin]);

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-MX', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="bg-[#f5f5f7] p-6 rounded border border-gob-border space-y-4">
      <div className="border-b border-gob-border pb-2 flex justify-between items-center flex-wrap gap-2">
        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#235b4e]" />
          Citas de Call Center
        </h3>
        <button
          onClick={fetchCitas}
          className="text-xs font-bold text-[#235b4e] hover:text-[#4a0f19] flex items-center gap-1 bg-white px-3 py-1.5 rounded border border-slate-200 shadow-sm"
        >
          <RefreshCw className="w-3 h-3" />
          Actualizar
        </button>
      </div>

      {/* FILTROS */}
      <div className="bg-white p-4 rounded border border-gob-border flex flex-wrap gap-4 items-end text-xs text-slate-800">
        <div className="flex flex-col gap-1.5 min-w-[140px] flex-1">
          <label className="font-bold text-slate-700 uppercase tracking-wider text-[10px] flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            Desde
          </label>
          <input
            type="date"
            value={fechaInicio}
            onChange={(e) => setFechaInicio(e.target.value)}
            className="bg-[#f5f5f7] border border-gob-border rounded px-3 py-2 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-[#235b4e] focus:border-[#235b4e] text-slate-800"
          />
        </div>

        <div className="flex flex-col gap-1.5 min-w-[140px] flex-1">
          <label className="font-bold text-slate-700 uppercase tracking-wider text-[10px] flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            Hasta
          </label>
          <input
            type="date"
            value={fechaFin}
            onChange={(e) => setFechaFin(e.target.value)}
            className="bg-[#f5f5f7] border border-gob-border rounded px-3 py-2 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-[#235b4e] focus:border-[#235b4e] text-slate-800"
          />
        </div>

        <div className="flex flex-col gap-1.5 min-w-[200px] flex-1">
          <label className="font-bold text-slate-700 uppercase tracking-wider text-[10px] flex items-center gap-1">
            <User className="w-3 h-3" />
            Consejero que Capturó
          </label>
          <select
            value={capturaId}
            onChange={(e) => setCapturaId(Number(e.target.value))}
            className="bg-[#f5f5f7] border border-gob-border rounded px-3 py-2 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-[#235b4e] focus:border-[#235b4e] text-slate-800"
          >
            <option value={0}>-- Todos --</option>
            {consejeros.map((c) => (
              <option key={`cap-${c.id}`} value={c.id}>
                {c.nombre || c.username}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5 min-w-[200px] flex-1">
          <label className="font-bold text-slate-700 uppercase tracking-wider text-[10px] flex items-center gap-1">
            <User className="w-3 h-3" />
            Canalizado a (Consejero)
          </label>
          <select
            value={canalizadoId}
            onChange={(e) => setCanalizadoId(Number(e.target.value))}
            className="bg-[#f5f5f7] border border-gob-border rounded px-3 py-2 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-[#235b4e] focus:border-[#235b4e] text-slate-800"
          >
            <option value={0}>-- Todos --</option>
            {consejeros.map((c) => (
              <option key={`can-${c.id}`} value={c.id}>
                {c.nombre || c.username}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={() => {
            setCapturaId(0);
            setCanalizadoId(0);
            setFechaInicio('');
            setFechaFin('');
          }}
          className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-4 py-2 rounded transition-all cursor-pointer text-xs"
        >
          Limpiar
        </button>
      </div>

      {/* TABLA DE RESULTADOS -> CAMBIADA A VISTA DE TARJETAS (CARDS) */}
      <div className="space-y-4 mt-6">
        {loading ? (
          <div className="bg-white p-8 rounded-lg shadow-sm border border-gob-border text-center text-slate-400 flex flex-col items-center gap-3">
            <div className="w-6 h-6 border-2 border-[#235b4e] border-t-transparent rounded-full animate-spin"></div>
            <span className="font-bold uppercase tracking-wider text-xs">Cargando citas...</span>
          </div>
        ) : citas.length === 0 ? (
          <div className="bg-white p-8 rounded-lg shadow-sm border border-gob-border text-center text-slate-400">
            <p className="font-medium text-sm">No se encontraron citas de Call Center con estos filtros.</p>
          </div>
        ) : (
          citas.map((cita, index) => (
            <div key={cita.citaId || cita.CitaId || index} className="bg-white rounded-lg border border-gob-border hover:border-[#4a90e2] hover:shadow-md transition-all duration-300 flex flex-col overflow-hidden">
              
              {/* Header: Name and Status */}
              <div className="p-4 pb-0 flex justify-between items-start gap-4">
                <div>
                  <h4 className="font-bold text-slate-800 font-sans text-sm sm:text-base flex items-center gap-1.5 uppercase">
                    <User size={16} className="text-[#bc955c]" />
                    {cita.solicitanteNombre || cita.SolicitanteNombre || ''}
                  </h4>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    <span className="text-xs text-slate-500 font-mono bg-slate-50 px-2 py-0.5 rounded border border-slate-200">CURP: {cita.curp || 'N/A'}</span>
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-[#e8f4fc] text-[#006bbd] border border-[#b8e1fc] shadow-xs">
                      CITA CALL CENTER
                    </span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  {/* Status Badge */}
                  {cita.estatus === 1 ? (
                    <span className="px-3 py-1 text-[10px] sm:text-xs font-bold bg-green-50 text-green-700 rounded-full border border-green-200 uppercase tracking-wider shadow-sm flex items-center gap-1">
                      <Calendar size={12} /> {cita.estatusNombre || 'Registrada'}
                    </span>
                  ) : cita.estatus === 2 ? (
                    <span className="px-3 py-1 text-[10px] sm:text-xs font-bold bg-amber-50 text-amber-700 rounded-full border border-amber-200 uppercase tracking-wider shadow-sm flex items-center gap-1">
                      <User size={12} /> {cita.estatusNombre || 'Atendida'}
                    </span>
                  ) : cita.estatus === 3 ? (
                    <span className="px-3 py-1 text-[10px] sm:text-xs font-bold bg-rose-50 text-rose-700 rounded-full border border-rose-200 uppercase tracking-wider shadow-sm flex items-center gap-1">
                      <XCircle size={12} /> {cita.estatusNombre || 'Cancelada'}
                    </span>
                  ) : cita.estatus === 7 ? (
                    <span className="px-3 py-1 text-[10px] sm:text-xs font-bold bg-slate-100 text-slate-700 rounded-full border border-slate-300 uppercase tracking-wider shadow-sm flex items-center gap-1">
                      <Trash2 size={12} /> {cita.estatusNombre || 'Eliminada'}
                    </span>
                  ) : (
                    <span className="px-3 py-1 text-[10px] sm:text-xs font-bold bg-slate-100 text-slate-700 rounded-full border border-slate-300 uppercase tracking-wider shadow-sm flex items-center gap-1">
                      {cita.estatusNombre}
                    </span>
                  )}
                  <span className="text-[10px] font-bold text-[#9f2241] font-mono flex items-center gap-1 mt-0.5">
                    <Calendar size={10} /> {cita.horario || 'Sin horario'}
                  </span>
                </div>
              </div>

              {/* Content Body */}
              <div className="p-4 pt-3 flex-1 flex flex-col gap-3">
                <div className="flex flex-wrap gap-4 text-[11px]">
                  <div className="flex flex-col">
                    <span className="text-slate-400 uppercase font-bold text-[9px]">Capturado por</span>
                    <span className="text-slate-700 font-medium bg-blue-50/50 px-2 py-0.5 rounded border border-blue-100">
                      {cita.consejeroCapturaNombre || 'Desconocido'}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-slate-400 uppercase font-bold text-[9px]">Canalizado a</span>
                    <span className="text-slate-700 font-medium bg-purple-50/50 px-2 py-0.5 rounded border border-purple-100">
                      {cita.consejeroCanalizadoNombre || 'Sin Asignar'}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-slate-400 uppercase font-bold text-[9px]">Fecha programada</span>
                    <span className="text-slate-700 font-medium flex items-center gap-1">
                      <Calendar size={12} className="text-slate-400" /> {formatDate(cita.fechaCita)}
                    </span>
                  </div>
                </div>

                {cita.observaciones && cita.observaciones.trim() !== '' && (
                  <div className="bg-amber-50/50 border border-amber-200/60 p-3 rounded-md text-[11px] text-slate-700 italic font-sans shadow-xs mt-1">
                    <span className="text-amber-800 font-bold not-italic mb-1 flex items-center gap-1.5 text-[10px] uppercase tracking-wider">
                      <FileText size={12} /> Observaciones
                    </span>
                    {cita.observaciones}
                  </div>
                )}
              </div>

              {/* Footer Action Bar */}
              <div className="bg-slate-50/80 px-4 py-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setFormatoModalData({
                      cveAtencion: cita.citaId || cita.CitaId || 'CC-001',
                      fecha: cita.fechaCita,
                      hora: cita.horario,
                      observacion: cita.observaciones || 'Atención y orientación ocupacional registrada por Call Center para seguimiento y vinculación laboral.',
                      consejero: cita.consejeroCanalizadoNombre || cita.consejeroCapturaNombre || 'Consejería SNE Call Center',
                      consejeroCargo: 'Consejería y Vinculación Laboral',
                      buscadorNombre: cita.solicitanteNombre || cita.SolicitanteNombre || 'Persona Buscadora de Empleo',
                      curp: cita.curp,
                      folio: `CITA-${cita.citaId || cita.CitaId || '001'}`,
                      tipoCita: 'Cita Call Center / Orientación Telefónica',
                      unidadOperativa: 'Servicio Nacional de Empleo Chiapas'
                    });
                    setShowFormatoModal(true);
                  }}
                  className="bg-white text-[#235b4e] hover:bg-[#235b4e] hover:text-white border border-[#235b4e]/50 hover:border-[#235b4e] transition-all px-3 py-1.5 rounded-md flex items-center gap-1.5 shadow-xs cursor-pointer"
                  title="Ver Formato Oficial de Atención"
                >
                  <Printer size={14} />
                  <span className="text-[10px] uppercase font-bold tracking-wider">Formato Atención</span>
                </button>

                {cita.estatus !== 3 && cita.estatus !== 7 && (
                  <button
                    type="button"
                    onClick={() => handleCancelarCita(cita.citaId || cita.CitaId)}
                    className="bg-white border border-rose-300 text-rose-600 hover:bg-rose-50 font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-md transition-all flex items-center gap-1 shadow-xs cursor-pointer"
                    title="Cancelar Cita"
                  >
                    <XCircle size={14} />
                    <span>Cancelar</span>
                  </button>
                )}

                {cita.estatus !== 7 && (
                  <button
                    type="button"
                    onClick={() => handleEliminarCita(cita.citaId || cita.CitaId)}
                    className="bg-white border border-slate-300 text-slate-600 hover:bg-slate-100 font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-md transition-all flex items-center gap-1 shadow-xs cursor-pointer"
                    title="Eliminar Cita"
                  >
                    <Trash2 size={14} />
                    <span>Eliminar</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {showFormatoModal && (
        <FormatoAtencionModal
          token={localStorage.getItem('sivilab_token') || ''}
          isOpen={showFormatoModal}
          onClose={() => setShowFormatoModal(false)}
          data={formatoModalData}
        />
      )}
    </div>
  );
}
