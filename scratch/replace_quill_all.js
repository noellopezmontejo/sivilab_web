const fs = require('fs');

function replaceQuill(path) {
  let content = fs.readFileSync(path, 'utf8');

  content = content.replace(
    /<ReactQuill[\s\S]*?value={newObservacionText}[\s\S]*?onChange={setNewObservacionText}[\s\S]*?\/>/,
    `<textarea 
                    value={newObservacionText}
                    onChange={(e) => setNewObservacionText(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-md p-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#bc955c] focus:border-[#bc955c]"
                    placeholder="Escribe el seguimiento aquí..."
                    rows={4}
                  />`
  );

  content = content.replace(
    /<ReactQuill[\s\S]*?value={editObservacionText}[\s\S]*?onChange={setEditObservacionText}[\s\S]*?\/>/,
    `<textarea 
                              value={editObservacionText}
                              onChange={(e) => setEditObservacionText(e.target.value)}
                              className="w-full bg-white border border-slate-300 rounded-md p-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#bc955c] focus:border-[#bc955c]"
                              placeholder="Escribe el seguimiento / observación..."
                              rows={4}
                            />`
  );

  fs.writeFileSync(path, content, 'utf8');
}

replaceQuill('frontend/src/components/CitaExpedienteModal.tsx');

function replaceAppQuill(path) {
    let content = fs.readFileSync(path, 'utf8');

    content = content.replace(
        /<ReactQuill[\s\S]*?value={citaForm.observaciones}[\s\S]*?onChange={\(val\) => setCitaForm\({ \.\.\.citaForm, observaciones: val }\)}[\s\S]*?\/>/,
        `<textarea 
                          value={citaForm.observaciones}
                          onChange={(e) => setCitaForm({ ...citaForm, observaciones: e.target.value })}
                          className="w-full bg-white border border-slate-300 rounded-md p-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#bc955c] focus:border-[#bc955c]"
                          placeholder="Escriba aquí los comentarios adicionales para el consejero..."
                          rows={4}
                        />`
      );

    fs.writeFileSync(path, content, 'utf8');
}

replaceAppQuill('frontend/src/App.tsx');

console.log("Done");
