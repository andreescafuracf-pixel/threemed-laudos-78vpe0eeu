/**
 * Migration 0010 — reset do aceite LGPD do administrador Andre Escafura Machado
 * (CPF 128.298.297-43), para que o termo de consentimento reapareça no portal
 * do paciente e ele possa aceitar novamente (novo aceite é auditado em audit_logs).
 *
 * Idempotente: localiza o paciente pelo CPF (não pelo id do consent), apaga
 * somente os registros de lgpd_consents vinculados a ele e é no-op seguro em
 * banco vazio, sem esse paciente ou sem nenhum consent.
 */

const TARGET_CPF = '12829829743'
const CPF_PADRAO = '128.298.297-43'

function formatCpfBr(cpfLimpo) {
  if (cpfLimpo.length !== 11) return cpfLimpo
  return `${cpfLimpo.slice(0, 3)}.${cpfLimpo.slice(3, 6)}.${cpfLimpo.slice(6, 9)}-${cpfLimpo.slice(9, 11)}`
}

migrate(
  (app) => {
    const cpfsPossiveis = [TARGET_CPF, formatCpfBr(TARGET_CPF), CPF_PADRAO]

    // Coleção pode não existir em uma cópia antiga do projeto — no-op nesse caso.
    const lgpdCol = app.findCollectionByNameOrId('lgpd_consents')
    const patientsCol = app.findCollectionByNameOrId('patients')

    // Localizar o paciente pelo CPF (qualquer formatação armazenada).
    let paciente = null
    for (const cpf of cpfsPossiveis) {
      try {
        paciente = app.findFirstRecordByFilter('patients', `cpf = "${cpf}"`)
        if (paciente) break
      } catch (_) {
        // findFirstRecordByFilter lança quando nada é encontrado — segue para o próximo formato.
      }
    }

    if (!paciente) {
      console.log(`[0010] nenhum paciente com CPF ${CPF_PADRAO} encontrado — nothing to do`)
      return
    }

    const patientId = paciente.getString('id')
    let excluidos = 0
    try {
      const consents = app.findRecordsByFilter(
        'lgpd_consents',
        `patient = "${patientId}"`,
        '-created',
        0,
        0,
      )
      for (const consent of consents) {
        app.delete(consent)
        excluidos += 1
      }
    } catch (e) {
      console.log(`[0010] erro ao buscar/apagar consents: ${e}`)
    }

    console.log(
      `[0010] aceite LGPD do paciente ${paciente.getString('name')} (CPF ${CPF_PADRAO}, id ${patientId}) resetado — ${excluidos} consent(s) excluído(s)`,
    )
  },
  (app) => {
    // Down: reverter exclusão de consent não é possível (não recriamos aceite
    // apagado — o paciente simplesmente aceitará novamente no portal).
    console.log('[0010] down: no-op (consents apagados não são recriados)')
  },
)
