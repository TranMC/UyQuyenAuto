import { AuthorizerPerson, CommonConfig, PersonFieldKey } from '../types'

export type ValidationSeverity = 'error' | 'warning'

export interface FieldValidationIssue {
  field: PersonFieldKey | 'ngayLap' | 'diaChiCongTrinh' | 'tenCongTy'
  severity: ValidationSeverity
  message: string
}

export interface RowValidationResult {
  issues: FieldValidationIssue[]
  fieldMap: Partial<Record<PersonFieldKey, FieldValidationIssue>>
  hasError: boolean
  hasWarning: boolean
}

const STRICT_DDMMYYYY = /^(\d{2})\/(\d{2})\/(\d{4})$/

export function isValidCalendarDate(ddmmyyyy: string): boolean {
  const match = ddmmyyyy.trim().match(STRICT_DDMMYYYY)
  if (!match) return false
  const day = Number(match[1])
  const month = Number(match[2])
  const year = Number(match[3])
  if (year < 1900 || year > 2100) return false
  if (month < 1 || month > 12) return false
  const date = new Date(year, month - 1, day)
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  )
}

function parseDateValue(ddmmyyyy: string): number | null {
  if (!isValidCalendarDate(ddmmyyyy)) return null
  const [d, m, y] = ddmmyyyy.trim().split('/').map(Number)
  return new Date(y, m - 1, d).getTime()
}

export function validateDateField(
  value: string,
  label: string,
  field: FieldValidationIssue['field']
): FieldValidationIssue | null {
  const trimmed = value.trim()
  if (!trimmed) {
    return { field, severity: 'error', message: `Thiếu ${label}` }
  }
  if (!STRICT_DDMMYYYY.test(trimmed)) {
    return {
      field,
      severity: 'error',
      message: `${label} phải đúng định dạng DD/MM/YYYY (VD: 07/08/2024)`,
    }
  }
  if (!isValidCalendarDate(trimmed)) {
    return {
      field,
      severity: 'error',
      message: `${label} (${trimmed}) không phải ngày hợp lệ`,
    }
  }
  return null
}

export function validateCccdField(value: string): FieldValidationIssue | null {
  const trimmed = value.trim()
  if (!trimmed) {
    return { field: 'cccd', severity: 'error', message: 'Thiếu Số CCCD' }
  }
  if (!/^\d+$/.test(trimmed)) {
    return {
      field: 'cccd',
      severity: 'error',
      message: 'Số CCCD chỉ được chứa chữ số',
    }
  }
  if (trimmed.length !== 12) {
    return {
      field: 'cccd',
      severity: 'warning',
      message: `Số CCCD nên đủ 12 chữ số (hiện có ${trimmed.length} số)`,
    }
  }
  return null
}

export function validatePhoneField(value: string): FieldValidationIssue | null {
  const trimmed = value.trim()
  if (!trimmed) {
    return { field: 'dienThoai', severity: 'warning', message: 'Thiếu Số điện thoại' }
  }
  const digits = trimmed.replace(/[\s.-]/g, '')
  if (!/^\d+$/.test(digits)) {
    return {
      field: 'dienThoai',
      severity: 'warning',
      message: 'Số điện thoại chứa ký tự không phải số',
    }
  }
  if (digits.length < 10 || digits.length > 11) {
    return {
      field: 'dienThoai',
      severity: 'warning',
      message: `Số điện thoại nên có 10 chữ số (hiện có ${digits.length} số)`,
    }
  }
  return null
}

function normalizeNameForDup(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

export function validatePeopleDetailed(
  people: AuthorizerPerson[]
): Record<string, RowValidationResult> {
  const result: Record<string, RowValidationResult> = {}
  const cccdCount = new Map<string, number>()
  const nameCount = new Map<string, number>()

  for (const p of people) {
    const cccd = p.cccd.trim()
    if (cccd) cccdCount.set(cccd, (cccdCount.get(cccd) ?? 0) + 1)
    const normName = normalizeNameForDup(p.hoTen)
    if (normName) nameCount.set(normName, (nameCount.get(normName) ?? 0) + 1)
  }

  for (const p of people) {
    const issues: FieldValidationIssue[] = []
    const fieldMap: Partial<Record<PersonFieldKey, FieldValidationIssue>> = {}

    const pushIssue = (issue: FieldValidationIssue | null) => {
      if (!issue) return
      issues.push(issue)
      const key = issue.field as PersonFieldKey
      const existing = fieldMap[key]
      if (!existing || (existing.severity === 'warning' && issue.severity === 'error')) {
        fieldMap[key] = issue
      }
    }

    if (!p.hoTen.trim()) {
      pushIssue({ field: 'hoTen', severity: 'error', message: 'Thiếu Họ và tên' })
    } else if ((nameCount.get(normalizeNameForDup(p.hoTen)) ?? 0) > 1) {
      pushIssue({
        field: 'hoTen',
        severity: 'warning',
        message: 'Trùng họ tên với dòng khác',
      })
    }

    pushIssue(validateDateField(p.ngaySinh, 'Ngày sinh', 'ngaySinh'))
    pushIssue(validateCccdField(p.cccd))

    if (p.cccd.trim() && (cccdCount.get(p.cccd.trim()) ?? 0) > 1) {
      pushIssue({
        field: 'cccd',
        severity: 'warning',
        message: 'Trùng số CCCD với dòng khác',
      })
    }

    pushIssue(validateDateField(p.ngayCap, 'Ngày cấp', 'ngayCap'))

    const birthTs = parseDateValue(p.ngaySinh)
    const issueTs = parseDateValue(p.ngayCap)
    if (birthTs !== null && issueTs !== null && issueTs < birthTs) {
      pushIssue({
        field: 'ngayCap',
        severity: 'warning',
        message: 'Ngày cấp đang sớm hơn Ngày sinh',
      })
    }

    if (!p.noiCap.trim()) {
      pushIssue({ field: 'noiCap', severity: 'warning', message: 'Thiếu Nơi cấp' })
    }
    if (!p.hoKhau.trim()) {
      pushIssue({ field: 'hoKhau', severity: 'warning', message: 'Thiếu Hộ khẩu thường trú' })
    }

    pushIssue(validatePhoneField(p.dienThoai))

    if (issues.length > 0) {
      result[p.id] = {
        issues,
        fieldMap,
        hasError: issues.some((i) => i.severity === 'error'),
        hasWarning: issues.some((i) => i.severity === 'warning'),
      }
    }
  }

  return result
}

export function validateCommonConfig(
  config: CommonConfig
): Partial<Record<FieldValidationIssue['field'], FieldValidationIssue>> {
  const map: Partial<Record<FieldValidationIssue['field'], FieldValidationIssue>> = {}

  const ngayLapStr = [config.ngayLap, config.thangLap, config.namLap]
    .filter((s) => s !== undefined)
    .join('/')
    .replace(/^\/+|\/+$/g, '')
  const ngayLapIssue = validateDateField(ngayLapStr, 'Ngày lập', 'ngayLap')
  if (ngayLapIssue) map.ngayLap = ngayLapIssue

  const b = config.benDuocUyQuyen
  if (!b.hoTen.trim()) {
    map.hoTen = { field: 'hoTen', severity: 'error', message: 'Thiếu Họ và tên Bên Được Ủy Quyền' }
  }
  const birthIssue = validateDateField(b.ngaySinh, 'Ngày sinh', 'ngaySinh')
  if (birthIssue) map.ngaySinh = birthIssue

  const cccdIssue = validateCccdField(b.cccd)
  if (cccdIssue) map.cccd = cccdIssue

  const capIssue = validateDateField(b.ngayCap, 'Ngày cấp', 'ngayCap')
  if (capIssue) map.ngayCap = capIssue

  const phoneIssue = validatePhoneField(b.dienThoai)
  if (phoneIssue) map.dienThoai = phoneIssue

  return map
}
