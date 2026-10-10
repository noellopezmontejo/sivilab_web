const fs = require('fs');
const path = 'frontend/src/views/ConsejeroView.tsx';
let content = fs.readFileSync(path, 'utf8');

// 1. Add import
if (!content.includes("import { createPortal }")) {
    content = content.replace("import React, { useState, useEffect, Fragment } from 'react';", "import React, { useState, useEffect, Fragment } from 'react';\nimport { createPortal } from 'react-dom';");
}

// 2. Change modal start
content = content.replace(
    "{showNewCompanyModal && (",
    "{showNewCompanyModal && createPortal("
);

// 3. Change modal end
// Find the index of "Guardar Empresa"
const guardIndex = content.indexOf('Guardar Empresa');
if (guardIndex !== -1) {
    // Find the next ")}" after Guardar Empresa
    const closeIndex = content.indexOf(')}', guardIndex);
    if (closeIndex !== -1) {
        content = content.substring(0, closeIndex) + ", document.body)} /* portal end */" + content.substring(closeIndex + 2);
    }
}

fs.writeFileSync(path, content, 'utf8');
console.log('Fixed portal in ConsejeroView.tsx');
