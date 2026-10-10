const fs = require('fs');
const path = 'frontend/src/components/NuevoBuscadorModal.tsx';
let content = fs.readFileSync(path, 'utf8');

// 1. Add createPortal import
if (!content.includes("import { createPortal }")) {
    content = content.replace("import React, { useState, useEffect } from 'react';", "import React, { useState, useEffect } from 'react';\nimport { createPortal } from 'react-dom';");
}

// 2. Change return statement
content = content.replace(
    'return (\n      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">',
    'return createPortal(\n      <div className="fixed inset-0 flex items-start justify-center p-4 sm:p-6 overflow-y-auto" style={{ zIndex: 99999 }}>'
);

// 3. Close the portal
const endTag = '    </div>\n  );\n};';
content = content.replace(endTag, '    </div>,\n    document.body\n  );\n};');

fs.writeFileSync(path, content, 'utf8');
console.log('Fixed NuevoBuscadorModal.tsx');
