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
import { DEFAULT_COMMON_CONFIG } from '../types'

describe('Excel & Docx Generator', () => {
  it('tạo file Excel mẫu và đọc ngược lại chính xác không mất số 0 đầu', async () => {
    const blob = createSampleExcelBlob()
    const buffer = await blob.arrayBuffer()
    const parsed = parseExcelBuffer(buffer, 'mau_danh_sach_uy_quyen.xlsx')

    expect(parsed.rows.length).toBe(3)
    const people = applyMappingToRows(parsed.rows, parsed.mapping)

    expect(people[0].danhXung).toBe('Bà')
    expect(people[0].hoTen).toBe('Nguyễn Thị Ngọc')
    expect(people[0].cccd).toBe('068193013861')
    expect(people[0].dienThoai).toBe('0907707407')

    const issues = validatePeople(people)
    expect(Object.keys(issues).length).toBe(0)
  })

  it('xuất file Word gộp (.docx) và gói .ZIP hợp lệ từ template.docx gốc', async () => {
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

    // 1. Kiểm tra file Word gộp
    const mergedBlob = await generateMergedDocx(
      templateBuffer,
      people,
      DEFAULT_COMMON_CONFIG
    )
    const mergedZip = await JSZip.loadAsync(await mergedBlob.arrayBuffer())
    const docXml = await mergedZip.file('word/document.xml')!.async('string')

    expect(docXml).toContain('Nguyễn Thị Ngọc')
    expect(docXml).toContain('Nguyễn Văn Thân')
    expect(docXml).toContain('Nguyễn Xuân Hùng')
    // Không còn lỗi lặp "Ông Ông"
    expect(docXml).not.toContain('Ông Ông')
    // Có đúng 2 page break cho 3 bản
    const breakMatches = docXml.match(/<w:br w:type="page"\/>/g) ?? []
    expect(breakMatches.length).toBe(2)

    // 2. Kiểm tra gói ZIP tách từng file
    const zipBlob = await generateZipOfDocx(
      templateBuffer,
      people,
      DEFAULT_COMMON_CONFIG
    )
    const outerZip = await JSZip.loadAsync(await zipBlob.arrayBuffer())
    const fileNames = Object.keys(outerZip.files)
    expect(fileNames).toEqual([
      '01_UyQuyen_Nguyen_Thi_Ngoc.docx',
      '02_UyQuyen_Nguyen_Van_Than.docx',
      '03_UyQuyen_Nguyen_Xuan_Hung.docx',
    ])

    const singleDocZip = await JSZip.loadAsync(
      await outerZip.file(fileNames[1])!.async('arraybuffer')
    )
    const singleXml = await singleDocZip
      .file('word/document.xml')!
      .async('string')
    expect(singleXml).toContain('Nguyễn Văn Thân')
    expect(singleXml).not.toContain('Nguyễn Thị Ngọc')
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
})
