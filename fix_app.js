const fs = require('fs');
let app = fs.readFileSync('frontend/src/App.tsx', 'utf8');

// Replace footer link
const linkTarget = '<a href="#" className="hover:text-white/80 hover:underline transition-all">\n              Aviso de privacidad\n            </a>';
const linkReplacement = '<button onClick={(e) => { e.preventDefault(); setShowPrivacyModal(true); }} className="hover:text-white/80 hover:underline transition-all outline-none">\n              Aviso de privacidad\n            </button>';
app = app.replace(linkTarget, linkReplacement);

// Add modal before last closing div in AppContent
const modalUI = \
      {showPrivacyModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4">
          <div className="bg-[#f5f5f7] rounded-xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col relative animate-fade-in">
            <div className="bg-gradient-to-r from-[#611232] to-[#7a163e] p-6 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-8 h-8 text-[#bc955c]" />
                <h2 className="text-2xl font-black text-white">Avisos de Privacidad</h2>
              </div>
              <button onClick={() => setShowPrivacyModal(false)} className="text-white/80 hover:text-white font-bold text-sm tracking-widest outline-none">
                CERRAR ?
              </button>
            </div>
            <div className="p-8 overflow-y-auto max-h-[80vh]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-white border-l-4 border-[#611232] shadow-md hover:shadow-lg transition-all p-8 rounded-r-xl flex flex-col justify-between">
                  <div>
                    <p className="text-[#bc955c] text-xs font-bold uppercase tracking-widest mb-3">Aviso de Privacidad</p>
                    <h3 className="text-slate-800 font-extrabold text-sm mb-4 leading-relaxed">
                      PERSONAS BUSCADORAS DE TRABAJO EN EL SERVICIO NACIONAL DE EMPLEO
                    </h3>
                    <p className="text-slate-600 text-sm mb-8 leading-relaxed">
                      Si deseas conocer nuestros avisos de privacidad, simplificado e integral, los podrás consultar en el portal oficial.
                    </p>
                  </div>
                  <a 
                    href="https://www.gob.mx/stps/documentos/programa-de-apoyo-al-empleo" 
                    target="_blank" 
                    rel="noreferrer"
                    className="inline-flex items-center justify-center bg-slate-50 hover:bg-slate-100 text-[#611232] font-bold text-xs py-3 px-6 rounded-lg transition-colors border border-slate-200 w-full uppercase tracking-wider"
                  >
                    Consultar Aviso
                  </a>
                </div>

                <div className="bg-white border-l-4 border-[#bc955c] shadow-md hover:shadow-lg transition-all p-8 rounded-r-xl flex flex-col justify-between">
                  <div>
                    <p className="text-[#bc955c] text-xs font-bold uppercase tracking-widest mb-3">Aviso de Privacidad</p>
                    <h3 className="text-slate-800 font-extrabold text-sm mb-4 leading-relaxed">
                      PERSONAS EMPLEADORAS: FÍSICAS CON ACTIVIDAD EMPRESARIAL O MORALES EN EL SERVICIO NACIONAL DE EMPLEO
                    </h3>
                    <p className="text-slate-600 text-sm mb-8 leading-relaxed">
                      Si deseas conocer nuestros avisos de privacidad, simplificado e integral, los podrás consultar en el portal oficial.
                    </p>
                  </div>
                  <a 
                    href="https://www.gob.mx/stps/documentos/programa-de-apoyo-al-empleo" 
                    target="_blank" 
                    rel="noreferrer"
                    className="inline-flex items-center justify-center bg-slate-50 hover:bg-slate-100 text-[#611232] font-bold text-xs py-3 px-6 rounded-lg transition-colors border border-slate-200 w-full uppercase tracking-wider"
                  >
                    Consultar Aviso
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
\;
app = app.replace('    </div>\\r\\n  );\\r\\n}', modalUI);
app = app.replace('    </div>\\n  );\\n}', modalUI); // in case line endings are LF

fs.writeFileSync('frontend/src/App.tsx', app);
console.log('App.tsx updated');
