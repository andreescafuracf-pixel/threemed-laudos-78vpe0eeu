// 0007 — Código master diário (suporte de acesso ao portal do paciente)
//
// 1. Novo valor de ação de auditoria "login_patient_master" (acesso autenticado
//    pelo código master de suporte) + campo "via_master" (bool) em audit_logs.
// 2. Coleção "master_code_security": guarda o segredo do código master e o
//    estado do bloqueio por tentativas erradas (rate limit), num registro único.
//
// A migração é idempotente e roda em banco vazio (não cria dados fictícios:
// apenas o segredo, que é gerado aleatoriamente pelo servidor).

migrate(
  (app) => {
    // --- 1. audit_logs: novo valor de ação + campo via_master ---
    const audit = app.findCollectionByNameOrId('audit_logs')

    if (!audit.fields.getByName('via_master')) {
      audit.fields.add(new BoolField({ name: 'via_master' }))
    }

    // Atualiza a lista de valores do select "action" (replicada de 0001) com o novo valor
    const actionField = audit.fields.getByName('action')
    const values = actionField.values || []
    let hasMaster = false
    for (let i = 0; i < values.length; i++) {
      if (values[i] === 'login_patient_master') hasMaster = true
    }
    if (!hasMaster) {
      values.push('login_patient_master')
      actionField.values = values
    }

    app.save(audit)

    // --- 2. Coleção de segurança do código master ---
    if (!app.hasTable('master_code_security')) {
      const col = new Collection({
        name: 'master_code_security',
        type: 'base',
        // Nenhuma regra pública: a coleção só é lida/escrita pelos hooks do
        // servidor (JSVM) e por superusuários no painel Skip Cloud.
        listRule: null,
        viewRule: null,
        createRule: null,
        updateRule: null,
        deleteRule: null,
        fields: [
          { name: 'secret', type: 'text', required: true, hidden: true },
          { name: 'failed_attempts', type: 'number', required: false, onlyInt: true },
          { name: 'locked_until', type: 'date', required: false },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      })
      app.save(col)
    }

    // Garante exatamente um registro de estado (idempotente)
    const existing = app.findRecordsByFilter('master_code_security', '', '', 1, 0)
    if (existing.length === 0) {
      const col = app.findCollectionByNameOrId('master_code_security')
      const rec = new Record(col)
      rec.set('secret', $security.randomString(48))
      rec.set('failed_attempts', 0)
      app.save(rec)
    }
  },
  (app) => {
    const audit = app.findCollectionByNameOrId('audit_logs')
    if (audit.fields.getByName('via_master')) {
      audit.fields.removeByName('via_master')
    }
    const actionField = audit.fields.getByName('action')
    const values = actionField.values || []
    const filtered = []
    for (let i = 0; i < values.length; i++) {
      if (values[i] !== 'login_patient_master') filtered.push(values[i])
    }
    actionField.values = filtered
    app.save(audit)

    try {
      const col = app.findCollectionByNameOrId('master_code_security')
      app.delete(col)
    } catch (_) {}
  },
)
