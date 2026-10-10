const fs = require('fs');

function fixQuillLayout(path) {
  let content = fs.readFileSync(path, 'utf8');

  // ConsejeroView.tsx
  content = content.replace(
    /className="space-y-1\.5 flex flex-col h-full flex-1 min-h-\[140px\]"/g,
    'className="space-y-1.5 mt-2"'
  );
  content = content.replace(
    /className="flex-1 bg-white rounded-md border border-slate-300 focus-within:border-\[#bc955c\] focus-within:ring-2 focus-within:ring-\[#bc955c\]\/30 shadow-inner overflow-hidden transition-all/g,
    'className="bg-white rounded-md border border-slate-300 focus-within:border-[#bc955c] focus-within:ring-2 focus-within:ring-[#bc955c]/30 shadow-inner overflow-hidden transition-all flex flex-col'
  );
  
  // Actually, I should just make the quill container rigid height:
  content = content.replace(
    /\[&_\.ql-container\]:min-h-\[140px\]/g,
    '[&_.ql-container]:h-[160px] [&_.ql-container]:overflow-y-auto'
  );
  content = content.replace(
    /\[&_\.ql-container\]:min-h-\[100px\]/g,
    '[&_.ql-container]:h-[160px] [&_.ql-container]:overflow-y-auto'
  );

  fs.writeFileSync(path, content, 'utf8');
}

fixQuillLayout('frontend/src/views/ConsejeroView.tsx');
fixQuillLayout('frontend/src/components/CitaExpedienteModal.tsx');

console.log("Done");
