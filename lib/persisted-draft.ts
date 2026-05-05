import type { ContractData } from './contract-parser-ai'

const KEY = 'cleartrust-draft-v1'

export interface PersistedDraft {
  projectName: string
  gcName: string
  subName: string
  note: string
  contractData: ContractData | null
  contractFileName: string
  contractMime: string
  /** base64 data URL */
  contractDataUrl: string | null
  photos: Array<{
    dataUrl: string
    name: string
    mime: string
    timestampIso: string
  }>
  updatedAt: string
}

function dataUrlToFile(dataUrl: string, name: string, mime: string): File {
  const [, base64] = dataUrl.split(',')
  const bin = atob(base64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new File([bytes], name, { type: mime })
}

export function loadDraft(): PersistedDraft | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    return JSON.parse(raw) as PersistedDraft
  } catch {
    return null
  }
}

export function saveDraft(draft: Omit<PersistedDraft, 'updatedAt'>): boolean {
  if (typeof window === 'undefined') return false
  try {
    const payload: PersistedDraft = {
      ...draft,
      updatedAt: new Date().toISOString(),
    }
    localStorage.setItem(KEY, JSON.stringify(payload))
    return true
  } catch {
    return false
  }
}

export function clearDraft(): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(KEY)
}

export async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result as string)
    r.onerror = () => reject(r.error)
    r.readAsDataURL(file)
  })
}

export function reviveContract(d: PersistedDraft): File | null {
  if (!d.contractDataUrl) return null
  return dataUrlToFile(d.contractDataUrl, d.contractFileName, d.contractMime)
}

export function revivePhotos(
  d: PersistedDraft
): Array<{ file: File; preview: string; timestamp: Date }> {
  return d.photos.map((p) => ({
    file: dataUrlToFile(p.dataUrl, p.name, p.mime),
    preview: p.dataUrl,
    timestamp: new Date(p.timestampIso),
  }))
}

