const fs = require('fs');

function addModulesToQuill(path) {
  let content = fs.readFileSync(path, 'utf8');

  // Define modules in ConsejeroView
  if (!content.includes('const quillModules = {')) {
    content = content.replace(
      /const handleOpcionChange = async \(opt: string\) => \{/,
      `const quillModules = {\n  toolbar: [\n    ['bold', 'italic', 'underline', 'strike'],\n    [{ 'list': 'ordered'}, { 'list': 'bullet' }],\n    ['clean']\n  ]\n};\n\n  const handleOpcionChange = async (opt: string) => {`
    );
  }

  content = content.replace(
    /<ReactQuill \s*theme="snow"\s*value=\{seguimientoForm\.observaciones\}/g,
    '<ReactQuill \n                              theme="snow"\n                              modules={quillModules}\n                              value={seguimientoForm.observaciones}'
  );

  fs.writeFileSync(path, content, 'utf8');
}

addModulesToQuill('frontend/src/views/ConsejeroView.tsx');
console.log("Done");
