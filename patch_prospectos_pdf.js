const fs = require('fs');
let content = fs.readFileSync('frontend/src/components/CallCenterProspectosTab.tsx', 'utf8');

// Inject import
if (!content.includes('html2pdf')) {
  content = content.replace("import { Phone, Users, Plus, Calendar, AlertCircle, History } from 'lucide-react';", "import { Phone, Users, Plus, Calendar, AlertCircle, History, Download, FileText } from 'lucide-react';\n// @ts-ignore\nimport html2pdf from 'html2pdf.js';");
}

// Add state for exporting and the print function inside HistorialInteraccionesModal
const printFunction = `
  const [isExporting, setIsExporting] = useState(false);

  const handleDownloadPDF = async () => {
    setIsExporting(true);
    try {
      const element = document.getElementById('pdf-prospecto-wrapper');
      
      const opt = {
        margin:       15,
        filename:     \`Reporte_Prospecto_\${nombreProspecto.replace(/\\s+/g, '_')}.pdf\`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true, letterRendering: true },
        jsPDF:        { unit: 'mm', format: 'letter', orientation: 'portrait' }
      };

      if (element) {
        // Remove styling that limits height or adds scrollbars during PDF gen if necessary
        const originalClasses = element.className;
        element.className = 'bg-white text-black p-8';
        await html2pdf().set(opt).from(element).save();
        element.className = originalClasses;
      }
    } catch (e) {
      console.error("Error generating PDF:", e);
      toast.error('Error al generar el PDF');
    } finally {
      setIsExporting(false);
    }
  };
`;

content = content.replace('const [loading, setLoading] = useState(true);', 'const [loading, setLoading] = useState(true);\n' + printFunction);

const pdfWrapperStart = '<div id="pdf-prospecto-wrapper" className="p-6 overflow-y-auto space-y-4 max-h-[80vh]">';

content = content.replace('<div className="p-6 overflow-y-auto space-y-4">', pdfWrapperStart);

const exportButton = `
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPDF}
              disabled={isExporting}
              className="bg-slate-100/20 text-white hover:bg-slate-100/30 px-3 py-1.5 rounded-md flex items-center gap-1 transition-colors text-xs font-bold border border-white/20"
            >
              <Download size={14} />
              {isExporting ? 'Generando...' : 'Exportar PDF'}
            </button>
            <button onClick={onClose} className="text-white hover:text-red-200 ml-2">X</button>
          </div>
`;
content = content.replace('<button onClick={onClose} className="text-white hover:text-red-200">X</button>', exportButton);

fs.writeFileSync('frontend/src/components/CallCenterProspectosTab.tsx', content);
console.log('CallCenterProspectosTab.tsx patched for PDF export.');
