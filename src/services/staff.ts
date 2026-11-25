import pb from '@/lib/pocketbase/client'
import { logAuditEvent } from './audit'

export interface StaffUser {
  id: string
  name: string
  email: string
  username?: string
  role: 'admin' | 'colaborador'
  active: boolean
  created: string
  updated: string
}

export async function listStaffUsers(): Promise<StaffUser[]> {
  const records = await pb.collection('users').getFullList<StaffUser>({
    sort: 'name',
  })
  return records
}

export async function createStaffUser(data: {
  name: string
  email: string
  role: 'admin' | 'colaborador'
  password: string
  active: boolean
}): Promise<StaffUser> {
  const record = await pb.collection('users').create<StaffUser>({
    name: data.name.trim(),
    email: data.email.trim().toLowerCase(),
    password: data.password,
    passwordConfirm: data.password,
    role: data.role,
    active: data.active,
    emailVisibility: true,
  })

  await logAuditEvent({
    action: 'create_user',
    entity_type: 'user',
    entity_id: record.id,
    description: `Criação de usuário: ${record.name} (${record.role})`,
  })

  return record
}

export async function updateStaffUser(
  id: string,
  data: {
    name?: string
    email?: string
    role?: 'admin' | 'colaborador'
    active?: boolean
    password?: string
  },
): Promise<StaffUser> {
  const payload: Record<string, any> = {}
  if (data.name !== undefined) payload.name = data.name.trim()
  if (data.email !== undefined) payload.email = data.email.trim().toLowerCase()
  if (data.role !== undefined) payload.role = data.role
  if (data.active !== undefined) payload.active = data.active
  if (data.password) {
    payload.password = data.password
    payload.passwordConfirm = data.password
  }

  const record = await pb.collection('users').update<StaffUser>(id, payload)

  await logAuditEvent({
    action: 'update_user',
    entity_type: 'user',
    entity_id: record.id,
    description: `Atualização de usuário: ${record.name} (ativo: ${record.active}, perfil: ${record.role})`,
  })

  return record
}

export async function deleteStaffUser(id: string, name: string): Promise<void> {
  await pb.collection('users').delete(id)

  await logAuditEvent({
    action: 'update_user',
    entity_type: 'user',
    entity_id: id,
    description: `Remoção de usuário: ${name}`,
  })
}
