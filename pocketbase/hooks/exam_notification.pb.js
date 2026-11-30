// Notificação ao paciente por e-mail quando um novo laudo é incluído no painel.
//
// Gatilho: onRecordAfterCreateSuccess na coleção "exams" (qualquer upload que o
// painel confirmar dispara o envio, seja pelo modal, seja pela inclusão rápida).
// O envio acontece DENTRO da própria execução do hook, imediatamente após a
// gravação do exame: a JSVM do PocketBase não possui event loop (nenhum
// setTimeout/goroutine disponível em pb_hooks), então esta é a forma mais
// próxima de fire-and-forget que o ambiente permite — o corpo da mensagem é
// curto e o mailer já é usado nas rotas de OTP/recuperação de senha.
// Qualquer falha (paciente sem e-mail, mailer indisponível etc.) é APENAS
// registrada (console.log + auditoria): nunca interrompe nem devolve erro ao
// colaborador, porque o hook roda depois de o exame já ter sido gravado.
onRecordAfterCreateSuccess((e) => {
  const exam = e.record
  try {
    const patientId = exam.getString('patient')
    let patient
    try {
      patient = $app.findRecordById('patients', patientId)
    } catch (_) {
      console.log('Notificação de novo laudo: paciente ' + patientId + ' não encontrado.')
      return e.next()
    }

    const email = patient.getString('email') || ''
    const patientName = patient.getString('name')
    const examName = exam.getString('exam_name')

    // Paciente sem e-mail cadastrado: upload segue normalmente, sem envio.
    if (!email) {
      console.log(
        'Notificação de novo laudo: paciente ' +
          patientName +
          ' sem e-mail cadastrado — envio ignorado.',
      )
      try {
        const a = new Record($app.findCollectionByNameOrId('audit_logs'))
        a.set('action', 'new_exam_notification')
        a.set('entity_type', 'exam')
        a.set('entity_id', exam.id)
        a.set(
          'description',
          'Novo laudo "' +
            examName +
            '" — paciente SEM e-mail cadastrado: notificação não enviada.',
        )
        a.set('user_name', 'Sistema (notificação de laudo)')
        a.set('user_role', 'system')
        a.set('patient_id', patient.id)
        a.set('patient_name', patientName)
        a.set('ip_address', 'servidor-backend')
        $app.save(a)
      } catch (err) {
        console.log('Erro ao auditar notificação sem e-mail:', err)
      }
      return e.next()
    }

    // Link do portal — tela de login, onde o paciente se autentica com CPF,
    // data de nascimento e código temporário. Nenhum PDF, nenhum acesso direto
    // ao laudo vai no e-mail.
    const PORTAL_URL = 'https://laudo.threemed.com.br'

    const message = new MailerMessage({
      from: {
        address: $app.settings().meta.senderAddress || 'atendimento@threemedsaude.com.br',
        name: $app.settings().meta.senderName || 'ThreeMed Laudos',
      },
      to: [{ address: email }],
      subject: 'Novo laudo disponível no portal - ThreeMed Saúde',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 24px;">
            <h2 style="color: #0284c7; margin: 0;">ThreeMed Saúde</h2>
            <p style="color: #64748b; font-size: 14px; margin-top: 4px;">THREEMED LAUDOS – Seus exames disponíveis com segurança, praticidade e cuidado.</p>
          </div>
          <p>Olá, <strong>${patientName}</strong>!</p>
          <p>Temos uma novidade: um novo laudo foi incluído no seu Portal de Laudos e Exames da ThreeMed Saúde.</p>
          <div style="text-align: center; margin: 24px 0;">
            <div style="display: inline-block; background-color: #f0f9ff; border: 1px solid #7dd3fc; padding: 14px 28px; font-size: 16px; font-weight: bold; color: #0369a1; border-radius: 8px;">
              ${examName}
            </div>
          </div>
          <p style="text-align: center; margin: 28px 0;">
            <a href="${PORTAL_URL}"
               style="display: inline-block; background-color: #0284c7; color: #ffffff; text-decoration: none; padding: 12px 32px; font-size: 15px; font-weight: bold; border-radius: 8px;">
              Acessar o Portal de Laudos
            </a>
          </p>
          <p style="text-align: center; color: #64748b; font-size: 13px;">ou copie e cole no navegador:<br /><strong style="color: #0369a1;">${PORTAL_URL}</strong></p>
          <p>Para visualizar o laudo, acesse o portal com seu <strong>CPF</strong>, <strong>data de nascimento</strong> e o <strong>código temporário</strong> enviado para este e-mail.</p>
          <p style="color: #64748b; font-size: 13px;">Seu laudo é um documento protegido. Nunca enviamos o arquivo em anexo: por segurança, ele só é liberado dentro do portal, após a confirmação da sua identidade.</p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
          <p style="color: #94a3b8; font-size: 12px; text-align: center;">Se você não reconhece este aviso, desconsidere esta mensagem ou entre em contato com a recepção da ThreeMed.</p>
        </div>
      `,
    })

    $app.newMailClient().send(message)
    console.log('Notificação de novo laudo enviada para ' + email + ' (exame: ' + examName + ')')

    // Auditoria: envio realizado (mesma trilha das demais ações do sistema).
    try {
      const a = new Record($app.findCollectionByNameOrId('audit_logs'))
      a.set('action', 'new_exam_notification')
      a.set('entity_type', 'exam')
      a.set('entity_id', exam.id)
      a.set('description', 'Notificação de novo laudo enviada ao paciente por e-mail: ' + examName)
      a.set('user_name', 'Sistema (notificação de laudo)')
      a.set('user_role', 'system')
      a.set('patient_id', patient.id)
      a.set('patient_name', patientName)
      a.set('ip_address', 'servidor-backend')
      $app.save(a)
    } catch (err) {
      console.log('Erro ao auditar envio de notificação de laudo:', err)
    }
  } catch (err) {
    // Falha de envio ou qualquer outro erro: apenas logada — o upload já foi
    // concluído e NUNCA falha por causa do e-mail.
    console.log('Erro ao enviar notificação de novo laudo:', err)
  }
  return e.next()
}, 'exams')
