import { useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  Bookmark,
  Download,
  Eraser,
  FolderPlus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import {
  CommonConfig,
  ConfigProfile,
  createEmptyCommonConfig,
} from '../types'
import { formatDateWhileTyping, normalizeDateString } from '../utils/date'
import { FieldValidationIssue, validateCommonConfig } from '../utils/validation'

interface CommonConfigModalProps {
  open: boolean
  config: CommonConfig
  profiles: ConfigProfile[]
  activeProfileId: string | null
  onChange: (next: CommonConfig) => void
  onSelectProfile: (profileId: string | null) => void
  onSaveNewProfile: (name: string) => void
  onUpdateProfile: (profileId: string) => void
  onDeleteProfile: (profileId: string) => void
  onImportProfilesFile: (file: File) => void
  onExportProfiles: () => void
  onClose: () => void
}

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400'

export function CommonConfigModal({
  open,
  config,
  profiles,
  activeProfileId,
  onChange,
  onSelectProfile,
  onSaveNewProfile,
  onUpdateProfile,
  onDeleteProfile,
  onImportProfilesFile,
  onExportProfiles,
  onClose,
}: CommonConfigModalProps) {
  const [newProfileName, setNewProfileName] = useState('')
  const [showSaveInput, setShowSaveInput] = useState(false)
  const [ngayLapInput, setNgayLapInput] = useState<string | null>(null)
  const importInputRef = useRef<HTMLInputElement>(null)

  const configIssues = useMemo(() => validateCommonConfig(config), [config])

  if (!open) return null

  const renderIssue = (issue?: FieldValidationIssue) => {
    if (!issue) return null
    const isErr = issue.severity === 'error'
    return (
      <p
        className={`mt-1 flex items-center gap-1 text-[11px] font-medium ${
          isErr
            ? 'text-rose-600 dark:text-rose-400'
            : 'text-amber-600 dark:text-amber-400'
        }`}
      >
        {isErr ? (
          <AlertCircle className="h-3 w-3 shrink-0" />
        ) : (
          <AlertTriangle className="h-3 w-3 shrink-0" />
        )}
        <span>{issue.message}</span>
      </p>
    )
  }

  const inputClassFor = (issue?: FieldValidationIssue) => {
    if (!issue) return INPUT_CLASS
    return issue.severity === 'error'
      ? `${INPUT_CLASS} border-rose-400 focus:border-rose-500 dark:border-rose-500/70`
      : `${INPUT_CLASS} border-amber-400 focus:border-amber-500 dark:border-amber-500/70`
  }

  const displayedNgayLap =
    ngayLapInput ??
    [config.ngayLap, config.thangLap, config.namLap].filter(Boolean).join('/')

  const handleNgayLapChange = (raw: string) => {
    const formatted = formatDateWhileTyping(raw, displayedNgayLap)
    setNgayLapInput(formatted)
    const parts = formatted.split('/')
    onChange({
      ...config,
      ngayLap: parts[0] ?? '',
      thangLap: parts[1] ?? '',
      namLap: parts[2] ?? '',
    })
  }

  const handleNgayLapBlur = () => {
    const normalized = normalizeDateString(displayedNgayLap)
    setNgayLapInput(null)
    const parts = normalized.split('/')
    if (parts.length === 3) {
      onChange({
        ...config,
        ngayLap: parts[0],
        thangLap: parts[1],
        namLap: parts[2],
      })
    }
  }

  const updateField = <K extends keyof CommonConfig>(
    key: K,
    value: CommonConfig[K]
  ) => {
    onChange({ ...config, [key]: value })
  }

  const updateReceiver = (
    key: keyof CommonConfig['benDuocUyQuyen'],
    value: string
  ) => {
    const isDate = key === 'ngaySinh' || key === 'ngayCap'
    const nextVal = isDate
      ? formatDateWhileTyping(value, config.benDuocUyQuyen[key])
      : value
    onChange({
      ...config,
      benDuocUyQuyen: {
        ...config.benDuocUyQuyen,
        [key]: nextVal,
      },
    })
  }

  const normalizeReceiverDate = (key: 'ngaySinh' | 'ngayCap') => {
    const normalized = normalizeDateString(config.benDuocUyQuyen[key])
    if (normalized !== config.benDuocUyQuyen[key]) {
      onChange({
        ...config,
        benDuocUyQuyen: {
          ...config.benDuocUyQuyen,
          [key]: normalized,
        },
      })
    }
  }

  const handleConfirmSaveNew = () => {
    const trimmed = newProfileName.trim()
    if (!trimmed) return
    onSaveNewProfile(trimmed)
    setNewProfileName('')
    setShowSaveInput(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl dark:border dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 sm:text-lg dark:text-slate-100">
              Thông tin chung & Profile
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Dữ liệu không tự lưu ẩn — chỉ lưu khi bạn chủ động bấm Lưu thành Profile.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            title="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
          {/* Thanh quản lý Profile */}
          <section className="rounded-xl border border-indigo-200/80 bg-indigo-50/60 p-4 dark:border-indigo-500/25 dark:bg-indigo-500/10">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-800 dark:text-indigo-300">
                <Bookmark className="h-3.5 w-3.5" />
                Profile đã lưu ({profiles.length})
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {activeProfileId && (
                  <>
                    <button
                      onClick={() => onUpdateProfile(activeProfileId)}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-indigo-700"
                      title="Cập nhật thay đổi vào Profile đang chọn"
                    >
                      <Save className="h-3 w-3" />
                      Cập nhật
                    </button>
                    <button
                      onClick={() => onDeleteProfile(activeProfileId)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-600 transition hover:bg-rose-50 dark:border-rose-500/30 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-500/10"
                      title="Xóa Profile đang chọn"
                    >
                      <Trash2 className="h-3 w-3" />
                      Xóa
                    </button>
                  </>
                )}
                <button
                  onClick={() => setShowSaveInput((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-300 bg-white px-2.5 py-1 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50 dark:border-indigo-500/40 dark:bg-slate-900 dark:text-indigo-300 dark:hover:bg-indigo-500/20"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                  Lưu mới
                </button>
                <button
                  onClick={() => importInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  title="Nhập Profile từ file .json bên ngoài"
                >
                  <Upload className="h-3 w-3" />
                  Import
                </button>
                {profiles.length > 0 && (
                  <button
                    onClick={onExportProfiles}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    title="Xuất danh sách Profile ra file .json"
                  >
                    <Download className="h-3 w-3" />
                    Export
                  </button>
                )}
                <input
                  ref={importInputRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) onImportProfilesFile(file)
                    e.target.value = ''
                  }}
                />
              </div>
            </div>

            <select
              value={activeProfileId ?? ''}
              onChange={(e) =>
                onSelectProfile(e.target.value ? e.target.value : null)
              }
              className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="">
                -- Không dùng Profile (nhập mới / tạm thời) --
              </option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.config.benDuocUyQuyen.hoTen
                    ? ` · ${p.config.benDuocUyQuyen.danhXung} ${p.config.benDuocUyQuyen.hoTen}`
                    : ''}
                </option>
              ))}
            </select>

            {showSaveInput && (
              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={newProfileName}
                  onChange={(e) => setNewProfileName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleConfirmSaveNew()
                  }}
                  placeholder="Nhập tên Profile (VD: Đội thi công Q7 - Công ty ABC)"
                  className="flex-1 rounded-lg border border-indigo-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  autoFocus
                />
                <button
                  onClick={handleConfirmSaveNew}
                  disabled={!newProfileName.trim()}
                  className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                >
                  Lưu
                </button>
              </div>
            )}
          </section>

          <section>
            <h3 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
              1. Ngày lập Giấy Ủy Quyền
            </h3>
            <div className="max-w-xs">
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Ngày lập (gõ liền số sẽ tự định dạng dd/mm/yyyy)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={displayedNgayLap}
                placeholder="18/11/2026"
                onChange={(e) => handleNgayLapChange(e.target.value)}
                onBlur={handleNgayLapBlur}
                className={inputClassFor(configIssues.ngayLap)}
              />
              {renderIssue(configIssues.ngayLap)}
            </div>
          </section>

          <section>
            <h3 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
              2. Thông tin Bên Được Ủy Quyền
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Xưng hô
                  </label>
                  <select
                    value={config.benDuocUyQuyen.danhXung}
                    onChange={(e) => updateReceiver('danhXung', e.target.value)}
                    className={INPUT_CLASS}
                  >
                    <option value="Ông">Ông</option>
                    <option value="Bà">Bà</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Họ và tên
                  </label>
                  <input
                    type="text"
                    value={config.benDuocUyQuyen.hoTen}
                    placeholder="Nguyễn Văn B"
                    onChange={(e) => updateReceiver('hoTen', e.target.value)}
                    className={inputClassFor(configIssues.hoTen)}
                  />
                  {renderIssue(configIssues.hoTen)}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Ngày sinh
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={config.benDuocUyQuyen.ngaySinh}
                  placeholder="dd/mm/yyyy"
                  onChange={(e) => updateReceiver('ngaySinh', e.target.value)}
                  onBlur={() => normalizeReceiverDate('ngaySinh')}
                  className={inputClassFor(configIssues.ngaySinh)}
                />
                {renderIssue(configIssues.ngaySinh)}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Số CCCD
                </label>
                <input
                  type="text"
                  value={config.benDuocUyQuyen.cccd}
                  placeholder="12 chữ số"
                  onChange={(e) => updateReceiver('cccd', e.target.value)}
                  className={inputClassFor(configIssues.cccd)}
                />
                {renderIssue(configIssues.cccd)}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Ngày cấp
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={config.benDuocUyQuyen.ngayCap}
                  placeholder="dd/mm/yyyy"
                  onChange={(e) => updateReceiver('ngayCap', e.target.value)}
                  onBlur={() => normalizeReceiverDate('ngayCap')}
                  className={inputClassFor(configIssues.ngayCap)}
                />
                {renderIssue(configIssues.ngayCap)}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Nơi cấp
                </label>
                <input
                  type="text"
                  value={config.benDuocUyQuyen.noiCap}
                  placeholder="Bộ Công an"
                  onChange={(e) => updateReceiver('noiCap', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Số điện thoại
                </label>
                <input
                  type="text"
                  value={config.benDuocUyQuyen.dienThoai}
                  placeholder="09xxxxxxxx"
                  onChange={(e) => updateReceiver('dienThoai', e.target.value)}
                  className={inputClassFor(configIssues.dienThoai)}
                />
                {renderIssue(configIssues.dienThoai)}
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Hộ khẩu thường trú
                </label>
                <input
                  type="text"
                  value={config.benDuocUyQuyen.hoKhau}
                  placeholder="Xã/Phường, Quận/Huyện, Tỉnh/TP"
                  onChange={(e) => updateReceiver('hoKhau', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </section>

          <section>
            <h3 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
              3. Công trình & Đối tác (Điều 1 & Điều 2)
            </h3>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Địa chỉ căn hộ / công trình thi công
                </label>
                <input
                  type="text"
                  value={config.diaChiCongTrinh}
                  placeholder="Tầng ..., Chung cư ..., Quận ..., TP..."
                  onChange={(e) => updateField('diaChiCongTrinh', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Tên công ty đối tác
                </label>
                <input
                  type="text"
                  value={config.tenCongTy}
                  placeholder="Công ty Cổ phần ..."
                  onChange={(e) => updateField('tenCongTy', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </section>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3.5 sm:px-6 dark:border-slate-800 dark:bg-slate-950/60">
          <button
            onClick={() => {
              onSelectProfile(null)
              onChange(createEmptyCommonConfig())
            }}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <Eraser className="h-3.5 w-3.5" />
            Xóa trắng form
          </button>
          <button
            onClick={onClose}
            className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700"
          >
            Xong
          </button>
        </div>
      </div>
    </div>
  )
}
