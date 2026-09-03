import React, { useState, useEffect } from 'react';
import { X, Search, Briefcase } from 'lucide-react';
import { api } from '../services/api';
import Swal from 'sweetalert2';

interface OfertasModalProps {
  token: string;
  evento: any;
  onClose: () => void;
  onSuccess: () => void;
}

export function OfertasModal({ token, evento, onClose, onSuccess }: OfertasModalProps) {
  const [ofertas, setOfertas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchOfertas();
  }, []);

  const fetchOfertas = async () => {
    try {
      const data = await api.getOfertasDisponibles(token, evento.cveEvento);
      setOfertas(data);
    } catch (error) {
      console.error('Error fetching ofertas:', error);
      Swal.fire('Error', 'No se pudieron cargar las ofertas disponibles', 'error');
    } finally {
      setLoading(false);
    }
  };

  const filteredOfertas = ofertas.filter(o => 
    o.puestoOfrecido?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    o.empresaNombre?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleSelection = (id: number) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    if (selectedIds.length === 0) {
      Swal.fire('Atención', 'Selecciona al menos una oferta', 'warning');
      return;
    }

    setSaving(true);
    try {
      await api.inscribirOfertasEvento(token, evento.cveEvento, selectedIds);
      onSuccess();
    } catch (error) {
      console.error('Error inscribiendo ofertas:', error);
      Swal.fire('Error', 'No se pudieron inscribir las ofertas', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#fdf8f2] text-[#a6824e] rounded-lg">
              <Briefcase size={24} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">Agregar Ofertas (Vacantes)</h2>
              <p className="text-sm text-slate-500">Evento: {evento.descripcion}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden flex flex-col p-6">
          <div className="mb-4 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text"
              placeholder="Buscar por puesto o empresa..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-[#bc955c] focus:border-[#bc955c]"
            />
          </div>

          <div className="flex-1 overflow-y-auto border border-slate-200 rounded-xl">
            {loading ? (
              <div className="flex justify-center items-center h-40">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#bc955c]"></div>
              </div>
            ) : filteredOfertas.length === 0 ? (
              <div className="p-8 text-center text-slate-500">
                <Briefcase size={40} className="mx-auto text-slate-300 mb-3" />
                <p>No hay ofertas disponibles que coincidan con la búsqueda.</p>
                <p className="text-sm text-slate-400 mt-1">Solo se muestran ofertas vigentes que no están ya en este evento.</p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 sticky top-0 z-10">
                  <tr>
                    <th className="px-4 py-3 border-b border-slate-200 w-12 text-center">
                      <input 
                        type="checkbox"
                        checked={selectedIds.length === filteredOfertas.length && filteredOfertas.length > 0}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedIds(filteredOfertas.map(o => o.cveVacante));
                          } else {
                            setSelectedIds([]);
                          }
                        }}
                        className="rounded text-[#bc955c] focus:ring-[#bc955c]"
                      />
                    </th>
                    <th className="px-4 py-3 border-b border-slate-200 font-semibold text-slate-600">Puesto</th>
                    <th className="px-4 py-3 border-b border-slate-200 font-semibold text-slate-600">Empresa</th>
                    <th className="px-4 py-3 border-b border-slate-200 font-semibold text-slate-600">Plazas</th>
                    <th className="px-4 py-3 border-b border-slate-200 font-semibold text-slate-600">Vigencia</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredOfertas.map(oferta => (
                    <tr key={oferta.cveVacante} className="hover:bg-slate-50 cursor-pointer" onClick={() => toggleSelection(oferta.cveVacante)}>
                      <td className="px-4 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                        <input 
                          type="checkbox"
                          checked={selectedIds.includes(oferta.cveVacante)}
                          onChange={() => toggleSelection(oferta.cveVacante)}
                          className="rounded text-[#bc955c] focus:ring-[#bc955c]"
                        />
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800">{oferta.puestoOfrecido}</td>
                      <td className="px-4 py-3 text-slate-600">{oferta.empresaNombre}</td>
                      <td className="px-4 py-3 text-slate-600 text-center">{oferta.noPlazas}</td>
                      <td className="px-4 py-3 text-slate-600 text-sm">
                        {oferta.vigencia ? new Date(oferta.vigencia).toLocaleDateString() : 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          
          <div className="mt-2 text-sm text-slate-500 text-right">
            {selectedIds.length} oferta(s) seleccionada(s)
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
          <button 
            onClick={onClose}
            className="px-4 py-2 text-slate-600 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg font-medium transition-colors"
          >
            Cancelar
          </button>
          <button 
            onClick={handleSave}
            disabled={saving || selectedIds.length === 0}
            className="px-4 py-2 bg-[#611232] hover:bg-[#4a0d25] text-white rounded-lg font-medium transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {saving ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Guardando...
              </>
            ) : (
              'Guardar Ofertas'
            )}
          </button>
        </div>

      </div>
    </div>
  );
}
