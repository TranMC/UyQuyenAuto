export interface PersonInfo {
  danhXung: string
  hoTen: string
  ngaySinh: string
  cccd: string
  ngayCap: string
  noiCap: string
  hoKhau: string
  dienThoai: string
}

export interface AuthorizerPerson extends PersonInfo {
  id: string
  selected: boolean
}

export interface CommonConfig {
  ngayLap: string
  thangLap: string
  namLap: string
  benDuocUyQuyen: PersonInfo
  diaChiCongTrinh: string
  tenCongTy: string
}

export type PersonFieldKey = keyof PersonInfo

export type ColumnMapping = Record<PersonFieldKey, string>

export interface ParsedExcelData {
  fileName: string
  headers: string[]
  rows: Record<string, unknown>[]
  mapping: ColumnMapping
}

export const DEFAULT_COMMON_CONFIG: CommonConfig = {
  ngayLap: '',
  thangLap: '',
  namLap: '',
  benDuocUyQuyen: {
    danhXung: '',
    hoTen: '',
    ngaySinh: '',
    cccd: '',
    ngayCap: '',
    noiCap: '',
    hoKhau: '',
    dienThoai: '',
  },
  diaChiCongTrinh:
    '',
  tenCongTy: '',
}

export const FIELD_DEFINITIONS: {
  key: PersonFieldKey
  label: string
  excelHeader: string
  placeholder: string
  required?: boolean
}[] = [
  {
    key: 'danhXung',
    label: 'Danh xưng',
    excelHeader: 'Danh xưng (Ông/Bà)',
    placeholder: 'Ông / Bà',
    required: true,
  },
  {
    key: 'hoTen',
    label: 'Họ và tên',
    excelHeader: 'Họ và tên',
    placeholder: 'Nguyễn Văn A',
    required: true,
  },
  {
    key: 'ngaySinh',
    label: 'Ngày sinh',
    excelHeader: 'Ngày sinh',
    placeholder: '18/02/1993',
    required: true,
  },
  {
    key: 'cccd',
    label: 'Số CCCD',
    excelHeader: 'Số CCCD',
    placeholder: '068193013861',
    required: true,
  },
  {
    key: 'ngayCap',
    label: 'Ngày cấp',
    excelHeader: 'Ngày cấp',
    placeholder: '07/08/2024',
    required: true,
  },
  {
    key: 'noiCap',
    label: 'Nơi cấp',
    excelHeader: 'Nơi cấp',
    placeholder: 'Bộ Công an',
    required: true,
  },
  {
    key: 'hoKhau',
    label: 'Hộ khẩu thường trú',
    excelHeader: 'Hộ khẩu thường trú',
    placeholder: 'Xuân Thành, Đạ Pal, Đạ Tẻh, Lâm Đồng',
    required: true,
  },
  {
    key: 'dienThoai',
    label: 'Số điện thoại',
    excelHeader: 'Số điện thoại',
    placeholder: '0907707407',
    required: true,
  },
]
