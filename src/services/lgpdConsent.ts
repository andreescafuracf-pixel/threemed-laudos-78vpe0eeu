import pb from '@/lib/pocketbase/client'

/**
 * LGPD item 2: consentimento do paciente para tratamento de dados.
 *
 * A versão do termo fica no backend (LGPD_TERM_VERSION em
 * pocketbase/hooks/patient_auth.pb.js) e chega nas respostas — o gate do
 * portal compara o aceite registrado com a versão vigente, e ao mudar a
 * versão o termo volta a ser exibido.
 */

export interface LgpdConsentState {
  term_version: string
  accepted: boolean
}

export async function getPatientLgpdConsent(token: string): Promise<LgpdConsentState> {
  return await pb.send<LgpdConsentState>('/backend/v1/patient-auth/lgpd-consent', {
    method: 'GET',
    headers: {
      'x-patient-token': token,
    },
  })
}

export async function recordPatientLgpdConsent(params: {
  token: string
  accepted: boolean
}): Promise<LgpdConsentState> {
  return await pb.send<LgpdConsentState>('/backend/v1/patient-auth/lgpd-consent', {
    method: 'POST',
    body: {
      accepted: params.accepted,
    },
    headers: {
      'x-patient-token': params.token,
    },
  })
}
