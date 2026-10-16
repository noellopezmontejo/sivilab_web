import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

interface EscuelasCarrerasAdminProps {
  token: string;
  onClose: () => void;
}

export const EscuelasCarrerasAdmin: React.FC<EscuelasCarrerasAdminProps> = ({ token, onClose }) => {
  const [activeTab, setActiveTab] = useState<'ESCUELAS' | 'CARRERAS'>('ESCUELAS');

  // List states
  const [escuelas, setEscuelas] = useState<any[]>([]);
  const [carreras, setCarreras] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Search filters
  const [searchEscuela, setSearchEscuela] = useState('');
  const [searchCarrera, setSearchCarrera] = useState('');

  // Modals for Escuelas
  const [showEscuelaModal, setShowEscuelaModal] = useState(false);
  const [editingEscuelaId, setEditingEscuelaId] = useState<number | null>(null);
  const [escuelaForm, setEscuelaForm] = useState({ descripcion: '', abreviatura: '' });

  // Modals for Carreras
  const [showCarreraModal, setShowCarreraModal] = useState(false);
  const [editingCarreraId, setEditingCarreraId] = useState<number | null>(null);
  const [carreraForm, setCarreraForm] = useState({ descripcion: '' });

  // Linking Modal (Escuela -> Carreras)
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [selectedEscuelaForLink, setSelectedEscuelaForLink] = useState<any | null>(null);
  const [linkedCarreraIds, setLinkedCarreraIds] = useState<number[]>([]);
  const [linkSearchQuery, setLinkSearchQuery] = useState('');
  const [savingLink, setSavingLink] = useState(false);

  useEffect(() => {
    loadCatalogos();
  }, [token]);

  const loadCatalogos = async () => {
    setLoading(true);
    setError(null);
    try {
      const [escuelasData, carrerasData] = await Promise.all([
        api.getEscuelas(token),
        api.getCarreras(token)
      ]);
      setEscuelas(escuelasData || []);
      setCarreras(carrerasData || []);
    } catch (err: any) {
      setError(err.message || 'Error al cargar escuelas y carreras.');
    } finally {
      setLoading(false);
    }
  };

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  // --- ESCUELAS HANDLERS ---
  const handleOpenCreateEscuela = () => {
    setEditingEscuelaId(null);
    setEscuelaForm({ descripcion: '', abreviatura: '' });
    setShowEscuelaModal(true);
  };

  const handleOpenEditEscuela = (esc: any) => {
    setEditingEscuelaId(esc.id);
    setEscuelaForm({ descripcion: esc.nombre, abreviatura: esc.abreviatura || '' });
    setShowEscuelaModal(true);
  };

  const handleSaveEscuela = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!escuelaForm.descripcion.trim()) return;

    try {
      if (editingEscuelaId) {
        await api.updateEscuela(token, editingEscuelaId, escuelaForm);
        showSuccess('Escuela actualizada correctamente.');
      } else {
        await api.createEscuela(token, escuelaForm);
        showSuccess('Nueva escuela registrada exitosamente.');
      }
      setShowEscuelaModal(false);
      loadCatalogos();
    } catch (err: any) {
      alert(err.message || 'Error al guardar la escuela.');
    }
  };

  const handleDeleteEscuela = async (esc: any) => {
    if (!window.confirm(`¿Está seguro de eliminar la escuela "${esc.nombre}"?`)) return;
    try {
      await api.deleteEscuela(token, esc.id);
      showSuccess('Escuela eliminada correctamente.');
      loadCatalogos();
    } catch (err: any) {
      alert(err.message || 'Error al eliminar la escuela.');
    }
  };

  // --- CARRERAS HANDLERS ---
  const handleOpenCreateCarrera = () => {
    setEditingCarreraId(null);
    setCarreraForm({ descripcion: '' });
    setShowCarreraModal(true);
  };

  const handleOpenEditCarrera = (car: any) => {
    setEditingCarreraId(car.id);
    setCarreraForm({ descripcion: car.nombre });
    setShowCarreraModal(true);
  };

  const handleSaveCarrera = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!carreraForm.descripcion.trim()) return;

    try {
      if (editingCarreraId) {
        await api.updateCarrera(token, editingCarreraId, carreraForm);
        showSuccess('Carrera actualizada correctamente.');
      } else {
        await api.createCarrera(token, carreraForm);
        showSuccess('Nueva carrera registrada exitosamente.');
      }
      setShowCarreraModal(false);
      loadCatalogos();
    } catch (err: any) {
      alert(err.message || 'Error al guardar la carrera.');
    }
  };

  const handleDeleteCarrera = async (car: any) => {
    if (!window.confirm(`¿Está seguro de eliminar la carrera "${car.nombre}"?`)) return;
    try {
      await api.deleteCarrera(token, car.id);
      showSuccess('Carrera eliminada correctamente.');
      loadCatalogos();
    } catch (err: any) {
      alert(err.message || 'Error al eliminar la carrera.');
    }
  };

  // --- LINKING HANDLERS ---
  const handleOpenLinkModal = async (esc: any) => {
    setSelectedEscuelaForLink(esc);
    setLinkSearchQuery('');
    try {
      const currentIds = await api.getEscuelaCarreraIds(token, esc.id);
      setLinkedCarreraIds(currentIds || []);
      setShowLinkModal(true);
    } catch (err: any) {
      alert('Error al obtener carreras vinculadas: ' + err.message);
    }
  };

  const toggleCarreraLink = (carreraId: number) => {
    setLinkedCarreraIds(prev =>
      prev.includes(carreraId) ? prev.filter(id => id !== carreraId) : [...prev, carreraId]
    );
  };

  const handleSelectAllFiltered = (filteredIds: number[]) => {
    setLinkedCarreraIds(prev => Array.from(new Set([...prev, ...filteredIds])));
  };

  const handleDeselectAllFiltered = (filteredIds: number[]) => {
    setLinkedCarreraIds(prev => prev.filter(id => !filteredIds.includes(id)));
  };

  const handleSaveLinkage = async () => {
    if (!selectedEscuelaForLink) return;
    setSavingLink(true);
    try {
      await api.syncEscuelaCarreras(token, selectedEscuelaForLink.id, linkedCarreraIds);
      showSuccess(`Carreras vinculadas correctamente a ${selectedEscuelaForLink.nombre}.`);
      setShowLinkModal(false);
    } catch (err: any) {
      alert('Error al guardar vinculación: ' + err.message);
    } finally {
      setSavingLink(false);
    }
  };

  // Filtered Lists
  const filteredEscuelas = escuelas.filter(e =>
    e.nombre?.toLowerCase().includes(searchEscuela.toLowerCase()) ||
    e.abreviatura?.toLowerCase().includes(searchEscuela.toLowerCase())
  );

  const filteredCarreras = carreras.filter(c =>
    c.nombre?.toLowerCase().includes(searchCarrera.toLowerCase())
  );

  const filteredLinkCarreras = carreras.filter(c =>
    c.nombre?.toLowerCase().includes(linkSearchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden border border-gob-border animate-fade-in">
        
        {/* Header */}
        <div className="p-6 bg-[#235b4e] text-white flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold">Gestión Administrativa de Escuelas y Carreras</h2>
            <p className="text-xs text-white/80 mt-1">Configuración y vinculación del catálogo educativo oficial.</p>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white text-2xl font-bold px-3 py-1 rounded transition-all cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Success / Error Messages */}
        {successMsg && (
          <div className="bg-emerald-100 border-l-4 border-emerald-600 text-emerald-800 p-3 text-xs font-semibold px-6">
            ✓ {successMsg}
          </div>
        )}
        {error && (
          <div className="bg-red-100 border-l-4 border-red-600 text-red-800 p-3 text-xs font-semibold px-6">
            ⚠️ {error}
          </div>
        )}

        {/* Tabs Bar */}
        <div className="flex border-b border-gob-border bg-[#f8f9fa] px-6 pt-4 gap-4">
          <button
            onClick={() => setActiveTab('ESCUELAS')}
            className={`pb-3 px-4 font-bold text-xs uppercase tracking-wider transition-all border-b-2 cursor-pointer ${
              activeTab === 'ESCUELAS'
                ? 'border-[#235b4e] text-[#235b4e]'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            🏛️ Escuelas / Universidades ({escuelas.length})
          </button>
          <button
            onClick={() => setActiveTab('CARRERAS')}
            className={`pb-3 px-4 font-bold text-xs uppercase tracking-wider transition-all border-b-2 cursor-pointer ${
              activeTab === 'CARRERAS'
                ? 'border-[#235b4e] text-[#235b4e]'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            🎓 Catálogo Maestro de Carreras ({carreras.length})
          </button>
        </div>

        {/* Tab Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {loading ? (
            <div className="text-center py-12 text-slate-500 font-semibold text-xs animate-pulse">
              Cargando catálogos educativos...
            </div>
          ) : activeTab === 'ESCUELAS' ? (
            /* TAB ESCUELAS */
            <div className="space-y-4 text-left">
              <div className="flex flex-col sm:flex-row justify-between gap-4">
                <input
                  type="text"
                  placeholder="Buscar escuela o universidad..."
                  value={searchEscuela}
                  onChange={e => setSearchEscuela(e.target.value)}
                  className="p-2.5 border border-gob-border rounded text-xs font-semibold w-full sm:w-80 focus:outline-none focus:border-[#4a90e2]"
                />
                <button
                  onClick={handleOpenCreateEscuela}
                  className="bg-[#235b4e] hover:bg-[#4a0d26] text-white font-bold text-xs uppercase px-4 py-2.5 rounded transition-all cursor-pointer shadow-sm"
                >
                  + Nueva Escuela
                </button>
              </div>

              <div className="border border-gob-border rounded overflow-hidden shadow-sm">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="bg-[#f5f5f7] text-[#235b4e] uppercase font-bold border-b border-gob-border">
                    <tr>
                      <th className="p-3 w-16 text-center">ID</th>
                      <th className="p-3">Nombre de la Institución</th>
                      <th className="p-3 w-40">Abreviatura</th>
                      <th className="p-3 text-right w-64">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gob-border bg-white">
                    {filteredEscuelas.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="p-6 text-center text-slate-400 font-semibold">
                          No se encontraron escuelas registradas.
                        </td>
                      </tr>
                    ) : (
                      filteredEscuelas.map(esc => (
                        <tr key={esc.id} className="hover:bg-slate-50 transition-colors">
                          <td className="p-3 text-center font-mono text-slate-500 font-bold">{esc.id}</td>
                          <td className="p-3 font-semibold text-slate-800">{esc.nombre}</td>
                          <td className="p-3 text-slate-600 font-medium">{esc.abreviatura}</td>
                          <td className="p-3 text-right space-x-2">
                            <button
                              onClick={() => handleOpenLinkModal(esc)}
                              className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold px-2.5 py-1.5 rounded text-[11px] border border-indigo-200 transition-all cursor-pointer"
                              title="Gestionar carreras que imparte esta escuela"
                            >
                              🎓 Carreras
                            </button>
                            <button
                              onClick={() => handleOpenEditEscuela(esc)}
                              className="bg-amber-50 hover:bg-amber-100 text-amber-700 font-bold px-2.5 py-1.5 rounded text-[11px] border border-amber-200 transition-all cursor-pointer"
                            >
                              ✏️ Editar
                            </button>
                            <button
                              onClick={() => handleDeleteEscuela(esc)}
                              className="bg-red-50 hover:bg-red-100 text-red-700 font-bold px-2.5 py-1.5 rounded text-[11px] border border-red-200 transition-all cursor-pointer"
                            >
                              🗑️
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* TAB CARRERAS */
            <div className="space-y-4 text-left">
              <div className="flex flex-col sm:flex-row justify-between gap-4">
                <input
                  type="text"
                  placeholder="Buscar carrera profesional..."
                  value={searchCarrera}
                  onChange={e => setSearchCarrera(e.target.value)}
                  className="p-2.5 border border-gob-border rounded text-xs font-semibold w-full sm:w-80 focus:outline-none focus:border-[#4a90e2]"
                />
                <button
                  onClick={handleOpenCreateCarrera}
                  className="bg-[#235b4e] hover:bg-[#4a0d26] text-white font-bold text-xs uppercase px-4 py-2.5 rounded transition-all cursor-pointer shadow-sm"
                >
                  + Nueva Carrera
                </button>
              </div>

              <div className="border border-gob-border rounded overflow-hidden shadow-sm">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="bg-[#f5f5f7] text-[#235b4e] uppercase font-bold border-b border-gob-border">
                    <tr>
                      <th className="p-3 w-16 text-center">ID</th>
                      <th className="p-3">Descripción de la Carrera</th>
                      <th className="p-3 text-right w-48">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gob-border bg-white">
                    {filteredCarreras.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="p-6 text-center text-slate-400 font-semibold">
                          No se encontraron carreras registradas.
                        </td>
                      </tr>
                    ) : (
                      filteredCarreras.map(car => (
                        <tr key={car.id} className="hover:bg-slate-50 transition-colors">
                          <td className="p-3 text-center font-mono text-slate-500 font-bold">{car.id}</td>
                          <td className="p-3 font-semibold text-slate-800">{car.nombre}</td>
                          <td className="p-3 text-right space-x-2">
                            <button
                              onClick={() => handleOpenEditCarrera(car)}
                              className="bg-amber-50 hover:bg-amber-100 text-amber-700 font-bold px-2.5 py-1.5 rounded text-[11px] border border-amber-200 transition-all cursor-pointer"
                            >
                              ✏️ Editar
                            </button>
                            <button
                              onClick={() => handleDeleteCarrera(car)}
                              className="bg-red-50 hover:bg-red-100 text-red-700 font-bold px-2.5 py-1.5 rounded text-[11px] border border-red-200 transition-all cursor-pointer"
                            >
                              🗑️ Eliminar
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#f8f9fa] border-t border-gob-border flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs uppercase tracking-wider rounded transition-all cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>

      {/* --- SUB-MODAL: ALTA/EDICIÓN ESCUELA --- */}
      {showEscuelaModal && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 border border-gob-border space-y-4 text-left animate-fade-in">
            <h3 className="text-base font-bold text-[#235b4e] border-b border-gob-border pb-2">
              {editingEscuelaId ? 'Editar Escuela / Universidad' : 'Nueva Escuela / Universidad'}
            </h3>
            <form onSubmit={handleSaveEscuela} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nombre Completo de la Institución *</label>
                <input
                  type="text"
                  required
                  value={escuelaForm.descripcion}
                  onChange={e => setEscuelaForm({ ...escuelaForm, descripcion: e.target.value })}
                  placeholder="Ej. Universidad Autónoma de Chiapas"
                  className="w-full p-2.5 border border-gob-border rounded text-xs font-semibold focus:outline-none focus:border-[#4a90e2]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Abreviatura / Siglas</label>
                <input
                  type="text"
                  value={escuelaForm.abreviatura}
                  onChange={e => setEscuelaForm({ ...escuelaForm, abreviatura: e.target.value })}
                  placeholder="Ej. UNACH"
                  className="w-full p-2.5 border border-gob-border rounded text-xs font-semibold focus:outline-none focus:border-[#4a90e2]"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEscuelaModal(false)}
                  className="px-4 py-2 bg-slate-200 text-slate-700 text-xs font-bold uppercase rounded hover:bg-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#235b4e] text-white text-xs font-bold uppercase rounded hover:bg-[#4a0d26]"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- SUB-MODAL: ALTA/EDICIÓN CARRERA --- */}
      {showCarreraModal && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 border border-gob-border space-y-4 text-left animate-fade-in">
            <h3 className="text-base font-bold text-[#235b4e] border-b border-gob-border pb-2">
              {editingCarreraId ? 'Editar Carrera Profesional' : 'Nueva Carrera Profesional'}
            </h3>
            <form onSubmit={handleSaveCarrera} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Descripción / Nombre de la Carrera *</label>
                <input
                  type="text"
                  required
                  value={carreraForm.descripcion}
                  onChange={e => setCarreraForm({ ...carreraForm, descripcion: e.target.value })}
                  placeholder="Ej. Licenciatura en Biología Marina"
                  className="w-full p-2.5 border border-gob-border rounded text-xs font-semibold focus:outline-none focus:border-[#4a90e2]"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCarreraModal(false)}
                  className="px-4 py-2 bg-slate-200 text-slate-700 text-xs font-bold uppercase rounded hover:bg-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#235b4e] text-white text-xs font-bold uppercase rounded hover:bg-[#4a0d26]"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- SUB-MODAL: VINCULACIÓN DE CARRERAS A ESCUELA --- */}
      {showLinkModal && selectedEscuelaForLink && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden border border-gob-border animate-fade-in text-left">
            <div className="p-4 bg-[#235b4e] text-white flex justify-between items-center">
              <div>
                <h3 className="text-sm font-bold">Vincular Carreras para:</h3>
                <p className="text-xs font-semibold text-white/90">{selectedEscuelaForLink.nombre}</p>
              </div>
              <span className="text-xs font-bold bg-white/20 px-2.5 py-1 rounded">
                {linkedCarreraIds.length} Seleccionadas
              </span>
            </div>

            <div className="p-4 border-b border-gob-border bg-slate-50 flex flex-col sm:flex-row justify-between gap-3">
              <input
                type="text"
                placeholder="Filtrar carreras para vincular..."
                value={linkSearchQuery}
                onChange={e => setLinkSearchQuery(e.target.value)}
                className="p-2 border border-gob-border rounded text-xs font-semibold flex-1 focus:outline-none focus:border-[#4a90e2]"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectAllFiltered(filteredLinkCarreras.map(c => c.id))}
                  className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-bold rounded cursor-pointer"
                >
                  Marcar Visibles
                </button>
                <button
                  type="button"
                  onClick={() => handleDeselectAllFiltered(filteredLinkCarreras.map(c => c.id))}
                  className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-300 text-[11px] font-bold rounded cursor-pointer"
                >
                  Desmarcar Visibles
                </button>
              </div>
            </div>

            <div className="p-4 overflow-y-auto flex-1 space-y-2">
              {filteredLinkCarreras.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-xs font-semibold">
                  No coinciden carreras con la búsqueda.
                </div>
              ) : (
                filteredLinkCarreras.map(car => {
                  const isChecked = linkedCarreraIds.includes(car.id);
                  return (
                    <label
                      key={car.id}
                      onClick={() => toggleCarreraLink(car.id)}
                      className={`flex items-center gap-3 p-2.5 rounded border transition-all cursor-pointer ${
                        isChecked
                          ? 'bg-indigo-50/70 border-indigo-300 text-indigo-900 font-bold'
                          : 'bg-white border-gob-border hover:bg-slate-50 text-slate-700 font-medium'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {}} // handled by parent label click
                        className="w-4 h-4 text-[#235b4e] rounded focus:ring-0 cursor-pointer"
                      />
                      <span className="text-xs">{car.nombre}</span>
                    </label>
                  );
                })
              )}
            </div>

            <div className="p-4 bg-[#f8f9fa] border-t border-gob-border flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowLinkModal(false)}
                className="px-4 py-2 bg-slate-200 text-slate-700 text-xs font-bold uppercase rounded hover:bg-slate-300"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={savingLink}
                onClick={handleSaveLinkage}
                className="px-5 py-2 bg-[#235b4e] hover:bg-[#4a0d26] text-white text-xs font-bold uppercase rounded shadow-sm transition-all cursor-pointer"
              >
                {savingLink ? 'Guardando...' : 'Guardar Vinculación'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
