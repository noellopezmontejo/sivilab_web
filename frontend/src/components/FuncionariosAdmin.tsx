import { useState, useEffect } from 'react';
import { api } from '../services/api';
import { toast } from 'sonner';
import { Plus, Edit2, Power } from 'lucide-react';

export const FuncionariosAdmin = ({ token }: { token: string }) => {
  const [funcionarios, setFuncionarios] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingFuncionario, setEditingFuncionario] = useState<any>(null);

  const [form, setForm] = useState({
    nombreCompleto: '',
    puesto: '',
    area: '',
    activo: true
  });

  const fetchFuncionarios = async () => {
    try {
      setLoading(true);
      const res = await api.getFuncionarios(token, true);
      if (res && res.data) {
        setFuncionarios(res.data);
      }
    } catch (err) {
      toast.error('Error al cargar funcionarios');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFuncionarios();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nombreCompleto.trim()) {
      toast.error('El nombre es obligatorio');
      return;
    }

    try {
      if (editingFuncionario) {
        await api.updateFuncionario(token, editingFuncionario.idFuncionario, {
          idFuncionario: editingFuncionario.idFuncionario,
          ...form
        });
        toast.success('Funcionario actualizado');
      } else {
        await api.createFuncionario(token, form);
        toast.success('Funcionario creado');
      }
      setModalOpen(false);
      fetchFuncionarios();
    } catch (err) {
      toast.error('Error al guardar funcionario');
    }
  };

  const handleToggleEstado = async (idFuncionario: number) => {
    try {
      await api.toggleFuncionarioEstado(token, idFuncionario);
      toast.success('Estado actualizado');
      fetchFuncionarios();
    } catch (err) {
      toast.error('Error al cambiar estado');
    }
  };

  const openNewModal = () => {
    setEditingFuncionario(null);
    setForm({ nombreCompleto: '', puesto: '', area: '', activo: true });
    setModalOpen(true);
  };

  const openEditModal = (f: any) => {
    setEditingFuncionario(f);
    setForm({
      nombreCompleto: f.nombreCompleto,
      puesto: f.puesto || '',
      area: f.area || '',
      activo: f.activo
    });
    setModalOpen(true);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 animate-fade-in">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-extrabold text-[#235b4e]">Gestión de Funcionarios</h2>
          <p className="text-sm text-slate-500 font-medium">Administra emisores y destinatarios para Atención Ciudadana</p>
        </div>
        <button
          onClick={openNewModal}
          className="flex items-center gap-2 bg-[#bc955c] hover:bg-[#a6824c] text-white px-4 py-2 rounded-lg font-bold text-sm transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Nuevo Funcionario
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center p-8">
          <div className="animate-spin w-8 h-8 border-4 border-[#bc955c] border-t-transparent rounded-full" />
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#f5f5f7] text-slate-600 font-bold uppercase text-xs">
              <tr>
                <th className="px-4 py-3">Nombre Completo</th>
                <th className="px-4 py-3">Puesto</th>
                <th className="px-4 py-3">Área</th>
                <th className="px-4 py-3 text-center">Estado</th>
                <th className="px-4 py-3 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {funcionarios.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-slate-500">No hay funcionarios registrados</td>
                </tr>
              ) : (
                funcionarios.map(f => (
                  <tr key={f.idFuncionario} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-semibold text-slate-800">{f.nombreCompleto}</td>
                    <td className="px-4 py-3 text-slate-600">{f.puesto || '-'}</td>
                    <td className="px-4 py-3 text-slate-600">{f.area || '-'}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${f.activo ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {f.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center flex justify-center gap-2">
                      <button 
                        onClick={() => openEditModal(f)}
                        className="p-1.5 text-slate-400 hover:text-[#bc955c] hover:bg-[#bc955c]/10 rounded transition-colors"
                        title="Editar"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleToggleEstado(f.idFuncionario)}
                        className={`p-1.5 rounded transition-colors ${f.activo ? 'text-red-400 hover:text-red-600 hover:bg-red-50' : 'text-green-500 hover:text-green-700 hover:bg-green-50'}`}
                        title={f.activo ? "Desactivar" : "Activar"}
                      >
                        <Power className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col animate-fade-in-up">
            <div className="bg-[#235b4e] px-6 py-4 flex justify-between items-center">
              <h3 className="text-white font-bold text-lg">
                {editingFuncionario ? 'Editar Funcionario' : 'Nuevo Funcionario'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-white/70 hover:text-white transition-colors">
                <Plus className="w-6 h-6 rotate-45" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">Nombre Completo *</label>
                <input 
                  required 
                  value={form.nombreCompleto} 
                  onChange={e => setForm({...form, nombreCompleto: e.target.value})} 
                  className="w-full border border-slate-300 px-3 py-2 rounded-lg text-sm focus:outline-none focus:border-[#bc955c] focus:ring-1 focus:ring-[#bc955c]" 
                  placeholder="Ej. Juan Pérez García"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">Puesto</label>
                <input 
                  value={form.puesto} 
                  onChange={e => setForm({...form, puesto: e.target.value})} 
                  className="w-full border border-slate-300 px-3 py-2 rounded-lg text-sm focus:outline-none focus:border-[#bc955c] focus:ring-1 focus:ring-[#bc955c]" 
                  placeholder="Ej. Director General"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">Área / Departamento</label>
                <input 
                  value={form.area} 
                  onChange={e => setForm({...form, area: e.target.value})} 
                  className="w-full border border-slate-300 px-3 py-2 rounded-lg text-sm focus:outline-none focus:border-[#bc955c] focus:ring-1 focus:ring-[#bc955c]" 
                  placeholder="Ej. Recursos Humanos"
                />
              </div>
              
              <div className="flex items-center gap-2 pt-2">
                <input 
                  type="checkbox" 
                  id="chkActivo"
                  checked={form.activo}
                  onChange={e => setForm({...form, activo: e.target.checked})}
                  className="w-4 h-4 text-[#bc955c] focus:ring-[#bc955c] border-slate-300 rounded cursor-pointer"
                />
                <label htmlFor="chkActivo" className="text-sm font-semibold text-slate-700 cursor-pointer">
                  Funcionario Activo
                </label>
              </div>

              <div className="flex justify-end pt-5 gap-3 border-t border-slate-100 mt-6">
                <button 
                  type="button" 
                  onClick={() => setModalOpen(false)} 
                  className="px-5 py-2.5 border border-slate-300 rounded-lg font-bold text-slate-600 text-xs uppercase tracking-wider hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  className="px-5 py-2.5 bg-[#235b4e] hover:bg-[#1a473d] text-white rounded-lg font-bold text-xs uppercase tracking-wider transition-colors shadow-md"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
