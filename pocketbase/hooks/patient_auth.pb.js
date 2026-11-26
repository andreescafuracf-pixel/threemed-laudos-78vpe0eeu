// PocketBase server-side hooks for ThreeMed Laudos
// Routes:
// 1. POST /backend/v1/patient-auth/request-code
// 2. POST /backend/v1/patient-auth/verify-code  (aceita o OTP do e-mail OU o código master do dia)
// 3. GET /backend/v1/patient-auth/my-exams
// 4. POST /backend/v1/patient-auth/log-access
// 5. GET  /backend/v1/patient-auth/lgpd-consent   (a clínica pediu: LGPD itens 1 a 3)
// 6. POST /backend/v1/patient-auth/lgpd-consent

// Versão do termo de consentimento LGPD exibido no portal. Ao alterá-la,
// os pacientes veem o termo novamente e o novo aceite é registrado.
// (Constante replicada dentro de cada callback: a JSVM do PocketBase não
// expõe declarações de topo de arquivo aos callbacks.)

routerAdd('POST', '/backend/v1/patient-auth/request-code', (e) => {
  const body = e.requestInfo().body
  const rawCpf = body.cpf ? String(body.cpf).replace(/\D/g, '') : ''
  const birthDate = body.birth_date ? String(body.birth_date).trim() : ''

  if (!rawCpf || rawCpf.length !== 11) {
    return e.json(400, { error: 'CPF inválido. Informe os 11 dígitos numéricos.' })
  }

  if (!birthDate) {
    return e.json(400, { error: 'Data de nascimento é obrigatória.' })
  }

  // Find matching patient
  let patient
  try {
    patient = $app.findFirstRecordByFilter('patients', 'cpf = {:cpf} && birth_date = {:bdate}', {
      cpf: rawCpf,
      bdate: birthDate,
    })
  } catch (_) {
    return e.json(404, {
      error:
        'Paciente não localizado com os dados informados. Verifique seu CPF e data de nascimento.',
    })
  }

  const email = patient.getString('email')
  if (!email) {
    return e.json(400, {
      error:
        'Paciente não possui e-mail cadastrado na clínica. Por favor, entre em contato com a recepção da ThreeMed.',
    })
  }

  // Generate 6-digit numeric OTP code
  const code = Math.floor(100000 + Math.random() * 900000).toString()
  // Valid for 15 minutes
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString()

  // Invalidate previous active codes for this CPF
  try {
    const oldCodes = $app.findRecordsByFilter(
      'patient_access_codes',
      'cpf = {:cpf} && used = false',
      '',
      50,
      0,
      {
        cpf: rawCpf,
      },
    )
    for (let i = 0; i < oldCodes.length; i++) {
      oldCodes[i].set('used', true)
      $app.save(oldCodes[i])
    }
  } catch (_) {}

  // Save new code record
  const pacCol = $app.findCollectionByNameOrId('patient_access_codes')
  const codeRec = new Record(pacCol)
  codeRec.set('patient', patient.id)
  codeRec.set('cpf', rawCpf)
  codeRec.set('code', code)
  codeRec.set('expires_at', expiresAt)
  codeRec.set('attempts', 0)
  codeRec.set('used', false)
  $app.save(codeRec)

  // Send email via Skip Cloud / PocketBase mailer
  try {
    const message = new MailerMessage({
      from: {
        address: $app.settings().meta.senderAddress || 'atendimento@threemedsaude.com.br',
        name: $app.settings().meta.senderName || 'ThreeMed Laudos',
      },
      to: [{ address: email }],
      subject: 'Seu código de acesso aos exames - ThreeMed Saúde',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 24px;">
            <h2 style="color: #0284c7; margin: 0;">ThreeMed Saúde</h2>
            <p style="color: #64748b; font-size: 14px; margin-top: 4px;">THREEMED LAUDOS – Seus exames disponíveis com segurança, praticidade e cuidado.</p>
          </div>
          <p>Olá, <strong>${patient.getString('name')}</strong>!</p>
          <p>Você solicitou acesso ao Portal de Laudos e Exames da ThreeMed Saúde. Utilize o código de segurança temporário abaixo para confirmar sua identidade:</p>
          <div style="text-align: center; margin: 30px 0;">
            <div style="display: inline-block; background-color: #f0f9ff; border: 2px dashed #0284c7; padding: 16px 36px; font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #0369a1; border-radius: 8px;">
              ${code}
            </div>
          </div>
          <p style="color: #64748b; font-size: 13px;">Este código é válido por 15 minutos e para um único acesso. Não compartilhe este código com terceiros.</p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
          <p style="color: #94a3b8; font-size: 12px; text-align: center;">Se você não solicitou este acesso, desconsidere esta mensagem ou entre em contato conosco.</p>
        </div>
      `,
    })
    $app.newMailClient().send(message)
  } catch (err) {
    console.log('Erro ao enviar e-mail OTP:', err)
  }

  // Obfuscate email for user feedback: c***a@domain.com
  const emailParts = email.split('@')
  const maskedLocal =
    emailParts[0].length > 2
      ? emailParts[0][0] + '***' + emailParts[0][emailParts[0].length - 1]
      : emailParts[0][0] + '***'
  const maskedEmail = maskedLocal + '@' + emailParts[1]

  // Segurança: o código temporário NUNCA é devolvido na resposta — só via e-mail.
  return e.json(200, {
    success: true,
    message: 'Código de verificação enviado para o seu e-mail.',
    maskedEmail: maskedEmail,
  })
})

routerAdd('POST', '/backend/v1/patient-auth/verify-code', (e) => {
  const body = e.requestInfo().body
  const rawCpf = body.cpf ? String(body.cpf).replace(/\D/g, '') : ''
  const code = body.code ? String(body.code).replace(/\D/g, '') : ''

  if (!rawCpf || !code) {
    return e.json(400, { error: 'CPF e código são obrigatórios.' })
  }

  // --- Vínculo com o código master: o MESMO campo do portal aceita o OTP do
  // e-mail OU o código master do dia. A derivação é IDÊNTICA à da rota
  // /backend/v1/master-code/* (mesma chave, mesmo formato). A chave do dia usa
  // o horário de Brasília (UTC-3, sem horário de verão desde 2019) e é a MESMA
  // em todas as rotas, então o código exibido no painel e o validado aqui nunca
  // divergem — o código renova à meia-noite de Brasília (e não mais à meia-noite
  // UTC = 21h de Brasília). O código da véspera segue valendo por tolerância
  // (colagem no limite da virada). Uma tentativa errada de master NÃO consome as
  // tentativas do OTP: o código só cai no fluxo de OTP se não for o master.
  // (Funções/constantes de topo de arquivo não são visíveis aos callbacks da
  // JSVM: a derivação fica replicada dentro de cada rota.)
  const BR_OFFSET_MS = 3 * 3600 * 1000
  const brDayKey = new Date(Date.now() - BR_OFFSET_MS).toISOString().slice(0, 10)
  const brYesterdayKey = new Date(Date.now() - BR_OFFSET_MS - 86400000).toISOString().slice(0, 10)
  let masterSecret = ''
  try {
    masterSecret = $app
      .findFirstRecordByFilter('master_code_security', 'id != ""', {})
      .getString('secret')
  } catch (_) {}
  const deriveMaster = (key) => {
    const hmac = $security.hs256('master-code:' + key, masterSecret)
    return (parseInt(hmac.slice(0, 8), 16) % 1000000).toString().padStart(6, '0')
  }
  const isMasterCode =
    !!masterSecret && (code === deriveMaster(brDayKey) || code === deriveMaster(brYesterdayKey))

  if (isMasterCode) {
    let patient
    try {
      patient = $app.findFirstRecordByFilter('patients', 'cpf = {:cpf}', { cpf: rawCpf })
    } catch (_) {
      return e.json(404, {
        error:
          'Paciente não localizado com os dados informados. Verifique seu CPF e data de nascimento.',
      })
    }

    // Sessão idêntica à do fluxo de OTP (30 min de inatividade)
    const pacCol = $app.findCollectionByNameOrId('patient_access_codes')
    const sessRec = new Record(pacCol)
    sessRec.set('patient', patient.id)
    sessRec.set('cpf', rawCpf)
    sessRec.set('code', 'MASTER-' + $security.randomString(8))
    sessRec.set('expires_at', new Date(Date.now() + 30 * 60 * 1000).toISOString())
    sessRec.set('attempts', 0)
    sessRec.set('used', false)
    sessRec.set('session_token', $security.randomString(40))
    $app.save(sessRec)

    const cpfDigits = patient.getString('cpf')
    const maskedCpf = cpfDigits.substring(0, 3) + '.***.***-' + cpfDigits.substring(9, 11)

    // Auditoria: ação própria (badge "Acesso via Código Master" em Relatórios)
    try {
      const a = new Record($app.findCollectionByNameOrId('audit_logs'))
      a.set('action', 'login_patient_master')
      a.set('entity_type', 'session')
      a.set('entity_id', sessRec.id)
      a.set(
        'description',
        'Acesso autenticado ao portal via CÓDIGO MASTER de suporte (acesso assistido pela equipe).',
      )
      a.set('user_name', 'Paciente: ' + patient.getString('name'))
      a.set('user_role', 'patient')
      a.set('via_master', true)
      a.set('patient_id', patient.id)
      a.set('patient_name', patient.getString('name'))
      a.set('ip_address', 'portal-web-master')
      $app.save(a)
    } catch (err) {
      console.log('Erro ao auditar acesso por código master:', err)
    }

    return e.json(200, {
      token: sessRec.getString('session_token'),
      patient: {
        id: patient.id,
        name: patient.getString('name'),
        cpf_masked: maskedCpf,
        internal_code: patient.getString('internal_code'),
        email_masked: patient.getString('email'),
      },
    })
  }

  // --- Fluxo normal de OTP por e-mail (inalterado) ---
  // Registros de sessão criados pelo código master (code = "MASTER-...") não
  // entram nesta busca: um master usado antes não pode "capturar" a verificação
  // de um OTP posterior do mesmo CPF.
  let codeRec
  try {
    codeRec = $app.findFirstRecordByFilter(
      'patient_access_codes',
      'cpf = {:cpf} && used = false && code !~ "MASTER"',
      {
        cpf: rawCpf,
      },
    )
  } catch (_) {
    return e.json(400, {
      error: 'Nenhum código ativo encontrado para este CPF. Solicite um novo código.',
    })
  }

  // Check expiration
  const expiresAt = new Date(codeRec.getString('expires_at')).getTime()
  if (Date.now() > expiresAt) {
    codeRec.set('used', true)
    $app.save(codeRec)
    return e.json(400, { error: 'O código informado expirou. Solicite um novo código de acesso.' })
  }

  // Check max attempts (limit 5 attempts)
  const attempts = codeRec.getInt('attempts') + 1
  codeRec.set('attempts', attempts)

  if (attempts > 5) {
    codeRec.set('used', true)
    $app.save(codeRec)
    return e.json(429, {
      error: 'Limite de tentativas excedido por motivos de segurança. Solicite um novo código.',
    })
  }

  if (codeRec.getString('code') !== code) {
    $app.save(codeRec)
    return e.json(400, { error: `Código incorreto. Você tem mais ${5 - attempts} tentativa(s).` })
  }

  // Mark as used
  codeRec.set('used', true)

  // Generate secure session token
  const sessionToken = $security.randomString(40)
  codeRec.set('session_token', sessionToken)
  // A partir daqui expires_at significa "sessão válida até" (janela de inatividade de
  // 30 min, estendida a cada acesso pelo hook exam_file.pb.js) — NÃO mais a validade do OTP.
  codeRec.set('expires_at', new Date(Date.now() + 30 * 60 * 1000).toISOString())
  $app.save(codeRec)

  // Get patient details
  const patient = $app.findRecordById('patients', codeRec.getString('patient'))

  // Mask CPF for privacy: 123.***.***-09
  const cpfDigits = patient.getString('cpf')
  const maskedCpf = cpfDigits.substring(0, 3) + '.***.***-' + cpfDigits.substring(9, 11)

  // Audit log for patient login
  try {
    const auditCol = $app.findCollectionByNameOrId('audit_logs')
    const a = new Record(auditCol)
    a.set('action', 'login_patient')
    a.set('entity_type', 'session')
    a.set('entity_id', patient.id)
    a.set('description', 'Acesso autenticado ao portal do paciente via código por e-mail.')
    a.set('user_name', 'Paciente: ' + patient.getString('name'))
    a.set('user_role', 'patient')
    a.set('patient_id', patient.id)
    a.set('patient_name', patient.getString('name'))
    a.set('ip_address', 'portal-web')
    $app.save(a)
  } catch (_) {}

  return e.json(200, {
    token: sessionToken,
    patient: {
      id: patient.id,
      name: patient.getString('name'),
      cpf_masked: maskedCpf,
      internal_code: patient.getString('internal_code'),
      email_masked: patient.getString('email'),
    },
  })
})

routerAdd('GET', '/backend/v1/patient-auth/my-exams', (e) => {
  const query = e.requestInfo().query
  // e.request.header.get é case-insensitive; o map requestInfo().headers vem com
  // chaves canonicalizadas em formato Go (ex.: X-Patient-Token), o que quebrava a
  // busca pela chave minúscula e devolvia 401 mesmo com token válido.
  const headerToken = e.request.header.get('x-patient-token')
  const token = headerToken || query['token']

  if (!token) {
    return e.json(401, { error: 'Acesso não autorizado. Sessão de paciente ausente ou expirada.' })
  }

  let codeRec
  try {
    codeRec = $app.findFirstRecordByFilter('patient_access_codes', 'session_token = {:token}', {
      token: token,
    })
  } catch (_) {
    return e.json(401, { error: 'Sessão inválida ou expirada. Efetue um novo login.' })
  }

  const patientId = codeRec.getString('patient')
  const exams = $app.findRecordsByFilter('exams', 'patient = {:patientId}', '-exam_date', 100, 0, {
    patientId: patientId,
  })

  const list = []
  for (let i = 0; i < exams.length; i++) {
    const ex = exams[i]
    list.push({
      id: ex.id,
      exam_name: ex.getString('exam_name'),
      exam_date: ex.getString('exam_date'),
      file_name: ex.getString('file_name') || 'laudo.pdf',
      file_size: ex.getInt('file_size'),
      has_pdf: !!ex.getString('pdf_file'),
      created: ex.getString('created'),
    })
  }

  // Verifica se o paciente já aceitou a versão atual do termo LGPD
  // (a JSVM não expõe funções de topo de arquivo aos callbacks: a checagem
  // e a versão do termo ficam replicadas dentro de cada rota).
  const LGPD_TERM_VERSION = '2025-01'
  let alreadyAccepted = false
  try {
    const consents = $app.findRecordsByFilter(
      'lgpd_consents',
      'patient = {:pid} && term_version = {:ver} && accepted = true',
      '',
      1,
      0,
      { pid: patientId, ver: LGPD_TERM_VERSION },
    )
    alreadyAccepted = consents.length > 0
  } catch (_) {}

  return e.json(200, {
    exams: list,
    lgpd: {
      term_version: LGPD_TERM_VERSION,
      accepted: alreadyAccepted,
    },
  })
})

// LGPD item 2: consulta o estado do consentimento do paciente logado.
routerAdd('GET', '/backend/v1/patient-auth/lgpd-consent', (e) => {
  const query = e.requestInfo().query
  const token = e.request.header.get('x-patient-token') || query['token']
  if (!token) {
    return e.json(401, { error: 'Sessão inválida ou expirada. Efetue um novo login.' })
  }

  let codeRec
  try {
    codeRec = $app.findFirstRecordByFilter('patient_access_codes', 'session_token = {:token}', {
      token: token,
    })
  } catch (_) {
    return e.json(401, { error: 'Sessão inválida ou expirada. Efetue um novo login.' })
  }

  const LGPD_TERM_VERSION = '2025-01'
  let alreadyAccepted = false
  try {
    const consents = $app.findRecordsByFilter(
      'lgpd_consents',
      'patient = {:pid} && term_version = {:ver} && accepted = true',
      '',
      1,
      0,
      { pid: codeRec.getString('patient'), ver: LGPD_TERM_VERSION },
    )
    alreadyAccepted = consents.length > 0
  } catch (_) {}

  return e.json(200, {
    term_version: LGPD_TERM_VERSION,
    accepted: alreadyAccepted,
  })
})

// LGPD item 2: registra o aceite (ou a recusa) do termo LGPD e grava na
// trilha de auditoria. Aceite repetido da mesma versão é idempotente.
routerAdd('POST', '/backend/v1/patient-auth/lgpd-consent', (e) => {
  const body = e.requestInfo().body
  const token = e.request.header.get('x-patient-token') || body.token
  if (!token) {
    return e.json(401, { error: 'Sessão inválida ou expirada. Efetue um novo login.' })
  }

  let codeRec
  try {
    codeRec = $app.findFirstRecordByFilter('patient_access_codes', 'session_token = {:token}', {
      token: token,
    })
  } catch (_) {
    return e.json(401, { error: 'Sessão inválida ou expirada. Efetue um novo login.' })
  }

  const LGPD_TERM_VERSION = '2025-01'
  const accepted = !!body.accepted
  const patient = $app.findRecordById('patients', codeRec.getString('patient'))

  let consent
  try {
    consent = $app.findFirstRecordByFilter(
      'lgpd_consents',
      'patient = {:pid} && term_version = {:ver}',
      { pid: patient.id, ver: LGPD_TERM_VERSION },
    )
  } catch (_) {}

  if (accepted) {
    const nowIso = new Date().toISOString()
    if (!consent || !consent.getBool('accepted')) {
      if (!consent) {
        consent = new Record($app.findCollectionByNameOrId('lgpd_consents'))
        consent.set('patient', patient.id)
        consent.set('term_version', LGPD_TERM_VERSION)
      }
      consent.set('accepted', true)
      consent.set('accepted_at', nowIso)
      consent.set('source', 'portal')
      consent.set('patient_name', patient.getString('name'))
      $app.save(consent)

      // Trilha de auditoria (visível ao administrador em Relatórios)
      try {
        const a = new Record($app.findCollectionByNameOrId('audit_logs'))
        a.set('action', 'lgpd_consent')
        a.set('entity_type', 'lgpd_consent')
        a.set('entity_id', consent.id)
        a.set('description', 'Termo LGPD aceito pelo paciente (versão ' + LGPD_TERM_VERSION + ').')
        a.set('user_name', 'Paciente: ' + patient.getString('name'))
        a.set('user_role', 'patient')
        a.set('patient_id', patient.id)
        a.set('patient_name', patient.getString('name'))
        a.set('ip_address', 'portal-web')
        $app.save(a)
      } catch (err) {
        console.log('Erro ao auditar aceite LGPD:', err)
      }
    }
    return e.json(200, { accepted: true, term_version: LGPD_TERM_VERSION })
  }

  // Recusa: registrada apenas na auditoria (sem gravar consentimento),
  // e o portal orienta o contato com a clínica.
  try {
    const a = new Record($app.findCollectionByNameOrId('audit_logs'))
    a.set('action', 'lgpd_refusal')
    a.set('entity_type', 'lgpd_consent')
    a.set('entity_id', patient.id)
    a.set('description', 'Paciente recusou o termo LGPD (versão ' + LGPD_TERM_VERSION + ').')
    a.set('user_name', 'Paciente: ' + patient.getString('name'))
    a.set('user_role', 'patient')
    a.set('patient_id', patient.id)
    a.set('patient_name', patient.getString('name'))
    a.set('ip_address', 'portal-web')
    $app.save(a)
  } catch (err) {
    console.log('Erro ao auditar recusa LGPD:', err)
  }
  return e.json(200, { accepted: false, term_version: LGPD_TERM_VERSION })
})

routerAdd('POST', '/backend/v1/patient-auth/log-access', (e) => {
  const body = e.requestInfo().body
  // e.request.header.get é case-insensitive (o map requestInfo().headers vem com
  // chaves canonicalizadas em formato Go, ex.: X-Patient-Token).
  const token = e.request.header.get('x-patient-token') || body.token
  const examId = body.exam_id
  const actionType = body.action || 'view_exam' // "view_exam" or "download_exam"

  if (!examId) return e.json(400, { error: 'ID do exame obrigatório.' })

  let patientName = 'Paciente'
  let patientId = ''

  if (token) {
    try {
      const codeRec = $app.findFirstRecordByFilter(
        'patient_access_codes',
        'session_token = {:token}',
        { token },
      )
      patientId = codeRec.getString('patient')
      const pat = $app.findRecordById('patients', patientId)
      patientName = pat.getString('name')
    } catch (_) {}
  }

  try {
    const exam = $app.findRecordById('exams', examId)
    if (!exam) return e.json(404, { error: 'Exame não encontrado.' })
    const auditCol = $app.findCollectionByNameOrId('audit_logs')
    const a = new Record(auditCol)
    a.set('action', actionType)
    a.set('entity_type', 'exam')
    a.set('entity_id', examId)
    a.set(
      'description',
      (actionType === 'download_exam'
        ? 'Download do laudo em PDF: '
        : 'Visualização online do laudo: ') + exam.getString('exam_name'),
    )
    a.set('user_name', 'Paciente: ' + patientName)
    a.set('user_role', 'patient')
    if (patientId) a.set('patient_id', patientId)
    a.set('patient_name', patientName)
    a.set('ip_address', 'portal-web')
    $app.save(a)
  } catch (_) {}

  return e.json(200, { success: true })
})
