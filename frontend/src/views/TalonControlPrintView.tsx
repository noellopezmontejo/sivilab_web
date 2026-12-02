import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../services/api';
import { useAppContext } from '../context/AppContext';

export default function TalonControlPrintView() {
  const { id } = useParams();
  const { token } = useAppContext();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token || !id) return;
    
    api.getTalonCanalizacion(token, Number(id))
      .then(res => {
        setData(res);
        // Automatically trigger print dialog when data is loaded
        setTimeout(() => {
          window.print();
        }, 500);
      })
      .catch(err => {
        console.error(err);
        setError('No se pudo cargar la información del talón.');
      });
  }, [token, id]);

  if (error) {
    return <div className="p-8 text-red-600 font-bold">{error}</div>;
  }

  if (!data) {
    return <div className="p-8 text-slate-500">Cargando formato de impresión...</div>;
  }

  return (
    <div className="bg-white min-h-screen text-[#545454] font-sans print-container text-[11px] leading-relaxed max-w-4xl mx-auto p-8">
      <style>{`
        @media print {
          @page {
            margin: 1.5cm;
            size: letter;
          }
          body {
            background-color: white;
            color: #545454 !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .print-container {
            padding: 0 !important;
            margin: 0 !important;
            max-width: 100% !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Header Placeholder (Logos) */}
      <div className="flex justify-between items-center mb-4 pb-2 border-b-[6px] border-[#235b4e]">
        <div className="flex space-x-6 items-center w-full justify-between px-2">
           <div className="text-[#235b4e] font-serif">
             <h1 className="text-3xl font-bold tracking-tighter">Trabajo</h1>
             <p className="text-[8px] font-bold uppercase">Secretaría del Trabajo<br/>y Previsión Social</p>
           </div>
           <div className="text-emerald-700 font-bold text-2xl flex items-center gap-1 mx-8">
             <span className="text-5xl">SNE</span>
             <span className="text-[7px] uppercase leading-tight mt-1">Servicio Nacional<br/>de Empleo</span>
           </div>
           <div className="text-[#235b4e] text-right font-serif flex items-center gap-2">
             <div className="text-right">
                <h2 className="text-[8px] font-bold uppercase leading-tight">Secretaría<br/>de Economía<br/>y del Trabajo</h2>
                <p className="text-[6px] uppercase text-slate-500 mt-1">Gobierno de Chiapas<br/>2024 - 2030</p>
             </div>
           </div>
        </div>
      </div>

      {/* Títulos Oficiales */}
      <div className="text-center font-bold mb-8 space-y-1">
        <p className="uppercase text-[11px]">SECRETARIA DE ECONOMIA Y DEL TRABAJO</p>
        <p className="uppercase text-[11px]">SUBSECRETARIA DEL SERVICIO NACIONAL DE EMPLEO CHIAPAS</p>
        <p className="uppercase text-[11px]">{data.unidadEnlace || 'UNIDAD DE ENLACE TUXTLA GUTIERREZ'}</p>
      </div>

      {/* Fecha */}
      <div className="text-right mb-8 pr-12">
        <p className="uppercase">{data.lugarExpedicion || 'TUXTLA GUTIERREZ, CHIAPAS'} A {data.fechaStr}</p>
      </div>

      {/* Datos Empresa */}
      <div className="mb-6 uppercase ml-8">
        <p className="font-bold">{data.empresaNombre}</p>
        <p>RECURSOS HUMANOS</p>
        <p>{data.empresaDireccion}</p>
        {data.empresaTelefono && <p>TEL: {data.empresaTelefono}</p>}
        {data.empresaEmail && <p>{data.empresaEmail}</p>}
      </div>

      {/* Presentación Candidato */}
      <div className="mb-6 ml-8">
        <p>Tenemos el agrado de presentarle a: <span className="font-bold italic uppercase ml-2">{data.candidatoNombre}</span></p>
      </div>
      
      <div className="mb-6 ml-8">
        <p>Quien tiene el perfil para ocupar el puesto de: <span className="uppercase ml-2">{data.puesto}</span></p>
      </div>

      {/* Cuerpo del Mensaje */}
      <div className="mb-12 text-justify ml-8 mr-12">
        <p>
          En atención y apegándonos al perfil que tuvo a bien comunicarnos. Asimismo, y con el propósito de servirle de la mejor manera 
          posible, en caso de contratación, rechazo o nuevas demandas de empleo, le rogamos sea tan amable de informarnos la decisión 
          que tome respecto a esta candidatura, llenando el talón de control de candidatos que va al pie de la presente, desprendiéndolo y 
          remitiéndolo a esta oficina, ubicada en{' '}
          {data.unidadDireccion ? (
            <span className="font-semibold">
              {data.unidadDireccion}
              {data.unidadTelefono ? ` (Tel: ${data.unidadTelefono})` : ''}.
            </span>
          ) : (
            <span>la ____________________________.</span>
          )}
        </p>
      </div>

      {/* Firma */}
      <div className="text-center mb-16 space-y-2 flex flex-col items-center">
        <p className="font-bold tracking-[0.3em] uppercase mb-12">A T E N T A M E N T E</p>
        <div className="w-64 border-b border-black mb-2"></div>
        <p className="uppercase font-medium">{data.consejeroNombre}</p>
        <p>Consejero de Empleo</p>
      </div>

      {/* Separador de corte */}
      <div className="border-t border-dashed border-black my-8 relative"></div>

      {/* Talón de Control */}
      <div className="text-center font-bold mb-6">
        <p className="uppercase">CONTROL DE CANDIDATOS</p>
      </div>

      {/* Datos del Talón */}
      <div className="grid grid-cols-4 gap-4 mb-8 ml-8 mr-12">
        <div className="col-span-3 space-y-2">
          <div className="flex">
            <span className="w-56 font-bold text-[10px]">NOMBRE DE LA EMPRESA:</span>
            <span className="uppercase">{data.empresaNombre}</span>
          </div>
          <div className="flex">
            <span className="w-56 font-bold text-[10px]">NOMBRE DEL CANDIDATO(A):</span>
            <span className="uppercase">{data.candidatoNombre}</span>
          </div>
          <div className="flex">
            <span className="w-56 font-bold text-[10px]">PARA OCUPAR EL PUESTO DE:</span>
            <span className="uppercase">{data.puesto}</span>
          </div>
        </div>
        <div className="col-span-1 text-right flex flex-col justify-start">
          <p className="text-[12px] mb-1">Folio</p>
          <p className="text-[12px]">{data.folio}</p>
        </div>
      </div>

      {/* Formulario de Respuesta */}
      <div className="flex justify-between items-start mb-16 ml-8 mr-12">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[10px]">FECHA:</span>
            <div className="w-48 border-b border-black inline-block"></div>
          </div>
          
          <div className="flex flex-col items-center ml-12">
            <p className="font-bold mb-2 tracking-widest text-[12px]">ACEPTADO</p>
            <div className="flex gap-4">
               <div className="border-2 border-black px-6 py-1 font-bold text-[12px]">( SI )</div>
               <div className="border-2 border-black px-6 py-1 font-bold text-[12px]">( NO )</div>
            </div>
          </div>
        </div>

        <div className="space-y-6 flex-1 ml-16 mt-6">
           <div className="flex items-center justify-between">
              <span className="font-bold tracking-widest text-[12px]">EN PROCESO DE SELECCIÓN</span>
              <div className="border-2 border-black px-6 py-1 font-bold text-[12px]">(  )</div>
           </div>
           
           <div className="flex items-end gap-2 pt-2">
              <span className="text-[12px]">Fecha de respuesta:</span>
              <div className="flex-1 border-b border-black h-4"></div>
           </div>
        </div>
      </div>

      <div className="flex justify-end mb-16 mr-12">
         <div className="w-64 text-center">
           <div className="border-b border-black mb-2 h-10"></div>
           <p className="font-bold text-[12px]">SELLO Y FIRMA</p>
         </div>
      </div>

      {/* Footer Legal */}
      <div className="text-[9px] text-justify leading-tight">
        <p className="font-bold mb-1">¡Todos nuestros servicios son gratuitos!</p>
        <p>
          "Este programa es de carácter público, no es patrocinado ni promovido por partido político alguno y sus recursos provienen de los 
          impuestos que pagan los contribuyentes. Está prohibido el uso de este programa con fines políticos, electorales, de lucro y otros 
          distintos a los establecidos. Quién haga uso indebido de los recursos de este programa deberá ser denunciado y sancionado de 
          acuerdo con la ley aplicable y ante la autoridad competente"
        </p>
      </div>

      {/* Botones de acción flotantes (no se imprimen) */}
      <div className="fixed bottom-6 right-6 no-print flex gap-4">
        <button 
          onClick={() => window.close()}
          className="bg-slate-800 text-white px-6 py-3 rounded-full font-bold shadow-lg hover:bg-slate-700 cursor-pointer"
        >
          Cerrar Pestaña
        </button>
        <button 
          onClick={() => window.print()}
          className="bg-[#235b4e] text-white px-6 py-3 rounded-full font-bold shadow-lg hover:bg-[#1a473d] cursor-pointer"
        >
          Imprimir / Guardar PDF
        </button>
      </div>
    </div>
  );
}
