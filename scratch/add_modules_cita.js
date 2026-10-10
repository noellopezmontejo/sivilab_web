const fs = require('fs');

function addModulesToCita(path) {
  let content = fs.readFileSync(path, 'utf8');

  // Define modules in CitaExpedienteModal
  if (!content.includes('const quillModules = {')) {
    content = content.replace(
      /const handleSaveNewObservacion = async \(\) => \{/,
      `const quillModules = {\n  toolbar: [\n    ['bold', 'italic', 'underline', 'strike'],\n    [{ 'list': 'ordered'}, { 'list': 'bullet' }],\n    ['clean']\n  ]\n};\n\n  const handleSaveNewObservacion = async () => {`
    );
  }

  content = content.replace(
    /<ReactQuill \s*theme="snow"/g,
    '<ReactQuill \n                              theme="snow"\n                              modules={quillModules}'
  );

  fs.writeFileSync(path, content, 'utf8');
}

addModulesToCita('frontend/src/components/CitaExpedienteModal.tsx');
console.log("Done");
