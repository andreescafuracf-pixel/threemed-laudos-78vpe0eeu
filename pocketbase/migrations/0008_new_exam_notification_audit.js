// Notificação de novo laudo: cria o gatilho de auditoria usado pelo hook
// exam_notification.pb.js, que informa o paciente por e-mail a cada laudo
// incluído no painel (idempotente — só adiciona o valor se ainda não existir).
migrate(
  (app) => {
    const auditCol = app.findCollectionByNameOrId('audit_logs')
    const actionField = auditCol.fields.getByName('action')
    const values = actionField.values || []
    if (values.indexOf('new_exam_notification') === -1) {
      actionField.values = values.concat(['new_exam_notification'])
      app.save(auditCol)
    }
  },
  (app) => {
    // Nada a reverter: remover o valor do select sem registros que o usem não
    // traz benefício e as entradas de auditoria existentes continuam válidas.
  },
)
