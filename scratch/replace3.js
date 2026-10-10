const fs = require('fs');
let c = fs.readFileSync('frontend/src/components/SeguimientoCandidato.tsx', 'utf8');

const saveFn = `  const getIconForTipo = (tipo: string) => {`;
const saveFnRep = `  const handleSaveLibre = async () => {
    const lastCita = items.find(i => i.tipo.toUpperCase() === 'CITA');
    if (!lastCita || !lastCita.cveAtencion) {
      toast.error('No se encontró una cita reciente para anclar el seguimiento.');
      return;
    }
    if (!libreText || libreText === '<p><br></p>') {
      toast.warning('Por favor, escribe una observación.');
      return;
    }

    setIsSavingLibre(true);
    try {
      await api.addObservacionCita(token, lastCita.cveAtencion, { observacion: libreText });
      toast.success('Seguimiento guardado exitosamente anclado a la última cita.');
      setShowLibreModal(false);
      setLibreText('');
      await fetchData();
    } catch (err) {
      console.error(err);
      toast.error('Error al guardar el seguimiento.');
    } finally {
      setIsSavingLibre(false);
    }
  };

  const getIconForTipo = (tipo: string) => {`;

c = c.replace(saveFn, saveFnRep);

const lastCita = `  const postulaciones = items.filter(item => item.tipo.toUpperCase() === 'POSTULACION');`;
const lastCitaRep = `  const postulaciones = items.filter(item => item.tipo.toUpperCase() === 'POSTULACION');
  const lastCita = items.find(item => item.tipo.toUpperCase() === 'CITA');`;

c = c.replace(lastCita, lastCitaRep);

const btnLocation = `<div className="flex justify-between items-center mb-6 border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#611232] uppercase tracking-wider flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-[#bc955c]" />
                  Ofertas Vinculadas / Postuladas
                </h3>
                <p className="text-sm text-slate-500 font-medium mt-1">
                  Ofertas de empleo a las que el candidato ha sido vinculado o postulado
                </p>
              </div>
            </div>`;

const btnLocationRep = `<div className="flex justify-between items-center mb-6 border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#611232] uppercase tracking-wider flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-[#bc955c]" />
                  Historial y Seguimiento
                </h3>
                <p className="text-sm text-slate-500 font-medium mt-1">
                  Ofertas postuladas y opciones de seguimiento
                </p>
              </div>
              {lastCita && (
                <button 
                  onClick={() => setShowLibreModal(true)}
                  className="bg-[#611232] text-white px-4 py-2 rounded-md font-bold text-xs uppercase tracking-wider hover:bg-[#821843] transition-colors flex items-center gap-2 shadow-sm"
                >
                  <MessageSquarePlus className="w-4 h-4" />
                  Seguimiento Libre
                </button>
              )}
            </div>
            
            {/* Modal Inline Seguimiento Libre */}
            {showLibreModal && (
              <div className="mb-8 p-5 bg-white border-2 border-[#bc955c] rounded-xl shadow-md animate-fade-in relative">
                <button onClick={() => setShowLibreModal(false)} className="absolute top-3 right-3 text-slate-400 hover:text-slate-700">
                  <X className="w-5 h-5" />
                </button>
                <h4 className="text-sm font-bold text-[#611232] uppercase tracking-wider mb-3">Registrar Seguimiento a Ãltima Cita</h4>
                <div className="mb-4">
                  <ReactQuill 
                    theme="snow"
                    value={libreText}
                    onChange={setLibreText}
                    modules={quillModules}
                    placeholder="Escribe el seguimiento o reporte del candidato aquÃ­..."
                    className="bg-white [&_.ql-editor]:min-h-[120px] [&_.ql-editor]:text-sm"
                  />
                </div>
                <div className="flex justify-end">
                  <button 
                    onClick={handleSaveLibre}
                    disabled={isSavingLibre}
                    className="bg-[#bc955c] hover:bg-[#a07c4c] text-white px-5 py-2 rounded font-bold text-xs uppercase tracking-wider transition-colors disabled:opacity-50 flex items-center gap-2"
                  >
                    {isSavingLibre ? 'Guardando...' : 'Guardar Seguimiento'}
                  </button>
                </div>
              </div>
            )}`;

c = c.replace(btnLocation, btnLocationRep);

fs.writeFileSync('frontend/src/components/SeguimientoCandidato.tsx', c);
