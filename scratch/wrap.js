const fs = require('fs');

function addBreakWords(path) {
  let content = fs.readFileSync(path, 'utf8');

  content = content.replace(
    /className="text-slate-700 whitespace-pre-wrap mt-3 text-sm leading-relaxed"/g,
    'className="text-slate-700 whitespace-pre-wrap mt-3 text-sm leading-relaxed break-words overflow-wrap-anywhere prose prose-sm max-w-none"'
  );
  
  content = content.replace(
    /className="text-sm mb-2" style=\{\{ color: '#374151' \}\}/g,
    'className="text-sm mb-2 break-words overflow-wrap-anywhere prose prose-sm max-w-none" style={{ color: "#374151" }}'
  );

  // Replace item.descripcion with item.descripcion.replace(/&nbsp;/g, ' ') in dangerouslySetInnerHTML
  content = content.replace(
    /dangerouslySetInnerHTML=\{\{ __html: item\.descripcion \}\}/g,
    'dangerouslySetInnerHTML={{ __html: item.descripcion ? item.descripcion.replace(/&nbsp;/g, " ") : "" }}'
  );

  fs.writeFileSync(path, content, 'utf8');
}

addBreakWords('frontend/src/components/SeguimientoCandidato.tsx');
console.log("Done");
