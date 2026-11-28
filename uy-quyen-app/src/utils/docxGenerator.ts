import JSZip from 'jszip'
import { AuthorizerPerson, CommonConfig } from '../types'

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export function sanitizeFileName(name: string): string {
  const noAccent = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
  return noAccent
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'UyQuyen'
}

const RPR_TNR =
  '<w:rPr><w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/></w:rPr>'
const RPR_TNR_BOLD =
  '<w:rPr><w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:b/><w:bCs/></w:rPr>'
const RPR_TNR_ITALIC =
  '<w:rPr><w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:i/><w:iCs/></w:rPr>'

function run(text: string, rPr = RPR_TNR): string {
  return `<w:r>${rPr}<w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`
}

function emptyP(spacingLine = 276, jc?: 'center' | 'both'): string {
  const jcXml = jc ? `<w:jc w:val="${jc}"/>` : ''
  return `<w:p><w:pPr><w:spacing w:line="${spacingLine}" w:lineRule="auto"/>${jcXml}${RPR_TNR}</w:pPr></w:p>`
}

function pageBreakP(): string {
  return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>'
}

export function buildSingleAuthorizationXml(
  person: AuthorizerPerson,
  config: CommonConfig
): string {
  const aDanhXung = person.danhXung.trim() || 'Ông'
  const aHoTen = person.hoTen.trim()
  const aFullTitle = `${aDanhXung} ${aHoTen}`.trim()

  const bDanhXung = config.benDuocUyQuyen.danhXung.trim() || 'Ông'
  const bHoTen = config.benDuocUyQuyen.hoTen.trim()
  const bFullTitle = `${bDanhXung} ${bHoTen}`.trim()

  const noiCapA = person.noiCap
    .trim()
    .replace(/^do\s+/i, '')
    .replace(/\s+cấp$/i, '')
  const noiCapB = config.benDuocUyQuyen.noiCap
    .trim()
    .replace(/^do\s+/i, '')
    .replace(/\s+cấp$/i, '')

  const paragraphs: string[] = [
    // Quốc hiệu
    `<w:p><w:pPr><w:pStyle w:val="Heading2"/><w:spacing w:before="120" w:line="276" w:lineRule="auto"/><w:contextualSpacing/><w:rPr><w:i w:val="0"/><w:sz w:val="24"/></w:rPr></w:pPr><w:r><w:rPr><w:i w:val="0"/><w:sz w:val="24"/></w:rPr><w:t>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</w:t></w:r></w:p>`,
    // Tiêu ngữ
    `<w:p><w:pPr><w:jc w:val="center"/>${RPR_TNR_BOLD}</w:pPr>${run('Độc lập – Tự do – Hạnh phúc', RPR_TNR_BOLD)}</w:p>`,
    emptyP(240),
    // Tiêu đề
    `<w:p><w:pPr><w:pStyle w:val="Heading2"/><w:spacing w:before="120" w:line="276" w:lineRule="auto"/><w:contextualSpacing/><w:rPr><w:i w:val="0"/><w:sz w:val="24"/></w:rPr></w:pPr><w:r><w:rPr><w:i w:val="0"/><w:sz w:val="24"/></w:rPr><w:t>GIẤY ỦY QUYỀN</w:t></w:r></w:p>`,
    emptyP(240),
    // Căn cứ 1
    `<w:p><w:pPr><w:suppressAutoHyphens/><w:spacing w:line="360" w:lineRule="auto"/><w:jc w:val="both"/>${RPR_TNR_ITALIC}</w:pPr>${run('- ', RPR_TNR)}${run('Căn cứ Bộ luật dân sự năm 2015 số 91/2015/QH13 ngày 24 tháng 11 năm 2015;', RPR_TNR_ITALIC)}</w:p>`,
    // Căn cứ 2
    `<w:p><w:pPr><w:suppressAutoHyphens/><w:spacing w:line="360" w:lineRule="auto"/><w:jc w:val="both"/>${RPR_TNR_ITALIC}</w:pPr>${run('- Căn cứ vào nhu cầu và khả năng của các Bên;', RPR_TNR_ITALIC)}</w:p>`,
    // Ngày lập
    `<w:p><w:pPr><w:suppressAutoHyphens/><w:spacing w:line="360" w:lineRule="auto"/><w:jc w:val="both"/>${RPR_TNR}</w:pPr>${run(`Hôm nay, ngày ${config.ngayLap.trim()} tháng ${config.thangLap.trim()} năm ${config.namLap.trim()}, chúng tôi gồm:`)}</w:p>`,

    // BÊN ỦY QUYỀN
    `<w:p><w:pPr><w:spacing w:line="360" w:lineRule="auto"/><w:contextualSpacing/><w:jc w:val="both"/>${RPR_TNR_BOLD}</w:pPr>${run(`BÊN UỶ QUYỀN: ${aFullTitle}`, RPR_TNR_BOLD)}</w:p>`,
    `<w:p><w:pPr><w:spacing w:line="360" w:lineRule="auto"/><w:contextualSpacing/><w:jc w:val="both"/>${RPR_TNR}</w:pPr>${run(`Sinh ngày: ${person.ngaySinh.trim()}`)}</w:p>`,
    `<w:p><w:pPr><w:spacing w:line="360" w:lineRule="auto"/><w:jc w:val="both"/>${RPR_TNR}</w:pPr>${run(`Căn cước công dân số: ${person.cccd.trim()}, ngày cấp: ${person.ngayCap.trim()} do ${noiCapA} cấp`)}</w:p>`,
    `<w:p><w:pPr><w:spacing w:line="360" w:lineRule="auto"/><w:jc w:val="both"/>${RPR_TNR}</w:pPr>${run(`Có hộ khẩu thường trú tại: ${person.hoKhau.trim()}`)}</w:p>`,
    `<w:p><w:pPr><w:spacing w:line="360" w:lineRule="auto"/><w:jc w:val="both"/>${RPR_TNR}</w:pPr>${run(`Điện thoại: ${person.dienThoai.trim()}`)}</w:p>`,

    // BÊN ĐƯỢC ỦY QUYỀN
    `<w:p><w:pPr><w:spacing w:line="360" w:lineRule="auto"/><w:contextualSpacing/><w:jc w:val="both"/>${RPR_TNR_BOLD}</w:pPr>${run(`BÊN ĐƯỢC ỦY QUYỀN: ${bFullTitle}`, RPR_TNR_BOLD)}</w:p>`,
    `<w:p><w:pPr><w:spacing w:line="360" w:lineRule="auto"/><w:contextualSpacing/><w:jc w:val="both"/>${RPR_TNR}</w:pPr>${run(`Sinh ngày: ${config.benDuocUyQuyen.ngaySinh.trim()}`)}</w:p>`,
    `<w:p><w:pPr><w:spacing w:line="360" w:lineRule="auto"/><w:jc w:val="both"/>${RPR_TNR}</w:pPr>${run(`Căn cước công dân số: ${config.benDuocUyQuyen.cccd.trim()}, ngày cấp: ${config.benDuocUyQuyen.ngayCap.trim()} do ${noiCapB} cấp`)}</w:p>`,
    `<w:p><w:pPr><w:spacing w:line="360" w:lineRule="auto"/><w:jc w:val="both"/>${RPR_TNR}</w:pPr>${run(`Có hộ khẩu thường trú tại: ${config.benDuocUyQuyen.hoKhau.trim()}`)}</w:p>`,
    `<w:p><w:pPr><w:spacing w:line="360" w:lineRule="auto"/><w:jc w:val="both"/>${RPR_TNR}</w:pPr>${run(`Điện thoại: ${config.benDuocUyQuyen.dienThoai.trim()}`)}</w:p>`,

    // Điều 1
    `<w:p><w:pPr><w:keepNext/><w:spacing w:line="360" w:lineRule="auto"/><w:contextualSpacing/><w:jc w:val="both"/>${RPR_TNR_BOLD}</w:pPr>${run('Điều 1. Nội dung uỷ quyền', RPR_TNR_BOLD)}${run(':', RPR_TNR)}</w:p>`,
    `<w:p><w:pPr><w:pStyle w:val="ListParagraph"/><w:spacing w:line="360" w:lineRule="auto"/><w:ind w:left="0"/><w:jc w:val="both"/>${RPR_TNR}</w:pPr><w:r>${RPR_TNR}<w:tab/></w:r>${run(`${bFullTitle} được thay mặt ${aFullTitle}, ký hợp đồng thuê nhân công thi công, căn hộ: ${config.diaChiCongTrinh.trim()} với ${config.tenCongTy.trim()}.`)}</w:p>`,
    `<w:p><w:pPr><w:pStyle w:val="ListParagraph"/><w:spacing w:line="360" w:lineRule="auto"/><w:ind w:left="0"/><w:jc w:val="both"/>${RPR_TNR}</w:pPr><w:r>${RPR_TNR}<w:tab/></w:r>${run(`${bFullTitle} được đại diện tổ đội thi công đứng ra nghiệm thu khối lượng công việc hoàn thành, nhận tiền công thay cho đội thi công và hoàn thiện các thủ tục kê khai và nộp thuế Thu nhập cá nhân với cơ quan thuế.`)}</w:p>`,

    // Điều 2
    `<w:p><w:pPr><w:keepNext/><w:spacing w:line="360" w:lineRule="auto"/><w:jc w:val="both"/>${RPR_TNR_BOLD}</w:pPr>${run('Điều 2. Thời hạn ủy quyền', RPR_TNR_BOLD)}${run(':', RPR_TNR)}</w:p>`,
    `<w:p><w:pPr><w:pStyle w:val="ListParagraph"/><w:spacing w:line="360" w:lineRule="auto"/><w:ind w:left="0"/><w:jc w:val="both"/>${RPR_TNR}</w:pPr><w:r>${RPR_TNR}<w:tab/></w:r>${run(`Giấy uỷ quyền này có hiệu lực kể từ ngày ký đến khi hoàn thành xong công việc theo thỏa thuận với ${config.tenCongTy.trim()}.`)}</w:p>`,
    `<w:p><w:pPr><w:pStyle w:val="ListParagraph"/><w:spacing w:line="360" w:lineRule="auto"/><w:ind w:left="0"/><w:jc w:val="both"/>${RPR_TNR}</w:pPr><w:r>${RPR_TNR}<w:tab/></w:r>${run(`${bFullTitle} phải chịu trách nhiệm trước Pháp luật trong phạm vi được ủy quyền nêu trên.`)}</w:p>`,
    emptyP(240, 'both'),

    // Bảng chữ ký 2 cột (giữ nguyên độ rộng & cấu trúc file gốc)
    `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:jc w:val="center"/><w:tblLook w:val="04A0" w:firstRow="1" w:lastRow="0" w:firstColumn="1" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/></w:tblPr><w:tblGrid><w:gridCol w:w="4786"/><w:gridCol w:w="5172"/></w:tblGrid><w:tr><w:trPr><w:trHeight w:val="2060"/><w:jc w:val="center"/></w:trPr>` +
      `<w:tc><w:tcPr><w:tcW w:w="4786" w:type="dxa"/></w:tcPr>` +
      `<w:p><w:pPr><w:spacing w:line="276" w:lineRule="auto"/><w:contextualSpacing/><w:jc w:val="center"/>${RPR_TNR_BOLD}</w:pPr>${run('BÊN ỦY QUYỀN', RPR_TNR_BOLD)}</w:p>` +
      `<w:p><w:pPr><w:spacing w:line="276" w:lineRule="auto"/><w:contextualSpacing/><w:jc w:val="center"/>${RPR_TNR}</w:pPr>${run('(Ký, ghi rõ họ tên)', RPR_TNR)}</w:p>` +
      emptyP(276, 'center') +
      emptyP(276, 'center') +
      emptyP(276, 'center') +
      emptyP(276, 'center') +
      `<w:p><w:pPr><w:spacing w:line="276" w:lineRule="auto"/><w:jc w:val="center"/>${RPR_TNR_BOLD}</w:pPr>${run(aHoTen, RPR_TNR_BOLD)}</w:p>` +
      `</w:tc>` +
      `<w:tc><w:tcPr><w:tcW w:w="5172" w:type="dxa"/></w:tcPr>` +
      `<w:p><w:pPr><w:spacing w:line="276" w:lineRule="auto"/><w:contextualSpacing/><w:jc w:val="center"/>${RPR_TNR_BOLD}</w:pPr>${run('BÊN ĐƯỢC ỦY QUYỀN', RPR_TNR_BOLD)}</w:p>` +
      `<w:p><w:pPr><w:spacing w:line="276" w:lineRule="auto"/><w:contextualSpacing/><w:jc w:val="center"/>${RPR_TNR}</w:pPr>${run('(Ký, ghi rõ họ tên)', RPR_TNR)}</w:p>` +
      emptyP(276, 'center') +
      emptyP(276, 'center') +
      emptyP(276, 'center') +
      emptyP(276, 'center') +
      `<w:p><w:pPr><w:spacing w:line="276" w:lineRule="auto"/><w:jc w:val="center"/>${RPR_TNR_BOLD}</w:pPr>${run(bHoTen, RPR_TNR_BOLD)}</w:p>` +
      `</w:tc></w:tr></w:tbl>`,
  ]

  return paragraphs.join('')
}

async function buildDocxArrayBuffer(
  templateBuffer: ArrayBuffer,
  bodyContentXml: string
): Promise<ArrayBuffer> {
  const zip = await JSZip.loadAsync(templateBuffer)
  const docFile = zip.file('word/document.xml')
  if (!docFile) {
    throw new Error('File mẫu template.docx không hợp lệ (thiếu word/document.xml).')
  }

  const originalXml = await docFile.async('string')
  const bodyStartMatch = originalXml.match(/<w:body[^>]*>/)
  const sectPrMatch = originalXml.match(/<w:sectPr[\s\S]*?<\/w:sectPr>\s*<\/w:body>/)

  if (!bodyStartMatch || !sectPrMatch || bodyStartMatch.index === undefined || sectPrMatch.index === undefined) {
    throw new Error('Không thể phân tích cấu trúc <w:body> của file mẫu Word.')
  }

  const prefix = originalXml.slice(0, bodyStartMatch.index + bodyStartMatch[0].length)
  const suffix = originalXml.slice(sectPrMatch.index)
  const newDocumentXml = `${prefix}${bodyContentXml}${suffix}`

  zip.file('word/document.xml', newDocumentXml)
  return zip.generateAsync({ type: 'arraybuffer', compression: 'DEFLATE' })
}

export async function generateMergedDocx(
  templateBuffer: ArrayBuffer,
  people: AuthorizerPerson[],
  config: CommonConfig
): Promise<Blob> {
  if (people.length === 0) {
    throw new Error('Chưa có cá nhân nào được chọn để xuất.')
  }

  const blocks = people.map((p) => buildSingleAuthorizationXml(p, config))
  const combinedBody = blocks.join(pageBreakP())
  const bytes = await buildDocxArrayBuffer(templateBuffer, combinedBody)

  return new Blob([bytes], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  })
}

export async function generateZipOfDocx(
  templateBuffer: ArrayBuffer,
  people: AuthorizerPerson[],
  config: CommonConfig
): Promise<Blob> {
  if (people.length === 0) {
    throw new Error('Chưa có cá nhân nào được chọn để xuất.')
  }

  const outerZip = new JSZip()
  const usedNames = new Map<string, number>()

  for (let i = 0; i < people.length; i++) {
    const person = people[i]
    const idxStr = String(i + 1).padStart(2, '0')
    const baseName = `${idxStr}_UyQuyen_${sanitizeFileName(person.hoTen)}`
    const count = usedNames.get(baseName) ?? 0
    usedNames.set(baseName, count + 1)
    const fileName = count === 0 ? `${baseName}.docx` : `${baseName}_${count + 1}.docx`

    const bodyXml = buildSingleAuthorizationXml(person, config)
    const docxBytes = await buildDocxArrayBuffer(templateBuffer, bodyXml)
    outerZip.file(fileName, docxBytes)
  }

  return outerZip.generateAsync({ type: 'blob', compression: 'DEFLATE' })
}
