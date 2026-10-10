const fs = require('fs');

function enrichModal(path) {
  let content = fs.readFileSync(path, 'utf8');

  // 1. Icon color
  content = content.replace(
    /<CheckCircle className="w-4 h-4 text-\[#4a90e2\]" \/>/g,
    '<CheckCircle className="w-4 h-4 text-[#611232]" />'
  );

  // 2. Fecha input style
  content = content.replace(
    /<input[\s\S]*?className="w-full bg-slate-50 border border-slate-200 rounded p-2 text-sm focus:outline-none focus:border-\[#bc955c\] focus:ring-1 focus:ring-\[#bc955c\]"[\s\S]*?\/>/g,
    (match) => {
        if(match.includes('type="date"')) {
            return match.replace(
                'className="w-full bg-slate-50 border border-slate-200 rounded p-2 text-sm focus:outline-none focus:border-[#bc955c] focus:ring-1 focus:ring-[#bc955c]"',
                'className="w-full bg-white border border-slate-300 rounded-md p-2.5 text-sm focus:outline-none focus:border-[#bc955c] focus:ring-2 focus:ring-[#bc955c]/30 shadow-sm transition-all text-slate-700"'
            );
        }
        if(match.includes('value={seguimientoForm.contacto}')) {
             return match.replace(
                'className="w-full bg-slate-50 border border-slate-200 rounded p-2 text-sm focus:outline-none focus:border-[#bc955c] focus:ring-1 focus:ring-[#bc955c]"',
                'className="w-full bg-white border border-slate-300 rounded-md p-2.5 text-sm focus:outline-none focus:border-[#bc955c] focus:ring-2 focus:ring-[#bc955c]/30 shadow-sm transition-all text-slate-700 placeholder-slate-400"'
            );
        }
        return match;
    }
  );

  // 3. Via select style
  content = content.replace(
    /className="w-full bg-slate-50 border border-slate-200 rounded p-2 text-sm focus:outline-none focus:border-\[#bc955c\] focus:ring-1 focus:ring-\[#bc955c\]"/g,
    'className="w-full bg-white border border-slate-300 rounded-md p-2.5 text-sm focus:outline-none focus:border-[#bc955c] focus:ring-2 focus:ring-[#bc955c]/30 shadow-sm transition-all text-slate-700 cursor-pointer"'
  );

  // 4. Observaciones textarea block
  content = content.replace(
    /<div className="space-y-1">\s*<label className="text-xs font-bold text-slate-700 uppercase">Observaciones<\/label>\s*<textarea[\s\S]*?value=\{seguimientoForm.observaciones\}[\s\S]*?onChange=\{\(e\) => setSeguimientoForm\(\{...seguimientoForm, observaciones: e.target.value\}\)\}[\s\S]*?className="w-full bg-slate-50 border border-slate-200 rounded p-2 text-xs focus:outline-none focus:border-\[#bc955c\] focus:ring-1 focus:ring-\[#bc955c\] h-20 resize-none"[\s\S]*?placeholder="Detalles del seguimiento..."[\s\S]*?><\/textarea>\s*<\/div>/,
    `<div className="space-y-1.5 flex flex-col h-full flex-1 min-h-[140px]">
                        <label className="text-[10px] font-bold text-[#611232] uppercase tracking-wider flex items-center gap-1 mb-1">
                          <FileText className="w-3.5 h-3.5 text-[#bc955c]" />
                          Observaciones / Detalles
                        </label>
                        <textarea
                          value={seguimientoForm.observaciones}
                          onChange={(e) => setSeguimientoForm({...seguimientoForm, observaciones: e.target.value})}
                          className="flex-1 w-full bg-white border border-slate-300 rounded-md p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#bc955c]/40 focus:border-[#bc955c] transition-all shadow-inner placeholder-slate-400 leading-relaxed text-slate-700 font-medium resize-none"
                          placeholder="Escribe aquí de forma clara y detallada los acuerdos, conclusiones o notas importantes de este seguimiento..."
                        ></textarea>
                      </div>`
  );

  // 5. Change "Cancelar" and "Guardar" buttons
  content = content.replace(
    /className="border border-slate-300 hover:bg-slate-50 font-bold text-xs uppercase tracking-wider px-4 py-2 rounded transition-all cursor-pointer text-slate-600 bg-white"/g,
    'className="border border-slate-300 hover:bg-slate-100 font-bold text-xs uppercase tracking-wider px-5 py-2.5 rounded-md transition-all cursor-pointer text-slate-600 bg-white shadow-sm hover:shadow"'
  );
  
  content = content.replace(
    /className="bg-\[#611232\] hover:bg-\[#8a1a48\] text-white font-bold text-xs uppercase tracking-wider px-4 py-2 rounded shadow transition-colors cursor-pointer flex items-center gap-2"/g,
    'className="bg-gradient-to-r from-[#611232] to-[#8a1a48] hover:from-[#4a0d26] hover:to-[#611232] text-white font-bold text-xs uppercase tracking-wider px-6 py-2.5 rounded-md shadow-md hover:shadow-lg transition-all cursor-pointer flex items-center gap-2 transform hover:-translate-y-0.5"'
  );

  fs.writeFileSync(path, content, 'utf8');
}

enrichModal('frontend/src/views/ConsejeroView.tsx');
console.log("Done");
