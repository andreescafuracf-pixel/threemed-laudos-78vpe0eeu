// 0009 — Envio manual de acesso ao portal: novo valor de ação de auditoria
// "resend_patient_access" usado pelo hook patient_access_email.pb.js (rota do
// painel que envia o e-mail de instruções de acesso ao paciente). Idempotente.
migrate(
  (app) => {
    const auditCol = app.findCollectionByNameOrId('audit_logs')
    const actionField = auditCol.fields.getByName('action')
    const values = actionField.values || []
    if (values.indexOf('resend_patient_access') === -1) {
      actionField.values = values.concat(['resend_patient_access'])
      app.save(auditCol)
    }
  },
  (app) => {
    // Nada a reverter: remover o valor do select sem registros que o usem não
    // traz benefício e as entradas de auditoria existentes continuam válidas.
  },
)
