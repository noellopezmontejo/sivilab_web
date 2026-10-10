const fs = require('fs');

function addQuill(path) {
  let content = fs.readFileSync(path, 'utf8');

  // 1. Add imports if needed
  if (!content.includes("import ReactQuill from 'react-quill-new';")) {
    content = content.replace(
      /import React, \{ useState, useEffect, Fragment \} from 'react';/,
      `import React, { useState, useEffect, Fragment } from 'react';\nimport ReactQuill from 'react-quill-new';\nimport 'react-quill-new/dist/quill.snow.css';`
    );
  }

  // 2. Add quillModules
  if (!content.includes('const quillModules = {')) {
    content = content.replace(
      /const handleOpcionChange = async \(opt: string\) => \{/,
      `const quillModules = {\n  toolbar: [\n    ['bold', 'italic', 'underline', 'strike'],\n    [{ 'list': 'ordered'}, { 'list': 'bullet' }],\n    ['clean']\n  ]\n};\n\n  const handleOpcionChange = async (opt: string) => {`
    );
  }

  // 3. Replace textarea for observaciones precisely
  const targetTextarea = `<textarea
                          value={seguimientoForm.observaciones}
                          onChange={(e) => setSeguimientoForm({...seguimientoForm, observaciones: e.target.value})}
                          className="flex-1 w-full bg-white border border-slate-300 rounded-md p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#bc955c]/40 focus:border-[#bc955c] transition-all shadow-inner placeholder-slate-400 leading-relaxed text-slate-700 font-medium resize-none"
                          placeholder="Escribe aquÃ­ de forma clara y detallada los acuerdos, conclusiones o notas importantes de este seguimiento..."
                        ></textarea>`;
  const targetTextarea2 = `<textarea
                          value={seguimientoForm.observaciones}
                          onChange={(e) => setSeguimientoForm({...seguimientoForm, observaciones: e.target.value})}
                          className="flex-1 w-full bg-white border border-slate-300 rounded-md p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#bc955c]/40 focus:border-[#bc955c] transition-all shadow-inner placeholder-slate-400 leading-relaxed text-slate-700 font-medium resize-none"
                          placeholder="Escribe aquí de forma clara y detallada los acuerdos, conclusiones o notas importantes de este seguimiento..."
                        ></textarea>`;

  const replacement = `<div className="bg-white rounded-md border border-slate-300 focus-within:border-[#bc955c] focus-within:ring-2 focus-within:ring-[#bc955c]/30 shadow-sm overflow-hidden transition-all [&_.quill]:flex [&_.quill]:flex-col [&_.quill]:h-[180px] [&_.ql-toolbar]:border-none [&_.ql-toolbar]:border-b [&_.ql-toolbar]:border-slate-200 [&_.ql-toolbar]:bg-slate-50 [&_.ql-container]:border-none [&_.ql-container]:flex-1 [&_.ql-container]:overflow-y-auto [&_.ql-editor]:text-sm [&_.ql-editor]:font-medium [&_.ql-editor]:text-slate-700">
                          <ReactQuill 
                            theme="snow"
                            modules={quillModules}
                            value={seguimientoForm.observaciones}
                            onChange={(val) => setSeguimientoForm({...seguimientoForm, observaciones: val})}
                            placeholder="Escribe aquí de forma clara y detallada los acuerdos, conclusiones o notas importantes de este seguimiento..."
                          />
                        </div>`;

  if (content.includes(targetTextarea)) {
    content = content.replace(targetTextarea, replacement);
  } else if (content.includes(targetTextarea2)) {
    content = content.replace(targetTextarea2, replacement);
  } else {
    // If exact string not matched, try an exact regex without \s*\S*? across large spans
    content = content.replace(
      /<textarea\s*value=\{seguimientoForm.observaciones\}\s*onChange=\{\(e\) => setSeguimientoForm\(\{...seguimientoForm, observaciones: e\.target\.value\}\)\}\s*className="flex-1 w-full bg-white[^>]*>\s*<\/textarea>/,
      replacement
    );
  }

  // 4. Fix space-y-1.5 flex flex-col h-full flex-1 min-h-[140px]
  content = content.replace(
    /className="space-y-1\.5 flex flex-col h-full flex-1 min-h-\[140px\]"/g,
    'className="space-y-1.5 mt-2"'
  );

  fs.writeFileSync(path, content, 'utf8');
}

addQuill('frontend/src/views/ConsejeroView.tsx');
console.log("Done");
