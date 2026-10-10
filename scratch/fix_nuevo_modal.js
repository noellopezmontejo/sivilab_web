const fs = require('fs');

const path = 'frontend/src/views/ConsejeroView.tsx';
let content = fs.readFileSync(path, 'utf8');

// 1. Insert Dashboard Gamification rendering
const renderMarker = /{showEditBuscadorModal && proxyBuscador && \(/g;
const renderReplacement = `{showNewBuscadorModal && (
        <NuevoBuscadorModal 
          onClose={() => setShowNewBuscadorModal(false)}
          onSuccess={(nuevoId) => {
             setShowNewBuscadorModal(false);
          }}
        />
      )}

      {showEditBuscadorModal && proxyBuscador && (`;

content = content.replace(renderMarker, renderReplacement);

fs.writeFileSync(path, content, 'utf8');
console.log("Replacement done.");
