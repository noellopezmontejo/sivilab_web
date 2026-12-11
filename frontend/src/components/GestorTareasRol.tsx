import { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAppContext } from '../context/AppContext';
import { CheckCircle, Circle, Save, X, Settings2 } from 'lucide-react';

const ROLES = [
  { id: 1, name: 'ADMINISTRADOR' },
  { id: 2, name: 'CONSEJERO DE EMPLEO Y CONCERTADO EMPRESARIAL' },
  { id: 3, name: 'CONSEJERO DE EMPLEO Y PERFILAMIENTO LABORAL' },
  { id: 4, name: 'CONSEJERO DE EMPLEO Y COORDINADOR DE OFICINA' },
  { id: 5, name: 'CONSEJERO DE EMPLEO CALL CENTER' },
  { id: 6, name: 'APOYO DE CONSEJERO DE EMPLEO (Servicio Social)' },
  { id: 8, name: 'CONSULTOR' },
  { id: 9, name: 'GESTIÓN DE INFORMACIÓN OSNE' }
];

export const GestorTareasRol = ({ onClose }: { onClose: () => void }) => {
  const { token } = useAppContext();
  const [tareas, setTareas] = useState<any[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [roleTareas, setRoleTareas] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchTareas();
  }, []);

  const fetchTareas = async () => {
    try {
      const data = await api.getTareas(token);
      setTareas(data);
    } catch (err: any) {
      setError(err.message || 'Error al cargar las tareas');
    }
  };

  const handleSelectRole = async (roleId: number) => {
    setSelectedRoleId(roleId);
    setRoleTareas([]);
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const assigned = await api.getTareasPorRol(token, roleId);
      setRoleTareas(assigned.map(t => t.idTarea));
    } catch (err: any) {
      setError(err.message || 'Error al cargar las tareas del rol');
    } finally {
      setLoading(false);
    }
  };

  const toggleTarea = async (tareaId: number) => {
    if (!selectedRoleId) return;
    setError(null);
    setSuccessMsg(null);
    const isAssigned = roleTareas.includes(tareaId);
    
    // Optimistic update
    setRoleTareas(prev => 
      isAssigned ? prev.filter(id => id !== tareaId) : [...prev, tareaId]
    );

    try {
      if (isAssigned) {
        await api.removerTareaRol(token, selectedRoleId, tareaId);
      } else {
        await api.asignarTareaRol(token, selectedRoleId, tareaId);
      }
      setSuccessMsg('Permiso actualizado correctamente');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      // Revert if error
      setRoleTareas(prev => 
        isAssigned ? [...prev, tareaId] : prev.filter(id => id !== tareaId)
      );
      setError(err.message || 'Error al actualizar el permiso');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#1C1C1E] border border-white/10 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/5">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/20 rounded-lg text-emerald-400">
              <Settings2 size={24} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Gestor de Tareas y Permisos</h2>
              <p className="text-sm text-gray-400">Asigna módulos y funcionalidades según el rol</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors">
            <X size={24} />
          </button>
        </div>

        <div className="p-6 flex-1 overflow-y-auto flex flex-col md:flex-row gap-6">
          {/* Roles List */}
          <div className="w-full md:w-1/3 flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">Selecciona un Rol</h3>
            {ROLES.map(role => (
              <button
                key={role.id}
                onClick={() => handleSelectRole(role.id)}
                className={`text-left p-3 rounded-xl border transition-all ${
                  selectedRoleId === role.id 
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300' 
                    : 'bg-white/5 border-white/10 text-gray-300 hover:bg-white/10'
                }`}
              >
                <div className="text-sm font-medium">{role.name}</div>
              </button>
            ))}
          </div>

          {/* Tasks List */}
          <div className="w-full md:w-2/3 bg-black/20 rounded-xl border border-white/5 p-4">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Módulos Asignados</h3>
            
            {!selectedRoleId && (
              <div className="flex flex-col items-center justify-center h-48 text-gray-500">
                <Settings2 size={48} className="mb-4 opacity-20" />
                <p>Selecciona un rol a la izquierda para ver y editar sus permisos</p>
              </div>
            )}

            {selectedRoleId && loading && (
              <div className="flex justify-center p-8">
                <div className="w-8 h-8 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
              </div>
            )}

            {selectedRoleId && !loading && (
              <div className="space-y-2">
                {tareas.length === 0 ? (
                  <p className="text-center text-gray-500 py-4">No hay tareas configuradas en el sistema.</p>
                ) : (
                  tareas.map(tarea => {
                    const isAssigned = roleTareas.includes(tarea.idTarea);
                    return (
                      <div 
                        key={tarea.idTarea}
                        onClick={() => toggleTarea(tarea.idTarea)}
                        className={`flex items-start gap-4 p-4 rounded-xl border transition-all cursor-pointer ${
                          isAssigned 
                            ? 'bg-emerald-500/10 border-emerald-500/30' 
                            : 'bg-white/5 border-white/5 hover:bg-white/10'
                        }`}
                      >
                        <div className={`mt-0.5 ${isAssigned ? 'text-emerald-400' : 'text-gray-500'}`}>
                          {isAssigned ? <CheckCircle size={20} /> : <Circle size={20} />}
                        </div>
                        <div>
                          <div className={`font-medium ${isAssigned ? 'text-emerald-300' : 'text-gray-300'}`}>
                            {tarea.nombre}
                          </div>
                          {tarea.descripcion && (
                            <div className="text-xs text-gray-500 mt-1">
                              {tarea.descripcion}
                            </div>
                          )}
                          <div className="text-[10px] font-mono text-gray-600 mt-2 px-2 py-0.5 bg-black/40 inline-block rounded">
                            {tarea.claveUnica}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>

        {(error || successMsg) && (
          <div className={`p-3 text-sm text-center ${error ? 'bg-red-500/20 text-red-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
            {error || successMsg}
          </div>
        )}
      </div>
    </div>
  );
};
