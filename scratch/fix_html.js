const fs = require('fs');
const path = 'frontend/src/views/ConsejeroView.tsx';
let content = fs.readFileSync(path, 'utf8');

const target = `<span className="text-amber-800 font-bold not-italic mb-1 flex items-center gap-1.5 text-[10px] uppercase tracking-wider">
                                  <FileText size={12} /> Observaciones de seguimiento
                                </span>
                                {app.observaciones}`;

const replacement = `<span className="text-amber-800 font-bold not-italic mb-1 flex items-center gap-1.5 text-[10px] uppercase tracking-wider">
                                  <FileText size={12} /> Observaciones de seguimiento
                                </span>
                                <div dangerouslySetInnerHTML={{ __html: app.observaciones }} className="prose prose-sm max-w-none text-slate-700" />`;

content = content.replace(target, replacement);

fs.writeFileSync(path, content, 'utf8');
console.log("Done");
