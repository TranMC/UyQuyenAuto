import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import JSZip from 'jszip'
import {
  applyMappingToRows,
  applyPastedGrid,
  createSampleExcelBlob,
  exportPeopleToExcelBlob,
  parseClipboardGrid,
  parseExcelBuffer,
  validatePeople,
} from './excel'
import { generateMergedDocx, generateZipOfDocx } from './docxGenerator'
import { formatDateWhileTyping, normalizeDateString } from './date'
import { CommonConfig } from '../types'

const TEST_CONFIG: CommonConfig = {
  ngayLap: '20',
  thangLap: '11',
  namLap: '2026',
  benDuocUyQuyen: {
    danhXung: 'Ông',
    hoTen: 'Lê Văn Đại Diện',
    ngaySinh: '10/10/1985',
    cccd: '001085000999',
    ngayCap: '01/05/2023',
    noiCap: 'Bộ Công an',
    hoKhau: 'Quận 1, TP.HCM',
    dienThoai: '0909000999',
  },
  diaChiCongTrinh: 'Căn hộ mẫu A1, Quận 7, TP.HCM',
  tenCongTy: 'Công ty Cổ phần Mẫu ABC',
}

describe('Excel & Docx Generator', () => {
  it('template.docx sạch hoàn toàn, không chứa dữ liệu cá nhân', async () => {
    const tplPath = resolve(process.cwd(), 'public/template.docx')
    const nodeBuf = readFileSync(tplPath)
    const zip = await JSZip.loadAsync(nodeBuf)
    const docXml = await zip.file('word/document.xml')!.async('string')
    const coreXml = await zip.file('docProps/core.xml')!.async('string')

    expect(docXml).not.toContain('Nguyễn Thị Ngọc')
    expect(docXml).not.toContain('Trịnh Xuân Trường')
    expect(coreXml).not.toContain('Nguyen Tony')
    expect(coreXml).not.toContain('Thanh Thanh')
  })

  it('tạo file Excel mẫu và đọc ngược lại chính xác không mất số 0 đầu', async () => {
    const blob = createSampleExcelBlob()
    const buffer = await blob.arrayBuffer()
    const parsed = parseExcelBuffer(buffer, 'mau_danh_sach_uy_quyen.xlsx')

    expect(parsed.rows.length).toBe(2)
    const people = applyMappingToRows(parsed.rows, parsed.mapping)

    expect(people[0].danhXung).toBe('Ông')
    expect(people[0].hoTen).toBe('Nguyễn Văn A')
    expect(people[0].cccd).toBe('001090000001')
    expect(people[0].dienThoai).toBe('0900000001')

    const issues = validatePeople(people)
    expect(Object.keys(issues).length).toBe(0)
  })

  it('xuất file Word gộp (.docx) và gói .ZIP hợp lệ từ template.docx sạch', async () => {
    const tplPath = resolve(process.cwd(), 'public/template.docx')
    const nodeBuf = readFileSync(tplPath)
    const templateBuffer = nodeBuf.buffer.slice(
      nodeBuf.byteOffset,
      nodeBuf.byteOffset + nodeBuf.byteLength
    )

    const sampleBlob = createSampleExcelBlob()
    const parsed = parseExcelBuffer(
      await sampleBlob.arrayBuffer(),
      'sample.xlsx'
    )
    const people = applyMappingToRows(parsed.rows, parsed.mapping)

    const mergedBlob = await generateMergedDocx(
      templateBuffer,
      people,
      TEST_CONFIG
    )
    const mergedZip = await JSZip.loadAsync(await mergedBlob.arrayBuffer())
    const docXml = await mergedZip.file('word/document.xml')!.async('string')

    expect(docXml).toContain('Nguyễn Văn A')
    expect(docXml).toContain('Trần Thị B')
    expect(docXml).toContain('Lê Văn Đại Diện')
    expect(docXml).not.toContain('Ông Ông')
    const breakMatches = docXml.match(/<w:br w:type="page"\/>/g) ?? []
    expect(breakMatches.length).toBe(1)

    const zipBlob = await generateZipOfDocx(
      templateBuffer,
      people,
      TEST_CONFIG
    )
    const outerZip = await JSZip.loadAsync(await zipBlob.arrayBuffer())
    const fileNames = Object.keys(outerZip.files)
    expect(fileNames).toEqual([
      '01_UyQuyen_Nguyen_Van_A.docx',
      '02_UyQuyen_Tran_Thi_B.docx',
    ])

    const singleDocZip = await JSZip.loadAsync(
      await outerZip.file(fileNames[1])!.async('arraybuffer')
    )
    const singleXml = await singleDocZip
      .file('word/document.xml')!
      .async('string')
    expect(singleXml).toContain('Trần Thị B')
    expect(singleXml).not.toContain('Nguyễn Văn A')
  })

  it('hỗ trợ dán nhiều dòng từ Excel (Ctrl+V) và lưu ngược ra file Excel', async () => {
    const pastedText =
      'Nữ\tTrần Thị B\t12/05/1995\t079195001234\t01/02/2023\tdo Bộ Công an cấp\tQuận 7, TP.HCM\t0901234567\r\n' +
      'Nam\tLê Văn C\t04/09/1988\t079088009876\t15/06/2022\tCục Cảnh sát QLHC & TTXH\tQuận 1, TP.HCM\t0912345678\r\n'

    const grid = parseClipboardGrid(pastedText)
    expect(grid.length).toBe(2)

    const updated = applyPastedGrid([], 0, 0, grid, [
      'danhXung',
      'hoTen',
      'ngaySinh',
      'cccd',
      'ngayCap',
      'noiCap',
      'hoKhau',
      'dienThoai',
    ])

    expect(updated.length).toBe(2)
    expect(updated[0].danhXung).toBe('Bà')
    expect(updated[0].noiCap).toBe('Bộ Công an')
    expect(updated[1].danhXung).toBe('Ông')
    expect(updated[1].cccd).toBe('079088009876')

    const exportedBlob = exportPeopleToExcelBlob(updated)
    const reParsed = parseExcelBuffer(
      await exportedBlob.arrayBuffer(),
      'export.xlsx'
    )
    expect(reParsed.rows.length).toBe(2)
  })

  it('tự động nhận diện và chuẩn hóa các định dạng ngày về dd/mm/yyyy', () => {
    expect(normalizeDateString('18021993')).toBe('18/02/1993')
    expect(normalizeDateString('180293')).toBe('18/02/1993')
    expect(normalizeDateString('7/8/24')).toBe('07/08/2024')
    expect(normalizeDateString('18-2-1993')).toBe('18/02/1993')
    expect(normalizeDateString('1993-02-18')).toBe('18/02/1993')
    expect(normalizeDateString('7.8.2024')).toBe('07/08/2024')
    expect(formatDateWhileTyping('18', '1')).toBe('18/')
    expect(formatDateWhileTyping('18/02', '18/0')).toBe('18/02/')
    expect(formatDateWhileTyping('18021993', '')).toBe('18/02/1993')
    // Không cản trở khi bấm Backspace
    expect(formatDateWhileTyping('18', '18/')).toBe('18')
  })
})
