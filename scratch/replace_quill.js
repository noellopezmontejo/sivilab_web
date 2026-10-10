const fs = require('fs');

function replaceQuill(path, stateVal, stateSet, placeholder) {
  let content = fs.readFileSync(path, 'utf8');

  // Regex to match ReactQuill block
  const quillRegex = new RegExp(`<ReactQuill\\s+value={${stateVal}}\\s+onChange={${stateSet}}\\s+theme="snow"\\s+className="bg-white"\\s+placeholder="${placeholder}"\\s*/>`);
  
  const textareaReplacement = `<textarea
                    value={${stateVal}}
                    onChange={(e) => ${stateSet}(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-md p-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#bc955c] focus:border-[#bc955c]"
                    placeholder="${placeholder}"
                    rows={4}
                  />`;

  content = content.replace(quillRegex, textareaReplacement);
  fs.writeFileSync(path, content, 'utf8');
}

replaceQuill('frontend/src/components/CitaExpedienteModal.tsx', 'newObservacionText', 'setNewObservacionText', 'Escribe el seguimiento aquí...');
replaceQuill('frontend/src/components/CitaExpedienteModal.tsx', 'editObservacionText', 'setEditObservacionText', 'Escribe el seguimiento / observación...');

console.log("Done");
