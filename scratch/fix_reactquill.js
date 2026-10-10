const fs = require('fs');

function fixReactQuill(path) {
  let content = fs.readFileSync(path, 'utf8');

  // Fix the wrapper class
  content = content.replace(
    /className="bg-white rounded-md border border-slate-300 focus-within:border-\[#bc955c\] focus-within:ring-2 focus-within:ring-\[#bc955c\]\/30 shadow-inner overflow-hidden transition-all flex flex-col \[\&_\.ql-toolbar\]:border-none \[\&_\.ql-toolbar\]:border-b \[\&_\.ql-toolbar\]:border-slate-200 \[\&_\.ql-toolbar\]:bg-slate-50 \[\&_\.ql-container\]:border-none \[\&_\.ql-container\]:h-\[160px\] \[\&_\.ql-container\]:overflow-y-auto \[\&_\.ql-editor\]:text-sm \[\&_\.ql-editor\]:font-medium \[\&_\.ql-editor\]:text-slate-700"/g,
    'className="bg-white rounded-md border border-slate-300 focus-within:border-[#bc955c] focus-within:ring-2 focus-within:ring-[#bc955c]/30 shadow-sm overflow-hidden transition-all [&_.quill]:flex [&_.quill]:flex-col [&_.quill]:h-[180px] [&_.ql-toolbar]:border-none [&_.ql-toolbar]:border-b [&_.ql-toolbar]:border-slate-200 [&_.ql-toolbar]:bg-slate-50 [&_.ql-container]:border-none [&_.ql-container]:flex-1 [&_.ql-container]:overflow-y-auto [&_.ql-editor]:text-sm [&_.ql-editor]:font-medium [&_.ql-editor]:text-slate-700"'
  );

  fs.writeFileSync(path, content, 'utf8');
}

fixReactQuill('frontend/src/views/ConsejeroView.tsx');
console.log("Done");
