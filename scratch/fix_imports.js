const fs = require('fs');

const path = 'frontend/src/views/ConsejeroView.tsx';
let content = fs.readFileSync(path, 'utf8');

const regex = /import {([^}]+)} from 'lucide-react';/;
const match = content.match(regex);

if (match) {
  let imports = match[1];
  const newImports = ['Star', 'Share2', 'EyeOff', 'MoreHorizontal', 'MoreVertical', 'DollarSign'];
  
  newImports.forEach(imp => {
    if (!imports.includes(imp)) {
      imports += `, ${imp}`;
    }
  });

  content = content.replace(regex, `import {${imports}} from 'lucide-react';`);
  fs.writeFileSync(path, content, 'utf8');
  console.log("Imports updated successfully!");
} else {
  console.log("Could not find lucide-react import!");
}
