import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  Download,
  FileArchive,
  FileSpreadsheet,
  FileText,
  Moon,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Upload,
} from 'lucide-react'
import {
  AuthorizerPerson,
  ColumnMapping,
  CommonConfig,
  ConfigProfile,
  createEmptyCommonConfig,
  FIELD_DEFINITIONS,
  ParsedExcelData,
  PersonFieldKey,
} from './types'
import {
  applyMappingToRows,
  createSampleExcelBlob,
  exportPeopleToExcelBlob,
  parseExcelBuffer,
  validatePeople,
} from './utils/excel'
import { generateMergedDocx, generateZipOfDocx } from './utils/docxGenerator'
import { saveBlobFile } from './utils/saveFile'
import { CommonConfigModal } from './components/CommonConfigModal'
import { DocumentPreviewModal } from './components/DocumentPreviewModal'
import { SpreadsheetTable } from './components/SpreadsheetTable'

const PROFILES_STORAGE_KEY = 'uy-quyen-profiles-v2'
const THEME_STORAGE_KEY = 'uy-quyen-theme'

function loadSavedProfiles(): ConfigProfile[] {
  try {
    const raw = localStorage.getItem(PROFILES_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as ConfigProfile[]) : []
  } catch {
    return []
  }
}

function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    if (saved === 'dark' || saved === 'light') return saved
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
  } catch {
    return 'light'
  }
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme)
  const [profiles, setProfiles] = useState<ConfigProfile[]>(loadSavedProfiles)
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null)
  const [config, setConfig] = useState<CommonConfig>(createEmptyCommonConfig)
  const [people, setPeople] = useState<AuthorizerPerson[]>([])
  const [excelData, setExcelData] = useState<ParsedExcelData | null>(null)
  const [showMapping, setShowMapping] = useState(false)
  const [showConfig, setShowConfig] = useState(false)
  const [previewIndex, setPreviewIndex] = useState<number | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isExporting, setIsExporting] = useState<'merged' | 'zip' | null>(null)
  const [toast, setToast] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const templateBufferRef = useRef<ArrayBuffer | null>(null)

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // ignore
    }
  }, [theme])

  const persistProfiles = (next: ConfigProfile[]) => {
    setProfiles(next)
    try {
      localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(next))
    } catch {
      // ignore storage quota errors
    }
  }

  const notify = (type: 'success' | 'error', message: string) => {
    setToast({ type, message })
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev))
    }, 4000)
  }

  const getTemplateBuffer = async (): Promise<ArrayBuffer> => {
    if (templateBufferRef.current) return templateBufferRef.current
    const res = await fetch('/template.docx')
    if (!res.ok) {
      throw new Error('Không tải được file mẫu Word (template.docx).')
    }
    const buf = await res.arrayBuffer()
    templateBufferRef.current = buf
    return buf
  }

  const issuesMap = useMemo(() => validatePeople(people), [people])
  const selectedPeople = useMemo(
    () => people.filter((p) => p.selected),
    [people]
  )

  const handleSelectProfile = (profileId: string | null) => {
    setActiveProfileId(profileId)
    if (!profileId) return
    const found = profiles.find((p) => p.id === profileId)
    if (found) {
      setConfig({
        ...found.config,
        benDuocUyQuyen: { ...found.config.benDuocUyQuyen },
      })
      notify('success', `Đã chuyển sang Profile "${found.name}".`)
    }
  }

  const handleSaveNewProfile = (name: string) => {
    const newProfile: ConfigProfile = {
      id: `profile-${Date.now()}`,
      name,
      updatedAt: new Date().toISOString(),
      config: {
        ...config,
        benDuocUyQuyen: { ...config.benDuocUyQuyen },
      },
    }
    persistProfiles([newProfile, ...profiles])
    setActiveProfileId(newProfile.id)
    notify('success', `Đã lưu Profile "${name}".`)
  }

  const handleUpdateProfile = (profileId: string) => {
    const target = profiles.find((p) => p.id === profileId)
    if (!target) return
    const next = profiles.map((p) =>
      p.id === profileId
        ? {
            ...p,
            updatedAt: new Date().toISOString(),
            config: {
              ...config,
              benDuocUyQuyen: { ...config.benDuocUyQuyen },
            },
          }
        : p
    )
    persistProfiles(next)
    notify('success', `Đã cập nhật Profile "${target.name}".`)
  }

  const handleDeleteProfile = (profileId: string) => {
    const target = profiles.find((p) => p.id === profileId)
    persistProfiles(profiles.filter((p) => p.id !== profileId))
    if (activeProfileId === profileId) {
      setActiveProfileId(null)
    }
    if (target) {
      notify('success', `Đã xóa Profile "${target.name}".`)
    }
  }

  const handleFile = async (file: File) => {
    try {
      const buffer = await file.arrayBuffer()
      const parsed = parseExcelBuffer(buffer, file.name)
      setExcelData(parsed)
      const mappedPeople = applyMappingToRows(parsed.rows, parsed.mapping)
      setPeople(mappedPeople)

      const unmappedCount = FIELD_DEFINITIONS.filter(
        (f) => !parsed.mapping[f.key]
      ).length
      setShowMapping(unmappedCount > 0)

      notify(
        'success',
        `Đã nhập ${mappedPeople.length} cá nhân từ "${file.name}".`
      )
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Không thể đọc file Excel này.'
      )
    }
  }

  const handleMappingChange = (field: PersonFieldKey, header: string) => {
    if (!excelData) return
    const nextMapping: ColumnMapping = {
      ...excelData.mapping,
      [field]: header,
    }
    setExcelData({ ...excelData, mapping: nextMapping })
    setPeople(applyMappingToRows(excelData.rows, nextMapping))
  }

  const handleDownloadSample = async () => {
    try {
      const blob = createSampleExcelBlob()
      const saved = await saveBlobFile(
        blob,
        'mau_danh_sach_uy_quyen.xlsx',
        'Excel Workbook',
        ['xlsx']
      )
      if (saved) {
        notify('success', 'Đã lưu file Excel mẫu (mau_danh_sach_uy_quyen.xlsx).')
      }
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Không thể lưu file Excel mẫu.'
      )
    }
  }

  const handleExportCurrentExcel = async () => {
    if (people.length === 0) return
    try {
      const blob = exportPeopleToExcelBlob(people)
      const saved = await saveBlobFile(
        blob,
        `danh_sach_uy_quyen_${people.length}nguoi.xlsx`,
        'Excel Workbook',
        ['xlsx']
      )
      if (saved) {
        notify('success', `Đã lưu danh sách ${people.length} người ra file Excel.`)
      }
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Không thể lưu file Excel.'
      )
    }
  }

  const ensureReadyToExport = (): boolean => {
    if (selectedPeople.length === 0) {
      notify('error', 'Vui lòng chọn ít nhất 1 cá nhân để xuất file.')
      return false
    }
    if (!config.benDuocUyQuyen.hoTen.trim()) {
      setShowConfig(true)
      notify(
        'error',
        'Vui lòng điền thông tin Bên Được Ủy Quyền (hoặc chọn Profile đã lưu) trước khi xuất.'
      )
      return false
    }
    return true
  }

  const handleExportMerged = async () => {
    if (!ensureReadyToExport()) return
    try {
      setIsExporting('merged')
      const tpl = await getTemplateBuffer()
      const blob = await generateMergedDocx(tpl, selectedPeople, config)
      const dateTag = `${config.ngayLap}-${config.thangLap}-${config.namLap}`
      const saved = await saveBlobFile(
        blob,
        `Giay_Uy_Quyen_Gop_${selectedPeople.length}ban_${dateTag}.docx`,
        'Word Document',
        ['docx']
      )
      if (saved) {
        notify(
          'success',
          `Đã xuất file Word gộp gồm ${selectedPeople.length} trang A4.`
        )
      }
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Lỗi khi xuất file Word.'
      )
    } finally {
      setIsExporting(null)
    }
  }

  const handleExportZip = async () => {
    if (!ensureReadyToExport()) return
    try {
      setIsExporting('zip')
      const tpl = await getTemplateBuffer()
      const blob = await generateZipOfDocx(tpl, selectedPeople, config)
      const dateTag = `${config.ngayLap}-${config.thangLap}-${config.namLap}`
      const saved = await saveBlobFile(
        blob,
        `Giay_Uy_Quyen_Tach_${selectedPeople.length}file_${dateTag}.zip`,
        'ZIP Archive',
        ['zip']
      )
      if (saved) {
        notify(
          'success',
          `Đã xuất gói ZIP gồm ${selectedPeople.length} file Word riêng.`
        )
      }
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Lỗi khi xuất gói ZIP.'
      )
    } finally {
      setIsExporting(null)
    }
  }

  return (
    <div className="app-bg min-h-screen pb-24 sm:pb-16">
      {/* Toast notification */}
      {toast && (
        <div className="fixed right-4 bottom-20 left-4 z-50 flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium shadow-xl sm:right-5 sm:bottom-5 sm:left-auto dark:border-slate-700 dark:bg-slate-900">
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          )}
          <span
            className={
              toast.type === 'success'
                ? 'text-slate-800 dark:text-slate-100'
                : 'text-rose-700 dark:text-rose-300'
            }
          >
            {toast.message}
          </span>
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/90 dark:bg-slate-950/80">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm sm:h-10 sm:w-10">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-sm font-bold text-slate-900 sm:text-lg dark:text-white">
                  Tạo Giấy Ủy Quyền hàng loạt
                </h1>
                <span className="hidden items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 lg:inline-flex dark:bg-emerald-500/15 dark:text-emerald-300">
                  <ShieldCheck className="h-3 w-3" />
                  100% cục bộ
                </span>
              </div>
              <p className="hidden truncate text-xs text-slate-500 sm:block dark:text-slate-400">
                Nhập Excel hoặc chỉnh trực tiếp như bảng tính · Không lưu dữ liệu cá nhân sẵn
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-amber-300 dark:hover:bg-slate-800"
              title={
                theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'
              }
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <button
              onClick={() => setShowConfig(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-50 sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Settings className="h-4 w-4 text-slate-500 dark:text-slate-400" />
              <span className="hidden sm:inline">Thông tin chung</span>
            </button>

            <button
              onClick={handleExportMerged}
              disabled={selectedPeople.length === 0 || isExporting !== null}
              className="hidden h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 md:inline-flex"
            >
              <Download className="h-4 w-4" />
              {isExporting === 'merged'
                ? 'Đang tạo...'
                : `Xuất 1 file Word (${selectedPeople.length})`}
            </button>

            <button
              onClick={handleExportZip}
              disabled={selectedPeople.length === 0 || isExporting !== null}
              className="hidden h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 md:inline-flex dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
            >
              <FileArchive className="h-4 w-4" />
              {isExporting === 'zip'
                ? 'Đang nén...'
                : `Xuất tách .ZIP (${selectedPeople.length})`}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-4 px-4 pt-5 sm:space-y-5 sm:px-6 sm:pt-6">
        {/* Khu vực tải Excel mẫu & Upload */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-xs backdrop-blur-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900/90">
            <div>
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Bước 1 · Chuẩn bị dữ liệu
              </div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Tải file Excel mẫu chuẩn
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                File mẫu đã định dạng sẵn cột Text để số CCCD và SĐT không bị mất số 0 ở đầu.
              </p>
            </div>
            <button
              onClick={() => void handleDownloadSample()}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20"
            >
              <Download className="h-4 w-4" />
              Tải file Excel mẫu (.xlsx)
            </button>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setIsDragging(false)
              const file = e.dataTransfer.files?.[0]
              if (file) void handleFile(file)
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`lg:col-span-2 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition sm:p-6 ${
              isDragging
                ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-500/15'
                : 'border-slate-300 bg-white/90 hover:border-indigo-400 hover:bg-white dark:border-slate-700 dark:bg-slate-900/75 dark:hover:border-indigo-500 dark:hover:bg-slate-900'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void handleFile(file)
                e.target.value = ''
              }}
            />
            <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 sm:h-12 sm:w-12 dark:bg-indigo-500/15 dark:text-indigo-400">
              <Upload className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {excelData
                ? `Đang dùng: ${excelData.fileName} (bấm để đổi file)`
                : 'Kéo thả file Excel vào đây, hoặc bấm để chọn file'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Hỗ trợ .xlsx, .xls, .csv · Hoặc dán trực tiếp từ Excel vào bảng bên dưới
            </p>
          </div>
        </div>

        {/* Thanh Profile chuyển đổi nhanh & tóm tắt thông tin chung */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white/95 px-4 py-3 text-xs text-slate-600 shadow-xs dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-300">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Bookmark className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <select
                value={activeProfileId ?? ''}
                onChange={(e) =>
                  handleSelectProfile(e.target.value ? e.target.value : null)
                }
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="">
                  {profiles.length > 0
                    ? `Chọn nhanh Profile (${profiles.length})`
                    : 'Chưa có Profile đã lưu'}
                </option>
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <span className="hidden h-4 w-px bg-slate-200 sm:inline-block dark:bg-slate-700" />

            {config.benDuocUyQuyen.hoTen.trim() ? (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span>
                  <strong className="text-slate-800 dark:text-slate-100">Ngày lập:</strong>{' '}
                  {config.ngayLap}/{config.thangLap}/{config.namLap}
                </span>
                <span>
                  <strong className="text-slate-800 dark:text-slate-100">Bên được ủy quyền:</strong>{' '}
                  {config.benDuocUyQuyen.danhXung} {config.benDuocUyQuyen.hoTen}
                </span>
                {config.tenCongTy.trim() && (
                  <span className="max-w-xs truncate">
                    <strong className="text-slate-800 dark:text-slate-100">Đối tác:</strong>{' '}
                    {config.tenCongTy}
                  </span>
                )}
              </div>
            ) : (
              <span className="text-amber-600 dark:text-amber-400">
                Chưa điền thông tin Bên Được Ủy Quyền — bấm &ldquo;Điền / Lưu Profile&rdquo; để nhập.
              </span>
            )}
          </div>

          <button
            onClick={() => setShowConfig(true)}
            className="font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
          >
            Điền / Lưu Profile →
          </button>
        </div>

        {/* Panel ghép cột Excel */}
        {excelData && (
          <div className="rounded-2xl border border-slate-200/90 bg-white/95 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
            <button
              onClick={() => setShowMapping((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-slate-800 sm:px-5 sm:text-sm dark:text-slate-100"
            >
              <span className="inline-flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                Ánh xạ cột Excel ({excelData.headers.length} cột)
              </span>
              <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                {showMapping ? 'Thu gọn' : 'Chỉnh ghép cột'}
              </span>
            </button>

            {showMapping && (
              <div className="grid grid-cols-2 gap-3 border-t border-slate-100 p-4 sm:grid-cols-4 sm:p-5 dark:border-slate-800">
                {FIELD_DEFINITIONS.map((field) => (
                  <div key={field.key}>
                    <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                      {field.label}
                    </label>
                    <select
                      value={excelData.mapping[field.key]}
                      onChange={(e) =>
                        handleMappingChange(field.key, e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <option value="">-- Không chọn --</option>
                      {excelData.headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Bảng chỉnh sửa kiểu Excel + Responsive Mobile */}
        <SpreadsheetTable
          people={people}
          issuesMap={issuesMap}
          onChangePeople={setPeople}
          onPreview={(idx) => setPreviewIndex(idx)}
          onExportExcel={() => void handleExportCurrentExcel()}
          onNotify={notify}
        />
      </main>

      {/* Thanh xuất file cố định ở đáy màn hình cho Mobile (< md) */}
      <div className="fixed right-0 bottom-0 left-0 z-30 border-t border-slate-200/90 bg-white/95 px-4 py-2.5 shadow-lg backdrop-blur-md md:hidden dark:border-slate-800 dark:bg-slate-950/95">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={handleExportMerged}
            disabled={selectedPeople.length === 0 || isExporting !== null}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2.5 text-xs font-semibold text-white shadow-xs transition active:scale-[0.98] disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {isExporting === 'merged'
              ? 'Đang tạo...'
              : `1 file Word (${selectedPeople.length})`}
          </button>
          <button
            onClick={handleExportZip}
            disabled={selectedPeople.length === 0 || isExporting !== null}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white shadow-xs transition active:scale-[0.98] disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900"
          >
            <FileArchive className="h-4 w-4" />
            {isExporting === 'zip'
              ? 'Đang nén...'
              : `Tách .ZIP (${selectedPeople.length})`}
          </button>
        </div>
      </div>

      <CommonConfigModal
        open={showConfig}
        config={config}
        profiles={profiles}
        activeProfileId={activeProfileId}
        onChange={setConfig}
        onSelectProfile={handleSelectProfile}
        onSaveNewProfile={handleSaveNewProfile}
        onUpdateProfile={handleUpdateProfile}
        onDeleteProfile={handleDeleteProfile}
        onClose={() => setShowConfig(false)}
      />

      <DocumentPreviewModal
        people={people}
        activeIndex={previewIndex}
        config={config}
        onChangeIndex={setPreviewIndex}
        onClose={() => setPreviewIndex(null)}
      />
    </div>
  )
}
