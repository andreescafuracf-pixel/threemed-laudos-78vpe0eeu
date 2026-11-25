import pb from '@/lib/pocketbase/client'
import { cleanCPF } from '@/lib/masks'
import { logAuditEvent } from './audit'

export interface Patient {
  id: string
  cpf: string
  name: string
  birth_date: string // YYYY-MM-DD
  internal_code: string
  email?: string
  phone?: string
  created: string
  updated: string
  // Computed / joined count
  examCount?: number
}

export async function generateNextInternalCode(): Promise<string> {
  const currentYear = new Date().getFullYear()
  try {
    const records = await pb.collection('patients').getList(1, 1, {
      sort: '-created',
    })
    const total = records.totalItems + 1
    const padded = String(total).padStart(4, '0')
    return `MED-${currentYear}-${padded}`
  } catch {
    const random = Math.floor(1000 + Math.random() * 9000)
    return `MED-${currentYear}-${random}`
  }
}

export async function findPatientByCPF(cpf: string): Promise<Patient | null> {
  const digits = cleanCPF(cpf)
  try {
    const record = await pb.collection('patients').getFirstListItem<Patient>(`cpf = "${digits}"`)
    return record
  } catch {
    return null
  }
}

export async function getPatientById(id: string): Promise<Patient> {
  return await pb.collection('patients').getOne<Patient>(id)
}

export async function listPatients(params?: {
  search?: string
  page?: number
  perPage?: number
}): Promise<{ items: Patient[]; totalItems: number; totalPages: number }> {
  const page = params?.page || 1
  const perPage = params?.perPage || 30
  let filter = ''

  if (params?.search) {
    const term = params.search.trim()
    const digits = cleanCPF(term)
    if (digits.length > 0) {
      filter = `cpf ~ "${digits}" || name ~ "${term}" || internal_code ~ "${term}"`
    } else {
      filter = `name ~ "${term}" || internal_code ~ "${term}"`
    }
  }

  const result = await pb.collection('patients').getList<Patient>(page, perPage, {
    filter,
    sort: '-created',
  })

  return {
    items: result.items,
    totalItems: result.totalItems,
    totalPages: result.totalPages,
  }
}

export async function createPatient(data: {
  cpf: string
  name: string
  birth_date: string
  email?: string
  phone?: string
}): Promise<Patient> {
  const digits = cleanCPF(data.cpf)

  // Check if CPF already exists
  const existing = await findPatientByCPF(digits)
  if (existing) {
    throw new Error('Já existe um paciente cadastrado com este CPF.')
  }

  const internalCode = await generateNextInternalCode()

  const record = await pb.collection('patients').create<Patient>({
    cpf: digits,
    name: data.name.trim(),
    birth_date: data.birth_date,
    internal_code: internalCode,
    email: data.email?.trim() || '',
    phone: data.phone?.trim() || '',
  })

  await logAuditEvent({
    action: 'create_patient',
    entity_type: 'patient',
    entity_id: record.id,
    description: `Cadastro do paciente ${record.name} (${record.internal_code})`,
    patient_id: record.id,
    patient_name: record.name,
  })

  return record
}

export async function updatePatient(
  id: string,
  data: Partial<Pick<Patient, 'name' | 'birth_date' | 'email' | 'phone'>>,
): Promise<Patient> {
  const record = await pb.collection('patients').update<Patient>(id, data)

  await logAuditEvent({
    action: 'update_patient',
    entity_type: 'patient',
    entity_id: record.id,
    description: `Atualização cadastral do paciente ${record.name}`,
    patient_id: record.id,
    patient_name: record.name,
  })

  return record
}
