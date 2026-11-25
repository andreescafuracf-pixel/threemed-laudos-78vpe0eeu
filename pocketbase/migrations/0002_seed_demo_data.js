migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users')
    const patients = app.findCollectionByNameOrId('patients')
    const exams = app.findCollectionByNameOrId('exams')
    const auditLogs = app.findCollectionByNameOrId('audit_logs')

    // 1. Seed admin user
    let adminId = ''
    try {
      const admin = app.findAuthRecordByEmail('users', 'andre_scafuracf@hotmail.com')
      admin.set('role', 'admin')
      admin.set('active', true)
      admin.set('name', 'Dr. André Scafura (Administrador)')
      app.save(admin)
      adminId = admin.id
    } catch (_) {
      const admin = new Record(users)
      admin.setEmail('andre_scafuracf@hotmail.com')
      admin.setPassword('Skip@Pass')
      admin.setVerified(true)
      admin.set('name', 'Dr. André Scafura (Administrador)')
      admin.set('role', 'admin')
      admin.set('active', true)
      app.save(admin)
      adminId = admin.id
    }

    // 2. Seed Colaborador user
    let colabId = ''
    try {
      const colab = app.findAuthRecordByEmail('users', 'colaborador@threemedsaude.com.br')
      colab.set('role', 'colaborador')
      colab.set('active', true)
      colab.set('name', 'Mariana Silva (Atendimento)')
      app.save(colab)
      colabId = colab.id
    } catch (_) {
      const colab = new Record(users)
      colab.setEmail('colaborador@threemedsaude.com.br')
      colab.setPassword('Skip@Pass')
      colab.setVerified(true)
      colab.set('name', 'Mariana Silva (Atendimento)')
      colab.set('role', 'colaborador')
      colab.set('active', true)
      app.save(colab)
      colabId = colab.id
    }

    // Minimal valid PDF note for seed

    // 3. Seed demo patients (Fictional names, CPF valid digits format)
    const demoPatients = [
      {
        cpf: '12345678909',
        name: 'Carlos Eduardo Silveira',
        birth_date: '1985-04-12',
        internal_code: 'MED-2024-0001',
        email: 'carlos.silveira.demo@gmail.com',
        phone: '(11) 98765-4321',
        exams: [
          {
            name: 'Ressonância Magnética de Crânio',
            date: '2024-10-15',
            fileName: 'laudo_rm_cranio_carlos.pdf',
          },
          {
            name: 'Hemograma Completo e Bioquímica',
            date: '2024-11-02',
            fileName: 'laudo_laboratorial_carlos.pdf',
          },
        ],
      },
      {
        cpf: '98765432100',
        name: 'Beatriz Helena Albuquerque',
        birth_date: '1992-08-23',
        internal_code: 'MED-2024-0002',
        email: 'beatriz.albuquerque.demo@gmail.com',
        phone: '(11) 99123-8844',
        exams: [
          {
            name: 'Ultrassonografia Abdominal Total',
            date: '2024-11-10',
            fileName: 'laudo_usg_abdominal_beatriz.pdf',
          },
          {
            name: 'Ecocardiograma Transtorácico com Doppler',
            date: '2024-11-20',
            fileName: 'laudo_ecocardiograma_beatriz.pdf',
          },
        ],
      },
      {
        cpf: '45678912301',
        name: 'Rodrigo Mendes Fagundes',
        birth_date: '1978-12-05',
        internal_code: 'MED-2024-0003',
        email: 'rodrigo.fagundes.demo@gmail.com',
        phone: '(21) 97531-2468',
        exams: [
          {
            name: 'Tomografia Computadorizada de Tórax',
            date: '2024-11-18',
            fileName: 'laudo_tc_torax_rodrigo.pdf',
          },
        ],
      },
    ]

    for (let i = 0; i < demoPatients.length; i++) {
      const pData = demoPatients[i]
      let patientRecord = null
      try {
        patientRecord = app.findFirstRecordByData('patients', 'cpf', pData.cpf)
      } catch (_) {
        patientRecord = new Record(patients)
        patientRecord.set('cpf', pData.cpf)
        patientRecord.set('name', pData.name)
        patientRecord.set('birth_date', pData.birth_date)
        patientRecord.set('internal_code', pData.internal_code)
        patientRecord.set('email', pData.email)
        patientRecord.set('phone', pData.phone)
        app.save(patientRecord)

        // Log patient creation audit
        const pAudit = new Record(auditLogs)
        pAudit.set('action', 'create_patient')
        pAudit.set('entity_type', 'patient')
        pAudit.set('entity_id', patientRecord.id)
        pAudit.set('description', 'Cadastro inicial de paciente realizado.')
        pAudit.set('user', adminId)
        pAudit.set('user_name', 'Dr. André Scafura (Administrador)')
        pAudit.set('user_role', 'admin')
        pAudit.set('patient_id', patientRecord.id)
        pAudit.set('patient_name', pData.name)
        pAudit.set('ip_address', '127.0.0.1')
        app.save(pAudit)
      }

      // Insert sample exams for this patient if not already present
      for (let j = 0; j < pData.exams.length; j++) {
        const ex = pData.exams[j]
        const existingExams = app.findRecordsByFilter(
          'exams',
          "patient = '" + patientRecord.id + "' && exam_name = '" + ex.name + "'",
          '',
          1,
          0,
        )
        if (existingExams.length === 0) {
          const examRecord = new Record(exams)
          examRecord.set('patient', patientRecord.id)
          examRecord.set('exam_name', ex.name)
          examRecord.set('exam_date', ex.date)
          examRecord.set('file_name', ex.fileName)
          examRecord.set('file_size', 54200)
          examRecord.set('created_by', j % 2 === 0 ? adminId : colabId)

          try {
            app.save(examRecord)
          } catch (_) {}

          // Audit upload
          const eAudit = new Record(auditLogs)
          eAudit.set('action', 'upload_exam')
          eAudit.set('entity_type', 'exam')
          eAudit.set('entity_id', examRecord.id)
          eAudit.set('description', 'Inclusão de laudo médico: ' + ex.name)
          eAudit.set('user', j % 2 === 0 ? adminId : colabId)
          eAudit.set(
            'user_name',
            j % 2 === 0 ? 'Dr. André Scafura (Administrador)' : 'Mariana Silva (Atendimento)',
          )
          eAudit.set('user_role', j % 2 === 0 ? 'admin' : 'colaborador')
          eAudit.set('patient_id', patientRecord.id)
          eAudit.set('patient_name', pData.name)
          eAudit.set('ip_address', '127.0.0.1')
          app.save(eAudit)
        }
      }
    }

    // Sample access audit entries
    const sampleAudits = [
      {
        action: 'login_admin',
        entity_type: 'session',
        entity_id: adminId,
        description: 'Login de administrador efetuado com sucesso.',
        user: adminId,
        user_name: 'Dr. André Scafura (Administrador)',
        user_role: 'admin',
        ip_address: '189.40.12.8',
      },
      {
        action: 'login_patient',
        entity_type: 'session',
        entity_id: '',
        description: 'Acesso de paciente autenticado via código temporário enviado por e-mail.',
        user: null,
        user_name: 'Paciente: Carlos Eduardo Silveira',
        user_role: 'patient',
        patient_name: 'Carlos Eduardo Silveira',
        ip_address: '177.20.55.90',
      },
      {
        action: 'view_exam',
        entity_type: 'exam',
        entity_id: '',
        description: 'Visualização online de laudo: Ressonância Magnética de Crânio',
        user: null,
        user_name: 'Paciente: Carlos Eduardo Silveira',
        user_role: 'patient',
        patient_name: 'Carlos Eduardo Silveira',
        ip_address: '177.20.55.90',
      },
    ]

    for (let k = 0; k < sampleAudits.length; k++) {
      const s = sampleAudits[k]
      const aud = new Record(auditLogs)
      aud.set('action', s.action)
      aud.set('entity_type', s.entity_type)
      aud.set('entity_id', s.entity_id)
      aud.set('description', s.description)
      if (s.user) aud.set('user', s.user)
      aud.set('user_name', s.user_name)
      aud.set('user_role', s.user_role)
      if (s.patient_name) aud.set('patient_name', s.patient_name)
      aud.set('ip_address', s.ip_address)
      app.save(aud)
    }
  },
  (app) => {
    // Seeds cleanup if down
  },
)
