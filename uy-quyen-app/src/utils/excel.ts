import * as XLSX from 'xlsx'
import {
  AuthorizerPerson,
  ColumnMapping,
  FIELD_DEFINITIONS,
  ParsedExcelData,
  PersonFieldKey,
} from '../types'

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function formatExcelDate(value: unknown): string {
  if (value == null || value === '') return ''
  if (typeof value === 'number' && value > 1000 && value < 100000) {
    const parsed = XLSX.SSF.parse_date_code(value)
    if (parsed && parsed.y && parsed.m && parsed.d) {
      const dd = String(parsed.d).padStart(2, '0')
      const mm = String(parsed.m).padStart(2, '0')
      const yyyy = String(parsed.y)
      return `${dd}/${mm}/${yyyy}`
    }
  }
  return String(value).trim()
}

function formatStringCell(value: unknown): string {
  if (value == null) return ''
  return String(value).trim()
}

function normalizeDanhXung(value: unknown): string {
  const raw = formatStringCell(value)
  if (!raw) return 'Ông'
  const norm = normalizeText(raw)
  if (norm === 'nu' || norm === 'ba' || norm === 'female' || norm === 'f') {
    return 'Bà'
  }
  if (norm === 'nam' || norm === 'ong' || norm === 'male' || norm === 'm') {
    return 'Ông'
  }
  return raw
}

function cleanNoiCap(value: unknown): string {
  let text = formatStringCell(value)
  text = text.replace(/^do\s+/i, '').replace(/\s+cấp$/i, '').trim()
  return text
}

const HEADER_KEYWORDS: Record<PersonFieldKey, string[]> = {
  danhXung: ['danh xung', 'gioi tinh', 'ong ba', 'xung ho', 'gender'],
  hoTen: ['ho va ten', 'ho ten', 'ten', 'full name', 'name'],
  ngaySinh: ['ngay sinh', 'sinh ngay', 'nam sinh', 'dob', 'birthday'],
  cccd: ['so cccd', 'cccd', 'cmnd', 'can cuoc', 'so cmnd', 'id'],
  ngayCap: ['ngay cap', 'cap ngay', 'issue date'],
  noiCap: ['noi cap', 'co quan cap', 'don vi cap', 'issuer'],
  hoKhau: ['ho khau', 'thuong tru', 'dia chi', 'address'],
  dienThoai: ['so dien thoai', 'dien thoai', 'sdt', 'phone', 'tel'],
}

export function guessColumnMapping(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {
    danhXung: '',
    hoTen: '',
    ngaySinh: '',
    cccd: '',
    ngayCap: '',
    noiCap: '',
    hoKhau: '',
    dienThoai: '',
  }

  const normalizedHeaders = headers.map((h) => ({
    original: h,
    norm: normalizeText(h),
  }))

  const used = new Set<string>()

  for (const field of FIELD_DEFINITIONS) {
    const keywords = HEADER_KEYWORDS[field.key]
    let matched = normalizedHeaders.find(
      (h) => !used.has(h.original) && keywords.some((kw) => h.norm === kw)
    )
    if (!matched) {
      matched = normalizedHeaders.find(
        (h) => !used.has(h.original) && keywords.some((kw) => h.norm.includes(kw))
      )
    }
    if (matched) {
      mapping[field.key] = matched.original
      used.add(matched.original)
    }
  }

  return mapping
}

export function parseExcelBuffer(
  buffer: ArrayBuffer,
  fileName: string
): ParsedExcelData {
  const workbook = XLSX.read(buffer, { type: 'array', raw: true })
  const firstSheetName = workbook.SheetNames[0]
  if (!firstSheetName) {
    throw new Error('File Excel không có trang tính (sheet) nào.')
  }
  const sheet = workbook.Sheets[firstSheetName]
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    raw: true,
  })

  // Tìm dòng tiêu đề đầu tiên không rỗng
  const headerRowIndex = matrix.findIndex(
    (row) => Array.isArray(row) && row.some((cell) => String(cell ?? '').trim() !== '')
  )
  if (headerRowIndex === -1) {
    throw new Error('File Excel đang trống.')
  }

  const rawHeaderRow = matrix[headerRowIndex] as unknown[]
  const headers = rawHeaderRow
    .map((cell, idx) => {
      const text = String(cell ?? '').trim()
      return text || `Cột ${idx + 1}`
    })
    .filter((_h, idx) => {
      // Bỏ các cột trống ở cuối dòng tiêu đề
      const hasHeader = String(rawHeaderRow[idx] ?? '').trim() !== ''
      const hasData = matrix
        .slice(headerRowIndex + 1)
        .some((r) => String((r as unknown[])[idx] ?? '').trim() !== '')
      return hasHeader || hasData
    })

  const rows: Record<string, unknown>[] = []
  for (let i = headerRowIndex + 1; i < matrix.length; i++) {
    const rowArr = matrix[i] as unknown[]
    if (!Array.isArray(rowArr)) continue
    const hasAnyValue = rowArr.some((cell) => String(cell ?? '').trim() !== '')
    if (!hasAnyValue) continue

    const obj: Record<string, unknown> = {}
    headers.forEach((h, idx) => {
      obj[h] = rowArr[idx] ?? ''
    })
    rows.push(obj)
  }

  return {
    fileName,
    headers,
    rows,
    mapping: guessColumnMapping(headers),
  }
}

export function applyMappingToRows(
  rows: Record<string, unknown>[],
  mapping: ColumnMapping
): AuthorizerPerson[] {
  return rows.map((row, index) => ({
    id: `person-${Date.now()}-${index}`,
    selected: true,
    danhXung: mapping.danhXung
      ? normalizeDanhXung(row[mapping.danhXung])
      : 'Ông',
    hoTen: mapping.hoTen ? formatStringCell(row[mapping.hoTen]) : '',
    ngaySinh: mapping.ngaySinh ? formatExcelDate(row[mapping.ngaySinh]) : '',
    cccd: mapping.cccd ? formatStringCell(row[mapping.cccd]) : '',
    ngayCap: mapping.ngayCap ? formatExcelDate(row[mapping.ngayCap]) : '',
    noiCap: mapping.noiCap ? cleanNoiCap(row[mapping.noiCap]) : '',
    hoKhau: mapping.hoKhau ? formatStringCell(row[mapping.hoKhau]) : '',
    dienThoai: mapping.dienThoai ? formatStringCell(row[mapping.dienThoai]) : '',
  }))
}

export function createSampleExcelBlob(): Blob {
  const headers = FIELD_DEFINITIONS.map((f) => f.excelHeader)
  const sampleRows = [
    [
      'Bà',
      'Nguyễn Thị Ngọc',
      '18/02/1993',
      '068193013861',
      '07/08/2024',
      'Bộ Công an',
      'Xuân Thành, Đạ Pal, Đạ Tẻh, Lâm Đồng',
      '0907707407',
    ],
    [
      'Ông',
      'Nguyễn Văn Thân',
      '02/02/1970',
      '052070007659',
      '28/06/2021',
      'Cục Cảnh sát QLHC & TTXH',
      'Thôn Đại Hào, Cát Nhơn, Phù Cát, Bình Định',
      '0379767222',
    ],
    [
      'Ông',
      'Nguyễn Xuân Hùng',
      '01/01/1975',
      '052075019523',
      '26/08/2021',
      'Cục Cảnh sát QLHC & TTXH',
      'Thôn Chánh Mẫn, Cát Nhơn, Phù Cát, Bình Định',
      '0869345311',
    ],
  ]

  const aoa = [headers, ...sampleRows]
  const worksheet = XLSX.utils.aoa_to_sheet(aoa)

  // Ép định dạng Text ('@') cho toàn bộ ô dữ liệu để CCCD & SĐT không bị mất số 0 đầu
  const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1:H4')
  for (let R = 1; R <= range.e.r; ++R) {
    for (let C = 0; C <= range.e.c; ++C) {
      const addr = XLSX.utils.encode_cell({ r: R, c: C })
      if (worksheet[addr]) {
        worksheet[addr].t = 's'
        worksheet[addr].z = '@'
      }
    }
  }

  worksheet['!cols'] = [
    { wch: 18 },
    { wch: 24 },
    { wch: 14 },
    { wch: 16 },
    { wch: 14 },
    { wch: 28 },
    { wch: 44 },
    { wch: 16 },
  ]

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'DanhSachUyQuyen')
  const out = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
  return new Blob([out], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
}

const DATE_REGEX = /^\d{1,2}\/\d{1,2}\/\d{4}$/

export function exportPeopleToExcelBlob(people: AuthorizerPerson[]): Blob {
  const headers = FIELD_DEFINITIONS.map((f) => f.excelHeader)
  const rows = people.map((p) => [
    p.danhXung,
    p.hoTen,
    p.ngaySinh,
    p.cccd,
    p.ngayCap,
    p.noiCap,
    p.hoKhau,
    p.dienThoai,
  ])

  const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows])
  const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1:H1')
  for (let R = 1; R <= range.e.r; ++R) {
    for (let C = 0; C <= range.e.c; ++C) {
      const addr = XLSX.utils.encode_cell({ r: R, c: C })
      if (worksheet[addr]) {
        worksheet[addr].t = 's'
        worksheet[addr].z = '@'
      }
    }
  }

  worksheet['!cols'] = [
    { wch: 18 },
    { wch: 24 },
    { wch: 14 },
    { wch: 16 },
    { wch: 14 },
    { wch: 28 },
    { wch: 44 },
    { wch: 16 },
  ]

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'DanhSachUyQuyen')
  const out = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
  return new Blob([out], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
}

export function parseClipboardGrid(rawText: string): string[][] {
  const cleaned = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  const lines = cleaned.split('\n')
  // Bỏ dòng trống cuối cùng do Excel thường kèm theo newline ở cuối
  while (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop()
  }
  return lines.map((line) => line.split('\t').map((cell) => cell.trim()))
}

export function applyPastedGrid(
  current: AuthorizerPerson[],
  startRow: number,
  startCol: number,
  grid: string[][],
  columnOrder: PersonFieldKey[]
): AuthorizerPerson[] {
  if (grid.length === 0) return current
  const next = current.map((item) => ({ ...item }))

  for (let r = 0; r < grid.length; r++) {
    const targetRow = startRow + r
    while (next.length <= targetRow) {
      next.push({
        id: `paste-${Date.now()}-${next.length}-${Math.random().toString(36).slice(2, 6)}`,
        selected: true,
        danhXung: 'Ông',
        hoTen: '',
        ngaySinh: '',
        cccd: '',
        ngayCap: '',
        noiCap: 'Bộ Công an',
        hoKhau: '',
        dienThoai: '',
      })
    }

    const rowCells = grid[r]
    for (let c = 0; c < rowCells.length; c++) {
      const targetCol = startCol + c
      if (targetCol >= columnOrder.length) break
      const field = columnOrder[targetCol]
      const rawVal = rowCells[c]
      if (field === 'danhXung') {
        next[targetRow][field] = normalizeDanhXung(rawVal)
      } else if (field === 'noiCap') {
        next[targetRow][field] = cleanNoiCap(rawVal)
      } else {
        next[targetRow][field] = rawVal
      }
    }
  }

  return next
}

export function validatePeople(
  people: AuthorizerPerson[]
): Record<string, string[]> {
  const issues: Record<string, string[]> = {}
  const cccdCount = new Map<string, number>()
  const nameCount = new Map<string, number>()

  for (const p of people) {
    const cccd = p.cccd.trim()
    if (cccd) cccdCount.set(cccd, (cccdCount.get(cccd) ?? 0) + 1)
    const name = normalizeText(p.hoTen)
    if (name) nameCount.set(name, (nameCount.get(name) ?? 0) + 1)
  }

  for (const p of people) {
    const rowIssues: string[] = []
    if (!p.hoTen.trim()) rowIssues.push('Thiếu Họ và tên')
    if (!p.ngaySinh.trim()) {
      rowIssues.push('Thiếu Ngày sinh')
    } else if (!DATE_REGEX.test(p.ngaySinh.trim())) {
      rowIssues.push('Ngày sinh chưa đúng dạng dd/mm/yyyy')
    }
    if (!p.cccd.trim()) {
      rowIssues.push('Thiếu Số CCCD')
    } else if (!/^\d{9,12}$/.test(p.cccd.trim())) {
      rowIssues.push('Số CCCD thường gồm 9–12 chữ số')
    }
    if (!p.ngayCap.trim()) {
      rowIssues.push('Thiếu Ngày cấp')
    } else if (!DATE_REGEX.test(p.ngayCap.trim())) {
      rowIssues.push('Ngày cấp chưa đúng dạng dd/mm/yyyy')
    }
    if (!p.noiCap.trim()) rowIssues.push('Thiếu Nơi cấp')
    if (!p.hoKhau.trim()) rowIssues.push('Thiếu Hộ khẩu')
    if (!p.dienThoai.trim()) rowIssues.push('Thiếu Số điện thoại')

    if (p.cccd.trim() && (cccdCount.get(p.cccd.trim()) ?? 0) > 1) {
      rowIssues.push('Trùng số CCCD với dòng khác')
    } else if (p.hoTen.trim() && (nameCount.get(normalizeText(p.hoTen)) ?? 0) > 1) {
      rowIssues.push('Trùng họ tên với dòng khác')
    }

    if (rowIssues.length > 0) {
      issues[p.id] = rowIssues
    }
  }

  return issues
}
