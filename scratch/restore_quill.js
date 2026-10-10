const fs = require('fs');

function addReactQuillImport(path) {
  let content = fs.readFileSync(path, 'utf8');
  if (!content.includes('import ReactQuill from \'react-quill-new\';')) {
    content = content.replace(
      'import React, { useState, useEffect, Fragment } from \'react\';',
      `import React, { useState, useEffect, Fragment } from 'react';\nimport ReactQuill from 'react-quill-new';\nimport 'react-quill-new/dist/quill.snow.css';`
    );
    fs.writeFileSync(path, content, 'utf8');
  }
}

function restoreReactQuillConsejero(path) {
  let content = fs.readFileSync(path, 'utf8');

  // For the Seguimiento Modal
  content = content.replace(
    /<textarea[\s\S]*?value=\{seguimientoForm.observaciones\}[\s\S]*?onChange=\{\(e\) => setSeguimientoForm\(\{...seguimientoForm, observaciones: e.target.value\}\)\}[\s\S]*?className="flex-1 w-full bg-white border border-slate-300 rounded-md p-3 text-sm focus:outline-none focus:ring-2 focus:ring-\[#bc955c\]\/40 focus:border-\[#bc955c\] transition-all shadow-inner placeholder-slate-400 leading-relaxed text-slate-700 font-medium resize-none"[\s\S]*?placeholder="Escribe aquÃ de forma clara y detallada los acuerdos, conclusiones o notas importantes de este seguimiento..."[\s\S]*?><\/textarea>/,
    `<div className="flex-1 bg-white rounded-md border border-slate-300 focus-within:border-[#bc955c] focus-within:ring-2 focus-within:ring-[#bc955c]/30 shadow-inner overflow-hidden transition-all [&_.ql-toolbar]:border-none [&_.ql-toolbar]:border-b [&_.ql-toolbar]:border-slate-200 [&_.ql-toolbar]:bg-slate-50 [&_.ql-container]:border-none [&_.ql-container]:h-[100px] [&_.ql-editor]:text-sm [&_.ql-editor]:font-medium [&_.ql-editor]:text-slate-700">
                          <ReactQuill 
                            theme="snow"
                            value={seguimientoForm.observaciones}
                            onChange={(val) => setSeguimientoForm({...seguimientoForm, observaciones: val})}
                            placeholder="Escribe aquí de forma clara y detallada los acuerdos, conclusiones o notas importantes de este seguimiento..."
                          />
                        </div>`
  );

  // For the timeline edit inside Seguimiento Modal (editObservacionText)
  content = content.replace(
    /<textarea[\s\S]*?className="w-full text-xs p-2 border border-slate-300 rounded focus:outline-none focus:border-\[#bc955c\]"[\s\S]*?value=\{editObservacionText\}[\s\S]*?onChange=\{\(e\) => setEditObservacionText\(e.target.value\)\}[\s\S]*?rows=\{3\}[\s\S]*?\/>/,
    `<div className="bg-white rounded border border-slate-300 focus-within:border-[#bc955c] [&_.ql-toolbar]:border-none [&_.ql-toolbar]:border-b [&_.ql-toolbar]:border-slate-200 [&_.ql-container]:border-none [&_.ql-container]:min-h-[80px] [&_.ql-editor]:text-xs">
                                      <ReactQuill 
                                        theme="snow"
                                        value={editObservacionText}
                                        onChange={setEditObservacionText}
                                      />
                                    </div>`
  );

  fs.writeFileSync(path, content, 'utf8');
}

function restoreReactQuillCita(path) {
  let content = fs.readFileSync(path, 'utf8');
  if (!content.includes('import ReactQuill from \'react-quill-new\';')) {
    content = content.replace(
      'import React, { useState } from \'react\';',
      `import React, { useState } from 'react';\nimport ReactQuill from 'react-quill-new';\nimport 'react-quill-new/dist/quill.snow.css';`
    );
  }

  content = content.replace(
    /<textarea[\s\S]*?value=\{newObservacionText\}[\s\S]*?onChange=\{\(e\) => setNewObservacionText\(e.target.value\)\}[\s\S]*?className="w-full bg-white border border-slate-300 rounded-md p-3 text-sm focus:outline-none focus:ring-1 focus:ring-\[#bc955c\] focus:border-\[#bc955c\]"[\s\S]*?placeholder="Escribe el seguimiento aquí..."[\s\S]*?rows=\{4\}[\s\S]*?\/>/,
    `<div className="bg-white rounded-md border border-slate-300 focus-within:border-[#bc955c] focus-within:ring-1 focus-within:ring-[#bc955c] [&_.ql-toolbar]:border-none [&_.ql-toolbar]:border-b [&_.ql-toolbar]:border-slate-200 [&_.ql-container]:border-none [&_.ql-container]:min-h-[100px] [&_.ql-editor]:text-sm">
                    <ReactQuill 
                      theme="snow"
                      value={newObservacionText}
                      onChange={setNewObservacionText}
                      placeholder="Escribe el seguimiento aquí..."
                    />
                  </div>`
  );

  content = content.replace(
    /<textarea[\s\S]*?value=\{editObservacionText\}[\s\S]*?onChange=\{\(e\) => setEditObservacionText\(e.target.value\)\}[\s\S]*?className="w-full bg-white border border-slate-300 rounded-md p-3 text-sm focus:outline-none focus:ring-1 focus:ring-\[#bc955c\] focus:border-\[#bc955c\]"[\s\S]*?placeholder="Escribe el seguimiento \/ observación..."[\s\S]*?rows=\{4\}[\s\S]*?\/>/,
    `<div className="bg-white rounded-md border border-slate-300 focus-within:border-[#bc955c] focus-within:ring-1 focus-within:ring-[#bc955c] [&_.ql-toolbar]:border-none [&_.ql-toolbar]:border-b [&_.ql-toolbar]:border-slate-200 [&_.ql-container]:border-none [&_.ql-container]:min-h-[100px] [&_.ql-editor]:text-sm">
                              <ReactQuill 
                                theme="snow"
                                value={editObservacionText}
                                onChange={setEditObservacionText}
                                placeholder="Escribe el seguimiento / observación..."
                              />
                            </div>`
  );
  
  fs.writeFileSync(path, content, 'utf8');
}

addReactQuillImport('frontend/src/views/ConsejeroView.tsx');
restoreReactQuillConsejero('frontend/src/views/ConsejeroView.tsx');
restoreReactQuillCita('frontend/src/components/CitaExpedienteModal.tsx');

console.log("Done");
