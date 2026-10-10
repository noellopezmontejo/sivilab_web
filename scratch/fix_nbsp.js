const fs = require('fs');

function fixNbsp(file, targetRegex, replacement) {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(targetRegex, replacement);
  fs.writeFileSync(file, content, 'utf8');
}

fixNbsp(
  'frontend/src/views/ConsejeroView.tsx',
  /<div dangerouslySetInnerHTML={{ __html: app\.observaciones }} className="prose prose-sm max-w-none text-slate-700" \/>/g,
  '<div dangerouslySetInnerHTML={{ __html: app.observaciones.replace(/&nbsp;/g, " ") }} className="prose prose-sm max-w-none text-slate-700 whitespace-pre-wrap break-words" />'
);

fixNbsp(
  'frontend/src/components/CitaExpedienteModal.tsx',
  /dangerouslySetInnerHTML={{ __html: obs\.texto }}/g,
  'dangerouslySetInnerHTML={{ __html: obs.texto.replace(/&nbsp;/g, " ") }}'
);

console.log("Done");
