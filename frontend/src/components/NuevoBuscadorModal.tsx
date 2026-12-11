import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../services/api';
import { X, UserPlus, User, FileText, Globe, MapPin, Briefcase, GraduationCap, Mail, AlertCircle, Save, Building, Phone, Search, ChevronDown, Calendar } from 'lucide-react';

interface NuevoBuscadorModalProps {
  onClose: () => void;
  onSuccess: (nuevoId: number, candidateData?: any) => void;
  initialData?: {
    curp?: string;
    paterno?: string;
    materno?: string;
    nombre?: string;
    cveNacionalidad?: string;
    cvePaisOrigen?: string;
    cveSituacionMigratoria?: string;
    fechanac?: string;
    rfc?: string;
    cveSexo?: string;
    cveEscolaridad?: string;
    email?: string;
    correo?: string;
    telefono?: string;
    [key: string]: any;
  };
  title?: string;
  subtitle?: string;
  isInline?: boolean;
}

export const NuevoBuscadorModal: React.FC<NuevoBuscadorModalProps> = ({ onClose, onSuccess, initialData, title, subtitle, isInline = false }) => {
  const [formData, setFormData] = useState({
    curp: initialData?.curp || '',
    paterno: initialData?.paterno || '',
    materno: initialData?.materno || '',
    nombre: initialData?.nombre || '',
    cveNacionalidad: initialData?.cveNacionalidad || '1',
    cvePaisOrigen: initialData?.cvePaisOrigen || '',
    cveSituacionMigratoria: initialData?.cveSituacionMigratoria || '',
    fechanac: initialData?.fechanac || '',
    rfc: initialData?.rfc || '',
    cveSexo: initialData?.cveSexo || '',
    cveEscolaridad: initialData?.cveEscolaridad || '',
    email: initialData?.email || initialData?.correo || '',
    telefono: initialData?.telefono || '',
    publicarBUE: initialData?.publicarBUE ?? false
  });

  useEffect(() => {
    if (initialData) {
      setFormData(prev => ({
        ...prev,
        curp: initialData.curp ?? prev.curp,
        paterno: initialData.paterno ?? prev.paterno,
        materno: initialData.materno ?? prev.materno,
        nombre: initialData.nombre ?? prev.nombre,
        email: initialData.email ?? initialData.correo ?? prev.email,
        telefono: initialData.telefono ?? prev.telefono,
        publicarBUE: initialData.publicarBUE ?? prev.publicarBUE
      }));
    }
  }, [initialData]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [existingId, setExistingId] = useState<number | null>(null);
  const [isValidating, setIsValidating] = useState(false);

  // States for dynamic catalogs
  const [paises, setPaises] = useState<any[]>([]);
  const [escolaridades, setEscolaridades] = useState<any[]>([]);
  const [situaciones, setSituaciones] = useState<any[]>([]);

  useEffect(() => {
    const fetchCatalogos = async () => {
      try {
        const [p, e, s] = await Promise.all([
          api.getCatPaises(),
          api.getCatEscolaridad(),
          api.getCatSituacionMigratoria()
        ]);
        setPaises(p);
        setEscolaridades(e);
        setSituaciones(s);
      } catch (err) {
        console.error("Error fetching catalogs", err);
      }
    };
    fetchCatalogos();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    let newFormData = { ...formData, [name]: value.toUpperCase() };

    // If nationality changed to Mexicana, hide and clear PaisOrigen and SituacionMigratoria
    if (name === 'cveNacionalidad' && value === '1') {
      newFormData.cvePaisOrigen = '';
      newFormData.cveSituacionMigratoria = '';
    }

    setFormData(newFormData);
  };

  const handleValidarCurp = async () => {
    if (!formData.curp || formData.curp.length < 18) {
      setError('Ingrese una CURP válida de 18 caracteres para validar.');
      return;
    }
    
    setIsValidating(true);
    setError(null);
    try {
      const token = localStorage.getItem('sivilab_token') || '';
      
      const result = await api.getBuscadorByCurp(token, formData.curp);
      if (result && result.CveSolicitante) {
        setExistingId(result.CveSolicitante);
        setFormData({
          curp: result.Curp || '',
          paterno: result.Paterno || '',
          materno: result.Materno || '',
          nombre: result.Nombre || '',
          cveNacionalidad: result.CveNacionalidad?.toString() || '1',
          cvePaisOrigen: result.CvePaisOrigen?.toString() || '',
          cveSituacionMigratoria: result.CveSituacionMigratoria?.toString() || '',
          fechanac: result.Fechanac ? result.Fechanac.substring(0, 10) : '',
          rfc: result.Rfc || '',
          cveSexo: result.CveSexo?.toString() || '',
          cveEscolaridad: result.CveEscolaridad?.toString() || '',
          email: result.Email || '',
          telefono: result.Telefono || ''
        });
        alert('Se encontraron datos para esta CURP. Puede revisarlos y actualizarlos.');
      }
    } catch (err: any) {
      // 404 means not found, which is fine
      setExistingId(null);
      if (err.message && err.message.includes('404')) {
        alert('CURP no encontrada. Puede continuar con el registro.');
      } else {
        alert('Error del servidor: ' + (err.message || 'Intente de nuevo o revise los scripts SQL.'));
      }
    } finally {
      setIsValidating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nombre.trim()) {
      setError('El nombre es obligatorio.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('sivilab_token') || '';

      const payload = {
        ...formData,
        id: existingId
      };

      const result = await api.createBuscadorPreRegistro(token, payload);
      const nuevoId = result.id || existingId || 0;
      onSuccess(nuevoId, {
        id: nuevoId,
        cveSolicitante: nuevoId,
        nombre: formData.nombre,
        paterno: formData.paterno,
        materno: formData.materno,
        curp: formData.curp,
        telefono: formData.telefono,
        email: formData.email
      });
    } catch (err: any) {
      setError(err.message || 'Error al registrar candidato');
    } finally {
      setLoading(false);
    }
  };

  const cardContent = (
      <div className={`bg-white rounded-2xl w-full flex flex-col relative z-10 overflow-hidden border border-slate-200 animate-fade-in ${
        isInline ? 'shadow-md' : 'max-w-4xl max-h-[90vh] shadow-2xl my-4 sm:my-8'
      }`}>
        
        {/* Header */}
        <div className="relative bg-gradient-to-r from-[#235b4e] to-[#50101b] p-4 sm:p-6 md:p-8 flex-shrink-0">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
          
          <button 
            onClick={onClose} 
            type="button"
            className="absolute top-4 right-4 bg-white/10 hover:bg-white/20 text-white rounded-full p-2 transition-all cursor-pointer backdrop-blur-sm z-10"
            title="Cerrar"
          >
            <X size={20} />
          </button>
          
          <div className="relative z-10 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-white rounded-xl shadow-lg flex items-center justify-center shrink-0">
                <UserPlus size={28} className="text-[#235b4e]" strokeWidth={1.5} />
              </div>
              <div>
                <h3 className="text-2xl font-black text-white tracking-tight">{title || 'Registrar Nuevo Candidato'}</h3>
                <p className="text-rose-100 text-sm mt-1 font-medium">{subtitle || 'Pre-registro en Sistema SIVILAB.'}</p>
                {initialData && (
                  <span className="inline-block mt-1 text-[11px] font-semibold text-emerald-200 bg-emerald-900/50 px-2.5 py-0.5 rounded-full border border-emerald-400/30">
                    ✓ Datos precargados del prospecto
                  </span>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-3 mt-4 sm:mt-0">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-lg bg-white/10 text-white text-xs font-bold uppercase tracking-wider hover:bg-white/20 transition-all shadow-sm border border-white/20"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handleSubmit}
                className="px-5 py-2.5 rounded-lg bg-[#bc955c] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#a07c4c] shadow-md transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Guardando...
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    Guardar
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
        
        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto flex flex-col bg-slate-50/50">
          <div className="p-6 md:p-8 space-y-8 flex-1">
            
            {error && (
              <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-md shadow-sm flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 shrink-0" />
                <div>
                  <h4 className="text-red-800 font-semibold text-sm">No se pudo guardar el registro</h4>
                  <p className="text-red-700 text-sm mt-1">{error}</p>
                </div>
              </div>
            )}
            
            {/* Sección: Identidad */}
            <section className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-3">
                <FileText className="w-5 h-5 text-[#bc955c]" />
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Identidad del Solicitante</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2">
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">CURP</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      name="curp"
                      value={formData.curp}
                      onChange={handleChange}
                      maxLength={18}
                      placeholder="18 caracteres"
                      className="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-sm text-slate-700 focus:bg-white focus:ring-2 focus:ring-[#bc955c] focus:border-transparent transition-all shadow-sm placeholder:text-slate-400"
                    />
                    <button
                      type="button"
                      onClick={handleValidarCurp}
                      disabled={isValidating || formData.curp.length < 18}
                      className="bg-slate-800 hover:bg-slate-900 text-white px-3 py-2 rounded-md text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center min-w-[90px]"
                    >
                      {isValidating ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                      ) : (
                        <>Validar</>
                      )}
                    </button>
                  </div>
                </div>
                <div className="lg:col-span-1">
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">RFC</label>
                  <input
                    type="text"
                    name="rfc"
                    value={formData.rfc}
                    onChange={handleChange}
                    maxLength={13}
                    placeholder="Con homoclave (13 caracteres)"
                    className="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-sm text-slate-700 focus:bg-white focus:ring-2 focus:ring-[#bc955c] focus:border-transparent transition-all shadow-sm placeholder:text-slate-400"
                  />
                </div>
                
                <div className="lg:col-span-1">
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Nombre(s) <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    name="nombre"
                    required
                    value={formData.nombre}
                    onChange={handleChange}
                    className="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-sm text-slate-700 focus:bg-white focus:ring-2 focus:ring-[#bc955c] focus:border-transparent transition-all shadow-sm"
                  />
                </div>
                <div className="lg:col-span-1">
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Apellido Paterno</label>
                  <input
                    type="text"
                    name="paterno"
                    value={formData.paterno}
                    onChange={handleChange}
                    className="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-sm text-slate-700 focus:bg-white focus:ring-2 focus:ring-[#bc955c] focus:border-transparent transition-all shadow-sm"
                  />
                </div>
                <div className="lg:col-span-1">
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Apellido Materno</label>
                  <input
                    type="text"
                    name="materno"
                    value={formData.materno}
                    onChange={handleChange}
                    className="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-sm text-slate-700 focus:bg-white focus:ring-2 focus:ring-[#bc955c] focus:border-transparent transition-all shadow-sm"
                  />
                </div>
                <div className="lg:col-span-1">
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Nacimiento</label>
                  <input
                    type="date"
                    name="fechanac"
                    value={formData.fechanac}
                    onChange={(e) => setFormData({ ...formData, fechanac: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-sm text-slate-700 focus:bg-white focus:ring-2 focus:ring-[#bc955c] focus:border-transparent transition-all shadow-sm"
                  />
                </div>
              </div>
            </section>

            {/* Sección: Datos Demográficos */}
            <section className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-3">
                <Globe className="w-5 h-5 text-[#bc955c]" />
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Datos Demográficos y Origen</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Género</label>
                  <select
                    name="cveSexo"
                    value={formData.cveSexo}
                    onChange={handleChange}
                    className="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-sm text-slate-700 focus:bg-white focus:ring-2 focus:ring-[#bc955c] focus:border-transparent transition-all shadow-sm"
                  >
                    <option value="">Seleccione...</option>
                    <option value="1">Hombre</option>
                    <option value="2">Mujer</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Nacionalidad</label>
                  <select
                    name="cveNacionalidad"
                    value={formData.cveNacionalidad}
                    onChange={handleChange}
                    className="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-sm text-slate-700 focus:bg-white focus:ring-2 focus:ring-[#bc955c] focus:border-transparent transition-all shadow-sm"
                  >
                    <option value="1">Mexicana</option>
                    <option value="2">Extranjera</option>
                  </select>
                </div>
                {formData.cveNacionalidad === '2' && (
                  <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">País Origen</label>
                      <select
                        name="cvePaisOrigen"
                        value={formData.cvePaisOrigen}
                        onChange={handleChange}
                        className="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-sm text-slate-700 focus:bg-white focus:ring-2 focus:ring-[#bc955c] focus:border-transparent transition-all shadow-sm"
                      >
                        <option value="">Seleccione país...</option>
                        {paises.map((p) => (
                          <option key={p.id} value={p.id}>{p.descripcion}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">S. Migratoria</label>
                      <select
                        name="cveSituacionMigratoria"
                        value={formData.cveSituacionMigratoria}
                        onChange={handleChange}
                        className="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-sm text-slate-700 focus:bg-white focus:ring-2 focus:ring-[#bc955c] focus:border-transparent transition-all shadow-sm"
                      >
                        <option value="">Seleccione...</option>
                        {situaciones.map((s) => (
                          <option key={s.id} value={s.id}>{s.descripcion}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Sección: Formación y Contacto */}
            <section className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-3">
                <GraduationCap className="w-5 h-5 text-[#bc955c]" />
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Formación y Contacto</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Escolaridad</label>
                  <select
                    name="cveEscolaridad"
                    value={formData.cveEscolaridad}
                    onChange={handleChange}
                    className="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-sm text-slate-700 focus:bg-white focus:ring-2 focus:ring-[#bc955c] focus:border-transparent transition-all shadow-sm"
                  >
                    <option value="">Seleccione...</option>
                    {escolaridades.map((e) => (
                      <option key={e.id} value={e.id}>{e.descripcion}</option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-1">
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Teléfono Celular</label>
                  <input
                    type="tel"
                    name="telefono"
                    placeholder="10 dígitos"
                    value={formData.telefono}
                    onChange={handleChange}
                    className="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-sm text-slate-700 focus:bg-white focus:ring-2 focus:ring-[#bc955c] focus:border-transparent transition-all shadow-sm"
                  />
                </div>
                <div className="md:col-span-1">
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">E-Mail</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Mail className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      type="email"
                      name="email"
                      placeholder="correo@ejemplo.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value.toLowerCase() })}
                      className="w-full pl-9 bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-sm text-slate-700 focus:bg-white focus:ring-2 focus:ring-[#bc955c] focus:border-transparent transition-all shadow-sm"
                    />
                  </div>
                </div>
              </div>
            </section>
            
            {/* Sección: Integración Bolsa Digital BUET */}
            <section className="bg-emerald-50/70 p-4 rounded-xl border border-emerald-200/90 shadow-xs flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#235b4e] flex items-center justify-center text-[#f5d085] font-black text-xs shrink-0 shadow-sm">
                  BUET
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                    Publicar en BUET (Bolsa Única de Empleo)
                  </h4>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Habilita la sincronización y visibilidad inmediata del candidato en la plataforma estatal de vinculación laboral.
                  </p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  name="publicarBUE"
                  id="nuevoPublicarBUE"
                  checked={formData.publicarBUE || false}
                  onChange={(e) => setFormData({ ...formData, publicarBUE: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#235b4e]"></div>
              </label>
            </section>
            
          </div>
          
        </form>
      </div>
  );

  if (isInline) {
    return cardContent;
  }

  return createPortal(
    <div className="fixed inset-0 flex items-start justify-center p-4 sm:p-6 overflow-y-auto" style={{ zIndex: 99999 }}>
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      />
      {cardContent}
    </div>,
    document.body
  );
};

