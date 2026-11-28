import { CommonConfig, ConfigProfile, createEmptyCommonConfig } from '../types'
import { isTauriRuntime } from './saveFile'

const PROFILES_STORAGE_KEY = 'uy-quyen-profiles-v2'
const ACTIVE_PROFILE_STORAGE_KEY = 'uy-quyen-active-profile-v2'

export interface ProfileStoreData {
  activeProfileId: string | null
  profiles: ConfigProfile[]
}

function normalizeCommonConfig(raw: unknown): CommonConfig {
  const base = createEmptyCommonConfig()
  if (!raw || typeof raw !== 'object') return base
  const obj = raw as Record<string, unknown>
  const receiver =
    obj.benDuocUyQuyen && typeof obj.benDuocUyQuyen === 'object'
      ? (obj.benDuocUyQuyen as Record<string, unknown>)
      : {}

  return {
    ngayLap: typeof obj.ngayLap === 'string' ? obj.ngayLap : base.ngayLap,
    thangLap: typeof obj.thangLap === 'string' ? obj.thangLap : base.thangLap,
    namLap: typeof obj.namLap === 'string' ? obj.namLap : base.namLap,
    diaChiCongTrinh:
      typeof obj.diaChiCongTrinh === 'string' ? obj.diaChiCongTrinh : '',
    tenCongTy: typeof obj.tenCongTy === 'string' ? obj.tenCongTy : '',
    benDuocUyQuyen: {
      danhXung:
        typeof receiver.danhXung === 'string' && receiver.danhXung.trim()
          ? receiver.danhXung
          : 'Ông',
      hoTen: typeof receiver.hoTen === 'string' ? receiver.hoTen : '',
      ngaySinh: typeof receiver.ngaySinh === 'string' ? receiver.ngaySinh : '',
      cccd: typeof receiver.cccd === 'string' ? receiver.cccd : '',
      ngayCap: typeof receiver.ngayCap === 'string' ? receiver.ngayCap : '',
      noiCap: typeof receiver.noiCap === 'string' ? receiver.noiCap : '',
      hoKhau: typeof receiver.hoKhau === 'string' ? receiver.hoKhau : '',
      dienThoai:
        typeof receiver.dienThoai === 'string' ? receiver.dienThoai : '',
    },
  }
}

function normalizeProfileItem(raw: unknown, index: number): ConfigProfile | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>

  // Trường hợp là object ConfigProfile chuẩn { id, name, config }
  if (obj.config && typeof obj.config === 'object') {
    const name =
      typeof obj.name === 'string' && obj.name.trim()
        ? obj.name.trim()
        : `Profile ${index + 1}`
    return {
      id:
        typeof obj.id === 'string' && obj.id.trim()
          ? obj.id.trim()
          : `profile-${Date.now()}-${index}`,
      name,
      updatedAt:
        typeof obj.updatedAt === 'string'
          ? obj.updatedAt
          : new Date().toISOString(),
      config: normalizeCommonConfig(obj.config),
    }
  }

  // Trường hợp file JSON chỉ chứa trực tiếp CommonConfig { benDuocUyQuyen, ... }
  if (obj.benDuocUyQuyen && typeof obj.benDuocUyQuyen === 'object') {
    const cfg = normalizeCommonConfig(obj)
    const fallbackName = cfg.benDuocUyQuyen.hoTen
      ? `Profile - ${cfg.benDuocUyQuyen.hoTen}`
      : `Profile nhập ${index + 1}`
    return {
      id: `profile-${Date.now()}-${index}`,
      name:
        typeof obj.name === 'string' && obj.name.trim()
          ? obj.name.trim()
          : fallbackName,
      updatedAt: new Date().toISOString(),
      config: cfg,
    }
  }

  return null
}

export function parseImportedProfilesJson(rawText: string): ConfigProfile[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch {
    throw new Error('File JSON không hợp lệ (sai cú pháp JSON).')
  }

  let items: unknown[] = []
  if (Array.isArray(parsed)) {
    items = parsed
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>
    if (Array.isArray(obj.profiles)) {
      items = obj.profiles
    } else {
      items = [obj]
    }
  }

  const normalized = items
    .map((item, idx) => normalizeProfileItem(item, idx))
    .filter((p): p is ConfigProfile => p !== null)

  if (normalized.length === 0) {
    throw new Error('Không tìm thấy dữ liệu Profile hợp lệ trong file JSON.')
  }

  return normalized
}

export function loadLocalStorageProfileStore(): ProfileStoreData {
  try {
    const raw = localStorage.getItem(PROFILES_STORAGE_KEY)
    const profiles = raw ? (JSON.parse(raw) as ConfigProfile[]) : []
    const activeProfileId = localStorage.getItem(ACTIVE_PROFILE_STORAGE_KEY)
    return {
      profiles: Array.isArray(profiles) ? profiles : [],
      activeProfileId: activeProfileId || null,
    }
  } catch {
    return { profiles: [], activeProfileId: null }
  }
}

export function saveLocalStorageProfileStore(data: ProfileStoreData): void {
  try {
    localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(data.profiles))
    if (data.activeProfileId) {
      localStorage.setItem(ACTIVE_PROFILE_STORAGE_KEY, data.activeProfileId)
    } else {
      localStorage.removeItem(ACTIVE_PROFILE_STORAGE_KEY)
    }
  } catch {
    // ignore storage quota errors
  }
}

export async function loadProfileStore(): Promise<ProfileStoreData> {
  if (isTauriRuntime()) {
    try {
      const { invoke } = await import('@tauri-apps/api/core')
      const content = await invoke<string | null>('load_profiles_file')
      if (content && content.trim()) {
        const parsed = JSON.parse(content) as Record<string, unknown>
        const profiles = parseImportedProfilesJson(content)
        const activeProfileId =
          typeof parsed.activeProfileId === 'string'
            ? parsed.activeProfileId
            : null
        const validActive = profiles.some((p) => p.id === activeProfileId)
          ? activeProfileId
          : null
        const store = { profiles, activeProfileId: validActive }
        saveLocalStorageProfileStore(store)
        return store
      }
    } catch {
      // Fallback sang localStorage nếu chưa có file hoặc đọc lỗi
    }
  }
  return loadLocalStorageProfileStore()
}

export async function saveProfileStore(data: ProfileStoreData): Promise<void> {
  saveLocalStorageProfileStore(data)
  if (isTauriRuntime()) {
    try {
      const { invoke } = await import('@tauri-apps/api/core')
      const serialized = JSON.stringify(
        {
          version: 1,
          activeProfileId: data.activeProfileId,
          profiles: data.profiles,
        },
        null,
        2
      )
      await invoke<string>('save_profiles_file', { content: serialized })
    } catch {
      // Không chặn UI nếu thư mục exe không cho ghi (VD: Program Files)
    }
  }
}

export function createProfilesExportBlob(data: ProfileStoreData): Blob {
  const serialized = JSON.stringify(
    {
      version: 1,
      activeProfileId: data.activeProfileId,
      profiles: data.profiles,
    },
    null,
    2
  )
  return new Blob([serialized], { type: 'application/json;charset=utf-8' })
}
