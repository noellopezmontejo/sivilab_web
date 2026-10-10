import os

file_path = r'd:\2026\VisualCode\SivilabWeb\frontend\src\services\api.ts'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

new_methods = """
  // ==========================================
  // API endpoints para Prospectos (Call Center)
  // ==========================================
  async insertarProspecto(token: string, data: any) {
    return fetchApi<any>('/callcenter/prospectos', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    });
  },
  async getProspectos(token: string, idConsejeroAsignado?: number, soloActivos: boolean = true) {
    let url = `/callcenter/prospectos?soloActivos=${soloActivos}`;
    if (idConsejeroAsignado) url += `&idConsejeroAsignado=${idConsejeroAsignado}`;
    return fetchApi<any>(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  async registrarInteraccionProspecto(token: string, idProspecto: number, data: any) {
    return fetchApi<any>(`/callcenter/prospectos/${idProspecto}/interacciones`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    });
  },
  async convertirProspecto(token: string, idProspecto: number, idBuscadorConvertido: number) {
    return fetchApi<any>(`/callcenter/prospectos/${idProspecto}/convertir`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ idBuscadorConvertido })
    });
  }
};
"""

content = content.rstrip()
if content.endswith('};'):
    content = content[:-2] + new_methods

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
