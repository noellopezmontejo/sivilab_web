import { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { api } from '../services/api';

export default function EmpresaView() {
  const {
    token,
    companyProfile,
    handleUpdateCompanyProfile
  } = useAppContext();

  const [form, setForm] = useState({ 
    ...companyProfile,
    cp: companyProfile?.cp || companyProfile?.codigoPostal || ''
  });
  const [colonias, setColonias] = useState<{ code: string; nombre: string }[]>([]);
  const [loadingCP, setLoadingCP] = useState(false);
  const [successMsg, setSuccessMsg] = useState(false);

  useEffect(() => {
    if (companyProfile) {
      setForm({
        ...companyProfile,
        cp: companyProfile.cp || companyProfile.codigoPostal || ''
      });
    }
  }, [companyProfile]);

  useEffect(() => {
    if (form.cp && form.cp.length === 5) {
      setLoadingCP(true);
      api.lookupCP(token, form.cp)
        .then(res => {
          setForm((prev: any) => ({
            ...prev,
            estado: res.estadoNombre,
            municipio: res.municipioNombre,
            colonia: res.colonias[0]?.nombre || prev.colonia
          }));
          setColonias(res.colonias);
        })
        .catch(err => {
          console.warn("CP no encontrado en catálogo:", err);
          setColonias([]);
        })
        .finally(() => setLoadingCP(false));
    }
  }, [form.cp, token]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleUpdateCompanyProfile(form);
    setSuccessMsg(true);
    setTimeout(() => setSuccessMsg(false), 4000);
  };

  return (
    <div className="space-y-8 animate-fade-in gob-card p-8 bg-white text-left">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-gob-border">
        <div>
          <h2 className="text-2xl font-bold text-[#235b4e]">Perfil y Registro de Empresa</h2>
          <p className="text-xs text-slate-500 font-mono mt-1">
            Administre la información oficial de su empresa registrada ante el Servicio Nacional de Empleo.
          </p>
        </div>
        <span className="px-3 py-1 text-xs font-bold rounded bg-[#bc955c]/10 text-[#a57f2c] border border-[#bc955c]/25 uppercase tracking-wider font-mono">
          Empresa Validada SNE
        </span>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 text-emerald-800 p-3 rounded border border-emerald-200 text-xs font-bold flex items-center gap-2 animate-fade-in font-sans">
          <svg className="h-5.5 w-5.5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
          </svg>
          ¡Datos de la empresa actualizados con éxito en el sistema federal!
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8 text-xs font-semibold font-sans">
        {/* Sección 1: Datos Generales de la Razón Social */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-[#235b4e] uppercase tracking-wider border-b border-[#bc955c]/30 pb-1.5 flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#bc955c]" />
            Identificación de la Empresa (Razón Social)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-medium">
            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[9px] font-bold">Razón Social</label>
              <input
                type="text"
                className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 font-bold bg-[#f5f5f7] cursor-not-allowed"
                value={form.nombre}
                disabled
                title="El nombre de la razón social está validado ante el SNE y no se puede modificar directamente."
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[9px] font-bold">RFC</label>
              <input
                type="text"
                className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 font-bold bg-[#f5f5f7] cursor-not-allowed"
                value={form.rfc}
                disabled
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[9px] font-bold">Folio de Registro SNE</label>
              <input
                type="text"
                className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 font-bold bg-[#f5f5f7] cursor-not-allowed"
                value={form.folioSne}
                disabled
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[9px] font-bold">Sector / Actividad Económica</label>
              <input
                type="text"
                className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 font-medium"
                value={form.sector}
                onChange={e => setForm({ ...form, sector: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[9px] font-bold">Teléfono Corporativo</label>
              <input
                type="text"
                className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 font-medium"
                value={form.telefono}
                onChange={e => setForm({ ...form, telefono: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[9px] font-bold">Correo de la Empresa</label>
              <input
                type="email"
                className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 font-medium"
                value={form.correo}
                onChange={e => setForm({ ...form, correo: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Sección 2: Persona de Contacto & Entrevistas */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-[#235b4e] uppercase tracking-wider border-b border-[#bc955c]/30 pb-1.5 flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#bc955c]" />
            Contactos de Reclutamiento y Entrevistas
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 font-medium">
            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[9px] font-bold">Persona que Solicita</label>
              <input
                type="text"
                className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 font-medium"
                value={form.contactoNombre}
                onChange={e => setForm({ ...form, contactoNombre: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[9px] font-bold">Puesto de la Persona que Solicita</label>
              <input
                type="text"
                className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 font-medium"
                value={form.contactoPuesto}
                onChange={e => setForm({ ...form, contactoPuesto: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[9px] font-bold">Persona que Entrevista</label>
              <input
                type="text"
                className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 font-medium"
                value={form.entrevistaNombre}
                onChange={e => setForm({ ...form, entrevistaNombre: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[9px] font-bold">Puesto de la Persona que Entrevista</label>
              <input
                type="text"
                className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 font-medium"
                value={form.entrevistaPuesto}
                onChange={e => setForm({ ...form, entrevistaPuesto: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[9px] font-bold">Horarios de Entrevista</label>
              <input
                type="text"
                className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 font-medium"
                value={form.horarioEntrevista}
                onChange={e => setForm({ ...form, horarioEntrevista: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[9px] font-bold">Días de Entrevista</label>
              <input
                type="text"
                className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 font-medium"
                value={form.diasEntrevista}
                onChange={e => setForm({ ...form, diasEntrevista: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Sección 3: Domicilio de la Empresa */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-[#235b4e] uppercase tracking-wider border-b border-[#bc955c]/30 pb-1.5 flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#bc955c]" />
            Domicilio Comercial y Ubicación
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-medium">
            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[9px] font-bold">Código Postal (C.P.)</label>
              <div className="relative">
                <input
                  type="text"
                  maxLength={5}
                  placeholder="Ej. 96400"
                  className="w-full border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 font-medium"
                  value={form.cp || ''}
                  onChange={e => setForm({ ...form, cp: e.target.value.replace(/\D/g, '') })}
                />
                {loadingCP && (
                  <span className="absolute right-3 top-3 text-[10px] text-slate-400 font-mono">Buscando...</span>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[9px] font-bold">Calle / Dirección</label>
              <input
                type="text"
                placeholder="Nombre de la calle"
                className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 font-medium"
                value={form.direccion || ''}
                onChange={e => setForm({ ...form, direccion: e.target.value })}
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[9px] font-bold">No. Exterior</label>
              <input
                type="text"
                placeholder="No. Exterior"
                className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 font-medium"
                value={form.numExterior || ''}
                onChange={e => setForm({ ...form, numExterior: e.target.value })}
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[9px] font-bold">Colonia</label>
              <select
                className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 bg-white font-medium cursor-pointer"
                value={form.colonia || ''}
                onChange={e => setForm({ ...form, colonia: e.target.value })}
              >
                {colonias.length === 0 ? (
                  <option value={form.colonia || ''}>{form.colonia || 'Seleccione...'}</option>
                ) : (
                  colonias.map((col, idx) => (
                    <option key={idx} value={col.nombre}>{col.nombre}</option>
                  ))
                )}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[9px] font-bold">Municipio / Alcaldía</label>
              <input
                type="text"
                className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 font-medium bg-[#f5f5f7] cursor-not-allowed"
                value={form.municipio || ''}
                disabled
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[9px] font-bold">Estado</label>
              <input
                type="text"
                className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 font-medium bg-[#f5f5f7] cursor-not-allowed"
                value={form.estado || ''}
                disabled
              />
            </div>
          </div>
        </div>

        {/* Sección 4: Contacto para las Vacantes */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-[#235b4e] uppercase tracking-wider border-b border-[#bc955c]/30 pb-1.5 flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#bc955c]" />
            Contacto de Publicación de Ofertas (Vacantes)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 font-medium">
            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[9px] font-bold">Teléfono de Enlace</label>
              <input
                type="text"
                className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 font-medium"
                value={form.telVacante}
                onChange={e => setForm({ ...form, telVacante: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-slate-500 uppercase text-[9px] font-bold">Correo de Enlace</label>
              <input
                type="email"
                className="border border-gob-border p-2.5 rounded focus:outline-none focus:border-[#4a90e2] text-slate-800 font-medium"
                value={form.correoVacante}
                onChange={e => setForm({ ...form, correoVacante: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Sección BUE */}
        <div className="flex items-center gap-3 p-4 bg-slate-50 border border-slate-200 rounded-md">
          <input
            type="checkbox"
            id="publicarBUE"
            className="h-5 w-5 rounded border-gray-300 text-[#bc955c] focus:ring-[#bc955c] cursor-pointer"
            checked={form.publicarBUE || false}
            onChange={e => setForm({ ...form, publicarBUE: e.target.checked })}
          />
          <div className="flex flex-col">
            <label htmlFor="publicarBUE" className="text-sm font-bold text-slate-800 cursor-pointer">
              Publicar en BUE (Bolsa Única de Empleo)
            </label>
            <span className="text-[10px] text-slate-500 font-mono">
              Al marcar esta casilla, los datos oficiales de esta empresa se enviarán automáticamente a BUE.
            </span>
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-gob-border">
          <button
            type="submit"
            className="bg-[#235b4e] hover:bg-[#1a473d] text-white font-bold text-xs uppercase tracking-wider px-6 py-3 rounded transition-all cursor-pointer shadow-md hover:shadow-lg flex items-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4.5 w-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
            </svg>
            Guardar Cambios de la Empresa
          </button>
        </div>
      </form>
    </div>
  );
}
