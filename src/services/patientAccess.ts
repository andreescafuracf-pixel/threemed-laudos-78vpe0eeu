import pb from '@/lib/pocketbase/client'

export interface SendPatientAccessResult {
  success: boolean
  message: string
  email: string
}

/**
 * Painel: dispara o e-mail de instruções de acesso ao portal para o paciente
 * (rota protegida /backend/v1/patient-access/send, autenticada com a sessão do
 * colaborador via authStore — mesmo padrão de getMasterCode).
 *
 * O backend devolve code "NO_EMAIL" quando o paciente não tem e-mail cadastrado
 * (nada é enviado) e um erro genérico quando o mailer falha.
 */
export async function sendPatientPortalAccess(patientId: string): Promise<SendPatientAccessResult> {
  try {
    return await pb.send<SendPatientAccessResult>('/backend/v1/patient-access/send', {
      method: 'POST',
      body: JSON.stringify({ patient_id: patientId }),
      headers: {
        'Content-Type': 'application/json',
        Authorization: pb.authStore.token ? `Bearer ${pb.authStore.token}` : '',
      },
    })
  } catch (err: any) {
    const code = err?.response?.code || err?.data?.code
    const message =
      err?.response?.error || err?.data?.error || err?.message || 'Falha ao enviar o e-mail.'
    if (code === 'NO_EMAIL') {
      throw new Error(
        'Este paciente não possui e-mail cadastrado. Atualize o cadastro antes de enviar o acesso ao portal.',
      )
    }
    throw new Error(message)
  }
}
