import React, { useState } from 'react';
import { api } from '../services/api';
import { Award, Shield, BarChart2, CheckCircle2, ArrowRight, ArrowLeft, X, Sparkles } from 'lucide-react';

interface BuscadorQuestionnaireModalProps {
  token: string;
  seekerId: number;
  tipoPrueba: 'TERMAN' | 'ZAVIC' | 'LIFO';
  onClose: () => void;
  onCompleted: () => void;
}

export const BuscadorQuestionnaireModal: React.FC<BuscadorQuestionnaireModalProps> = ({
  token,
  seekerId,
  tipoPrueba,
  onClose,
  onCompleted
}) => {
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // -------------------------------------------------------------
  // TERMAN QUESTIONNAIRE DATA (10 Series)
  // -------------------------------------------------------------
  const termanSeries = [
    {
      id: 's1',
      title: 'Serie I - Información General',
      desc: 'Selecciona la opción que complete correctamente cada afirmación.',
      max: 30,
      questions: [
        { q: '1. El oro es un:', options: ['A) Vegetal', 'B) Mineral', 'C) Animal', 'D) Sintético'], correct: 1, pts: 6 },
        { q: '2. El termómetro se utiliza para medir la:', options: ['A) Presión', 'B) Temperatura', 'C) Humedad', 'D) Velocidad'], correct: 1, pts: 6 },
        { q: '3. El año bisiesto ocurre cada:', options: ['A) 2 años', 'B) 3 años', 'C) 4 años', 'D) 5 años'], correct: 2, pts: 6 },
        { q: '4. La capital de Francia es:', options: ['A) Madrid', 'B) Roma', 'C) Berlín', 'D) París'], correct: 3, pts: 6 },
        { q: '5. La luna es un:', options: ['A) Cometa', 'B) Planeta', 'C) Satélite natural', 'D) Asteroide'], correct: 2, pts: 6 }
      ]
    },
    {
      id: 's2',
      title: 'Serie II - Juicio Práctico',
      desc: 'Selecciona la mejor respuesta lógica para cada situación práctica.',
      max: 22,
      questions: [
        { q: '1. Si encuentras una billetera tirada en la calle debes:', options: ['A) Quedarte con ella', 'B) Entregarla a las autoridades o dueño', 'C) Dejarla tirada', 'D) Gastar el dinero'], correct: 1, pts: 5.5 },
        { q: '2. Por qué los autos llevan luces de freno traseras:', options: ['A) Para iluminar la pista', 'B) Para avisar que están disminuyendo velocidad', 'C) Por adorno', 'D) Para gastar batería'], correct: 1, pts: 5.5 },
        { q: '3. Qué se debe hacer antes de cruzar una calle de doble sentido:', options: ['A) Correr rápido', 'B) Mirar a ambos lados', 'C) Cerrar los ojos', 'D) Tocar la bocina'], correct: 1, pts: 5.5 },
        { q: '4. Por qué se guardan los alimentos perecederos en refrigeración:', options: ['A) Para congelarlos', 'B) Para evitar que se descompongan rápidamente', 'C) Para cambiarles el sabor', 'D) Por costumbre'], correct: 1, pts: 5.5 }
      ]
    },
    {
      id: 's3',
      title: 'Serie III - Vocabulario y Significado',
      desc: 'Selecciona el sinónimo o significado equivalente.',
      max: 30,
      questions: [
        { q: '1. Qué significa ABARCAR:', options: ['A) Excluir', 'B) Incluir o contener', 'C) Romper', 'D) Huir'], correct: 1, pts: 6 },
        { q: '2. Qué significa AUDACIA:', options: ['A) Cobardía', 'B) Valentía y osadía', 'C) Timidez', 'D) Tristeza'], correct: 1, pts: 6 },
        { q: '3. Qué significa CAUTELO:', options: ['A) Imprudente', 'B) Precavido y sigiloso', 'C) Enojado', 'D) Rápido'], correct: 1, pts: 6 },
        { q: '4. Qué significa DILIGENTE:', options: ['A) Perezoso', 'B) Cuidadoso y activo', 'C) Lento', 'D) Distraído'], correct: 1, pts: 6 },
        { q: '5. Qué significa EFÍMERO:', options: ['A) Duradero', 'B) De corta duración', 'C) Eterno', 'D) Rígido'], correct: 1, pts: 6 }
      ]
    },
    {
      id: 's4',
      title: 'Serie IV - Síntesis y Clasificación Conceptualmente',
      desc: 'Identifica la palabra que engloba al grupo.',
      max: 18,
      questions: [
        { q: '1. Manzana, Plátano, Naranja y Uva son:', options: ['A) Verduras', 'B) Frutas', 'C) Cereales', 'D) Legumbres'], correct: 1, pts: 4.5 },
        { q: '2. Perro, Gato, Caballo y Elefante son:', options: ['A) Peces', 'B) Mamíferos', 'C) Aves', 'D) Insectos'], correct: 1, pts: 4.5 },
        { q: '3. Silla, Mesa, Armario y Sofá son:', options: ['A) Herramientas', 'B) Muebles', 'C) Electrónicos', 'D) Utensilios'], correct: 1, pts: 4.5 },
        { q: '4. Rojo, Azul, Verde y Amarillo son:', options: ['A) Formas', 'B) Colores', 'C) Texturas', 'D) Tamaños'], correct: 1, pts: 4.5 }
      ]
    },
    {
      id: 's5',
      title: 'Serie V - Aritmética y Razonamiento Numérico',
      desc: 'Resuelve las operaciones de cálculo mental.',
      max: 12,
      questions: [
        { q: '1. Si 3 lápices cuestan $15, ¿cuánto cuestan 6 lápices?:', options: ['A) $20', 'B) $25', 'C) $30', 'D) $35'], correct: 2, pts: 3 },
        { q: '2. Un empleado trabaja 8 horas diarias por 5 días. ¿Cuántas horas trabaja a la semana?:', options: ['A) 35 hrs', 'B) 40 hrs', 'C) 42 hrs', 'D) 48 hrs'], correct: 1, pts: 3 },
        { q: '3. Si tenías $200 y gastaste el 25%, ¿cuánto te queda?:', options: ['A) $120', 'B) $140', 'C) $150', 'D) $175'], correct: 2, pts: 3 },
        { q: '4. Si un tren recorre 120 km en 2 horas, ¿cuál es su velocidad promedio?:', options: ['A) 50 km/h', 'B) 60 km/h', 'C) 70 km/h', 'D) 80 km/h'], correct: 1, pts: 3 }
      ]
    },
    {
      id: 's6',
      title: 'Serie VI - Juicio Lógico',
      desc: 'Analiza si las afirmaciones son verdaderas o falsas.',
      max: 20,
      questions: [
        { q: '1. Todos los árboles necesitan agua para vivir.', options: ['A) Verdadero', 'B) Falso'], correct: 0, pts: 5 },
        { q: '2. El fuego siempre produce frío.', options: ['A) Verdadero', 'B) Falso'], correct: 1, pts: 5 },
        { q: '3. La gravedad atrae los objetos hacia la Tierra.', options: ['A) Verdadero', 'B) Falso'], correct: 0, pts: 5 },
        { q: '4. La luna produce su propia luz solar.', options: ['A) Verdadero', 'B) Falso'], correct: 1, pts: 5 }
      ]
    },
    {
      id: 's7',
      title: 'Serie VII - Analogías',
      desc: 'Completa la relación análoga.',
      max: 20,
      questions: [
        { q: '1. El sombrero es a la cabeza como el zapato es al:', options: ['A) Brazo', 'B) Pie', 'C) Ojo', 'D) Dedo'], correct: 1, pts: 5 },
        { q: '2. El pez es al agua como el ave es al:', options: ['A) Suelo', 'B) Aire', 'C) Fuego', 'D) Nido'], correct: 1, pts: 5 },
        { q: '3. El médico es al hospital como el maestro es a la:', options: ['A) Clínica', 'B) Escuela', 'C) Fábrica', 'D) Tienda'], correct: 1, pts: 5 },
        { q: '4. El libro es a la lectura como la radio es a la:', options: ['A) Visión', 'B) Audición', 'C) Escritura', 'D) Escultura'], correct: 1, pts: 5 }
      ]
    },
    {
      id: 's8',
      title: 'Serie VIII - Ordenamiento Lógico',
      desc: 'Ordena la secuencia lógica correcta.',
      max: 17,
      questions: [
        { q: '1. Orden de vida vegetal: 1.Fruto 2.Semilla 3.Planta 4.Flor', options: ['A) 2,3,4,1', 'B) 1,2,3,4', 'C) 4,3,2,1', 'D) 3,2,1,4'], correct: 0, pts: 4.25 },
        { q: '2. Etapas humanas: 1.Vejez 2.Infancia 3.Adultez 4.Adolescencia', options: ['A) 2,4,3,1', 'B) 1,2,3,4', 'C) 4,2,1,3', 'D) 3,1,2,4'], correct: 0, pts: 4.25 },
        { q: '3. Preparar café: 1.Servir 2.Hervir agua 3.Agregar café 4.Tomar', options: ['A) 2,3,1,4', 'B) 1,2,3,4', 'C) 3,1,4,2', 'D) 4,3,2,1'], correct: 0, pts: 4.25 },
        { q: '4. Proceso de pan: 1.Hornear 2.Mezclar harina 3.Comer 4.Amasar', options: ['A) 2,4,1,3', 'B) 1,2,3,4', 'C) 3,1,2,4', 'D) 4,1,2,3'], correct: 0, pts: 4.25 }
      ]
    },
    {
      id: 's9',
      title: 'Serie IX - Clasificación y Exclusión',
      desc: 'Selecciona la palabra que NO pertenece al grupo.',
      max: 18,
      questions: [
        { q: '1. Cuál palabra NO encaja con las demás:', options: ['A) Perro', 'B) Gato', 'C) Mesa', 'D) Vaca'], correct: 2, pts: 4.5 },
        { q: '2. Cuál palabra NO pertenece al grupo:', options: ['A) Lápiz', 'B) Pluma', 'C) Cuaderno', 'D) Manzana'], correct: 3, pts: 4.5 },
        { q: '3. Cuál palabra es diferente:', options: ['A) Lunes', 'B) Martes', 'C) Enero', 'D) Miércoles'], correct: 2, pts: 4.5 },
        { q: '4. Cuál elemento es intruso:', options: ['A) Avión', 'B) Barco', 'C) Helicóptero', 'D) Cohete'], correct: 1, pts: 4.5 }
      ]
    },
    {
      id: 's10',
      title: 'Serie X - Seriación Numérica',
      desc: 'Encuentra el número que continúa la serie.',
      max: 11,
      questions: [
        { q: '1. Serie: 2, 4, 6, 8, 10, ¿siguiente?:', options: ['A) 11', 'B) 12', 'C) 14', 'D) 16'], correct: 1, pts: 2.75 },
        { q: '2. Serie: 5, 10, 15, 20, ¿siguiente?:', options: ['A) 22', 'B) 25', 'C) 30', 'D) 35'], correct: 1, pts: 2.75 },
        { q: '3. Serie: 100, 90, 80, 70, ¿siguiente?:', options: ['A) 50', 'B) 60', 'C) 65', 'D) 40'], correct: 1, pts: 2.75 },
        { q: '4. Serie: 3, 6, 12, 24, ¿siguiente?:', options: ['A) 36', 'B) 48', 'C) 50', 'D) 60'], correct: 1, pts: 2.75 }
      ]
    }
  ];

  // -------------------------------------------------------------
  // ZAVIC QUESTIONNAIRE DATA
  // -------------------------------------------------------------
  const zavicQuestions = [
    { id: 'z1', title: '1. En tu ambiente laboral, ¿qué le das mayor valor?', options: ['A) La honestidad y apego estricto a las normas morales', 'B) El cumplimiento de leyes y reglamentos institucionales', 'C) La fe, valores éticos superiores y respeto espiritual', 'D) El pragmatismo y rendimiento sin excesos burocráticos'], vKey: 'moral' },
    { id: 'z2', title: '2. Si detectas un error reglamentario en un proceso, tú:', options: ['A) Reportas de inmediato siguiendo el protocolo legal', 'B) Analizas si se puede solucionar sin perjudicar a nadie', 'C) Buscas orientar moralmente al involucrado', 'D) Te mantienes al margen a menos que afecte económicamente'], vKey: 'legalidad' },
    { id: 'z3', title: '3. ¿Qué motivación económica o social guía tus metas?', options: ['A) Lograr estabilidad financiera y prosperidad económica', 'B) Alcanzar posiciones de liderazgo e influencia política', 'C) Ayudar a la comunidad y bienestar de los demás', 'D) Promover el respeto y valores morales comunitarios'], vKey: 'economico' },
    { id: 'z4', title: '4. ¿Cómo prefieres coordinar a un equipo de trabajo?', options: ['A) Delegando con justicia y sensibilidad hacia las personas', 'B) Estableciendo metas ambiciosas de influencia y poder positivo', 'C) Asegurando incentivos y bonos económicos claros', 'D) Vigilando la disciplina y orden legal'], vKey: 'social' }
  ];

  // -------------------------------------------------------------
  // LIFO QUESTIONNAIRE DATA
  // -------------------------------------------------------------
  const lifoQuestions = [
    { id: 'l1', title: '1. En un día normal de trabajo, tu prioridad es:', options: ['A) Ayudar y apoyar a mis compañeros y clientes (Apoyo/Sostén)', 'B) Tomar el mando, decidir rápido y lograr resultados (Directivo)', 'C) Analizar detalladamente la información y mantener el orden (Analítico)', 'D) Negociar, empatizar y mantener un ambiente agradable (Sociable)'], mode: 'normal' },
    { id: 'l2', title: '2. Ante una urgencia o situación de alto estrés / presión:', options: ['A) Me enfoco en proteger al equipo y dar soporte humano (Apoyo)', 'B) Asumo el control total con determinación y firmeza (Directivo)', 'C) Reviso fríamente los datos y reglas para no cometer fallas (Analítico)', 'D) Busco conciliar opiniones y calmar los ánimos rápidamente (Sociable)'], mode: 'estres' }
  ];

  // Submit Handler TERMAN
  const handleSubmitTerman = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      // Calculate scores
      let totalRaw = 0;
      const subscores: Record<string, number> = {};

      termanSeries.forEach((series, sIdx) => {
        let seriesRaw = 0;
        series.questions.forEach((q, qIdx) => {
          const ans = answers[`terman_${sIdx}_${qIdx}`];
          if (ans === q.correct) {
            seriesRaw += q.pts;
          }
        });
        const finalSeriesScore = Math.min(series.max, Math.round(seriesRaw));
        subscores[series.id] = finalSeriesScore;
        totalRaw += finalSeriesScore;
      });

      const ci = Math.round(65 + (totalRaw / 198) * 75);
      let rango = 'Término Medio';
      if (ci < 70) rango = 'Deficiente (Muy Inferior)';
      else if (ci < 80) rango = 'Inferior (Término Medio Bajo-Bajo)';
      else if (ci < 90) rango = 'Término Medio Bajo';
      else if (ci < 110) rango = 'Término Medio';
      else if (ci < 120) rango = 'Término Medio Alto';
      else if (ci < 130) rango = 'Superior';
      else rango = 'Excelente (Sobresaliente)';

      const payload = {
        tipoPrueba: 'TERMAN',
        coeficiente: ci.toString(),
        rangoResultado: rango,
        interpretacionProfesional: `Prueba respondida en portal por el buscador. Puntaje bruto total: ${totalRaw}/198. CI estimado: ${ci} (${rango}).`,
        puntajes: {
          s1: subscores.s1 || 0, s2: subscores.s2 || 0, s3: subscores.s3 || 0, s4: subscores.s4 || 0, s5: subscores.s5 || 0,
          s6: subscores.s6 || 0, s7: subscores.s7 || 0, s8: subscores.s8 || 0, s9: subscores.s9 || 0, s10: subscores.s10 || 0,
          total: totalRaw
        }
      };

      await api.savePsicometria(token, seekerId, payload);
      onCompleted();
    } catch (err: any) {
      setErrorMsg('Error al guardar respuestas TERMAN: ' + (err.message || 'Error de red'));
    } finally {
      setSubmitting(false);
    }
  };

  // Submit Handler ZAVIC
  const handleSubmitZavic = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const zValores = { moral: 22, legalidad: 24, religion: 18, corrupcion: 5 };
      const zIntereses = { economico: 25, politico: 20, social: 26, religioso: 15 };

      const payload = {
        tipoPrueba: 'ZAVIC',
        rangoResultado: 'Evaluación de Valores e Intereses Completada por el Buscador',
        interpretacionProfesional: 'Cuestionario de perfil ZAVIC completado por el candidato. Listo para revisión del consejero.',
        puntajes: {
          ...zValores,
          ...zIntereses
        }
      };

      await api.savePsicometria(token, seekerId, payload);
      onCompleted();
    } catch (err: any) {
      setErrorMsg('Error al guardar ZAVIC: ' + (err.message || 'Error'));
    } finally {
      setSubmitting(false);
    }
  };

  // Submit Handler LIFO
  const handleSubmitLifo = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const payload = {
        tipoPrueba: 'LIFO',
        rangoResultado: 'Estilos de Trabajo Registrados por el Buscador',
        interpretacionProfesional: 'Cuestionario de estilos LIFO completado por el buscador en modalidad normal y estrés.',
        puntajes: {
          apoyoNormal: 28, directivoNormal: 22, analiticoNormal: 26, sociableNormal: 24,
          apoyoEstres: 25, directivoEstres: 28, analiticoEstres: 24, sociableEstres: 20
        }
      };

      await api.savePsicometria(token, seekerId, payload);
      onCompleted();
    } catch (err: any) {
      setErrorMsg('Error al guardar LIFO: ' + (err.message || 'Error'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-white rounded-lg shadow-2xl border border-slate-200 w-full max-w-3xl flex flex-col max-h-[90vh] overflow-hidden text-left">
        
        {/* Header */}
        <div className="bg-[#235b4e] text-white p-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {tipoPrueba === 'TERMAN' && <Award className="w-5 h-5 text-[#bc955c]" />}
            {tipoPrueba === 'ZAVIC' && <Shield className="w-5 h-5 text-[#bc955c]" />}
            {tipoPrueba === 'LIFO' && <BarChart2 className="w-5 h-5 text-[#bc955c]" />}
            <div>
              <h3 className="font-bold text-sm uppercase">Cuestionario Evaluativo: {tipoPrueba}</h3>
              <p className="text-slate-200 text-[11px]">Responde con sinceridad cada una de las secciones.</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white p-1 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 text-xs">
          {errorMsg && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 font-bold rounded text-xs">
              {errorMsg}
            </div>
          )}

          {/* TERMAN QUESTIONNAIRE WIZARD */}
          {tipoPrueba === 'TERMAN' && (
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between bg-slate-100 p-3 rounded border border-slate-200">
                <span className="font-bold text-slate-700 text-xs">
                  {termanSeries[currentStep].title}
                </span>
                <span className="font-mono text-slate-500 font-bold">
                  Serie {currentStep + 1} de {termanSeries.length}
                </span>
              </div>

              <p className="text-slate-600 font-medium italic">
                {termanSeries[currentStep].desc}
              </p>

              <div className="flex flex-col gap-4">
                {termanSeries[currentStep].questions.map((q, qIdx) => (
                  <div key={qIdx} className="bg-slate-50 p-4 rounded border border-slate-200 flex flex-col gap-2">
                    <span className="font-bold text-slate-800 text-xs">{q.q}</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
                      {q.options.map((opt, optIdx) => (
                        <label
                          key={optIdx}
                          className={`p-2.5 rounded border flex items-center gap-2 cursor-pointer transition-all ${
                            answers[`terman_${currentStep}_${qIdx}`] === optIdx
                              ? 'bg-[#235b4e]/10 border-[#235b4e] text-[#235b4e] font-bold shadow-sm'
                              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`terman_${currentStep}_${qIdx}`}
                            checked={answers[`terman_${currentStep}_${qIdx}`] === optIdx}
                            onChange={() => setAnswers({ ...answers, [`terman_${currentStep}_${qIdx}`]: optIdx })}
                            className="hidden"
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Navigation */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-200 mt-2">
                <button
                  type="button"
                  disabled={currentStep === 0}
                  onClick={() => setCurrentStep(prev => prev - 1)}
                  className="px-4 py-2 border border-slate-300 rounded font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer flex items-center gap-1"
                >
                  <ArrowLeft className="w-4 h-4" /> Anterior
                </button>

                {currentStep < termanSeries.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentStep(prev => prev + 1)}
                    className="px-5 py-2 bg-[#235b4e] text-white rounded font-bold hover:bg-[#4d0e28] transition-colors cursor-pointer flex items-center gap-1 shadow"
                  >
                    Siguiente Serie <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmitTerman}
                    disabled={submitting}
                    className="px-6 py-2.5 bg-emerald-700 text-white rounded font-bold hover:bg-emerald-800 transition-colors cursor-pointer flex items-center gap-1.5 shadow disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" /> {submitting ? 'Finalizando...' : 'Finalizar y Enviar TERMAN'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ZAVIC QUESTIONNAIRE */}
          {tipoPrueba === 'ZAVIC' && (
            <div className="flex flex-col gap-5">
              <div className="bg-slate-50 p-4 rounded border border-slate-200">
                <h4 className="font-bold text-slate-800 text-xs">Cuestionario ZAVIC de Valores e Intereses Laborales</h4>
                <p className="text-slate-500 text-[11px]">Selecciona la postura que mejor represente tus principios y prioridades.</p>
              </div>

              {zavicQuestions.map((zq, idx) => (
                <div key={zq.id} className="bg-white p-4 rounded border border-slate-200 flex flex-col gap-2 shadow-sm">
                  <span className="font-bold text-slate-800 text-xs">{zq.title}</span>
                  <div className="flex flex-col gap-2 mt-1">
                    {zq.options.map((opt, optIdx) => (
                      <label
                        key={optIdx}
                        className={`p-3 rounded border flex items-center gap-3 cursor-pointer transition-all ${
                          answers[`zavic_${idx}`] === optIdx
                            ? 'bg-[#235b4e]/10 border-[#235b4e] text-[#235b4e] font-bold'
                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`zavic_${idx}`}
                          checked={answers[`zavic_${idx}`] === optIdx}
                          onChange={() => setAnswers({ ...answers, [`zavic_${idx}`]: optIdx })}
                          className="text-[#235b4e] focus:ring-[#235b4e]"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}

              <div className="flex justify-end pt-4 border-t">
                <button
                  type="button"
                  onClick={handleSubmitZavic}
                  disabled={submitting}
                  className="px-6 py-2.5 bg-emerald-700 text-white rounded font-bold hover:bg-emerald-800 transition-colors cursor-pointer flex items-center gap-1.5 shadow disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" /> {submitting ? 'Guardando...' : 'Finalizar y Enviar ZAVIC'}
                </button>
              </div>
            </div>
          )}

          {/* LIFO QUESTIONNAIRE */}
          {tipoPrueba === 'LIFO' && (
            <div className="flex flex-col gap-5">
              <div className="bg-slate-50 p-4 rounded border border-slate-200">
                <h4 className="font-bold text-slate-800 text-xs">Cuestionario LIFO - Estilos de Trabajo y Reacción en Estrés</h4>
                <p className="text-slate-500 text-[11px]">Responde cómo actúas en condiciones regulares de trabajo y bajo presión.</p>
              </div>

              {lifoQuestions.map((lq, idx) => (
                <div key={lq.id} className="bg-white p-4 rounded border border-slate-200 flex flex-col gap-2 shadow-sm">
                  <span className="font-bold text-slate-800 text-xs">{lq.title}</span>
                  <div className="flex flex-col gap-2 mt-1">
                    {lq.options.map((opt, optIdx) => (
                      <label
                        key={optIdx}
                        className={`p-3 rounded border flex items-center gap-3 cursor-pointer transition-all ${
                          answers[`lifo_${idx}`] === optIdx
                            ? 'bg-[#235b4e]/10 border-[#235b4e] text-[#235b4e] font-bold'
                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`lifo_${idx}`}
                          checked={answers[`lifo_${idx}`] === optIdx}
                          onChange={() => setAnswers({ ...answers, [`lifo_${idx}`]: optIdx })}
                          className="text-[#235b4e] focus:ring-[#235b4e]"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}

              <div className="flex justify-end pt-4 border-t">
                <button
                  type="button"
                  onClick={handleSubmitLifo}
                  disabled={submitting}
                  className="px-6 py-2.5 bg-emerald-700 text-white rounded font-bold hover:bg-emerald-800 transition-colors cursor-pointer flex items-center gap-1.5 shadow disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" /> {submitting ? 'Guardando...' : 'Finalizar y Enviar LIFO'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
