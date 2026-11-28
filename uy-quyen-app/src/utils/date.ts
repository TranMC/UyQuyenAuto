function pad2(n: number | string): string {
  return String(n).padStart(2, '0')
}

function expandTwoDigitYear(yy: number): number {
  const currentTwoDigit = new Date().getFullYear() % 100
  return yy <= currentTwoDigit + 5 ? 2000 + yy : 1900 + yy
}

/**
 * Tự động chèn dấu "/" khi người dùng gõ tay các chữ số (VD: 18021993 -> 18/02/1993).
 * Giữ trải nghiệm xóa ngược (Backspace) tự nhiên, không ép chèn "/" khi đang xóa.
 */
export function formatDateWhileTyping(nextValue: string, prevValue: string): string {
  // Nếu người dùng đang xóa bớt ký tự thì giữ nguyên để không bị kẹt ở dấu "/"
  if (nextValue.length < prevValue.length) {
    return nextValue
  }

  // Nếu người dùng gõ dấu ngăn cách khác (-, ., khoảng trắng) thì đổi thành "/"
  if (/[-.\s]$/.test(nextValue)) {
    const cleaned = nextValue.replace(/[-.\s]+/g, '/').replace(/\/+/g, '/')
    return cleaned.slice(0, 10)
  }

  // Nếu chuỗi chỉ gồm số (hoặc số + "/")
  const onlyDigitsAndSlash = nextValue.replace(/[^\d/]/g, '')
  const digits = onlyDigitsAndSlash.replace(/\//g, '').slice(0, 8)

  // Nếu người dùng đã tự gõ "/" (VD: "7/8/2024") thì giữ dấu "/" của họ
  if (onlyDigitsAndSlash.includes('/')) {
    const parts = onlyDigitsAndSlash.split('/').slice(0, 3)
    if (parts.length === 1) return parts[0].slice(0, 2)
    if (parts.length === 2) {
      const p0 = parts[0].slice(0, 2)
      const p1 = parts[1].slice(0, 2)
      if (p1.length === 2 && !nextValue.endsWith('/')) {
        return `${p0}/${p1}/`
      }
      return `${p0}/${p1}`
    }
    return `${parts[0].slice(0, 2)}/${parts[1].slice(0, 2)}/${parts[2].slice(0, 4)}`
  }

  // Chưa có "/": tự động chèn sau 2 số ngày và 2 số tháng
  if (digits.length <= 2) {
    return digits.length === 2 ? `${digits}/` : digits
  }
  if (digits.length <= 4) {
    const d = digits.slice(0, 2)
    const m = digits.slice(2)
    return m.length === 2 ? `${d}/${m}/` : `${d}/${m}`
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`
}

/**
 * Chuẩn hóa nhiều định dạng ngày khác nhau về dd/mm/yyyy:
 * - "18/2/1993", "18-02-1993", "18.2.1993", "18 2 1993" -> "18/02/1993"
 * - "1993-02-18" (ISO yyyy-mm-dd) -> "18/02/1993"
 * - "7/8/24" -> "07/08/2024"
 * - "18021993" -> "18/02/1993"
 * - "180293" -> "18/02/1993"
 */
export function normalizeDateString(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''

  // 1. Dạng ISO: yyyy-mm-dd hoặc yyyy/mm/dd
  const isoMatch = trimmed.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/)
  if (isoMatch) {
    const [, y, m, d] = isoMatch
    return `${pad2(d)}/${pad2(m)}/${y}`
  }

  // 2. Dạng d/m/yyyy, d-m-yyyy, d.m.yyyy, d m yyyy (hoặc năm 2 chữ số)
  const dmyMatch = trimmed.match(/^(\d{1,2})[-/.\s]+(\d{1,2})[-/.\s]+(\d{2}|\d{4})$/)
  if (dmyMatch) {
    const d = Number(dmyMatch[1])
    const m = Number(dmyMatch[2])
    let y = Number(dmyMatch[3])
    if (dmyMatch[3].length === 2) {
      y = expandTwoDigitYear(y)
    }
    if (d >= 1 && d <= 31 && m >= 1 && m <= 12) {
      return `${pad2(d)}/${pad2(m)}/${y}`
    }
  }

  // 3. Dạng 8 chữ số liền: ddmmyyyy (VD: 18021993) hoặc yyyymmdd (VD: 19930218)
  if (/^\d{8}$/.test(trimmed)) {
    const first4 = Number(trimmed.slice(0, 4))
    if (first4 >= 1900 && first4 <= 2100) {
      const m = Number(trimmed.slice(4, 6))
      const d = Number(trimmed.slice(6, 8))
      if (d >= 1 && d <= 31 && m >= 1 && m <= 12) {
        return `${pad2(d)}/${pad2(m)}/${first4}`
      }
    }
    const d = Number(trimmed.slice(0, 2))
    const m = Number(trimmed.slice(2, 4))
    const y = Number(trimmed.slice(4, 8))
    if (d >= 1 && d <= 31 && m >= 1 && m <= 12 && y >= 1900 && y <= 2100) {
      return `${pad2(d)}/${pad2(m)}/${y}`
    }
  }

  // 4. Dạng 6 chữ số liền: ddmmyy (VD: 180293 -> 18/02/1993)
  if (/^\d{6}$/.test(trimmed)) {
    const d = Number(trimmed.slice(0, 2))
    const m = Number(trimmed.slice(2, 4))
    const yy = Number(trimmed.slice(4, 6))
    if (d >= 1 && d <= 31 && m >= 1 && m <= 12) {
      return `${pad2(d)}/${pad2(m)}/${expandTwoDigitYear(yy)}`
    }
  }

  return trimmed
}
