import re
import sys

path = r'd:\2026\VisualCode\SivilabWeb\frontend\src\components\SeguimientoCandidato.tsx'

with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

target = """  return (
    <div className="bg-slate-50/50 p-1 md:p-6 rounded-2xl border border-slate-100">"""

replacement = """  const postulaciones = items.filter(item => item.tipo.toUpperCase() === 'POSTULACION');

  return (
    <div className="flex flex-col gap-6">
      {/* 1. SECCION DE OFERTAS VINCULADAS/POSTULADAS */}
      {!loading && !error && postulaciones.length > 0 && (
        <div className="bg-slate-50/50 p-1 md:p-6 rounded-2xl border border-slate-100 shadow-sm animate-fade-in">
          <div className="flex justify-between items-center mb-6 border-b border-slate-200 pb-4">
            <div>
              <h3 className="text-lg font-bold text-[#611232] uppercase tracking-wider flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-[#bc955c]" />
                Ofertas Vinculadas / Postuladas
              </h3>
              <p className="text-sm text-slate-500 font-medium mt-1">
                Ofertas de empleo a las que el candidato ha sido vinculado o postulado
              </p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {postulaciones.map((post, idx) => (
              <div key={idx} className="bg-white border border-slate-200 rounded-xl p-5 shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:shadow-[0_8px_30px_rgba(0,0,0,0.08)] transition-all hover:border-[#bc955c] relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-[#611232] to-[#bc955c]"></div>
                
                <div className="flex justify-between items-start gap-4">
                  <div className="flex-1">
                    <h4 className="font-extrabold text-[#13322e] text-sm uppercase mb-1 group-hover:text-[#611232] transition-colors">{post.puestoOfrecido || 'Puesto no especificado'}</h4>
                    <div className="flex items-center gap-1.5 text-xs text-slate-600 mb-3 font-medium">
                      <Building2 className="w-3.5 h-3.5 text-slate-400" />
                      <span className="uppercase">{post.empresaNombre || 'Empresa Confidencial'}</span>
                    </div>
                  </div>
                  
                  <span className={`shrink-0 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border ${post.estatus === 'Rechazado' ? 'bg-red-50 text-red-700 border-red-200' : post.estatus === 'Colocado' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : post.estatus === 'Cancelado' ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                    {post.estatus || 'En Proceso'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-2 pt-3 border-t border-slate-100">
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-0.5">Fecha de VinculaciÃ³n</span>
                    <span className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {post.fechaEnvio ? formatDate(post.fechaEnvio).split(',')[0] : 'Desconocida'}
                    </span>
                  </div>
                  {post.sueldo !== null && post.sueldo !== undefined && (
                    <div className="flex flex-col">
                      <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-0.5">Sueldo Ofrecido</span>
                      <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                        <DollarSign className="w-3 h-3" />
                        {new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(post.sueldo)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. HISTORIAL DE SEGUIMIENTO (LÃNEA DE TIEMPO) */}
      <div className="bg-slate-50/50 p-1 md:p-6 rounded-2xl border border-slate-100 shadow-sm">"""

content = content.replace(target, replacement)

# Add closing div at the very end
content = content.replace("    </div>\n  );\n}\n", "    </div>\n    </div>\n  );\n}\n")

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Done")
