// Limpeza final dos dados fictícios de demonstração e teste antes da publicação
// oficial do ThreeMed Laudos. Idempotente: em um banco já limpo (ou vazio) não
// faz nada. O admin real (andre_scafuracf@hotmail.com) NUNCA é apagado.
//
// A lista de test-infectados é explícita (CPF / e-mail), porque apagar por
// padrão de criação apagaria cadastros reais que o usuário fizer durante os
// testes. Se um novo cadastro de teste aparecer, acrescente-o aqui.
migrate(
  (app) => {
    const DEMO_PATIENT_CPFS = [
      '12345678909', // Carlos Eduardo Silveira
      '98765432100', // Beatriz Helena Albuquerque
      '45678912301', // Rodrigo Mendes Fagundes
      '12829829743', // ANDRE E MACHADO (criado em teste)
      '12978641746', // PAULA GOMES DA SILVEIRA ESCAFURA (criada em teste)
    ]
    const DEMO_COLABORADOR_EMAIL = 'colaborador@threemedsaude.com.br'
    const ADMIN_EMAIL = 'andre_scafuracf@hotmail.com'

    // 1. Coleta os pacientes de teste que existem neste banco
    const demoPatients = []
    for (let i = 0; i < DEMO_PATIENT_CPFS.length; i++) {
      try {
        demoPatients.push(app.findFirstRecordByData('patients', 'cpf', DEMO_PATIENT_CPFS[i]))
      } catch (_) {
        // já removido — idempotente
      }
    }

    if (demoPatients.length === 0) {
      console.log('0006_cleanup_demo_data: nenhum paciente de teste encontrado — nada a fazer.')
    }

    // 2. Exclui os exames dos pacientes de teste e seus arquivos armazenados
    for (let i = 0; i < demoPatients.length; i++) {
      const patient = demoPatients[i]
      let exams = []
      try {
        exams = app.findRecordsByFilter('exams', 'patient = {:pid}', '-created', 500, 0, {
          pid: patient.id,
        })
      } catch (_) {}

      for (let j = 0; j < exams.length; j++) {
        const exam = exams[j]
        try {
          app.delete(exam) // exclui também o pdf_file armazenado (exclusão de registro em PB remove os arquivos)
        } catch (err) {
          console.log('0006: falha ao excluir exame ' + exam.id + ': ' + err)
        }
      }

      // 3. Limpa dependentes: códigos OTP, consents LGPD e trilha de auditoria
      try {
        app
          .db()
          .newQuery('DELETE FROM patient_access_codes WHERE patient = {:pid} OR cpf = {:cpf}')
          .bind({ pid: patient.id, cpf: patient.getString('cpf') })
          .execute()
      } catch (err) {
        console.log('0006: falha ao limpar códigos OTP: ' + err)
      }
      try {
        app
          .db()
          .newQuery('DELETE FROM lgpd_consents WHERE patient = {:pid}')
          .bind({ pid: patient.id })
          .execute()
      } catch (err) {
        console.log('0006: falha ao limpar consents LGPD: ' + err)
      }
      try {
        app
          .db()
          .newQuery(
            'DELETE FROM audit_logs WHERE patient_id = {:pid} OR entity_id = {:pid} OR patient_name = {:pname}',
          )
          .bind({ pid: patient.id, pname: patient.getString('name') })
          .execute()
      } catch (err) {
        console.log('0006: falha ao limpar auditoria do paciente: ' + err)
      }

      // 4. Exclui o paciente
      try {
        app.delete(patient)
      } catch (err) {
        console.log('0006: falha ao excluir paciente ' + patient.id + ': ' + err)
      }
    }

    // 5. Auditoria residual dos seeds (menções aos nomes demo sem patient_id)
    try {
      app
        .db()
        .newQuery(
          "DELETE FROM audit_logs WHERE patient_name IN ('Carlos Eduardo Silveira','Beatriz Helena Albuquerque','Rodrigo Mendes Fagundes','ANDRE E MACHADO','PAULA GOMES DA SILVEIRA ESCAFURA') OR user_name = 'Paciente: Carlos Eduardo Silveira' OR description ~ 'Ressonância Magnética de Crânio|Hemograma Completo|Ultrassonografia Abdominal|Ecocardiograma Transtorácico|Tomografia Computadorizada de Tórax'",
        )
        .execute()
      app
        .db()
        .newQuery("DELETE FROM audit_logs WHERE user_name = 'Mariana Silva (Atendimento)'")
        .execute()
    } catch (err) {
      console.log('0006: falha ao limpar auditoria residual dos seeds: ' + err)
    }

    // 6. Exclui o colaborador de demonstração (mantendo o admin real)
    try {
      const colab = app.findAuthRecordByEmail('users', DEMO_COLABORADOR_EMAIL)
      app.delete(colab)
      console.log('0006: colaborador demo excluído.')
    } catch (_) {
      // já removido — idempotente
    }

    // 7. Garante que o admin real permanece ativo e verificado
    try {
      const admin = app.findAuthRecordByEmail('users', ADMIN_EMAIL)
      if (!admin.getBool('active')) {
        admin.set('active', true)
        app.save(admin)
      }
      console.log('0006: admin real ' + ADMIN_EMAIL + ' preservado.')
    } catch (_) {}

    console.log('0006_cleanup_demo_data: limpeza concluída.')
  },
  (app) => {
    // down: não recria dados fictícios — a limpeza é irreversível por decisão do usuário
  },
)
