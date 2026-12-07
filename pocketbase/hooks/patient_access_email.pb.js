// E-mail de acesso ao portal — disparado manualmente pelo painel
// (botão "Enviar acesso ao portal" no prontuário individual do paciente).
//
// Rotas:
//   POST /backend/v1/patient-access/send  (exige sessão de colaborador do painel)
//
// O e-mail segue o MESMO padrão visual/texto de exam_notification.pb.js
// (MailerMessage + $app.newMailClient()): saudação pelo nome, explicação do
// acesso (CPF + data de nascimento + código temporário recebido por e-mail ao
// solicitar) e o botão "Acessar o Portal de Laudos" apontando para
// https://laudo.threemed.com.br. Nenhum código OTP é gerado nem enviado aqui:
// o paciente solicita o código no portal e o recebe por e-mail (fluxo de OTP
// inalterado). Cada envio (e cada tentativa sem e-mail cadastrado) é registrado
// na trilha de auditoria como action "resend_patient_access", com o usuário do
// painel responsável.
//
// Padrões da plataforma respeitados: autenticação igual à rota /master-code/current
// (e.auth com fallback Bearer explícito); cabeçalhos customizados, quando houver,
// lidos com e.request.header.get() (case-insensitive); toda a lógica INLINE no
// callback (a JSVM não expõe declarações de topo de arquivo aos callbacks).
routerAdd('POST', '/backend/v1/patient-access/send', (e) => {
  // --- Autenticação: somente colaboradores autenticados no painel ---
  let staff
  try {
    staff = e.auth
  } catch (_) {
    staff = null
  }
  if (!staff || staff.id == '') {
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

  const body = e.requestInfo().body
  const patientId = body.patient_id ? String(body.patient_id).trim() : ''
  if (!patientId) {
    return e.json(400, { error: 'Identificador do paciente é obrigatório.' })
  }

  let patient
  try {
    patient = $app.findRecordById('patients', patientId)
  } catch (_) {
    return e.json(404, { error: 'Paciente não encontrado.' })
  }

  const patientName = patient.getString('name')
  const email = patient.getString('email') || ''

  // Paciente sem e-mail cadastrado: NADA é enviado (nem geramos código);
  // o painel orienta a atualização do cadastro.
  if (!email) {
    try {
      const a = new Record($app.findCollectionByNameOrId('audit_logs'))
      a.set('action', 'resend_patient_access')
      a.set('entity_type', 'patient')
      a.set('entity_id', patient.id)
      a.set(
        'description',
        'Tentativa de envio de acesso ao portal BLOQUEADA: paciente SEM e-mail cadastrado.',
      )
      a.set('user', staff.id)
      a.set('user_name', staff.getString('name') || staff.getString('email'))
      a.set('user_role', staff.getString('role') || 'colaborador')
      a.set('patient_id', patient.id)
      a.set('patient_name', patientName)
      a.set('ip_address', 'painel-web')
      $app.save(a)
    } catch (err) {
      console.log('Erro ao auditar envio de acesso sem e-mail:', err)
    }
    return e.json(400, {
      error:
        'Este paciente não possui e-mail cadastrado. Atualize o cadastro antes de enviar o acesso ao portal.',
      code: 'NO_EMAIL',
    })
  }

  // Link do portal — tela de login, onde o paciente se autentica com CPF,
  // data de nascimento e o código temporário que ele recebe por e-mail.
  const PORTAL_URL = 'https://laudo.threemed.com.br'

  try {
    const message = new MailerMessage({
      from: {
        address: $app.settings().meta.senderAddress || 'atendimento@threemedsaude.com.br',
        name: $app.settings().meta.senderName || 'ThreeMed Laudos',
      },
      to: [{ address: email }],
      subject: 'Como acessar o Portal de Laudos - ThreeMed Saúde',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 24px;">
            <h2 style="color: #0284c7; margin: 0;">ThreeMed Saúde</h2>
            <p style="color: #64748b; font-size: 14px; margin-top: 4px;">THREEMED LAUDOS – Seus exames disponíveis com segurança, praticidade e cuidado.</p>
          </div>
          <p>Olá, <strong>${patientName}</strong>!</p>
          <p>A recepção da ThreeMed Saúde preparou o seu acesso ao <strong>Portal de Laudos e Exames</strong>. Nele você consulta e baixa os seus laudos em PDF com total segurança.</p>
          <p><strong>Como acessar:</strong></p>
          <p style="margin-top: -6px;">
            1. Clique no botão abaixo para abrir o portal;<br />
            2. Informe seu <strong>CPF</strong> e sua <strong>data de nascimento</strong>;<br />
            3. Ao solicitar, um <strong>código temporário</strong> será enviado para este seu e-mail — basta digitá-lo para entrar.
          </p>
          <p style="text-align: center; margin: 28px 0;">
            <a href="${PORTAL_URL}"
               style="display: inline-block; background-color: #0284c7; color: #ffffff; text-decoration: none; padding: 12px 32px; font-size: 15px; font-weight: bold; border-radius: 8px;">
              Acessar o Portal de Laudos
            </a>
          </p>
          <p style="text-align: center; color: #64748b; font-size: 13px;">ou copie e cole no navegador:<br /><strong style="color: #0369a1;">${PORTAL_URL}</strong></p>
          <p style="color: #64748b; font-size: 13px;">Por segurança, o código temporário é pessoal e vale por tempo limitado. Nunca enviamos o laudo em anexo: ele só é liberado dentro do portal, após a confirmação da sua identidade.</p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
          <p style="color: #94a3b8; font-size: 12px; text-align: center;">Se você não reconhece este aviso, desconsidere esta mensagem ou entre em contato com a recepção da ThreeMed.</p>
        </div>
      `,
    })
    $app.newMailClient().send(message)
  } catch (err) {
    console.log('Erro ao enviar e-mail de acesso ao portal para ' + email + ':', err)
    return e.json(500, {
      error: 'Não foi possível enviar o e-mail agora. Tente novamente em instantes.',
    })
  }

  // Auditoria: envio realizado, com o usuário do painel responsável
  try {
    const a = new Record($app.findCollectionByNameOrId('audit_logs'))
    a.set('action', 'resend_patient_access')
    a.set('entity_type', 'patient')
    a.set('entity_id', patient.id)
    a.set('description', 'E-mail com instruções de acesso ao portal enviado para ' + email + '.')
    a.set('user', staff.id)
    a.set('user_name', staff.getString('name') || staff.getString('email'))
    a.set('user_role', staff.getString('role') || 'colaborador')
    a.set('patient_id', patient.id)
    a.set('patient_name', patientName)
    a.set('ip_address', 'painel-web')
    $app.save(a)
  } catch (err) {
    console.log('Erro ao auditar envio de acesso ao portal:', err)
  }

  return e.json(200, {
    success: true,
    message: 'E-mail de acesso enviado para ' + email + '.',
    email: email,
  })
})
