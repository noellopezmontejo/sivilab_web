const fs = require('fs');

const path = 'frontend/src/views/ConsejeroView.tsx';
let content = fs.readFileSync(path, 'utf8');

const startStr = '{showNewCompanyModal && (';
const startIndex = content.indexOf(startStr);

if (startIndex === -1) {
    console.error('Could not find start.');
    process.exit(1);
}

const marker = 'Guardar Empresa';
const markerIndex = content.indexOf(marker, startIndex);
if (markerIndex === -1) {
    console.error('Could not find marker.');
    process.exit(1);
}

// Find the end of the modal which is the first ')}' after the marker
let endIndex = content.indexOf(')}', markerIndex);
if (endIndex === -1) {
    console.error('Could not find end.');
    process.exit(1);
}
endIndex += 2; // include the ')}'

const replacement = `{showNewCompanyModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto text-slate-800 text-left font-sans transition-all duration-300">
          <div className="bg-white rounded-2xl max-w-4xl w-full shadow-[0_20px_50px_rgba(0,0,0,0.15)] my-8 relative overflow-hidden flex flex-col transform transition-all border border-slate-100">
            {/* Header decorativo superior */}
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#bc955c] via-[#611232] to-[#bc955c]"></div>
            
            {/* Título de Cabecera */}
            <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-gradient-to-b from-slate-50/50 to-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#f8f0e3] to-white border border-[#bc955c]/20 flex items-center justify-center shadow-sm">
                  <Building2 className="w-5 h-5 text-[#8b1832]" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-800 tracking-tight">Registrar Nueva Empresa</h3>
                  <p className="text-xs text-slate-500 mt-0.5 font-medium">Complete los datos generales y de reclutamiento</p>
                </div>
              </div>
              <button 
                onClick={() => setShowNewCompanyModal(false)}
                className="w-8 h-8 rounded-full bg-slate-50 border border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors"
                title="Cerrar"
              >
                <span className="text-lg leading-none">&times;</span>
              </button>
            </div>

            <form onSubmit={handleCreateEmpresaSubmit} className="flex-1 flex flex-col">
              <div className="px-8 py-6 space-y-8 bg-slate-50/30">
                {/* Sección 1: Datos Generales */}
                <div>
                  <h4 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-[#611232]/10 text-[#611232] flex items-center justify-center text-xs">1</span>
                    Datos Generales
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
                    {/* Folio SIISNE */}
                    <div className="flex flex-col gap-1.5 md:col-span-2 group">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider group-focus-within:text-[#611232] transition-colors">Folio SIISNE</label>
                      <input
                        type="text"
                        placeholder="Ingrese Folio SIISNE"
                        className="w-full bg-white border border-slate-200 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#bc955c]/30 focus:border-[#bc955c] text-sm text-slate-700 shadow-sm transition-all"
                        value={newCompanyForm.folioSIISNE}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, folioSIISNE: e.target.value })}
                      />
                    </div>

                    {/* Nombre */}
                    <div className="flex flex-col gap-1.5 md:col-span-2 group">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider group-focus-within:text-[#611232] transition-colors">Nombre / Razón Social <span className="text-red-500">*</span></label>
                      <input
                        type="text"
                        required
                        placeholder="Ingrese Nombre de la Empresa"
                        className="w-full bg-white border border-slate-200 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#bc955c]/30 focus:border-[#bc955c] text-sm text-slate-700 shadow-sm transition-all"
                        value={newCompanyForm.nombre}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, nombre: e.target.value })}
                      />
                    </div>

                    {/* RFC */}
                    <div className="flex flex-col gap-1.5 group">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider group-focus-within:text-[#611232] transition-colors">RFC <span className="text-red-500">*</span></label>
                      <input
                        type="text"
                        required
                        placeholder="Ingrese RFC"
                        maxLength={13}
                        className="w-full bg-white border border-slate-200 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#bc955c]/30 focus:border-[#bc955c] text-sm text-slate-700 shadow-sm uppercase transition-all"
                        value={newCompanyForm.rfc}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, rfc: e.target.value.toUpperCase() })}
                      />
                    </div>

                    {/* Password */}
                    <div className="flex flex-col gap-1.5 group">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider group-focus-within:text-[#611232] transition-colors">Password Acceso <span className="text-red-500">*</span></label>
                      <input
                        type="text"
                        required
                        placeholder="Contraseña para la Empresa"
                        className="w-full bg-white border border-slate-200 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#bc955c]/30 focus:border-[#bc955c] text-sm text-slate-700 shadow-sm transition-all"
                        value={newCompanyForm.password}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, password: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <div className="w-full h-px bg-slate-200/60"></div>

                {/* Sección 2: Contacto y Ubicación */}
                <div>
                  <h4 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-[#bc955c]/10 text-[#8b1832] flex items-center justify-center text-xs">2</span>
                    Ubicación y Contacto
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
                    {/* CP */}
                    <div className="flex flex-col gap-1.5 group">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider group-focus-within:text-[#611232] transition-colors">Código Postal (C.P.)</label>
                      <div className="relative">
                        <input
                          type="text"
                          maxLength={5}
                          placeholder="Ej. 96400"
                          className="w-full bg-white border border-slate-200 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#bc955c]/30 focus:border-[#bc955c] text-sm text-slate-700 shadow-sm transition-all"
                          value={newCompanyForm.codigoPostal || ''}
                          onChange={e => setNewCompanyForm({ ...newCompanyForm, codigoPostal: e.target.value.replace(/\\D/g, '') })}
                        />
                        {loadingNewCompanyCP && (
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-medium">Buscando...</span>
                        )}
                      </div>
                    </div>

                    {/* Colonia */}
                    <div className="flex flex-col gap-1.5 group">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider group-focus-within:text-[#611232] transition-colors">Colonia</label>
                      {newCompanyColonias.length === 0 ? (
                        <input
                          type="text"
                          placeholder="Escriba la colonia"
                          className="w-full bg-slate-100/50 border border-slate-200 p-3 rounded-xl text-sm text-slate-500 cursor-not-allowed"
                          disabled
                        />
                      ) : (
                        <select
                          className="w-full bg-white border border-slate-200 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#bc955c]/30 focus:border-[#bc955c] text-sm text-slate-700 shadow-sm transition-all"
                          value={newCompanyForm.cveLocalidad || ''}
                          onChange={e => setNewCompanyForm({ ...newCompanyForm, cveLocalidad: Number(e.target.value) })}
                        >
                          <option value="">Seleccione Colonia</option>
                          {newCompanyColonias.map((col: any) => (
                            <option key={col.id} value={col.id}>{col.nombre}</option>
                          ))}
                        </select>
                      )}
                    </div>

                    {/* Calle */}
                    <div className="flex flex-col gap-1.5 group md:col-span-2">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider group-focus-within:text-[#611232] transition-colors">Calle</label>
                      <input
                        type="text"
                        placeholder="Nombre de la calle"
                        className="w-full bg-white border border-slate-200 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#bc955c]/30 focus:border-[#bc955c] text-sm text-slate-700 shadow-sm transition-all"
                        value={newCompanyForm.calle || ''}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, calle: e.target.value })}
                      />
                    </div>

                    {/* No Interior / Exterior */}
                    <div className="flex flex-col gap-1.5 group">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider group-focus-within:text-[#611232] transition-colors">No. Interior (Opcional)</label>
                      <input
                        type="text"
                        placeholder="No. Interior"
                        className="w-full bg-white border border-slate-200 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#bc955c]/30 focus:border-[#bc955c] text-sm text-slate-700 shadow-sm transition-all"
                        value={newCompanyForm.numInterior || ''}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, numInterior: e.target.value })}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5 group">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider group-focus-within:text-[#611232] transition-colors">No. Exterior</label>
                      <input
                        type="text"
                        placeholder="No. Exterior"
                        className="w-full bg-white border border-slate-200 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#bc955c]/30 focus:border-[#bc955c] text-sm text-slate-700 shadow-sm transition-all"
                        value={newCompanyForm.numExterior || ''}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, numExterior: e.target.value })}
                      />
                    </div>

                    {/* Teléfono */}
                    <div className="flex flex-col gap-1.5 group">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider group-focus-within:text-[#611232] transition-colors">Teléfono <span className="text-red-500">*</span></label>
                      <input
                        type="text"
                        required
                        placeholder="10 dígitos"
                        className="w-full bg-white border border-slate-200 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#bc955c]/30 focus:border-[#bc955c] text-sm text-slate-700 shadow-sm transition-all"
                        value={newCompanyForm.telefono}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, telefono: e.target.value })}
                      />
                    </div>

                    {/* Email */}
                    <div className="flex flex-col gap-1.5 group">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider group-focus-within:text-[#611232] transition-colors">Email <span className="text-red-500">*</span></label>
                      <input
                        type="email"
                        required
                        placeholder="correo@empresa.com"
                        className="w-full bg-white border border-slate-200 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#bc955c]/30 focus:border-[#bc955c] text-sm text-slate-700 shadow-sm transition-all"
                        value={newCompanyForm.email}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, email: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <div className="w-full h-px bg-slate-200/60"></div>

                {/* Sección 3: Datos de Reclutamiento */}
                <div>
                  <h4 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-[#611232]/10 text-[#611232] flex items-center justify-center text-xs">3</span>
                    Datos de Operación y Reclutamiento
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
                    {/* Actividad Econo. */}
                    <div className="flex flex-col gap-1.5 group">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider group-focus-within:text-[#611232] transition-colors">Actividad Económica</label>
                      <select
                        className="w-full bg-white border border-slate-200 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#bc955c]/30 focus:border-[#bc955c] text-sm text-slate-700 shadow-sm transition-all"
                        value={newCompanyForm.cveActividad}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, cveActividad: Number(e.target.value) })}
                      >
                        <option value={1}>Agricultura, Ganadería, Silvicultura, Caza y Pesca</option>
                        <option value={2}>Industrias Extractivas</option>
                        <option value={3}>Industrias de Transformación</option>
                        <option value={4}>Construcción</option>
                        <option value={5}>Electricidad, Gas y Agua</option>
                        <option value={6}>Comercio</option>
                        <option value={7}>Transportes, Comunicaciones y Servicios</option>
                      </select>
                    </div>

                    {/* No Trabajadores */}
                    <div className="flex flex-col gap-1.5 group">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider group-focus-within:text-[#611232] transition-colors">No. de Trabajadores</label>
                      <select
                        className="w-full bg-white border border-slate-200 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#bc955c]/30 focus:border-[#bc955c] text-sm text-slate-700 shadow-sm transition-all"
                        value={newCompanyForm.cveNoTrab}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, cveNoTrab: Number(e.target.value) })}
                      >
                        <option value={1}>1 a 10 trabajadores</option>
                        <option value={2}>11 a 50 trabajadores</option>
                        <option value={3}>51 a 250 trabajadores</option>
                        <option value={4}>Más de 250 trabajadores</option>
                      </select>
                    </div>

                    {/* Solicita Servicio & Puesto */}
                    <div className="flex flex-col gap-1.5 group">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider group-focus-within:text-[#611232] transition-colors">Solicita Servicio (Nombre)</label>
                      <input
                        type="text"
                        placeholder="Nombre del Solicitante"
                        className="w-full bg-white border border-slate-200 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#bc955c]/30 focus:border-[#bc955c] text-sm text-slate-700 shadow-sm transition-all"
                        value={newCompanyForm.psServicio}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, psServicio: e.target.value })}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5 group">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider group-focus-within:text-[#611232] transition-colors">Puesto (Solicita)</label>
                      <input
                        type="text"
                        placeholder="Puesto del Solicitante"
                        className="w-full bg-white border border-slate-200 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#bc955c]/30 focus:border-[#bc955c] text-sm text-slate-700 shadow-sm transition-all"
                        value={newCompanyForm.puestoPSS}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, puestoPSS: e.target.value })}
                      />
                    </div>

                    {/* Entrevista & Puesto */}
                    <div className="flex flex-col gap-1.5 group">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider group-focus-within:text-[#611232] transition-colors">Entrevista (Nombre)</label>
                      <input
                        type="text"
                        placeholder="Nombre del Entrevistador"
                        className="w-full bg-white border border-slate-200 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#bc955c]/30 focus:border-[#bc955c] text-sm text-slate-700 shadow-sm transition-all"
                        value={newCompanyForm.entrevistador}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, entrevistador: e.target.value })}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5 group">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider group-focus-within:text-[#611232] transition-colors">Puesto (Entrevista)</label>
                      <input
                        type="text"
                        placeholder="Puesto del Entrevistador"
                        className="w-full bg-white border border-slate-200 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#bc955c]/30 focus:border-[#bc955c] text-sm text-slate-700 shadow-sm transition-all"
                        value={newCompanyForm.puestoEntr}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, puestoEntr: e.target.value })}
                      />
                    </div>

                    {/* Hrio. Entrevista & Días Entrevista */}
                    <div className="flex flex-col gap-1.5 group">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider group-focus-within:text-[#611232] transition-colors">Hrio. Entrevista</label>
                      <input
                        type="text"
                        placeholder="Ej. 09:00 a 14:00"
                        className="w-full bg-white border border-slate-200 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#bc955c]/30 focus:border-[#bc955c] text-sm text-slate-700 shadow-sm transition-all"
                        value={newCompanyForm.horarioEntr}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, horarioEntr: e.target.value })}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5 group">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider group-focus-within:text-[#611232] transition-colors">Días Entrevista</label>
                      <input
                        type="text"
                        placeholder="Ej. Lunes a Viernes"
                        className="w-full bg-white border border-slate-200 p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#bc955c]/30 focus:border-[#bc955c] text-sm text-slate-700 shadow-sm transition-all"
                        value={newCompanyForm.diaEntr}
                        onChange={e => setNewCompanyForm({ ...newCompanyForm, diaEntr: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Acciones */}
              <div className="px-8 py-5 border-t border-slate-100 bg-white flex justify-end gap-3 rounded-b-2xl">
                <button
                  type="button"
                  onClick={() => setShowNewCompanyModal(false)}
                  className="px-6 py-2.5 rounded-xl border border-slate-300 text-slate-600 font-bold text-xs uppercase tracking-wider hover:bg-slate-50 hover:text-slate-800 transition-all focus:outline-none focus:ring-2 focus:ring-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#611232] to-[#8b1832] text-white font-bold text-xs uppercase tracking-wider shadow-md shadow-[#611232]/20 hover:shadow-lg hover:shadow-[#611232]/30 hover:-translate-y-0.5 transition-all focus:outline-none focus:ring-2 focus:ring-[#bc955c]"
                >
                  Guardar Empresa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}`;

const newContent = content.substring(0, startIndex) + replacement + content.substring(endIndex);
fs.writeFileSync(path, newContent, 'utf8');
console.log('Done!');
