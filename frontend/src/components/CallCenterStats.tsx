import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Phone, Users, Briefcase, GraduationCap, ClipboardList } from 'lucide-react';

export default function CallCenterStats() {
  const [stats, setStats] = useState({
    totalLlamadas: 0,
    llamadasCitas: 0,
    llamadasSeguimiento: 0,
    llamadasPostulacion: 0,
    llamadasPerfil: 0
  });

  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('sivilab_token') || '';
      const data = await api.getCallCenterEstadisticas(token);
      setStats(data);
    } catch (err) {
      console.error('Error fetching call center stats', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    // Set up an interval to refresh stats every minute
    const interval = setInterval(fetchStats, 60000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return <div className="animate-pulse flex space-x-4 h-24 bg-white shadow rounded-lg w-full mb-6 p-4"></div>;
  }

  const cards = [
    { name: 'Total Llamadas', value: stats.totalLlamadas, icon: Phone, color: 'text-blue-600', bg: 'bg-blue-100' },
    { name: 'Citas', value: stats.llamadasCitas, icon: ClipboardList, color: 'text-green-600', bg: 'bg-green-100' },
    { name: 'Seguimiento', value: stats.llamadasSeguimiento, icon: Users, color: 'text-yellow-600', bg: 'bg-yellow-100' },
    { name: 'Postulaciones', value: stats.llamadasPostulacion, icon: Briefcase, color: 'text-purple-600', bg: 'bg-purple-100' },
    { name: 'Perfiles', value: stats.llamadasPerfil, icon: GraduationCap, color: 'text-pink-600', bg: 'bg-pink-100' },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
      {cards.map((card) => (
        <div key={card.name} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex items-center justify-between hover:shadow-md transition-shadow">
          <div>
            <p className="text-sm font-medium text-gray-500 mb-1">{card.name}</p>
            <p className="text-2xl font-bold text-gray-900">{card.value}</p>
          </div>
          <div className={`p-3 rounded-full ${card.bg}`}>
            <card.icon className={`w-6 h-6 ${card.color}`} />
          </div>
        </div>
      ))}
    </div>
  );
}
