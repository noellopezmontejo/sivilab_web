const fs = require('fs');
let c = fs.readFileSync('frontend/src/components/BuscadorSolicitudModal.tsx', 'utf8');

c = c.replace(
  'isBuscadorView?: boolean;',
  'isBuscadorView?: boolean;\n  isInline?: boolean;'
);

c = c.replace(
  'isBuscadorView = false',
  'isBuscadorView = false,\n  isInline = false'
);

// If isInline, we don't return null if !isOpen
c = c.replace(
  'if (!isOpen) return null;',
  'if (!isOpen && !isInline) return null;'
);

// Replace the main return wrapper
c = c.replace(
  '<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 md:p-5 animate-fade-in text-slate-800">',
  `<div className={isInline ? "animate-fade-in text-slate-800 w-full" : "fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 md:p-5 animate-fade-in text-slate-800"}>`
);

c = c.replace(
  '<div className="bg-white rounded-xl border border-slate-200 w-[95vw] max-w-5xl flex flex-col p-5 md:p-6 space-y-4 shadow-2xl h-[92vh] md:h-[88vh] overflow-hidden">',
  `<div className={isInline ? "bg-white rounded-xl border border-slate-200 w-full flex flex-col p-5 md:p-6 space-y-4 shadow-sm overflow-hidden min-h-[60vh]" : "bg-white rounded-xl border border-slate-200 w-[95vw] max-w-5xl flex flex-col p-5 md:p-6 space-y-4 shadow-2xl h-[92vh] md:h-[88vh] overflow-hidden"}>`
);

// We need to hide the close button in the header if isInline
c = c.replace(
  '<button onClick={onClose} className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600">',
  '{!isInline && (<button onClick={onClose} className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600">'
);
c = c.replace(
  '<XIcon className="w-5 h-5" />\n            </button>',
  '<XIcon className="w-5 h-5" />\n            </button>)}'
);


fs.writeFileSync('frontend/src/components/BuscadorSolicitudModal.tsx', c);
