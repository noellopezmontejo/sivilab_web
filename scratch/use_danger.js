const fs = require('fs');

function useDangerouslySet(path) {
  let content = fs.readFileSync(path, 'utf8');

  // Replace {stripHtml(item.descripcion)} with dangerouslySetInnerHTML
  content = content.replace(
    />\{stripHtml\(item\.descripcion\)\}<\/p>/g,
    ' dangerouslySetInnerHTML={{ __html: item.descripcion }}></p>'
  );
  
  fs.writeFileSync(path, content, 'utf8');
}

useDangerouslySet('frontend/src/components/SeguimientoCandidato.tsx');
console.log("Done");
