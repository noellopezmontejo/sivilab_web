const fs = require('fs');

function fixSeguimiento(path) {
  let content = fs.readFileSync(path, 'utf8');

  // Helper to strip HTML
  if (!content.includes('const stripHtml =')) {
    content = content.replace(
      'export function SeguimientoCandidato({ token, buscadorId, buscadorNombre, onOpenSeguimiento }: SeguimientoCandidatoProps) {',
      `export function SeguimientoCandidato({ token, buscadorId, buscadorNombre, onOpenSeguimiento }: SeguimientoCandidatoProps) {
  const stripHtml = (html: string) => {
    if (!html) return "";
    const tmp = document.createElement("DIV");
    tmp.innerHTML = html.replace(/&nbsp;/g, ' ');
    return tmp.textContent || tmp.innerText || "";
  };`
    );
  }

  // Replace {item.descripcion} with {stripHtml(item.descripcion)}
  content = content.replace(/>\s*\{item\.descripcion\}\s*<\/p>/g, '>{stripHtml(item.descripcion)}</p>');

  // Also fix PDF view which might have style attribute
  content = content.replace(/<p className="text-sm mb-2" style=\{\{ color: '#374151' \}\}>\{item\.descripcion\}<\/p>/g, 
    '<p className="text-sm mb-2" style={{ color: "#374151" }}>{stripHtml(item.descripcion)}</p>'
  );

  fs.writeFileSync(path, content, 'utf8');
}

fixSeguimiento('frontend/src/components/SeguimientoCandidato.tsx');

console.log("Done");
