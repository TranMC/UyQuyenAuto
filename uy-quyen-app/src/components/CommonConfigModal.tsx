import { RotateCcw, X } from 'lucide-react'
import { CommonConfig, DEFAULT_COMMON_CONFIG } from '../types'

interface CommonConfigModalProps {
  open: boolean
  config: CommonConfig
  onChange: (next: CommonConfig) => void
  onClose: () => void
}

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400'

export function CommonConfigModal({
  open,
  config,
  onChange,
  onClose,
}: CommonConfigModalProps) {
  if (!open) return null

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
    onChange({
      ...config,
      benDuocUyQuyen: {
        ...config.benDuocUyQuyen,
        [key]: value,
      },
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl dark:border dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 sm:text-lg dark:text-slate-100">
              Cấu hình thông tin chung
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Áp dụng cho tất cả các bản Giấy Ủy Quyền (tự động lưu cục bộ).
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
          <section>
            <h3 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
              1. Ngày lập Giấy Ủy Quyền
            </h3>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Ngày
                </label>
                <input
                  type="text"
                  value={config.ngayLap}
                  onChange={(e) => updateField('ngayLap', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Tháng
                </label>
                <input
                  type="text"
                  value={config.thangLap}
                  onChange={(e) => updateField('thangLap', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Năm
                </label>
                <input
                  type="text"
                  value={config.namLap}
                  onChange={(e) => updateField('namLap', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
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
                    onChange={(e) => updateReceiver('hoTen', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Ngày sinh
                </label>
                <input
                  type="text"
                  value={config.benDuocUyQuyen.ngaySinh}
                  onChange={(e) => updateReceiver('ngaySinh', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Số CCCD
                </label>
                <input
                  type="text"
                  value={config.benDuocUyQuyen.cccd}
                  onChange={(e) => updateReceiver('cccd', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Ngày cấp
                </label>
                <input
                  type="text"
                  value={config.benDuocUyQuyen.ngayCap}
                  onChange={(e) => updateReceiver('ngayCap', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Nơi cấp
                </label>
                <input
                  type="text"
                  value={config.benDuocUyQuyen.noiCap}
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
                  onChange={(e) => updateReceiver('dienThoai', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Hộ khẩu thường trú
                </label>
                <input
                  type="text"
                  value={config.benDuocUyQuyen.hoKhau}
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
                  onChange={(e) => updateField('tenCongTy', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </section>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3.5 sm:px-6 dark:border-slate-800 dark:bg-slate-950/60">
          <button
            onClick={() => onChange(DEFAULT_COMMON_CONFIG)}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Khôi phục mặc định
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
