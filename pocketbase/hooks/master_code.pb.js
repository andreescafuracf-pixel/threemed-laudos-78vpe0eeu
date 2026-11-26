// Código master diário — suporte de acesso ao portal do paciente
// Rotas:
//   POST /backend/v1/master-code/verify    (uso no portal; público, com rate limit)
//   GET  /backend/v1/master-code/current   (exclusivo do painel; exige sessão de colaborador)
//
// O código do dia é DERIVADO (nunca guardado em banco): HMAC-SHA256 do segredo
// da coleção master_code_security com a chave do dia UTC. Com isso ele renova
// sozinho à meia-noite (o de ontem para de funcionar), sem cron nem job agendado.
// O código nunca é devolvido por rotas do portal; só pelo endpoint do painel.

routerAdd('POST', '/backend/v1/master-code/verify', (e) => {
  const body = e.requestInfo().body
  const rawCpf = body.cpf ? String(body.cpf).replace(/\D/g, '') : ''
  const birthDate = body.birth_date ? String(body.birth_date).trim() : ''
  const code = body.code ? String(body.code).trim() : ''

  if (!rawCpf || rawCpf.length !== 11 || !birthDate || !code) {
    return e.json(400, { error: 'CPF, data de nascimento e código são obrigatórios.' })
  }

  // --- Estado de segurança (segredo + rate limit) ---
  let secRec
  try {
    secRec = $app.findFirstRecordByFilter('master_code_security', 'id != ""', {})
  } catch (_) {
    return e.json(500, { error: 'Código master indisponível. Tente mais tarde.' })
  }

  // --- Código do dia (derivação determinística) ---
  // Mesma chave do dia de /patient-auth/verify-code e do endpoint /current:
  // horário de Brasília (UTC-3, sem horário de verão desde 2019), para que o
  // código exibido no painel e o validado no portal sejam SEMPRE o mesmo — o
  // código renova à meia-noite de Brasília (e não mais à meia-noite UTC, que
  // é 21h de Brasília). O código da véspera segue valendo por tolerância.
  const BR_OFFSET_MS = 3 * 3600 * 1000
  const dayKey = new Date(Date.now() - BR_OFFSET_MS).toISOString().slice(0, 10)
  const yesterdayKey = new Date(Date.now() - BR_OFFSET_MS - 86400000).toISOString().slice(0, 10)
  const secret = secRec.getString('secret')
  const derive = (key) => {
    const hmac = $security.hs256('master-code:' + key, secret)
    return (parseInt(hmac.slice(0, 8), 16) % 1000000).toString().padStart(6, '0')
  }
  const isMaster = code === derive(dayKey) || code === derive(yesterdayKey)

  // Bloqueio por tentativas erradas (como o OTP já faz)
  const lockedUntil = secRec.getString('locked_until')
  if (lockedUntil) {
    const until = new Date(lockedUntil).getTime()
    if (until && until > Date.now()) {
      const mins = Math.max(1, Math.ceil((until - Date.now()) / 60000))
      return e.json(429, {
        error:
          'Bloqueado por tentativas incorretas. Aguarde ' +
          mins +
          ' minuto(s) ou solicite um código por e-mail.',
      })
    }
  }
  const failed = secRec.getInt('failed_attempts')

  // --- Paciente informado (mesma validação do fluxo de OTP por e-mail) ---
  let patient
  try {
    patient = $app.findFirstRecordByFilter('patients', 'cpf = {:cpf} && birth_date = {:bdate}', {
      cpf: rawCpf,
      bdate: birthDate,
    })
  } catch (_) {
    // Mesma mensagem do fluxo normal: não revela se o código ou os dados falharam
    return e.json(404, {
      error:
        'Paciente não localizado com os dados informados. Verifique seu CPF e data de nascimento.',
    })
  }

  if (!isMaster) {
    // Falha no código: registra tentativa e bloqueia após 5 erros
    try {
      const newFailed = failed + 1
      secRec.set('failed_attempts', newFailed)
      if (newFailed >= 5) {
        secRec.set('locked_until', new Date(Date.now() + 15 * 60 * 1000).toISOString())
        secRec.set('failed_attempts', 0)
        $app.save(secRec)
        return e.json(429, {
          error:
            'Limite de tentativas excedido por motivos de segurança. Aguarde 15 minutos ou solicite um código por e-mail.',
        })
      }
      $app.save(secRec)
    } catch (_) {}
    return e.json(400, {
      error:
        'Código master incorreto ou expirado (renova todos os dias). Tente novamente ou solicite um código por e-mail.',
    })
  }

  // Código correto: zera o contador de erros
  try {
    secRec.set('failed_attempts', 0)
    $app.save(secRec)
  } catch (_) {}

  // --- Sessão do portal: MESMA mecânica do verify-code (30 min de inatividade) ---
  const pacCol = $app.findCollectionByNameOrId('patient_access_codes')
  const codeRec = new Record(pacCol)
  codeRec.set('patient', patient.id)
  codeRec.set('cpf', rawCpf)
  codeRec.set('code', 'MASTER-' + $security.randomString(8))
  codeRec.set('expires_at', new Date(Date.now() + 30 * 60 * 1000).toISOString())
  codeRec.set('attempts', 0)
  codeRec.set('used', false)
  codeRec.set('session_token', $security.randomString(40))
  $app.save(codeRec)

  const maskedCpf = rawCpf.substring(0, 3) + '.***.***-' + rawCpf.substring(9, 11)

  // --- Auditoria: ação própria identificando o uso do código master ---
  try {
    const a = new Record($app.findCollectionByNameOrId('audit_logs'))
    a.set('action', 'login_patient_master')
    a.set('entity_type', 'session')
    a.set('entity_id', codeRec.id)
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
    token: codeRec.getString('session_token'),
    patient: {
      id: patient.id,
      name: patient.getString('name'),
      cpf_masked: maskedCpf,
      internal_code: patient.getString('internal_code'),
      email_masked: patient.getString('email'),
    },
  })
})

// Exibe o código master do dia APENAS para colaboradores autenticados no painel
routerAdd('GET', '/backend/v1/master-code/current', (e) => {
  // Autenticação padrão do PocketBase (Bearer do authStore do painel)
  let staff
  try {
    staff = e.auth
  } catch (_) {
    staff = null
  }
  if (!staff || staff.id == '') {
    // Fallback: token Bearer explícito
    try {
      const authHeader = e.request.header.get('Authorization') || ''
      const m = authHeader.match(/^Bearer\s+(.+)$/i)
      if (m) staff = $app.findAuthRecordByToken(m[1], 'auth')
    } catch (_) {
      staff = null
    }
  }
  if (!staff || staff.id == '') {
    return e.json(401, { error: 'Acesso restrito a colaboradores autenticados.' })
  }

  // Bloqueio ativo? Mesmo assim o painel mostra o código (é o canal oficial de
  // suporte); apenas informamos o estado para o painel exibir um aviso.
  let lockedUntil = ''
  try {
    const secRec = $app.findFirstRecordByFilter('master_code_security', 'id != ""', {})
    const lu = secRec.getString('locked_until')
    if (lu && new Date(lu).getTime() > Date.now()) lockedUntil = lu
  } catch (_) {}

  // Mesma chave do dia de /patient-auth/verify-code e de /master-code/verify:
  // horário de Brasília (UTC-3, sem horário de verão desde 2019). O código exibido
  // no painel e o validado no portal são SEMPRE o mesmo; a renovação passou a ser
  // à meia-noite de Brasília (03h UTC), e não mais à meia-noite UTC (21h de Brasília).
  const BR_OFFSET_MS = 3 * 3600 * 1000
  const dayKey = new Date(Date.now() - BR_OFFSET_MS).toISOString().slice(0, 10)
  let secret = ''
  try {
    const secRec = $app.findFirstRecordByFilter('master_code_security', 'id != ""', {})
    secret = secRec.getString('secret')
  } catch (_) {
    return e.json(500, { error: 'Código master indisponível. Tente mais tarde.' })
  }

  const hmac = $security.hs256('master-code:' + dayKey, secret)
  const masterCode = (parseInt(hmac.slice(0, 8), 16) % 1000000).toString().padStart(6, '0')

  // Fim da validade: próxima meia-noite de Brasília (03h UTC do dia seguinte)
  const now = new Date(Date.now() - BR_OFFSET_MS)
  const expiresAt = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 3, 0, 0),
  ).toISOString()

  return e.json(200, {
    code: masterCode,
    day: dayKey,
    expires_at: expiresAt,
    locked_until: lockedUntil,
  })
})
