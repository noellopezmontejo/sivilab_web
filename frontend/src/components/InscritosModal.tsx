import React, { useState, useEffect } from 'react';
import { X, Trash2, Users, Briefcase } from 'lucide-react';
import { api } from '../services/api';
import Swal from 'sweetalert2';

interface InscritosModalProps {
  token: string;
  evento: any;
  onClose: () => void;
}

export default function InscritosModal({ token, evento, onClose }: InscritosModalProps) {
  const [activeTab, setActiveTab] = useState<'buscadores' | 'ofertas'>('buscadores');
  const [buscadores, setBuscadores] = useState<any[]>([]);
  const [ofertas, setOfertas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'buscadores') {
        const data = await api.getInscritosBuscadores(token, evento.cveEvento);
        setBuscadores(data || []);
      } else {
        const data = await api.getInscritosOfertas(token, evento.cveEvento);
        setOfertas(data || []);
      }
    } catch (err) {
      console.error('Error fetching inscritos:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const handleDeleteBuscador = async (cveSolicitante: number) => {
    try {
      const result = await Swal.fire({
        title: '¿Dar de baja?',
        text: 'Esta acción eliminará la inscripción del buscador.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
      });

      if (result.isConfirmed) {
        await api.eliminarInscripcionBuscador(token, evento.cveEvento, cveSolicitante);
        Swal.fire('¡Eliminado!', 'Inscripción eliminada.', 'success');
        fetchData();
      }
    } catch (err) {
      console.error(err);
      Swal.fire('Error', 'No se pudo eliminar la inscripción.', 'error');
    }
  };

  const handleDeleteOferta = async (cveVacante: number) => {
    try {
      const result = await Swal.fire({
        title: '¿Dar de baja?',
        text: 'Esta acción eliminará la inscripción de la oferta.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
      });

      if (result.isConfirmed) {
        await api.eliminarInscripcionOferta(token, evento.cveEvento, cveVacante);
        Swal.fire('¡Eliminado!', 'Inscripción eliminada.', 'success');
        fetchData();
      }
    } catch (err) {
      console.error(err);
      Swal.fire('Error', 'No se pudo eliminar la inscripción.', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50">
          <div>
            <h2 className="text-xl font-bold text-[#611232]">Inscritos al Evento</h2>
            <p className="text-slate-500 text-sm mt-1">{evento.descripcion}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-full hover:bg-slate-200">
            <X size={24} />
          </button>
        </div>

        <div className="flex border-b border-slate-200">
          <button
            onClick={() => setActiveTab('buscadores')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 font-semibold text-sm transition-colors ${
              activeTab === 'buscadores' ? 'border-b-2 border-[#bc955c] text-[#bc955c]' : 'text-slate-500 hover:bg-slate-50'
            }`}
          >
            <Users size={18} /> Buscadores de Empleo
          </button>
          <button
            onClick={() => setActiveTab('ofertas')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 font-semibold text-sm transition-colors ${
              activeTab === 'ofertas' ? 'border-b-2 border-[#bc955c] text-[#bc955c]' : 'text-slate-500 hover:bg-slate-50'
            }`}
          >
            <Briefcase size={18} /> Ofertas (Vacantes)
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 bg-slate-50">
          {loading ? (
            <div className="flex justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#bc955c]"></div>
            </div>
          ) : activeTab === 'buscadores' ? (
            buscadores.length > 0 ? (
              <div className="overflow-x-auto bg-white rounded-lg border border-slate-200">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">Nombre</th>
                      <th className="px-4 py-3">CURP</th>
                      <th className="px-4 py-3">Fecha Inscripción</th>
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {buscadores.map(b => (
                      <tr key={b.cveEventoDetalleSolicitante} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium text-slate-700">{b.nombre} {b.paterno} {b.materno}</td>
                        <td className="px-4 py-3">{b.curp}</td>
                        <td className="px-4 py-3">{new Date(b.fecha).toLocaleDateString()} {b.hora}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => handleDeleteBuscador(b.cveSolicitante)}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                            title="Dar de baja"
                          >
                            <Trash2 size={18} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-center text-slate-500 py-8">No hay buscadores inscritos en este evento.</p>
            )
          ) : (
            ofertas.length > 0 ? (
              <div className="overflow-x-auto bg-white rounded-lg border border-slate-200">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">ID Vacante</th>
                      <th className="px-4 py-3">Título</th>
                      <th className="px-4 py-3">Empresa</th>
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ofertas.map(o => (
                      <tr key={o.detalleEventoOferta} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="px-4 py-3">{o.cveVacante}</td>
                        <td className="px-4 py-3 font-medium text-slate-700">{o.titulo}</td>
                        <td className="px-4 py-3">{o.empresaNombre}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => handleDeleteOferta(o.cveVacante)}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                            title="Dar de baja"
                          >
                            <Trash2 size={18} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-center text-slate-500 py-8">No hay ofertas inscritas en este evento.</p>
            )
          )}
        </div>
      </div>
    </div>
  );
}
