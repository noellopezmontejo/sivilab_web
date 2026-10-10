const fs = require('fs');
const filePath = 'frontend/src/services/api.ts';
let content = fs.readFileSync(filePath, 'utf8').trim();

const newMethods = `
  // ==========================================
  // API endpoints para Prospectos (Call Center)
  // ==========================================
  async insertarProspecto(token: string, data: any) {
    return fetchApi<any>('/callcenter/prospectos', {
      method: 'POST',
      headers: { Authorization: \`Bearer \${token}\` },
      body: JSON.stringify(data)
    });
  },
  async getProspectos(token: string, idConsejeroAsignado?: number, soloActivos: boolean = true) {
    let url = \`/callcenter/prospectos?soloActivos=\${soloActivos}\`;
    if (idConsejeroAsignado) url += \`&idConsejeroAsignado=\${idConsejeroAsignado}\`;
    return fetchApi<any>(url, {
      method: 'GET',
      headers: { Authorization: \`Bearer \${token}\` }
    });
  },
  async registrarInteraccionProspecto(token: string, idProspecto: number, data: any) {
    return fetchApi<any>(\`/callcenter/prospectos/\${idProspecto}/interacciones\`, {
      method: 'POST',
      headers: { Authorization: \`Bearer \${token}\` },
      body: JSON.stringify(data)
    });
  },
  async convertirProspecto(token: string, idProspecto: number, idBuscadorConvertido: number) {
    return fetchApi<any>(\`/callcenter/prospectos/\${idProspecto}/convertir\`, {
      method: 'POST',
      headers: { Authorization: \`Bearer \${token}\` },
      body: JSON.stringify({ idBuscadorConvertido })
    });
  }
};
`;

if (content.endsWith('};')) {
    content = content.slice(0, -2) + newMethods;
    fs.writeFileSync(filePath, content, 'utf8');
}
