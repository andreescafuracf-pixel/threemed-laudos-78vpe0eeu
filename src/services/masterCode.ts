import pb from '@/lib/pocketbase/client'
import { savePatientSession } from '@/services/patientAuth'

export interface MasterCodeInfo {
  code: string
  day: string
  expires_at: string
  locked_until: string
}

export interface MasterCodeVerifyResult {
  token: string
  patient: {
    id: string
    name: string
    cpf_masked: string
    internal_code: string
    email_masked: string
  }
}

/**
 * Código master do dia — suporte de acesso ao portal do paciente.
 *
 * O código só é exposto pela rota do PAINEL (exige sessão de colaborador, via
 * Authorization Bearer do authStore) e é verificado no portal pela rota
 * /verify, que nunca o devolve. Renova automaticamente todos os dias: é
 * derivado no servidor (HMAC com segredo interno + data do dia) e o código do
 * dia anterior deixa de valer à meia-noite.
 */

/** Painel: código master do dia (requer colaborador autenticado). */
export async function getMasterCode(): Promise<MasterCodeInfo> {
  return await pb.send<MasterCodeInfo>('/backend/v1/master-code/current', {
    method: 'GET',
    headers: { Authorization: pb.authStore.token ? `Bearer ${pb.authStore.token}` : '' },
  })
}

/**
 * Portal: valida o código master no lugar do OTP do e-mail (CPF + nascimento
 * obrigatórios). O MESMO campo "Código Temporário de Acesso" do portal também
 * aceita o código master — o backend /patient-auth/verify-code reconhece os
 * dois; esta rota dedicada existe para o botão "Acesso de suporte".
 */
export async function verifyMasterCode(params: {
  cpf: string
  birth_date: string
  code: string
}): Promise<MasterCodeVerifyResult> {
  const result = await pb.send<MasterCodeVerifyResult>('/backend/v1/master-code/verify', {
    method: 'POST',
    body: JSON.stringify(params),
    headers: { 'Content-Type': 'application/json' },
  })

  // Mesma mecânica do fluxo de OTP: persiste a sessão antes de navegar,
  // senão /portal/meus-exames volta ao login mesmo com o código correto.
  savePatientSession(result)
  return result
}
