import React, { useState, useEffect } from 'react';
import { X, Calendar } from 'lucide-react';
import { api } from '../services/api';
import Swal from 'sweetalert2';

interface InscribirEventoModalProps {
  token: string;
  buscadorId: number;
  hasActiveSession: boolean;
  onClose: () => void;
}

export default function InscribirEventoModal({ token, buscadorId, hasActiveSession, onClose }: InscribirEventoModalProps) {
  const [eventos, setEventos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEventos = async () => {
      try {
        const data = await api.getEventos(token, true); // true = soloVigentes
        setEventos(data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchEventos();
  }, [token]);

  const handleInscribir = async (evento: any) => {
    try {
      await api.inscribirBuscadorEvento(token, evento.cveEvento, buscadorId);
      Swal.fire({
        title: '¡Inscripción Exitosa!',
        text: `El candidato ha sido inscrito a ${evento.descripcion}.`,
        icon: 'success',
        confirmButtonColor: '#10b981'
      });
      onClose();
    } catch (err: any) {
      Swal.fire('Atención', err.message || 'Error al inscribir al candidato.', 'warning');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50">
          <div>
            <h2 className="text-xl font-bold text-[#611232]">Inscribir a Evento</h2>
            <p className="text-slate-500 text-sm mt-1">Selecciona el evento para inscribir al candidato.</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-full hover:bg-slate-200">
            <X size={24} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 bg-slate-50">
          {!hasActiveSession && (
            <div className="mb-6 p-4 bg-amber-50 text-amber-800 rounded-lg text-sm border border-amber-200 font-semibold flex items-start gap-2 shadow-sm">
              <span className="text-xl">⚠️</span> 
              <span>El candidato no cuenta con una sesión de atención activa (cita). Si la inscripción falla, asegúrate de registrar su cita primero.</span>
            </div>
          )}

          {loading ? (
            <div className="flex justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#bc955c]"></div>
            </div>
          ) : eventos.length > 0 ? (
            <div className="grid grid-cols-1 gap-4">
              {eventos.map(evento => (
                <div key={evento.cveEvento} className="bg-white border border-slate-200 rounded-lg p-4 flex items-center justify-between hover:border-[#bc955c] transition-colors shadow-sm">
                  <div className="flex items-center gap-4">
                    <div className="bg-[#fdf8f2] text-[#bc955c] p-3 rounded-lg">
                      <Calendar size={24} />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-700">{evento.descripcion}</h3>
                      <p className="text-xs text-slate-500 mt-1">
                        Fecha: {new Date(evento.fechaEvento).toLocaleDateString('es-MX')}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleInscribir(evento)}
                    className="px-4 py-2 bg-[#bc955c] hover:bg-[#a6824e] text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Inscribir
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-slate-500 py-8">No hay eventos activos en este momento.</p>
          )}
        </div>
      </div>
    </div>
  );
}
