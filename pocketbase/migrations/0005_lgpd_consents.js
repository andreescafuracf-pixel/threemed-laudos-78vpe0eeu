// LGPD item 2/3: registra o consentimento do paciente para tratamento de dados
// (disponibilização de laudos pelo portal). Um registro por paciente + versão do
// termo; recusa NÃO cria registro (o paciente simplesmente não acessa os exames).
migrate(
  (app) => {
    // 1. Novo valor de ação na trilha de auditoria
    const auditCol = app.findCollectionByNameOrId('audit_logs')
    const actionField = auditCol.fields.getByName('action')
    const values = actionField.values || []
    if (values.indexOf('lgpd_consent') === -1) {
      actionField.values = values.concat(['lgpd_consent'])
    }
    if (values.indexOf('lgpd_refusal') === -1) {
      actionField.values = values.concat(['lgpd_refusal'])
    }
    app.save(auditCol)

    // 2. Coleção de consentimentos
    const patients = app.findCollectionByNameOrId('patients')

    const collection = new Collection({
      name: 'lgpd_consents',
      type: 'base',
      // Leitura/criação apenas de usuários autenticados do painel; o portal
      // (sessão de paciente por token) usa rotas dedicadas em patient_auth.pb.js.
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: null,
      deleteRule: null,
      fields: [
        {
          name: 'patient',
          type: 'relation',
          required: true,
          collectionId: patients.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'term_version', type: 'text', required: true },
        { name: 'accepted', type: 'bool' },
        { name: 'accepted_at', type: 'date' },
        { name: 'source', type: 'select', values: ['portal', 'painel'], maxSelect: 1 },
        { name: 'patient_name', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_lgpd_consents_patient ON lgpd_consents (patient)',
        'CREATE UNIQUE INDEX idx_lgpd_consents_patient_version ON lgpd_consents (patient, term_version)',
      ],
    })
    app.save(collection)
  },
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('lgpd_consents')
      app.delete(collection)
    } catch (_) {}
  },
)
