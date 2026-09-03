import { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { api } from '../services/api';
import Swal from 'sweetalert2';

export default function BuzonBueView() {
  const { token } = useAppContext();
  const [activeTab, setActiveTab] = useState<'empresas' | 'vacantes' | 'solicitantes'>('empresas');

  const [empresas, setEmpresas] = useState<any[]>([]);
  const [vacantes, setVacantes] = useState<any[]>([]);
  const [solicitantes, setSolicitantes] = useState<any[]>([]);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    try {
      if (activeTab === 'empresas') {
        const data = await api.getBuzonEmpresas(token!);
        setEmpresas(data);
      } else if (activeTab === 'vacantes') {
        const data = await api.getBuzonVacantes(token!);
        setVacantes(data);
      } else if (activeTab === 'solicitantes') {
        const data = await api.getBuzonSolicitantes(token!);
        setSolicitantes(data);
      }
    } catch (err: any) {
      console.error("Error cargando buzón:", err);
      Swal.fire('Error', 'No se pudieron cargar los datos del buzón', 'error');
    }
  };

  const handleUpdateStatus = async (id: number, estatus: string) => {
    try {
      if (activeTab === 'empresas') {
        await api.updateBuzonEmpresa(token!, id, estatus);
      } else if (activeTab === 'vacantes') {
        await api.updateBuzonVacante(token!, id, estatus);
      } else if (activeTab === 'solicitantes') {
        await api.updateBuzonSolicitante(token!, id, estatus);
      }
      Swal.fire('Éxito', `Registro marcado como ${estatus}`, 'success');
      loadData();
    } catch (err: any) {
      console.error("Error actualizando estatus:", err);
      Swal.fire('Error', 'No se pudo actualizar el estatus', 'error');
    }
  };

  const renderTable = () => {
    let items: any[] = [];
    if (activeTab === 'empresas') items = empresas;
    else if (activeTab === 'vacantes') items = vacantes;
    else if (activeTab === 'solicitantes') items = solicitantes;

    if (items.length === 0) {
      return <div className="alert alert-info">No hay registros pendientes.</div>;
    }

    return (
      <div className="table-responsive">
        <table className="table table-hover table-striped">
          <thead className="table-dark">
            <tr>
              <th>ID (SIVILAB)</th>
              <th>ID (BUE)</th>
              <th>Referencia</th>
              <th>Estatus</th>
              <th>JSON (Vista Previa)</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {items.map(item => (
              <tr key={item.id}>
                <td>{item.id}</td>
                <td>{item.idBue}</td>
                <td>{item.referencia}</td>
                <td>
                  <span className={`badge bg-${item.estatus === 'Pendiente' ? 'warning text-dark' : (item.estatus === 'Aprobado' ? 'success' : 'danger')}`}>
                    {item.estatus}
                  </span>
                </td>
                <td>
                  <button className="btn btn-sm btn-secondary" onClick={() => {
                    Swal.fire({
                      title: 'JSON Data',
                      html: `<pre style="text-align:left; font-size:12px;">${JSON.stringify(JSON.parse(item.jsonData), null, 2)}</pre>`,
                      width: '80%'
                    });
                  }}>Ver JSON</button>
                </td>
                <td>
                  <button className="btn btn-sm btn-success me-2" onClick={() => handleUpdateStatus(item.id, 'Aprobado')}>Aprobar</button>
                  <button className="btn btn-sm btn-danger" onClick={() => handleUpdateStatus(item.id, 'Rechazado')}>Rechazar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="container mt-4">
      <h2 className="mb-4">Buzón de BUE (Validación)</h2>
      <ul className="nav nav-tabs mb-4">
        <li className="nav-item">
          <button className={`nav-link ${activeTab === 'empresas' ? 'active' : ''}`} onClick={() => setActiveTab('empresas')}>
            Empresas
          </button>
        </li>
        <li className="nav-item">
          <button className={`nav-link ${activeTab === 'vacantes' ? 'active' : ''}`} onClick={() => setActiveTab('vacantes')}>
            Vacantes
          </button>
        </li>
        <li className="nav-item">
          <button className={`nav-link ${activeTab === 'solicitantes' ? 'active' : ''}`} onClick={() => setActiveTab('solicitantes')}>
            Buscadores
          </button>
        </li>
      </ul>

      {renderTable()}
    </div>
  );
}
