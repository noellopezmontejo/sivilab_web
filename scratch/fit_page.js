const fs = require('fs');
let content = fs.readFileSync('frontend/src/components/TalonControlModal.tsx', 'utf8');

// Reduce excessive margins to fit on one page
content = content.replace(/mb-16/g, 'mb-8');
content = content.replace(/mb-12/g, 'mb-6');
content = content.replace(/my-8/g, 'my-6');
content = content.replace(/p-10/g, 'p-8');

// Set print margin to a smaller value
content = content.replace(/margin: 1cm;/g, 'margin: 0.5cm;');

fs.writeFileSync('frontend/src/components/TalonControlModal.tsx', content);
console.log("Margins adjusted to fit single page.");
