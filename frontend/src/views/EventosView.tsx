import React, { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { api } from '../services/api';
import Swal from 'sweetalert2';
import { PlusCircle, Calendar, MapPin, Edit3, Users, Briefcase, Trash2 } from 'lucide-react';
import EventoFormModal from '../components/EventoFormModal';
import InscritosModal from '../components/InscritosModal';
import { OfertasModal } from '../components/OfertasModal';

export default function EventosView() {
  const { token, userInfo, activeRole } = useAppContext();
  const [eventos, setEventos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [inscritosModalOpen, setInscritosModalOpen] = useState(false);
  const [ofertasModalOpen, setOfertasModalOpen] = useState(false);
  const [editingEvento, setEditingEvento] = useState<any>(null);
  const [selectedEvento, setSelectedEvento] = useState<any>(null);

  const [filterVigencia, setFilterVigencia] = useState<'vigentes' | 'pasados' | 'todos'>('todos');
  const [filterDesde, setFilterDesde] = useState('');
  const [filterHasta, setFilterHasta] = useState('');

  const canManageEventos = userInfo?.idRol === 1 || activeRole === 'ADMIN';
  const canInscribe = canManageEventos || activeRole === 'CONSEJERO';

  const fetchEventos = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await api.getEventos(token);
      setEventos(data);
    } catch (err: any) {
      console.error('Error fetching eventos:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEventos();
  }, [token]);

  const handleOpenModal = (evento: any = null) => {
    setEditingEvento(evento);
    setModalOpen(true);
  };

  const handleVerInscritos = (evento: any) => {
    setSelectedEvento(evento);
    setInscritosModalOpen(true);
  };

  const handleInscribirOfertas = (evento: any) => {
    setSelectedEvento(evento);
    setOfertasModalOpen(true);
  };

  const handleDescargarReporteGlobal = async () => {
    try {
      const blob = await api.descargarReporteGlobal(token!, filterDesde, filterHasta);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Reporte_Eventos_Global_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (error) {
      console.error(error);
      Swal.fire('Error', 'No se pudo descargar el reporte global', 'error');
    }
  };

  const handleDescargarReporteEvento = async (eventoId: number) => {
    try {
      const blob = await api.descargarReporteEvento(token!, eventoId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Reporte_Evento_${eventoId}_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (error) {
      console.error(error);
      Swal.fire('Error', 'No se pudo descargar el reporte del evento', 'error');
    }
  };

  const filteredEventos = eventos.filter((e) => {
    let include = true;
    const evtDate = e.fechaEvento ? new Date(e.fechaEvento) : new Date();
    evtDate.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (filterVigencia === 'vigentes' && evtDate < today) include = false;
    if (filterVigencia === 'pasados' && evtDate >= today) include = false;

    if (filterDesde) {
      const desde = new Date(filterDesde + 'T00:00:00');
      if (evtDate < desde) include = false;
    }
    if (filterHasta) {
      const hasta = new Date(filterHasta + 'T00:00:00');
      if (evtDate > hasta) include = false;
    }

    return include;
  });

  const getEventoImgUrl = (url?: string) => {
    if (!url) return '';
    if (url.startsWith('blob:')) return url;
    if (url.includes('localhost:5128')) {
      return url.replace('http://localhost:5128', api.assetsUrl);
    }
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    const cleanPath = url.startsWith('/') ? url : `/${url}`;
    return `${api.assetsUrl}${cleanPath}`;
  };

  return (
    <div className="p-4 sm:p-8 h-full bg-slate-50 flex flex-col overflow-y-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#545454]">Ferias y Días por el Empleo</h2>
          <p className="text-slate-500 mt-1">Explora e inscríbete a los próximos eventos de vinculación laboral.</p>
        </div>
        <div className="flex gap-2">
          {canManageEventos && (
            <button
              onClick={handleDescargarReporteGlobal}
              className="flex items-center gap-2 px-4 py-2.5 bg-[#d3c2b4]/30 hover:bg-[#d3c2b4]/50 text-[#545454] rounded-lg font-semibold shadow-sm transition-all"
            >
              <span>Reporte Excel</span>
            </button>
          )}
          {canManageEventos && (
            <button
              onClick={() => handleOpenModal()}
              className="flex items-center gap-2 px-6 py-2.5 bg-[#009887] hover:bg-[#007063] text-white rounded-lg font-semibold shadow-md hover:shadow-lg transition-all"
            >
              <PlusCircle size={20} />
              <span>Crear Evento</span>
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-6 flex flex-col sm:flex-row gap-4 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Estado del Evento</label>
          <select
            value={filterVigencia}
            onChange={(e) => setFilterVigencia(e.target.value as any)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-[#009887] focus:border-[#009887] text-sm"
          >
            <option value="vigentes">Vigentes (Próximos o Hoy)</option>
            <option value="pasados">Pasados (Vencidos)</option>
            <option value="todos">Todos los Eventos</option>
          </select>
        </div>
        <div className="flex-1 min-w-[150px]">
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Fecha Desde</label>
          <input
            type="date"
            value={filterDesde}
            onChange={(e) => setFilterDesde(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-[#009887] focus:border-[#009887] text-sm"
          />
        </div>
        <div className="flex-1 min-w-[150px]">
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Fecha Hasta</label>
          <input
            type="date"
            value={filterHasta}
            onChange={(e) => setFilterHasta(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-[#009887] focus:border-[#009887] text-sm"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex-1 flex justify-center items-center text-slate-400">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#009887]"></div>
        </div>
      ) : eventos.length === 0 ? (
        <div className="flex-1 bg-white rounded-xl shadow-sm border border-slate-200 p-8 flex flex-col items-center justify-center text-slate-500">
          <Calendar size={48} className="text-slate-300 mb-4" />
          <p className="text-lg">No hay eventos disponibles en este momento.</p>
        </div>
      ) : filteredEventos.length === 0 ? (
        <div className="flex-1 bg-white rounded-xl shadow-sm border border-slate-200 p-8 flex flex-col items-center justify-center text-slate-500">
          <Calendar size={48} className="text-slate-300 mb-4" />
          <p className="text-lg">No se encontraron eventos con los filtros actuales.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEventos.map((evento) => (
            <div key={evento.cveEvento} className="bg-white rounded-xl shadow-md border border-slate-200 overflow-hidden hover:shadow-xl transition-all duration-300 group flex flex-col">
              <div className="relative h-48 overflow-hidden bg-slate-100 flex items-center justify-center">
                {evento.imagenUrl ? (
                  <img src={getEventoImgUrl(evento.imagenUrl)} alt={evento.descripcion} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                ) : (
                  <div className="text-slate-300 flex flex-col items-center">
                    <Calendar size={64} />
                    <span className="text-sm mt-2 font-medium">Sin Imagen</span>
                  </div>
                )}
                <div className="absolute top-4 right-4 bg-white/95 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-[#545454] border border-[#d3c2b4] shadow-sm">
                  {new Date(evento.fechaEvento).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })}
                </div>
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <h3 className="text-xl font-bold text-slate-800 mb-2 line-clamp-2">{evento.descripcion || 'Evento sin descripción'}</h3>
                
                <div className="space-y-2 mt-4 flex-1">
                  {evento.cveUnOperativa && (
                    <div className="flex items-center gap-2 text-slate-600 text-sm">
                      <MapPin size={16} className="text-[#009887]" />
                      <span>Unidad Operativa ID: {evento.cveUnOperativa}</span>
                    </div>
                  )}
                  {evento.observaciones && (
                    <p className="text-sm text-slate-500 line-clamp-2 mt-2">{evento.observaciones}</p>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex flex-col gap-2">
                  <div className="flex flex-wrap gap-2">
                    {canManageEventos && (
                      <button onClick={() => handleOpenModal(evento)} className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition-colors">
                        <Edit3 size={16} /> Editar
                      </button>
                    )}
                    {canInscribe && (
                      <button onClick={() => handleInscribirOfertas(evento)} className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-[#fdf8f2] hover:bg-[#faeedd] text-[#a6824e] rounded-lg text-sm font-medium transition-colors">
                        <Briefcase size={16} /> + Ofertas
                      </button>
                    )}
                  </div>
                  {canInscribe && (
                    <div className="flex flex-wrap gap-2">
                      <button onClick={() => handleVerInscritos(evento)} className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-[#f4f6fb] hover:bg-[#e2e8f4] text-slate-600 rounded-lg text-sm font-medium transition-colors">
                        <Users size={16} /> Ver Inscritos
                      </button>
                      <button onClick={() => handleDescargarReporteEvento(evento.cveEvento)} className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-green-50 hover:bg-green-100 text-green-700 rounded-lg text-sm font-medium transition-colors">
                        Reporte
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <EventoFormModal
          token={token || ''}
          evento={editingEvento}
          onClose={() => setModalOpen(false)}
          onSuccess={() => {
            setModalOpen(false);
            fetchEventos();
            Swal.fire({
              title: '¡Éxito!',
              text: `El evento se ha ${editingEvento ? 'actualizado' : 'creado'} correctamente.`,
              icon: 'success',
              confirmButtonColor: '#10b981'
            });
          }}
        />
      )}

      {inscritosModalOpen && selectedEvento && (
        <InscritosModal
          token={token || ''}
          evento={selectedEvento}
          onClose={() => setInscritosModalOpen(false)}
        />
      )}

      {ofertasModalOpen && selectedEvento && (
        <OfertasModal
          token={token || ''}
          evento={selectedEvento}
          onClose={() => setOfertasModalOpen(false)}
          onSuccess={() => {
            setOfertasModalOpen(false);
            Swal.fire({
              title: '¡Éxito!',
              text: 'Las ofertas han sido vinculadas al evento.',
              icon: 'success',
              confirmButtonColor: '#10b981'
            });
          }}
        />
      )}
    </div>
  );
}
