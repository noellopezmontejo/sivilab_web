const fs = require('fs');
let c = fs.readFileSync('frontend/src/components/SeguimientoCandidato.tsx', 'utf8');

const target = `  useEffect(() => {
    const fetchData = async () => {`;

const replacement = `  const [showLibreModal, setShowLibreModal] = useState(false);
  const [libreText, setLibreText] = useState('');
  const [isSavingLibre, setIsSavingLibre] = useState(false);

  const quillModules = {
    toolbar: [
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      ['clean']
    ]
  };

  const fetchData = async () => {`;

c = c.replace(target, replacement);

const useEff = `      } finally {
        setLoading(false);
      }
    };`;

const useEffRep = `      } finally {
        setLoading(false);
      }
    };
  useEffect(() => {`;

c = c.replace(useEff, useEffRep);

fs.writeFileSync('frontend/src/components/SeguimientoCandidato.tsx', c);
