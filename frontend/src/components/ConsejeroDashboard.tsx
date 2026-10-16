import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Users, Briefcase, CheckCircle, TrendingUp, Star, Award, Shield, Target } from 'lucide-react';
import confetti from 'canvas-confetti';
import { toast } from 'sonner';
import { useAppContext } from '../context/AppContext';

export const ConsejeroDashboard: React.FC = () => {
  const { token, gamificationProfile, gamificationLeaderboard } = useAppContext();
  const [kpis, setKpis] = useState({
    totalBuscadores: 0,
    totalVacantesActivas: 0,
    totalColocados: 0,
    tasaColocacion: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchKPIs = async () => {
      try {
        const data = await api.getKPIs(token);
        if (data) {
          setKpis({
            totalBuscadores: data.totalBuscadores || 0,
            totalVacantesActivas: data.totalVacantesActivas || 0,
            totalColocados: data.totalColocados || 0,
            tasaColocacion: data.tasaColocacion || 0
          });
        }
      } catch (err) {
        console.error('Error fetching KPIs', err);
      } finally {
        setLoading(false);
      }
    };
    fetchKPIs();

    // Varied Animations based on random choice
    const fireAnimation = () => {
      const duration = 3000;
      const end = Date.now() + duration;
      const colors = ['#10312b', '#b38e5d', '#215a36', '#4a90e2', '#f1c40f'];

      // Pick a random animation type: 0 = side cannons, 1 = stars, 2 = center shower
      const animType = Math.floor(Math.random() * 3);

      if (animType === 0) {
        // Side cannons (fuegos artificiales)
        const frame = () => {
          confetti({ particleCount: 5, angle: 60, spread: 55, origin: { x: 0 }, colors });
          confetti({ particleCount: 5, angle: 120, spread: 55, origin: { x: 1 }, colors });
          if (Date.now() < end) requestAnimationFrame(frame);
        };
        frame();
      } else if (animType === 1) {
        // Stars
        const defaults = { spread: 360, ticks: 50, gravity: 0, decay: 0.94, startVelocity: 30, colors: ['#f1c40f', '#b38e5d', '#10312b'] };
        const shoot = () => {
          confetti({ ...defaults, particleCount: 40, scalar: 1.2, shapes: ['star'] });
          confetti({ ...defaults, particleCount: 10, scalar: 0.75, shapes: ['circle'] });
        };
        setTimeout(shoot, 0);
        setTimeout(shoot, 500);
        setTimeout(shoot, 1000);
      } else {
        // Center shower
        confetti({
          particleCount: 150,
          spread: 100,
          origin: { y: 0.3 },
          colors
        });
      }
    };
    
    // Motivational messages contextualized
    const showMotivationalMessage = () => {
      let mensajes = [];

      if (!gamificationProfile || gamificationProfile.puntosActuales === 0) {
        mensajes = [
          "¡Bienvenido al sistema de insignias! Empieza a registrar atenciones para sumar tus primeros puntos. ⭐",
          "¡Tu esfuerzo cuenta! Registra tus actividades diarias para subir de nivel.",
          "Cada acción suma. ¡Anímate a lograr tu primer logro hoy mismo! 🚀"
        ];
      } else if (gamificationProfile.colocaciones === 0) {
        mensajes = [
          "¡Cada gran camino inicia con un paso! Tu primera colocación está muy cerca.",
          "Confiamos en tu talento. ¡Sigue perfilando candidatos para lograr esa colocación! 🎯",
          "¡No te rindas! La atención constante siempre da frutos. Ve por tu primera colocación.",
          "Recuerda: Un perfil al 100% aumenta mucho las posibilidades de colocación."
        ];
      } else if (gamificationProfile.colocaciones < 5) {
        mensajes = [
          "¡Buen trabajo! Ya tienes colocaciones registradas. ¡Sigue sumando más! 📈",
          "Tus atenciones están cambiando vidas. ¡Ve por la siguiente colocación!",
          "¡Excelente desempeño! Estás en buen camino hacia tu próximo nivel."
        ];
      } else if (gamificationProfile.expedientesPerfectos === 0) {
        mensajes = [
          "Tip: Llenar un expediente al 100% te otorga puntos adicionales. ¡Inténtalo! 💡",
          "Tus colocaciones van bien, ¡ahora perfecciona esos expedientes para ser Nivel Oro!",
          "¡Sigue así! Cada colocación transforma una vida."
        ];
      } else {
        // Top performers
        mensajes = [
          "¡Impresionante nivel! Eres una gran inspiración para toda tu oficina. 👑",
          "¡Tus colocaciones y expedientes perfectos están cambiando vidas todos los días! 🌟",
          "¡Imparable! Tu oficina lidera gracias a tu gran talento y dedicación. 🏆",
          "¡Estás logrando grandes cosas, sigue rompiendo récords! 🚀"
        ];
      }

      const randomMessage = mensajes[Math.floor(Math.random() * mensajes.length)];
      
      toast(randomMessage, {
        duration: 5000,
        position: 'top-center',
        style: {
          background: '#10312b',
          color: 'white',
          border: 'none',
          fontWeight: 'bold',
          fontSize: '14px',
          padding: '16px',
          boxShadow: '0 10px 15px -3px rgba(140, 28, 64, 0.4)'
        }
      });
    };
    
    // Fire animations and messages
    fireAnimation();
    showMotivationalMessage();

  }, []);

  const getNivelStyle = (nivel: string) => {
    switch(nivel?.toLowerCase()) {
      case 'platino': return { badge: 'bg-slate-800 text-slate-100 border-slate-700', text: 'text-slate-800', bar: 'bg-slate-800' };
      case 'oro': return { badge: 'bg-[#b38e5d] text-white border-[#9c7a4b]', text: 'text-[#b38e5d]', bar: 'bg-[#b38e5d]' };
      case 'plata': return { badge: 'bg-slate-200 text-slate-700 border-slate-300', text: 'text-slate-600', bar: 'bg-slate-400' };
      default: return { badge: 'bg-[#10312b] text-white border-[#235b4e]', text: 'text-[#10312b]', bar: 'bg-[#10312b]' }; // Bronce uses Wine color
    }
  };
  
  const getProgress = (puntos: number) => {
    if (puntos >= 3001) return 100;
    if (puntos >= 1501) return ((puntos - 1500) / 1500) * 100;
    if (puntos >= 501) return ((puntos - 500) / 1000) * 100;
    return (puntos / 500) * 100;
  };

  const getNextNivel = (puntos: number) => {
    if (puntos >= 3001) return 'Máximo Nivel';
    if (puntos >= 1501) return '3001 pts para Platino';
    if (puntos >= 501) return '1501 pts para Oro';
    return '501 pts para Plata';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12 text-slate-400">
        <div className="animate-pulse flex flex-col items-center gap-2">
          <div className="h-8 w-8 rounded-full border-4 border-slate-200 border-t-[#235b4e] animate-spin"></div>
          <span className="text-sm font-bold uppercase tracking-wider">Cargando Estadísticas...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in p-6 bg-[#f8f9fa] rounded-xl space-y-8">
      
      {/* SECCIÓN GAMIFICACIÓN PREMIUM */}
      {gamificationProfile && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Perfil del Consejero */}
          <div className={`${gamificationLeaderboard && gamificationLeaderboard.length > 0 ? 'lg:col-span-2' : 'lg:col-span-3'} relative overflow-hidden rounded-2xl shadow-sm border border-gob-border p-8 bg-white`}>
            <div className="absolute top-0 right-0 p-8 opacity-[0.03] text-[#235b4e]">
              <Shield size={180} />
            </div>
            <div className="relative z-10 flex flex-col md:flex-row gap-8 items-center md:items-start">
              <div className="flex-1 space-y-4 text-center md:text-left">
                <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold border ${getNivelStyle(gamificationProfile.nivelActual).badge}`}>
                  <Star size={14} fill="currentColor" /> Nivel {gamificationProfile.nivelActual}
                </div>
                <h2 className="text-4xl md:text-5xl font-black tracking-tighter text-[#235b4e]">
                  {gamificationProfile.puntosActuales.toLocaleString()} <span className="text-xl font-bold text-slate-400 uppercase tracking-widest">PTS</span>
                </h2>
                
                <div className="w-full max-w-md bg-slate-100 rounded-full h-2 mt-4 overflow-hidden border border-slate-200">
                  <div 
                    className={`h-full rounded-full transition-all duration-1000 ${getNivelStyle(gamificationProfile.nivelActual).bar}`}
                    style={{ width: `${getProgress(gamificationProfile.puntosActuales)}%` }}
                  ></div>
                </div>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{getNextNivel(gamificationProfile.puntosActuales)}</p>

                <div className="flex flex-wrap gap-4 pt-4">
                  {gamificationProfile.badgeFrancotirador && (
                    <div className="flex items-center gap-3 bg-slate-50 px-4 py-2 rounded-lg border border-slate-200">
                      <div className="bg-rose-50 text-rose-700 p-2 rounded-full border border-rose-100">
                        <Target size={18} />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider leading-none">Insignia</span>
                        <span className="text-sm font-bold text-slate-700 leading-none mt-1">Francotirador</span>
                      </div>
                    </div>
                  )}
                  {gamificationProfile.badgePerfilador && (
                    <div className="flex items-center gap-3 bg-slate-50 px-4 py-2 rounded-lg border border-slate-200">
                      <div className="bg-amber-50 text-amber-600 p-2 rounded-full border border-amber-100">
                        <Award size={18} />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider leading-none">Insignia</span>
                        <span className="text-sm font-bold text-slate-700 leading-none mt-1">Perfilador Estrella</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-[#f8f9fa] rounded-xl p-6 border border-gob-border grid grid-cols-2 gap-6 text-center">
                <div>
                  <p className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1">Atenciones</p>
                  <p className="text-2xl font-black text-slate-800">{gamificationProfile.atenciones}</p>
                </div>
                <div>
                  <p className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1">Vinculaciones</p>
                  <p className="text-2xl font-black text-slate-800">{gamificationProfile.vinculaciones}</p>
                </div>
                <div>
                  <p className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1">Colocaciones</p>
                  <p className="text-2xl font-black text-slate-800">{gamificationProfile.colocaciones}</p>
                </div>
                <div>
                  <p className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1">Perfiles 100%</p>
                  <p className="text-2xl font-black text-slate-800">{gamificationProfile.expedientesPerfectos}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Leaderboard */}
          {gamificationLeaderboard && gamificationLeaderboard.length > 0 && (
            <div className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden flex flex-col">
              <div className="bg-[#235b4e] text-white p-4">
                <h3 className="font-black flex items-center gap-2 tracking-wide"><Award size={20} /> TOP 5 OFICINA</h3>
                <p className="text-xs text-rose-200">Líderes del mes</p>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {gamificationLeaderboard.map((user, idx) => (
                  <div key={user.username} className={`flex items-center gap-3 p-3 rounded-xl border ${idx === 0 ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-100'} transition-colors`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-sm ${idx === 0 ? 'bg-amber-400 text-amber-900 shadow-[0_0_10px_rgba(251,191,36,0.5)]' : idx === 1 ? 'bg-slate-300 text-slate-700' : idx === 2 ? 'bg-amber-700 text-amber-100' : 'bg-slate-200 text-slate-500'}`}>
                      {idx + 1}
                    </div>
                    <div className="flex-1 truncate">
                      <p className="text-sm font-bold text-slate-800 truncate" title={user.nombre}>{user.nombre}</p>
                      <p className="text-[10px] font-semibold text-slate-500 uppercase">@{user.username}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-black text-[#235b4e]">{user.puntosTotales.toLocaleString()}</p>
                      <p className="text-[9px] font-bold text-slate-400 uppercase">PTS</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* KPIs Clásicos */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Card 1 */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gob-border flex flex-col hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="absolute -bottom-2 -right-2 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <Users size={120} className="text-[#235b4e]" />
          </div>
          <div className="flex items-center justify-between mb-4 relative z-10">
            <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Buscadores Registrados</span>
            <div className="bg-rose-50 border border-rose-100 p-2 rounded text-rose-700">
              <Users size={16} strokeWidth={2.5} />
            </div>
          </div>
          <span className="text-4xl font-black text-[#235b4e] tracking-tighter mb-1 relative z-10">
            {kpis.totalBuscadores.toLocaleString('en-US')}
          </span>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider relative z-10">
            Registros en este mes
          </span>
        </div>

        {/* Card 2 */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gob-border flex flex-col hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="absolute -bottom-2 -right-2 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <Briefcase size={120} className="text-[#235b4e]" />
          </div>
          <div className="flex items-center justify-between mb-4 relative z-10">
            <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Vacantes Activas</span>
            <div className="bg-rose-50 border border-rose-100 p-2 rounded text-rose-700">
              <Briefcase size={16} strokeWidth={2.5} />
            </div>
          </div>
          <span className="text-4xl font-black text-[#235b4e] tracking-tighter mb-1 relative z-10">
            {kpis.totalVacantesActivas.toLocaleString('en-US')}
          </span>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider relative z-10">
            150 publicadas hoy
          </span>
        </div>

        {/* Card 3 */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gob-border flex flex-col hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="absolute -bottom-2 -right-2 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <CheckCircle size={120} className="text-[#235b4e]" />
          </div>
          <div className="flex items-center justify-between mb-4 relative z-10">
            <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Colocaciones Certificadas</span>
            <div className="bg-rose-50 border border-rose-100 p-2 rounded text-rose-700">
              <CheckCircle size={16} strokeWidth={2.5} />
            </div>
          </div>
          <span className="text-4xl font-black text-[#235b4e] tracking-tighter mb-1 relative z-10">
            {kpis.totalColocados.toLocaleString('en-US')}
          </span>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider relative z-10">
            84.2% efectividad SNE
          </span>
        </div>

        {/* Card 4 */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gob-border flex flex-col hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="absolute -bottom-2 -right-2 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <TrendingUp size={120} className="text-[#235b4e]" />
          </div>
          <div className="flex items-center justify-between mb-4 relative z-10">
            <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Tasa de Colocación PAE</span>
            <div className="bg-rose-50 border border-rose-100 p-2 rounded text-rose-700">
              <TrendingUp size={16} strokeWidth={2.5} />
            </div>
          </div>
          <span className="text-4xl font-black text-[#235b4e] tracking-tighter mb-1 relative z-10">
            {kpis.tasaColocacion}%
          </span>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider relative z-10">
            Meta del programa: 60%
          </span>
        </div>

      </div>
    </div>
  );
};
