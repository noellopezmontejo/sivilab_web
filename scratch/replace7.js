const fs = require('fs');
let c = fs.readFileSync('frontend/src/components/InscribirEventoModal.tsx', 'utf8');

// Replace state
c = c.replace(
  "const [filtroFecha, setFiltroFecha] = useState<string>('');",
  `const getCurrentMonth = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return \`\${year}-\${month}\`;
  };
  const [filtroFecha, setFiltroFecha] = useState<string>(getCurrentMonth());`
);

// Replace filter logic
c = c.replace(
  `    if (filtroFecha) {
      const eDate = e.fechaEvento ? e.fechaEvento.split('T')[0] : '';
      if (eDate !== filtroFecha) match = false;
    }`,
  `    if (filtroFecha) {
      const eDate = e.fechaEvento ? e.fechaEvento.split('T')[0] : '';
      if (!eDate.startsWith(filtroFecha)) match = false;
    }`
);

// Replace input type and label
c = c.replace(
  `<Calendar className="w-3 h-3" /> Fecha del Evento`,
  `<Calendar className="w-3 h-3" /> Mes del Evento`
);
c = c.replace(
  `type="date"`,
  `type="month"`
);
c = c.replace(
  `title="Limpiar fecha"`,
  `title="Limpiar mes"`
);

fs.writeFileSync('frontend/src/components/InscribirEventoModal.tsx', c);
