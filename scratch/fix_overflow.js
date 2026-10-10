const fs = require('fs');
const path = 'frontend/src/components/CitaExpedienteModal.tsx';
let content = fs.readFileSync(path, 'utf8');

const target = 'className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed quill-content [&_p]:m-0 [&_ul]:pl-4 [&_ul]:list-disc [&_ol]:pl-4 [&_ol]:list-decimal"';
const replacement = 'className="text-sm text-slate-700 whitespace-pre-wrap break-words overflow-wrap-anywhere leading-relaxed quill-content [&_p]:m-0 [&_ul]:pl-4 [&_ul]:list-disc [&_ol]:pl-4 [&_ol]:list-decimal"';

content = content.replace(target, replacement);

fs.writeFileSync(path, content, 'utf8');
console.log("Done");
