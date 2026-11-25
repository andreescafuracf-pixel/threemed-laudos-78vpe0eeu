/**
 * Masks and helpers for Brazilian inputs (CPF, CEP, Phone, Date)
 */

export function applyMask(value: string, mask: string, keep: RegExp = /\d/g): string {
  const chars = value.toUpperCase().match(keep) ?? []
  let i = 0
  let out = ''
  for (const m of mask) {
    if (i >= chars.length) break
    out += m === '0' ? chars[i++] : m
  }
  return out
}

export const CPF_MASK = '000.000.000-00'
export const PHONE_MASK = '(00) 00000-0000'

export function formatCPF(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11)
  return applyMask(digits, CPF_MASK)
}

export function cleanCPF(value: string): string {
  return value.replace(/\D/g, '')
}

/**
 * Validates Brazilian CPF format and checksum algorithms (dígitos verificadores)
 */
export function isValidCPF(cpf: string): boolean {
  const clean = cpf.replace(/\D/g, '')
  if (clean.length !== 11) return false

  // Reject known all-identical digits like 11111111111
  if (/^(\d)\1{10}$/.test(clean)) return false

  // First digit
  let sum = 0
  for (let i = 0; i < 9; i++) {
    sum += parseInt(clean.charAt(i), 10) * (10 - i)
  }
  let rev = 11 - (sum % 11)
  if (rev === 10 || rev === 11) rev = 0
  if (rev !== parseInt(clean.charAt(9), 10)) return false

  // Second digit
  sum = 0
  for (let i = 0; i < 10; i++) {
    sum += parseInt(clean.charAt(i), 10) * (11 - i)
  }
  rev = 11 - (sum % 11)
  if (rev === 10 || rev === 11) rev = 0
  if (rev !== parseInt(clean.charAt(10), 10)) return false

  return true
}

export function maskCPFPartial(cpf: string): string {
  const clean = cleanCPF(cpf)
  if (clean.length !== 11) return cpf
  return `${clean.substring(0, 3)}.***.***-${clean.substring(9, 11)}`
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (!bytes || bytes === 0) return '0 B'
  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`
}

export function formatDateBR(dateStr: string): string {
  if (!dateStr) return '-'
  // Handles YYYY-MM-DD or ISO string
  const clean = dateStr.split('T')[0]
  const parts = clean.split('-')
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`
  }
  return dateStr
}

export function formatDateTimeBR(isoString: string): string {
  if (!isoString) return '-'
  try {
    const d = new Date(isoString)
    if (isNaN(d.getTime())) return isoString
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d)
  } catch {
    return isoString
  }
}

/**
 * Validates whether a file has real PDF magic bytes (%PDF-)
 */
export async function validatePDFMagicBytes(file: File): Promise<boolean> {
  if (file.type && file.type !== 'application/pdf') {
    return false
  }
  try {
    const slice = file.slice(0, 5)
    const buffer = await slice.arrayBuffer()
    const bytes = new Uint8Array(buffer)
    // %PDF- in ASCII is [0x25, 0x50, 0x44, 0x46, 0x2D]
    const header = String.fromCharCode(...bytes)
    return header.startsWith('%PDF')
  } catch {
    return false
  }
}
