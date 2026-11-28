import { saveAs } from 'file-saver'

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}

export async function saveBlobFile(
  blob: Blob,
  defaultFileName: string,
  filterName: string,
  extensions: string[]
): Promise<boolean> {
  if (isTauriRuntime()) {
    const [{ save }, { writeFile }] = await Promise.all([
      import('@tauri-apps/plugin-dialog'),
      import('@tauri-apps/plugin-fs'),
    ])
    const filePath = await save({
      defaultPath: defaultFileName,
      filters: [{ name: filterName, extensions }],
    })
    if (!filePath) return false
    const bytes = new Uint8Array(await blob.arrayBuffer())
    await writeFile(filePath, bytes)
    return true
  }

  saveAs(blob, defaultFileName)
  return true
}
