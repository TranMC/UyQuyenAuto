import { useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  Copy,
  Download,
  Eye,
  LayoutGrid,
  Plus,
  Search,
  Table2,
  Trash2,
} from 'lucide-react'
import { AuthorizerPerson, PersonFieldKey } from '../types'
import { applyPastedGrid, parseClipboardGrid } from '../utils/excel'
import { formatDateWhileTyping, normalizeDateString } from '../utils/date'
import { RowValidationResult } from '../utils/validation'

const COLUMNS: {
  key: PersonFieldKey
  letter: string
  label: string
  placeholder: string
  widthClass: string
  mono?: boolean
}[] = [
  {
    key: 'danhXung',
    letter: 'A',
    label: 'Xưng hô',
    placeholder: 'Ông/Bà',
    widthClass: 'w-24 min-w-[92px]',
  },
  {
    key: 'hoTen',
    letter: 'B',
    label: 'Họ và tên',
    placeholder: 'Nguyễn Văn A',
    widthClass: 'min-w-[165px]',
  },
  {
    key: 'ngaySinh',
    letter: 'C',
    label: 'Ngày sinh',
    placeholder: 'DD/MM/YYYY',
    widthClass: 'w-32 min-w-[118px]',
  },
  {
    key: 'cccd',
    letter: 'D',
    label: 'Số CCCD',
    placeholder: '001090000001',
    widthClass: 'w-36 min-w-[136px]',
    mono: true,
  },
  {
    key: 'ngayCap',
    letter: 'E',
    label: 'Ngày cấp',
    placeholder: 'DD/MM/YYYY',
    widthClass: 'w-32 min-w-[118px]',
  },
  {
    key: 'noiCap',
    letter: 'F',
    label: 'Nơi cấp',
    placeholder: 'Bộ Công an',
    widthClass: 'min-w-[165px]',
  },
  {
    key: 'hoKhau',
    letter: 'G',
    label: 'Hộ khẩu thường trú',
    placeholder: 'Phường/Xã, Quận/Huyện, Tỉnh/TP',
    widthClass: 'min-w-[210px]',
  },
  {
    key: 'dienThoai',
    letter: 'H',
    label: 'Điện thoại',
    placeholder: '0900000001',
    widthClass: 'w-32 min-w-[116px]',
    mono: true,
  },
]

const COLUMN_ORDER: PersonFieldKey[] = COLUMNS.map((c) => c.key)

interface SpreadsheetTableProps {
  people: AuthorizerPerson[]
  validationMap: Record<string, RowValidationResult>
  showEmptyErrors: boolean
  onChangePeople: (next: AuthorizerPerson[]) => void
  onPreview: (index: number) => void
  onExportExcel: () => void
  onNotify: (type: 'success' | 'error', message: string) => void
}

export function SpreadsheetTable({
  people,
  validationMap,
  showEmptyErrors,
  onChangePeople,
  onPreview,
  onExportExcel,
  onNotify,
}: SpreadsheetTableProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [mobileView, setMobileView] = useState<'cards' | 'table'>('cards')
  const [focusedCell, setFocusedCell] = useState<{
    rowId: string
    field: PersonFieldKey
  } | null>(null)
  const cellRefs = useRef<Record<string, HTMLInputElement | HTMLSelectElement | null>>({})

  // Chỉ tính highlight ô nếu ô đó đã có nội dung sai, HOẶC người dùng đã bấm xuất (showEmptyErrors)
  const shouldHighlightCell = (
    person: AuthorizerPerson,
    field: PersonFieldKey,
    issue?: { severity: 'error' | 'warning'; message: string }
  ): boolean => {
    if (!issue) return false
    const val = person[field].trim()
    if (val.length > 0) return true
    return showEmptyErrors
  }

  const activeFocusedIssue = useMemo(() => {
    if (!focusedCell) return null
    const person = people.find((p) => p.id === focusedCell.rowId)
    if (!person) return null
    const issue = validationMap[focusedCell.rowId]?.fieldMap[focusedCell.field]
    if (!issue) return null
    if (!shouldHighlightCell(person, focusedCell.field, issue)) return null
    return issue
  }, [focusedCell, people, validationMap, showEmptyErrors])

  const errorRowCount = Object.values(validationMap).filter((v) => v.hasError).length
  const warningRowCount = Object.values(validationMap).filter(
    (v) => !v.hasError && v.hasWarning
  ).length
  const selectedCount = people.filter((p) => p.selected).length
  const allSelected = people.length > 0 && selectedCount === people.length

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return people
      .map((person, originalIndex) => ({ person, originalIndex }))
      .filter(({ person }) => {
        if (!q) return true
        return (
          person.hoTen.toLowerCase().includes(q) ||
          person.cccd.toLowerCase().includes(q) ||
          person.dienThoai.toLowerCase().includes(q) ||
          person.hoKhau.toLowerCase().includes(q)
        )
      })
  }, [people, searchQuery])

  const addRows = (count: number) => {
    const now = Date.now()
    const newRows: AuthorizerPerson[] = Array.from({ length: count }, (_, i) => ({
      id: `manual-${now}-${i}`,
      selected: true,
      danhXung: 'Ông',
      hoTen: '',
      ngaySinh: '',
      cccd: '',
      ngayCap: '',
      noiCap: 'Bộ Công an',
      hoKhau: '',
      dienThoai: '',
    }))
    onChangePeople([...people, ...newRows])
  }

  const updateCell = (id: string, field: PersonFieldKey, value: string) => {
    const isDateField = field === 'ngaySinh' || field === 'ngayCap'
    onChangePeople(
      people.map((p) => {
        if (p.id !== id) return p
        const nextVal = isDateField
          ? formatDateWhileTyping(value, p[field])
          : value
        return { ...p, [field]: nextVal }
      })
    )
  }

  const normalizeDateCell = (id: string, field: 'ngaySinh' | 'ngayCap') => {
    onChangePeople(
      people.map((p) => {
        if (p.id !== id) return p
        const normalized = normalizeDateString(p[field])
        return normalized === p[field] ? p : { ...p, [field]: normalized }
      })
    )
  }

  const toggleOne = (id: string) => {
    onChangePeople(
      people.map((p) => (p.id === id ? { ...p, selected: !p.selected } : p))
    )
  }

  const toggleAll = () => {
    const target = !allSelected
    onChangePeople(people.map((p) => ({ ...p, selected: target })))
  }

  const duplicateRow = (index: number) => {
    const src = people[index]
    if (!src) return
    const copy: AuthorizerPerson = {
      ...src,
      id: `dup-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    }
    const next = [...people]
    next.splice(index + 1, 0, copy)
    onChangePeople(next)
  }

  const deleteRow = (id: string) => {
    onChangePeople(people.filter((p) => p.id !== id))
  }

  const focusCell = (rowIndex: number, colIndex: number) => {
    const key = `${rowIndex}-${colIndex}`
    const el = cellRefs.current[key]
    if (el) {
      el.focus()
      if (el instanceof HTMLInputElement) {
        el.select()
      }
    }
  }

  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement | HTMLSelectElement>,
    rowIndex: number,
    colIndex: number
  ) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      const nextRow = e.shiftKey ? rowIndex - 1 : rowIndex + 1
      if (nextRow >= 0 && nextRow < people.length) {
        focusCell(nextRow, colIndex)
      } else if (!e.shiftKey && nextRow === people.length) {
        // Bấm Enter ở dòng cuối tự tạo thêm 1 dòng mới giống Excel
        addRows(1)
        window.setTimeout(() => focusCell(nextRow, colIndex), 20)
      }
    } else if (
      (e.key === 'ArrowDown' || e.key === 'ArrowUp') &&
      !(e.currentTarget instanceof HTMLSelectElement)
    ) {
      e.preventDefault()
      const nextRow = e.key === 'ArrowDown' ? rowIndex + 1 : rowIndex - 1
      if (nextRow >= 0 && nextRow < people.length) {
        focusCell(nextRow, colIndex)
      }
    }
  }

  const handleCellPaste = (
    e: React.ClipboardEvent<HTMLInputElement | HTMLSelectElement>,
    rowIndex: number,
    colIndex: number
  ) => {
    const text = e.clipboardData.getData('text/plain')
    if (!text) return
    // Nếu chỉ dán 1 ô đơn giản không có tab/newline thì để trình duyệt xử lý mặc định
    if (!text.includes('\t') && !text.includes('\n')) return

    e.preventDefault()
    const grid = parseClipboardGrid(text)
    if (grid.length === 0) return

    const updated = applyPastedGrid(
      people,
      rowIndex,
      colIndex,
      grid,
      COLUMN_ORDER
    )
    onChangePeople(updated)
    onNotify(
      'success',
      `Đã dán ${grid.length} dòng từ clipboard vào bảng.`
    )
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-xs backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/90">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-slate-200 px-4 py-3.5 sm:px-5 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Danh sách Bên Ủy Quyền ({people.length})
            </h2>
            {people.length > 0 && (
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                Chọn xuất: {selectedCount}/{people.length}
              </span>
            )}
            {errorRowCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                <AlertCircle className="h-3.5 w-3.5" />
                {errorRowCount} dòng lỗi
              </span>
            )}
            {warningRowCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                {warningRowCount} dòng cảnh báo
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Chuyển chế độ Thẻ / Bảng trên mobile */}
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 md:hidden dark:border-slate-700 dark:bg-slate-800">
              <button
                onClick={() => setMobileView('cards')}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition ${
                  mobileView === 'cards'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Thẻ
              </button>
              <button
                onClick={() => setMobileView('table')}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition ${
                  mobileView === 'table'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                Bảng
              </button>
            </div>

            {people.length > 0 && (
              <button
                onClick={onExportExcel}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/80 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20"
                title="Lưu danh sách hiện tại ra file Excel"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Lưu Excel</span>
              </button>
            )}

            <button
              onClick={() => addRows(1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Thêm dòng
            </button>

            <button
              onClick={() => addRows(5)}
              className="hidden items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Plus className="h-3.5 w-3.5" />5 dòng
            </button>

            {people.length > 0 && (
              <button
                onClick={() => onChangePeople([])}
                className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
              >
                Xóa hết
              </button>
            )}
          </div>
        </div>

        {/* Hàng 2: Tìm kiếm + gợi ý phím tắt kiểu Excel */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên, CCCD, SĐT, địa chỉ..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800"
            />
          </div>
          <p className="hidden text-[11px] text-slate-400 md:block dark:text-slate-500">
            Mẹo: Có thể copy nhiều dòng từ Excel rồi bấm{' '}
            <kbd className="rounded border border-slate-300 bg-slate-100 px-1 py-0.5 font-mono text-[10px] text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              Ctrl+V
            </kbd>{' '}
            trực tiếp vào ô · Bấm{' '}
            <kbd className="rounded border border-slate-300 bg-slate-100 px-1 py-0.5 font-mono text-[10px] text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              Enter
            </kbd>{' '}
            để xuống dòng
          </p>
        </div>
      </div>

      {/* Nội dung rỗng */}
      {people.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Chưa có dữ liệu Bên Ủy Quyền.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Tải file Excel mẫu, kéo thả file Excel vào trên — hoặc bấm nút bên dưới để nhập trực tiếp như Excel.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              onClick={() => addRows(1)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Bắt đầu nhập bảng trực tuyến
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* MOBILE CARD VIEW (< md khi mobileView === 'cards') */}
          <div
            className={`${
              mobileView === 'cards' ? 'block md:hidden' : 'hidden'
            } divide-y divide-slate-200 dark:divide-slate-800`}
          >
            <div className="flex items-center justify-between bg-slate-50/80 px-4 py-2 text-xs dark:bg-slate-800/50">
              <label className="inline-flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
                />
                Chọn tất cả ({people.length})
              </label>
              <span className="text-[11px] text-slate-400">
                Chạm từng ô để chỉnh sửa
              </span>
            </div>

            {filteredItems.map(({ person, originalIndex }) => {
              const rowVal = validationMap[person.id]
              return (
                <div
                  key={person.id}
                  className={`space-y-3 p-4 ${
                    rowVal?.hasError
                      ? 'bg-rose-50/40 dark:bg-rose-500/5'
                      : rowVal?.hasWarning
                        ? 'bg-amber-50/40 dark:bg-amber-500/5'
                        : 'bg-white dark:bg-slate-900/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={person.selected}
                        onChange={() => toggleOne(person.id)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
                      />
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        #{originalIndex + 1}
                      </span>
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {person.hoTen || 'Chưa nhập tên'}
                      </span>
                    </label>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onPreview(originalIndex)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
                        title="Xem trước A4"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => duplicateRow(originalIndex)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        title="Nhân bản"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => deleteRow(person.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                        title="Xóa"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {rowVal && (
                    <div className="space-y-1">
                      {rowVal.issues.map((issue, idx) => (
                        <div
                          key={idx}
                          className={`flex items-start gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium ${
                            issue.severity === 'error'
                              ? 'bg-rose-100/80 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300'
                              : 'bg-amber-100/70 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
                          }`}
                        >
                          {issue.severity === 'error' ? (
                            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          )}
                          <span>{issue.message}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Xưng hô
                      </label>
                      <select
                        value={person.danhXung}
                        onChange={(e) =>
                          updateCell(person.id, 'danhXung', e.target.value)
                        }
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        <option value="Ông">Ông</option>
                        <option value="Bà">Bà</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Ngày sinh
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={person.ngaySinh}
                        placeholder="dd/mm/yyyy"
                        onChange={(e) =>
                          updateCell(person.id, 'ngaySinh', e.target.value)
                        }
                        onBlur={() => normalizeDateCell(person.id, 'ngaySinh')}
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Họ và tên
                      </label>
                      <input
                        type="text"
                        value={person.hoTen}
                        placeholder="Nguyễn Văn A"
                        onChange={(e) =>
                          updateCell(person.id, 'hoTen', e.target.value)
                        }
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Số CCCD
                      </label>
                      <input
                        type="text"
                        value={person.cccd}
                        placeholder="12 chữ số"
                        onChange={(e) =>
                          updateCell(person.id, 'cccd', e.target.value)
                        }
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Ngày cấp
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={person.ngayCap}
                        placeholder="dd/mm/yyyy"
                        onChange={(e) =>
                          updateCell(person.id, 'ngayCap', e.target.value)
                        }
                        onBlur={() => normalizeDateCell(person.id, 'ngayCap')}
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Nơi cấp
                      </label>
                      <input
                        type="text"
                        value={person.noiCap}
                        placeholder="Bộ Công an"
                        onChange={(e) =>
                          updateCell(person.id, 'noiCap', e.target.value)
                        }
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Điện thoại
                      </label>
                      <input
                        type="text"
                        value={person.dienThoai}
                        placeholder="09xxxxxxxx"
                        onChange={(e) =>
                          updateCell(person.id, 'dienThoai', e.target.value)
                        }
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Hộ khẩu thường trú
                      </label>
                      <input
                        type="text"
                        value={person.hoKhau}
                        placeholder="Địa chỉ thường trú"
                        onChange={(e) =>
                          updateCell(person.id, 'hoKhau', e.target.value)
                        }
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* SPREADSHEET EXCEL VIEW (Desktop luôn hiện, Mobile hiện khi chọn "Bảng") */}
          <div
            className={`${
              mobileView === 'table' ? 'block' : 'hidden md:block'
            } overflow-x-auto`}
          >
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100/95 text-[11px] font-semibold whitespace-nowrap text-slate-600 dark:border-slate-800 dark:bg-slate-800/95 dark:text-slate-300">
                  <th className="w-10 border-r border-slate-200 px-2.5 py-2.5 text-center dark:border-slate-700/80">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-700"
                    />
                  </th>
                  <th className="w-12 border-r border-slate-200 px-2 py-2.5 text-center text-slate-400 dark:border-slate-700/80">
                    #
                  </th>
                  {COLUMNS.map((col) => (
                    <th
                      key={col.key}
                      className={`${col.widthClass} border-r border-slate-200 px-2.5 py-2.5 dark:border-slate-700/80`}
                    >
                      <div className="flex items-center gap-1.5 whitespace-nowrap">
                        <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded bg-slate-200/80 font-mono text-[10px] font-bold text-slate-500 dark:bg-slate-700 dark:text-slate-300">
                          {col.letter}
                        </span>
                        <span>{col.label}</span>
                      </div>
                    </th>
                  ))}
                  <th className="sticky right-0 z-10 w-24 border-l border-slate-200 bg-slate-100/95 px-2.5 py-2.5 text-center shadow-[-6px_0_12px_-6px_rgba(0,0,0,0.08)] dark:border-slate-700/80 dark:bg-slate-800/95 dark:shadow-[-6px_0_12px_-6px_rgba(0,0,0,0.45)]">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {filteredItems.map(({ person, originalIndex }) => {
                  const rowVal = validationMap[person.id]
                  const isFocused = focusedCell?.rowId === person.id
                  const visibleRowIssues = rowVal
                    ? rowVal.issues.filter((issue) =>
                        shouldHighlightCell(
                          person,
                          issue.field as PersonFieldKey,
                          issue
                        )
                      )
                    : []
                  const hasVisibleError = visibleRowIssues.some(
                    (i) => i.severity === 'error'
                  )
                  const hasVisibleWarning = visibleRowIssues.some(
                    (i) => i.severity === 'warning'
                  )
                  return (
                    <tr
                      key={person.id}
                      className={`group transition-colors ${
                        isFocused
                          ? 'bg-indigo-50/40 dark:bg-indigo-500/[0.08]'
                          : 'bg-white hover:bg-slate-50/80 dark:bg-slate-900/60 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="border-r border-slate-200/80 px-2.5 py-0 text-center dark:border-slate-800">
                        <input
                          type="checkbox"
                          checked={person.selected}
                          onChange={() => toggleOne(person.id)}
                          className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
                        />
                      </td>
                      <td className="border-r border-slate-200/80 bg-slate-50/60 px-1.5 py-1.5 text-center font-mono text-[11px] font-medium text-slate-400 dark:border-slate-800 dark:bg-slate-800/30 dark:text-slate-500">
                        <div className="flex items-center justify-center gap-1">
                          <span>{originalIndex + 1}</span>
                          {visibleRowIssues.length > 0 && (
                            <span
                              title={visibleRowIssues
                                .map(
                                  (i) =>
                                    `${i.severity === 'error' ? '[Lỗi]' : '[Cảnh báo]'} ${i.message}`
                                )
                                .join('\n')}
                              className={`cursor-help ${
                                hasVisibleError
                                  ? 'text-rose-500'
                                  : hasVisibleWarning
                                    ? 'text-amber-500'
                                    : ''
                              }`}
                            >
                              {hasVisibleError ? (
                                <AlertCircle className="h-3.5 w-3.5" />
                              ) : (
                                <AlertTriangle className="h-3.5 w-3.5" />
                              )}
                            </span>
                          )}
                        </div>
                      </td>

                      {COLUMNS.map((col, colIndex) => {
                        const rawIssue = rowVal?.fieldMap[col.key]
                        const showIssue = shouldHighlightCell(
                          person,
                          col.key,
                          rawIssue
                        )
                        const cellIssue = showIssue ? rawIssue : undefined
                        const cellHighlight =
                          cellIssue?.severity === 'error'
                            ? 'bg-rose-50/80 ring-1 ring-inset ring-rose-400/80 dark:bg-rose-500/12 dark:ring-rose-500/55'
                            : cellIssue?.severity === 'warning'
                              ? 'bg-amber-50/70 ring-1 ring-inset ring-amber-400/70 dark:bg-amber-500/10 dark:ring-amber-500/45'
                              : ''
                        return (
                          <td
                            key={col.key}
                            title={cellIssue?.message}
                            className={`border-r border-slate-200/80 p-0 dark:border-slate-800 ${cellHighlight}`}
                          >
                            {col.key === 'danhXung' ? (
                              <select
                                ref={(el) => {
                                  cellRefs.current[`${originalIndex}-${colIndex}`] = el
                                }}
                                value={person.danhXung}
                                onFocus={() =>
                                  setFocusedCell({ rowId: person.id, field: col.key })
                                }
                                onBlur={() => setFocusedCell(null)}
                                onKeyDown={(e) =>
                                  handleCellKeyDown(e, originalIndex, colIndex)
                                }
                                onPaste={(e) =>
                                  handleCellPaste(e, originalIndex, colIndex)
                                }
                                onChange={(e) =>
                                  updateCell(person.id, 'danhXung', e.target.value)
                                }
                                className="h-9 w-full bg-transparent px-2 text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none focus:ring-inset dark:text-slate-100 dark:focus:bg-slate-800"
                              >
                                <option value="Ông" className="dark:bg-slate-900">
                                  Ông
                                </option>
                                <option value="Bà" className="dark:bg-slate-900">
                                  Bà
                                </option>
                              </select>
                            ) : (
                              <input
                                ref={(el) => {
                                  cellRefs.current[`${originalIndex}-${colIndex}`] = el
                                }}
                                type="text"
                                value={person[col.key]}
                                placeholder={col.placeholder}
                                onFocus={() =>
                                  setFocusedCell({ rowId: person.id, field: col.key })
                                }
                                onBlur={() => {
                                  setFocusedCell(null)
                                  if (
                                    col.key === 'ngaySinh' ||
                                    col.key === 'ngayCap'
                                  ) {
                                    normalizeDateCell(person.id, col.key)
                                  }
                                }}
                                onKeyDown={(e) =>
                                  handleCellKeyDown(e, originalIndex, colIndex)
                                }
                                onPaste={(e) =>
                                  handleCellPaste(e, originalIndex, colIndex)
                                }
                                onChange={(e) =>
                                  updateCell(person.id, col.key, e.target.value)
                                }
                                className={`h-9 w-full bg-transparent px-2.5 text-xs placeholder:text-slate-400/70 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none focus:ring-inset dark:placeholder:text-slate-600 dark:focus:bg-slate-800 ${
                                  col.key === 'hoTen'
                                    ? 'font-medium text-slate-900 dark:text-slate-100'
                                    : 'text-slate-700 dark:text-slate-200'
                                } ${col.mono ? 'font-mono' : ''}`}
                              />
                            )}
                          </td>
                        )
                      })}

                      <td className="sticky right-0 z-10 border-l border-slate-200/80 bg-white px-2 py-1 text-center shadow-[-6px_0_12px_-6px_rgba(0,0,0,0.06)] group-hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:shadow-[-6px_0_12px_-6px_rgba(0,0,0,0.45)] dark:group-hover:bg-slate-800">
                        <div className="inline-flex items-center gap-0.5">
                          <button
                            onClick={() => onPreview(originalIndex)}
                            className="rounded-md p-1.5 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
                            title="Xem trước bản A4"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => duplicateRow(originalIndex)}
                            className="rounded-md p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                            title="Nhân bản dòng"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => deleteRow(person.id)}
                            className="rounded-md p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                            title="Xóa dòng"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>

            {/* Thanh trạng thái ô đang chọn (hiện rõ lý do lỗi/cảnh báo thay vì chỉ hover) */}
            {activeFocusedIssue && (
              <div
                className={`flex items-center gap-2 border-t px-4 py-2 text-xs font-medium ${
                  activeFocusedIssue.severity === 'error'
                    ? 'border-rose-200 bg-rose-50/90 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300'
                    : 'border-amber-200 bg-amber-50/90 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300'
                }`}
              >
                {activeFocusedIssue.severity === 'error' ? (
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>{activeFocusedIssue.message}</span>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
