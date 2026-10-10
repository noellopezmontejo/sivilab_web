const fs = require('fs');

function fixEditObs(path) {
  let content = fs.readFileSync(path, 'utf8');

  // Exact target replacement for the edit textarea
  const targetTextarea = `<textarea \n                                      className="w-full text-xs p-2 border border-slate-300 rounded focus:outline-none focus:border-[#bc955c]"\n                                      value={editObservacionText}\n                                      onChange={(e) => setEditObservacionText(e.target.value)}\n                                      rows={3}\n                                    />`;
  const targetTextareaFallback = `<textarea \r\n                                      className="w-full text-xs p-2 border border-slate-300 rounded focus:outline-none focus:border-[#bc955c]"\r\n                                      value={editObservacionText}\r\n                                      onChange={(e) => setEditObservacionText(e.target.value)}\r\n                                      rows={3}\r\n                                    />`;

  const replacement = `<div className="bg-white rounded border border-slate-300 focus-within:border-[#bc955c] [&_.ql-toolbar]:border-none [&_.ql-toolbar]:border-b [&_.ql-toolbar]:border-slate-200 [&_.ql-container]:border-none [&_.ql-container]:min-h-[80px] [&_.ql-editor]:text-xs">
                                      <ReactQuill 
                                        theme="snow"
                                        modules={quillModules}
                                        value={editObservacionText}
                                        onChange={setEditObservacionText}
                                      />
                                    </div>`;

  if (content.includes(targetTextarea)) {
    content = content.replace(targetTextarea, replacement);
  } else if (content.includes(targetTextareaFallback)) {
    content = content.replace(targetTextareaFallback, replacement);
  } else {
    content = content.replace(
      /<textarea\s+className="w-full text-xs p-2 border border-slate-300 rounded focus:outline-none focus:border-\[#bc955c\]"\s+value=\{editObservacionText\}\s+onChange=\{\(e\) => setEditObservacionText\(e\.target\.value\)\}\s+rows=\{3\}\s*\/>/g,
      replacement
    );
  }
  
  fs.writeFileSync(path, content, 'utf8');
}

fixEditObs('frontend/src/views/ConsejeroView.tsx');
console.log("Done");
