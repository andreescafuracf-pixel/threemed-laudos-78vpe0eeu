migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users')
    const exams = app.findCollectionByNameOrId('exams')
    const auditLogs = app.findCollectionByNameOrId('audit_logs')

    let adminId = ''
    let colabId = ''
    try {
      adminId = app.findAuthRecordByEmail('users', 'andre_scafuracf@hotmail.com').id
    } catch (_) {}
    try {
      colabId = app.findAuthRecordByEmail('users', 'colaborador@threemedsaude.com.br').id
    } catch (_) {}

    const demoPatients = [
      {
        cpf: '12345678909',
        exams: [
          {
            name: 'Ressonância Magnética de Crânio',
            date: '2024-10-15',
            fileName: 'laudo_rm_cranio_carlos.pdf',
            size: 452000,
          },
          {
            name: 'Hemograma Completo e Bioquímica',
            date: '2024-11-02',
            fileName: 'laudo_laboratorial_carlos.pdf',
            size: 184000,
          },
        ],
      },
      {
        cpf: '98765432100',
        exams: [
          {
            name: 'Ultrassonografia Abdominal Total',
            date: '2024-11-10',
            fileName: 'laudo_usg_abdominal_beatriz.pdf',
            size: 320000,
          },
          {
            name: 'Ecocardiograma Transtorácico com Doppler',
            date: '2024-11-20',
            fileName: 'laudo_ecocardiograma_beatriz.pdf',
            size: 512000,
          },
        ],
      },
      {
        cpf: '45678912301',
        exams: [
          {
            name: 'Tomografia Computadorizada de Tórax',
            date: '2024-11-18',
            fileName: 'laudo_tc_torax_rodrigo.pdf',
            size: 680000,
          },
        ],
      },
    ]

    for (let i = 0; i < demoPatients.length; i++) {
      const item = demoPatients[i]
      try {
        const patient = app.findFirstRecordByData('patients', 'cpf', item.cpf)
        for (let j = 0; j < item.exams.length; j++) {
          const ex = item.exams[j]
          const existing = app.findRecordsByFilter(
            'exams',
            "patient = '" + patient.id + "' && exam_name = '" + ex.name + "'",
            '',
            1,
            0,
          )
          if (existing.length === 0) {
            const rec = new Record(exams)
            rec.set('patient', patient.id)
            rec.set('exam_name', ex.name)
            rec.set('exam_date', ex.date)
            rec.set('file_name', ex.fileName)
            rec.set('file_size', ex.size)
            rec.set('created_by', j % 2 === 0 ? adminId : colabId)
            app.save(rec)

            const a = new Record(auditLogs)
            a.set('action', 'upload_exam')
            a.set('entity_type', 'exam')
            a.set('entity_id', rec.id)
            a.set('description', 'Inclusão de laudo médico: ' + ex.name)
            if (adminId) a.set('user', j % 2 === 0 ? adminId : colabId)
            a.set(
              'user_name',
              j % 2 === 0 ? 'Dr. André Scafura (Administrador)' : 'Mariana Silva (Atendimento)',
            )
            a.set('user_role', j % 2 === 0 ? 'admin' : 'colaborador')
            a.set('patient_id', patient.id)
            a.set('patient_name', patient.getString('name'))
            a.set('ip_address', '127.0.0.1')
            app.save(a)
          }
        }
      } catch (_) {}
    }
  },
  (app) => {},
)
