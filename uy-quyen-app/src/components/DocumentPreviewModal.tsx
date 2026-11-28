import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { AuthorizerPerson, CommonConfig } from '../types'

interface DocumentPreviewModalProps {
  people: AuthorizerPerson[]
  activeIndex: number | null
  config: CommonConfig
  onChangeIndex: (index: number) => void
  onClose: () => void
}

export function DocumentPreviewModal({
  people,
  activeIndex,
  config,
  onChangeIndex,
  onClose,
}: DocumentPreviewModalProps) {
  if (activeIndex === null || !people[activeIndex]) return null
  const person = people[activeIndex]

  const aDanhXung = person.danhXung.trim() || 'Ông'
  const aFullTitle = `${aDanhXung} ${person.hoTen.trim()}`.trim()
  const bDanhXung = config.benDuocUyQuyen.danhXung.trim() || 'Ông'
  const bFullTitle = `${bDanhXung} ${config.benDuocUyQuyen.hoTen.trim()}`.trim()

  const noiCapA = person.noiCap
    .trim()
    .replace(/^do\s+/i, '')
    .replace(/\s+cấp$/i, '')
  const noiCapB = config.benDuocUyQuyen.noiCap
    .trim()
    .replace(/^do\s+/i, '')
    .replace(/\s+cấp$/i, '')

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-2 backdrop-blur-xs sm:p-4">
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-slate-200 shadow-2xl dark:border dark:border-slate-800 dark:bg-slate-950">
        {/* Toolbar */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <span className="text-xs font-semibold text-slate-900 sm:text-sm dark:text-slate-100">
              Xem trước A4 ({activeIndex + 1}/{people.length})
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => onChangeIndex(Math.max(0, activeIndex - 1))}
                disabled={activeIndex === 0}
                className="rounded-md border border-slate-200 p-1 text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                title="Bản trước"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() =>
                  onChangeIndex(Math.min(people.length - 1, activeIndex + 1))
                }
                disabled={activeIndex === people.length - 1}
                className="rounded-md border border-slate-200 p-1 text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                title="Bản sau"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mô phỏng tờ A4 (luôn giữ giấy trắng mực đen giống bản in thật) */}
        <div className="overflow-y-auto p-3 sm:p-6">
          <div
            className="mx-auto max-w-[794px] rounded-sm bg-white px-5 py-6 text-[13px] leading-[1.65] text-black shadow-lg sm:px-14 sm:py-10 sm:text-[15px] sm:leading-[1.7]"
            style={{ fontFamily: '"Times New Roman", Times, serif' }}
          >
            <div className="text-center font-bold">
              <div>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
              <div>Độc lập – Tự do – Hạnh phúc</div>
            </div>

            <div className="my-4 text-center text-sm font-bold sm:my-5 sm:text-base">
              GIẤY ỦY QUYỀN
            </div>

            <div className="italic">
              <p>
                - Căn cứ Bộ luật dân sự năm 2015 số 91/2015/QH13 ngày 24 tháng 11 năm 2015;
              </p>
              <p>- Căn cứ vào nhu cầu và khả năng của các Bên;</p>
            </div>

            <p className="mt-1">
              Hôm nay, ngày {config.ngayLap} tháng {config.thangLap} năm{' '}
              {config.namLap}, chúng tôi gồm:
            </p>

            <div className="mt-1">
              <p className="font-bold">BÊN UỶ QUYỀN: {aFullTitle}</p>
              <p>Sinh ngày: {person.ngaySinh}</p>
              <p>
                Căn cước công dân số: {person.cccd}, ngày cấp: {person.ngayCap}{' '}
                do {noiCapA} cấp
              </p>
              <p>Có hộ khẩu thường trú tại: {person.hoKhau}</p>
              <p>Điện thoại: {person.dienThoai}</p>
            </div>

            <div className="mt-2">
              <p className="font-bold">BÊN ĐƯỢC ỦY QUYỀN: {bFullTitle}</p>
              <p>Sinh ngày: {config.benDuocUyQuyen.ngaySinh}</p>
              <p>
                Căn cước công dân số: {config.benDuocUyQuyen.cccd}, ngày cấp:{' '}
                {config.benDuocUyQuyen.ngayCap} do {noiCapB} cấp
              </p>
              <p>Có hộ khẩu thường trú tại: {config.benDuocUyQuyen.hoKhau}</p>
              <p>Điện thoại: {config.benDuocUyQuyen.dienThoai}</p>
            </div>

            <div className="mt-2 text-justify">
              <p className="font-bold">Điều 1. Nội dung uỷ quyền:</p>
              <p className="indent-6 sm:indent-8">
                {bFullTitle} được thay mặt {aFullTitle}, ký hợp đồng thuê nhân
                công thi công, căn hộ: {config.diaChiCongTrinh} với{' '}
                {config.tenCongTy}.
              </p>
              <p className="indent-6 sm:indent-8">
                {bFullTitle} được đại diện tổ đội thi công đứng ra nghiệm thu
                khối lượng công việc hoàn thành, nhận tiền công thay cho đội thi
                công và hoàn thiện các thủ tục kê khai và nộp thuế Thu nhập cá
                nhân với cơ quan thuế.
              </p>
            </div>

            <div className="mt-2 text-justify">
              <p className="font-bold">Điều 2. Thời hạn ủy quyền:</p>
              <p className="indent-6 sm:indent-8">
                Giấy uỷ quyền này có hiệu lực kể từ ngày ký đến khi hoàn thành
                xong công việc theo thỏa thuận với {config.tenCongTy}.
              </p>
              <p className="indent-6 sm:indent-8">
                {bFullTitle} phải chịu trách nhiệm trước Pháp luật trong phạm vi
                được ủy quyền nêu trên.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-2 text-center">
              <div>
                <div className="font-bold">BÊN ỦY QUYỀN</div>
                <div>(Ký, ghi rõ họ tên)</div>
                <div className="mt-14 font-bold sm:mt-20">{person.hoTen}</div>
              </div>
              <div>
                <div className="font-bold">BÊN ĐƯỢC ỦY QUYỀN</div>
                <div>(Ký, ghi rõ họ tên)</div>
                <div className="mt-14 font-bold sm:mt-20">
                  {config.benDuocUyQuyen.hoTen}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
