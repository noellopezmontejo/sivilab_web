const fs = require('fs');

function patchFile(file) {
  let content = fs.readFileSync(file, 'utf8');

  if (content.includes('oklchFixStyles')) {
    console.log(file + ' already patched');
    return;
  }

  const fixStart = `
      // Workaround for html2canvas oklch crash (usually caused by Sonner)
      const oklchFixStyles = [];
      document.querySelectorAll('style').forEach(s => {
        if (s.innerHTML.includes('oklch')) {
          oklchFixStyles.push({ el: s, nextSibling: s.nextSibling, parent: s.parentNode });
          s.parentNode.removeChild(s);
        }
      });
`;
  const fixEnd = `
      // Restore styles
      oklchFixStyles.forEach(item => {
        if (item.parent) {
          if (item.nextSibling) {
            item.parent.insertBefore(item.el, item.nextSibling);
          } else {
            item.parent.appendChild(item.el);
          }
        }
      });
`;

  // For CallCenterProspectosTab.tsx
  if (content.includes("const element = document.getElementById('pdf-prospecto-wrapper');")) {
    content = content.replace(
      /const element = document\.getElementById\('pdf-prospecto-wrapper'\);/,
      fixStart + '\n      const element = document.getElementById(\'pdf-prospecto-wrapper\');'
    );
    content = content.replace(
      /await html2pdf\(\)\.set\(opt\)\.from\(element\)\.save\(\);\s*element\.className = originalClasses;/,
      'await html2pdf().set(opt).from(element).save();\n        element.className = originalClasses;\n' + fixEnd
    );
  }
  
  // For ExpedienteBuscadorModal.tsx
  if (content.includes("const element = document.getElementById('pdf-content-wrapper');")) {
    content = content.replace(
      /const element = document\.getElementById\('pdf-content-wrapper'\);/,
      fixStart + '\n      const element = document.getElementById(\'pdf-content-wrapper\');'
    );
    content = content.replace(
      /await html2pdf\(\)\.set\(opt\)\.from\(element\)\.save\(\);\s*element\.style\.display = 'none';/,
      'await html2pdf().set(opt).from(element).save();\n        element.style.display = \'none\';\n' + fixEnd
    );
  }

  fs.writeFileSync(file, content);
  console.log(file + ' patched');
}

patchFile('frontend/src/components/CallCenterProspectosTab.tsx');
patchFile('frontend/src/components/ExpedienteBuscadorModal.tsx');
