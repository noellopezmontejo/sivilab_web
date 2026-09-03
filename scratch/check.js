const fs = require('fs');

const content = fs.readFileSync('frontend/src/views/ConsejeroView.tsx', 'utf8');
let openBraces = 0;
let openDivs = 0;

for (let i = 0; i < content.length; i++) {
  if (content[i] === '{') openBraces++;
  if (content[i] === '}') openBraces--;
}

console.log('Braces balance:', openBraces);
