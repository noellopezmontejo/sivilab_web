const fs = require('fs');
const file = 'src/views/ConsejeroView.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/if \(!app\) \{\s*toast\.error\([^;]+;\s*return;\s*\}/, 
`if (!app && proxyBuscadorApplications.length > 0) {
      toast.error('Seleccione una postulación para registrar el seguimiento.');
      return;
    }`);

const payloadRegex = /const payload = \{[\s\S]*?cveVacante: app\.vacante\?\.id[\s\S]*?causasRechazoIds: seguimientoForm\.causasRechazo\s*\};\s*await api\.registrarSeguimientoCandidato\(token, payload\);\s*toast\.success\([^;]+\);\s*\/\/\s*Recargar postulaciones del candidato\s*if\s*\(proxyBuscador\?\.id\)\s*\{\s*const updatedApps = await api\.getBuscadorPostulacionesForConsejero\(token, proxyBuscador\.id\);\s*setProxyBuscadorApplications\(updatedApps\);\s*\}/;

const repl2 = `      if (app) {
        const payload = {
          cveVacante: app.vacante?.id || app.vacanteId || app.cveVacante || app.CveVacante || 0,
          cveSolicitante: proxyBuscador?.id || app.cveSolicitante || 0,
          cveAtencion: app.id || app.cveEnvio || app.CveEnvio || 0,
          opcion: seguimientoForm.opcion,
          observaciones: observacionCompleta,
          contacto: seguimientoForm.contacto,
          viaSeg: parseInt(seguimientoForm.viaSeguimiento || '0') || 1,
          causasRechazoIds: seguimientoForm.causasRechazo
        };

        await api.registrarSeguimientoCandidato(token, payload);
        toast.success('¡Seguimiento de postulación registrado exitosamente!');
        
        if (proxyBuscador?.id) {
          const updatedApps = await api.getBuscadorPostulacionesForConsejero(token, proxyBuscador.id);
          setProxyBuscadorApplications(updatedApps);
        }
      } else {
        const activeCita = proxyBuscadorAppointments?.find((c: any) => c.estatus === 1 || c.cveEstatus === 1) || proxyBuscadorAppointments?.[0];
        const citaId = activeCita?.id || activeCita?.cveAtencion || currentSession?.citaId;
        if (!citaId) {
          toast.error('No se encontró una cita o atención activa para vincular el seguimiento.');
          setIsSavingSeguimiento(false);
          return;
        }
        await api.saveNotasSession(token, citaId, observacionCompleta);
        toast.success('¡Seguimiento de la cita registrado exitosamente!');
        
        if (proxyBuscador?.id) {
          const updated = await api.getCitas(token, { seekerId: proxyBuscador.id });
          setProxyBuscadorAppointments(updated);
        }
      }`;

content = content.replace(payloadRegex, repl2);

// Remove the proxyBuscadorApplications.length === 0 check around line 3014
const renderRegex = /\{proxyBuscadorApplications\.length === 0 \? \([\s\S]*?Sin Postulaciones para Seguimiento[\s\S]*?Ver Vacantes para Postular[\s\S]*?<\/button>\s*<\/div>\s*\)\s*:\s*\(\s*\/\*\s*Rejilla de 2 columnas[\s\S]*?<div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-\[580px\]">/;

const newRender = `{true ? (
                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-[580px]">`;

content = content.replace(renderRegex, newRender);

// Wait, if I replace the top of the ternary, I also need to replace the bottom `)}` which closes the ternary.
// Wait, the ternary closes at the end of the `candidateActiveTab === 'seguimiento'` block!
// The block ends around line 3165:
/*
                                </div>
                              </div>
                            )}
                          </div>
                        )}
*/
// It's safer to just replace `{proxyBuscadorApplications.length === 0 ? (` with `{false ? (`
content = content.replace('{proxyBuscadorApplications.length === 0 ? (', '{false ? (');

fs.writeFileSync(file, content, 'utf8');
console.log('done');
