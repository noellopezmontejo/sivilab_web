import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAppContext } from '../context/AppContext';

export interface UsuarioFormModalProps {
  token: string;
  mode: 'create' | 'edit' | 'migrate';
  user?: any; // Required for edit and migrate modes
  onClose: () => void;
  onSuccess: () => void;
}

export const UsuarioFormModal: React.FC<UsuarioFormModalProps> = ({ token, mode, user, onClose, onSuccess }) => {
  const { usersList } = useAppContext();
  const [userType, setUserType] = useState(user?.userType || 'INTERNAL');
  const [username, setUsername] = useState(user?.username || '');
  const [password, setPassword] = useState('');
  const initialNombre = (() => {
    if (!user?.nombre) return '';
    let n = user.nombre.trim();
    if (user.paterno && n.toLowerCase().includes(user.paterno.toLowerCase())) {
      const idx = n.toLowerCase().indexOf(user.paterno.toLowerCase());
      n = n.substring(0, idx).trim();
    }
    return n;
  })();

  const [nombre, setNombre] = useState(initialNombre || user?.nombre || '');
  
  // Try to parse paterno/materno from user object if available, otherwise assume empty for now.
  // In migrate mode, we get them if they exist. In edit mode, we might only have "nombre" full string.
  // We'll add them as basic states.
  const [paterno, setPaterno] = useState(user?.paterno || '');
  const [materno, setMaterno] = useState(user?.materno || '');
  
  const [email, setEmail] = useState(user?.email || '');
  
  // Default role for internal
  const defaultRole = user?.role || (userType === 'INTERNAL' ? 'Consejero_Perfilamiento' : userType === 'BUSCADOR' ? 'Buscador' : 'Empresa');
  const [role, setRole] = useState(defaultRole);
  const [supervisorId, setSupervisorId] = useState<number | ''>(user?.supervisorId || '');
  const [cveUnOperativa, setCveUnOperativa] = useState<number | ''>(user?.cveUnOperativa || '');
  
  const [consejeros, setConsejeros] = useState<any[]>([]);
  const [unidadesOperativas, setUnidadesOperativas] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // If migrate mode, force INTERNAL
  useEffect(() => {
    if (mode === 'migrate') {
      setUserType('INTERNAL');
    }
  }, [mode]);

  useEffect(() => {
    api.getUnidadesOperativas(token)
      .then(res => setUnidadesOperativas(res))
      .catch(console.error);
  }, [token]);

  useEffect(() => {
    if (role === 'Apoyo_Consejero') {
      const validSupervisorRoles = [
        'ADMINISTRADOR',
        'CONSEJERO_CONCERTADOR',
        'CONSEJERO_PERFILAMIENTO',
        'CONSEJERO_COORDINADOR',
        'CONSEJERO_CALLCENTER'
      ];
      const internalUsers = usersList.filter((u: any) => 
        u.userType === 'INTERNAL' && 
        u.activo && 
        !u.needsMigration && 
        validSupervisorRoles.includes(u.role?.toUpperCase())
      );
      setConsejeros(internalUsers);
    }
  }, [role, usersList]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !role.trim() || !nombre.trim()) {
      setError('Por favor, ingresa los campos obligatorios.');
      return;
    }

    if (mode === 'create' && (!username.trim() || !password.trim())) {
      setError('Por favor, ingresa un nombre de usuario y contraseña.');
      return;
    }

    if (role === 'Apoyo_Consejero' && !supervisorId) {
      setError('Por favor, selecciona a qué usuario va a estar subordinado.');
      return;
    }

    setLoading(true);
    try {
      const supId = role === 'Apoyo_Consejero' && supervisorId ? Number(supervisorId) : undefined;
      const uOpeId = cveUnOperativa ? Number(cveUnOperativa) : undefined;
      
      if (mode === 'migrate') {
        await api.migrarUsuarioLegacy(token, user.id, email.trim(), role, supId, nombre.trim().toUpperCase(), paterno.trim().toUpperCase(), materno.trim().toUpperCase());
      } else if (mode === 'edit') {
        await api.updateUsuario(token, user.id, userType, {
          email: email.trim(),
          role,
          nombre: nombre.trim().toUpperCase(),
          paterno: paterno.trim().toUpperCase(),
          materno: materno.trim().toUpperCase(),
          supervisorId: supId,
          cveUnOperativa: uOpeId
        });
      } else {
        await api.createUsuario(token, {
          userType,
          username: username.trim(),
          password,
          nombre: nombre.trim().toUpperCase(),
          paterno: paterno.trim().toUpperCase(),
          materno: materno.trim().toUpperCase(),
          email: email.trim(),
          role,
          supervisorId: supId,
          cveUnOperativa: uOpeId
        });
      }
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Ocurrió un error al guardar el usuario.');
    } finally {
      setLoading(false);
    }
  };

  const title = mode === 'create' ? 'Registrar Nuevo Usuario' : mode === 'edit' ? 'Editar Usuario' : 'Completar Perfil';

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in text-slate-800 text-left font-sans overflow-y-auto">
      <div className="bg-white rounded-lg border border-gob-border max-w-2xl w-full p-6 space-y-4 shadow-xl my-8">
        <div className="flex justify-between items-center border-b border-gob-border pb-3">
          <h3 className="text-lg font-bold text-[#235b4e]">{title}</h3>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-xl font-bold cursor-pointer transition-colors"
          >
            &times;
          </button>
        </div>

        <div className="space-y-3 text-xs font-semibold">
          {mode === 'migrate' && (
            <>
              <p className="text-slate-600">
                Completando perfil y migrando acceso para el usuario antiguo: <span className="font-mono font-bold text-slate-900">{user?.username}</span>
              </p>
              <p className="text-[10px] text-slate-500 font-normal leading-tight">
                Para poder acceder a este portal, el usuario debe tener una dirección de correo y un rol asociado.
              </p>
            </>
          )}

          {error && (
            <div className="bg-red-100 text-red-700 p-2 text-[11px] rounded border border-red-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-slate-500 uppercase text-[10px] font-bold">Tipo de Cuenta</label>
                <select 
                  value={userType}
                  onChange={(e) => {
                    const val = e.target.value;
                    setUserType(val);
                    setRole(val === 'INTERNAL' ? 'Consejero_Perfilamiento' : val === 'BUSCADOR' ? 'Buscador' : 'Empresa');
                  }}
                  disabled={mode !== 'create'}
                  className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] bg-white text-slate-800 disabled:bg-slate-100"
                >
                  <option value="INTERNAL">Interno (Operador SNE)</option>
                  <option value="BUSCADOR">Externo - Buscador de Empleo</option>
                  <option value="EMPRESA">Externo - Empresa Empleadora</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-slate-500 uppercase text-[10px] font-bold">Rol / Privilegio *</label>
                <select 
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 bg-white"
                >
                  {userType === 'INTERNAL' ? (
                    <>
                      <option value="Administrador">Administrador</option>
                      <option value="Consejero_Concertador">Consejero de Empleo y Concertador Empresarial</option>
                      <option value="Consejero_Perfilamiento">Consejero de Empleo y Perfilamiento Laboral</option>
                      <option value="Consejero_Coordinador">Consejero de Empleo y Coordinador de Oficina</option>
                      <option value="Consejero_CallCenter">Consejero de Empleo Call Center</option>
                      <option value="Apoyo_Consejero">Apoyo de Consejero de Empleo (Servicio Social)</option>
                      <option value="Consultor">Consultor</option>
                      <option value="Gestion de Información OSNE">Gestión de Información OSNE</option>
                    </>
                  ) : userType === 'BUSCADOR' ? (
                    <option value="Buscador">Buscador</option>
                  ) : (
                    <option value="Empresa">Empresa</option>
                  )}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-slate-500 uppercase text-[10px] font-bold">Nombre de Usuario / CURP {mode === 'create' && '*'}</label>
                <input 
                  type="text" 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={mode !== 'create'}
                  className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] font-mono font-bold text-slate-800 disabled:bg-slate-100"
                  placeholder="Ej. CURP o Username"
                />
              </div>

              {mode === 'create' && (
                <div className="flex flex-col gap-1">
                  <label className="text-slate-500 uppercase text-[10px] font-bold">Contraseña Inicial *</label>
                  <input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] text-slate-800"
                    placeholder="Mínimo 6 caracteres"
                  />
                </div>
              )}
              
              <div className="flex flex-col gap-1 sm:col-span-2">
                <label className="text-slate-500 uppercase text-[10px] font-bold">
                  {userType === 'EMPRESA' ? 'Razón Social *' : 'Nombre(s) *'}
                </label>
                <input 
                  type="text" 
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  required
                  className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 uppercase" 
                />
              </div>

              {userType !== 'EMPRESA' && (
                <>
                  <div className="flex flex-col gap-1">
                    <label className="text-slate-500 uppercase text-[10px] font-bold">Primer Apellido</label>
                    <input 
                      type="text" 
                      value={paterno}
                      onChange={(e) => setPaterno(e.target.value)}
                      className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 uppercase" 
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-slate-500 uppercase text-[10px] font-bold">Segundo Apellido</label>
                    <input 
                      type="text" 
                      value={materno}
                      onChange={(e) => setMaterno(e.target.value)}
                      className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 uppercase" 
                    />
                  </div>
                </>
              )}

              <div className="flex flex-col gap-1 sm:col-span-2">
                <label className="text-slate-500 uppercase text-[10px] font-bold">Correo Electrónico *</label>
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 w-full" 
                  placeholder="ejemplo@correo.com"
                />
              </div>

              {userType === 'INTERNAL' && (
                <div className="flex flex-col gap-1 sm:col-span-2">
                  <label className="text-slate-500 uppercase text-[10px] font-bold">Unidad Regional / Operativa</label>
                  <select 
                    value={cveUnOperativa}
                    onChange={(e) => setCveUnOperativa(e.target.value)}
                    className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 w-full"
                  >
                    <option value="">-- Selecciona Unidad Operativa (Opcional) --</option>
                    {unidadesOperativas.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {role === 'Apoyo_Consejero' && (
                <div className="flex flex-col gap-1 sm:col-span-2">
                  <label className="text-slate-500 uppercase text-[10px] font-bold">Subordinado a (Consejero) *</label>
                  <select 
                    value={supervisorId}
                    onChange={(e) => setSupervisorId(Number(e.target.value))}
                    className="p-2.5 border border-gob-border rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 w-full"
                  >
                    <option value="">-- Selecciona un consejero --</option>
                    {consejeros.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-gob-border mt-4">
              <button 
                type="button"
                onClick={onClose}
                className="border border-gob-border hover:bg-slate-50 font-bold text-[11px] uppercase tracking-wider px-4 py-2 rounded transition-all cursor-pointer text-slate-600"
              >
                Cancelar
              </button>
              <button 
                type="submit"
                disabled={loading}
                className="bg-[#235b4e] hover:bg-[#1a473d] text-white font-bold text-[11px] uppercase tracking-wider px-4 py-2 rounded transition-all cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Guardando...' : (mode === 'create' ? 'Registrar Usuario' : mode === 'edit' ? 'Guardar Cambios' : 'Migrar Usuario')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
