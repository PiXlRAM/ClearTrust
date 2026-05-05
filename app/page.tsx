'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Upload, FileText, Camera, Mail, Download, AlertCircle } from 'lucide-react'
import { generateNotice } from '@/lib/notice-generator-ai'
import { generatePDF } from '@/lib/pdf-generator'
import { parseContract } from '@/lib/contract-parser-ai'
import type { ContractData } from '@/lib/contract-parser-ai'
import {
  loadDraft,
  saveDraft,
  clearDraft,
  fileToDataUrl,
  reviveContract,
  revivePhotos,
} from '@/lib/persisted-draft'
import { ContractTrustPanel } from '@/components/ContractTrustPanel'
import { MockFinancialLayer } from '@/components/MockFinancialLayer'

interface UploadedFile {
  file: File
  preview: string
  timestamp: Date
}

export default function Home() {
  const [hydrated, setHydrated] = useState(false)
  const [photos, setPhotos] = useState<UploadedFile[]>([])
  const [contract, setContract] = useState<File | null>(null)
  const [note, setNote] = useState('')
  const [projectName, setProjectName] = useState('')
  const [gcName, setGcName] = useState('')
  const [subName, setSubName] = useState('')
  const [loading, setLoading] = useState(false)
  const [generatedNotice, setGeneratedNotice] = useState<string | null>(null)
  const [noticeGeneratedAt, setNoticeGeneratedAt] = useState<string | null>(null)
  const [contractData, setContractData] = useState<ContractData | null>(null)
  const [persistOk, setPersistOk] = useState(true)

  const persistTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    const d = loadDraft()
    if (d) {
      setProjectName(d.projectName)
      setGcName(d.gcName)
      setSubName(d.subName)
      setNote(d.note)
      setContractData(d.contractData)
      const c = reviveContract(d)
      if (c) setContract(c)
      if (d.photos.length) setPhotos(revivePhotos(d))
    }
    setHydrated(true)
  }, [])

  const persist = useCallback(async () => {
    if (!hydrated) return
    try {
      let contractDataUrl: string | null = null
      if (contract) contractDataUrl = await fileToDataUrl(contract)
      const photosPayload = await Promise.all(
        photos.map(async (p) => ({
          dataUrl: await fileToDataUrl(p.file),
          name: p.file.name,
          mime: p.file.type || 'image/jpeg',
          timestampIso: p.timestamp.toISOString(),
        }))
      )
      const slimContract = contractData
        ? { ...contractData, fullText: '' }
        : null
      const ok = saveDraft({
        projectName,
        gcName,
        subName,
        note,
        contractData: slimContract,
        contractFileName: contract?.name || '',
        contractMime: contract?.type || 'application/pdf',
        contractDataUrl,
        photos: photosPayload,
      })
      setPersistOk(ok)
    } catch {
      setPersistOk(false)
    }
  }, [hydrated, contract, photos, projectName, gcName, subName, note, contractData])

  useEffect(() => {
    if (!hydrated) return
    clearTimeout(persistTimer.current)
    persistTimer.current = setTimeout(() => void persist(), 1200)
    return () => clearTimeout(persistTimer.current)
  }, [hydrated, persist, projectName, gcName, subName, note, contract, contractData, photos])

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    const newPhotos = files.slice(0, 5 - photos.length).map((file) => ({
      file,
      preview: URL.createObjectURL(file),
      timestamp: new Date(),
    }))
    setPhotos([...photos, ...newPhotos])
  }

  const handleContractUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setContract(file)
      setLoading(true)
      try {
        const parsed = await parseContract(file)
        setContractData(parsed)
      } catch (error) {
        console.error('Error parsing contract:', error)
      } finally {
        setLoading(false)
      }
    }
  }

  const removePhoto = (index: number) => {
    const newPhotos = [...photos]
    if (newPhotos[index].preview.startsWith('blob:')) {
      URL.revokeObjectURL(newPhotos[index].preview)
    }
    newPhotos.splice(index, 1)
    setPhotos(newPhotos)
  }

  const handleGenerate = async () => {
    if (!contract || photos.length === 0 || !projectName || !gcName) {
      alert('Please upload contract, at least one photo, and fill in project details')
      return
    }

    setLoading(true)
    try {
      const notice = await generateNotice({
        photos,
        note,
        projectName,
        gcName,
        subName,
        contractData,
      })
      setGeneratedNotice(notice)
      setNoticeGeneratedAt(new Date().toLocaleString())
    } catch (error) {
      console.error('Error generating notice:', error)
      alert('Error generating notice. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleDownloadPDF = async () => {
    if (!generatedNotice) return

    setLoading(true)
    try {
      const pdfBytes = await generatePDF({
        notice: generatedNotice,
        photos,
        projectName,
        gcName,
        contractData,
      })

      const copy = new Uint8Array(pdfBytes.byteLength)
      copy.set(pdfBytes)
      const blob = new Blob([copy], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `Change-Notice-${projectName.replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error generating PDF:', error)
      alert('Error generating PDF. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleEmail = () => {
    if (!generatedNotice) return

    const subject = encodeURIComponent(`Change Order Notice - ${projectName}`)
    const body = encodeURIComponent(
      `Please find attached the Change Order Notice for ${projectName}.\n\n` +
        `This notice is submitted in accordance with the contract requirements.\n\n` +
        `Best regards`
    )
    window.open(`mailto:?subject=${subject}&body=${body}`)
  }

  const resetNoticeFlow = () => {
    setGeneratedNotice(null)
    setNoticeGeneratedAt(null)
    photos.forEach((p) => {
      if (p.preview.startsWith('blob:')) URL.revokeObjectURL(p.preview)
    })
    setPhotos([])
    setNote('')
  }

  if (!hydrated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-600">Loading…</p>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 text-center">
          <h1 className="mb-2 text-4xl font-bold text-slate-900">ClearTrust</h1>
          <p className="text-lg text-slate-600">
            Contract-compliant change notices — field evidence to PDF in minutes
          </p>
          {!persistOk && (
            <p className="mt-2 text-sm text-amber-700">
              Could not save full draft (browser storage limit). Text fields still save; try smaller PDF or fewer photos.
            </p>
          )}
        </div>

        {!generatedNotice ? (
          <div className="rounded-xl bg-white p-8 shadow-lg">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-semibold text-slate-900">Project</h2>
              <button
                type="button"
                onClick={() => {
                  clearDraft()
                  setContract(null)
                  setContractData(null)
                  setPhotos([])
                  setNote('')
                  setProjectName('')
                  setGcName('')
                  setSubName('')
                  setPersistOk(true)
                }}
                className="text-sm text-red-600 hover:underline"
              >
                Clear saved draft
              </button>
            </div>
            <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Project name</label>
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="e.g., Downtown Office Building"
                  className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">General contractor</label>
                <input
                  type="text"
                  value={gcName}
                  onChange={(e) => setGcName(e.target.value)}
                  placeholder="e.g., ABC Construction Co."
                  className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-medium text-slate-700">Your company (subcontractor)</label>
                <input
                  type="text"
                  value={subName}
                  onChange={(e) => setSubName(e.target.value)}
                  placeholder="Appears on the notice From: line"
                  className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="mb-8">
              <h2 className="mb-4 text-xl font-semibold text-slate-900">Contract</h2>
              {!contract ? (
                <label className="flex h-32 w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 transition-colors hover:border-blue-500">
                  <div className="flex flex-col items-center justify-center pb-6 pt-5">
                    <FileText className="mb-2 h-10 w-10 text-slate-400" />
                    <p className="text-sm text-slate-600">
                      <span className="font-semibold">Upload contract</span> (PDF)
                    </p>
                  </div>
                  <input type="file" className="hidden" accept=".pdf" onChange={handleContractUpload} />
                </label>
              ) : (
                <div className="flex items-center justify-between rounded-lg border border-green-200 bg-green-50 p-4">
                  <div className="flex items-center gap-3">
                    <FileText className="h-6 w-6 text-green-600" />
                    <div>
                      <p className="font-medium text-slate-900">{contract.name}</p>
                      <p className="text-sm text-slate-600">
                        {(contract.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setContract(null)
                      setContractData(null)
                    }}
                    className="text-sm font-medium text-red-600 hover:text-red-700"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            <ContractTrustPanel contractData={contractData} onChange={setContractData} disabled={loading} />

            <div className="mb-8">
              <h2 className="mb-4 text-xl font-semibold text-slate-900">
                Field evidence ({photos.length}/5)
              </h2>
              {photos.length < 5 && (
                <label className="mb-4 flex h-32 w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 transition-colors hover:border-blue-500">
                  <div className="flex flex-col items-center justify-center pb-6 pt-5">
                    <Camera className="mb-2 h-10 w-10 text-slate-400" />
                    <p className="text-sm text-slate-600">
                      <span className="font-semibold">Upload photos</span> JPG, PNG (max {5 - photos.length})
                    </p>
                  </div>
                  <input
                    type="file"
                    className="hidden"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handlePhotoUpload}
                  />
                </label>
              )}

              {photos.length > 0 && (
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
                  {photos.map((photo, index) => (
                    <div key={index} className="group relative">
                      <img
                        src={photo.preview}
                        alt={`Evidence ${index + 1}`}
                        className="h-32 w-full rounded-lg border border-slate-200 object-cover"
                      />
                      <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-black bg-opacity-0 transition-all group-hover:bg-opacity-40">
                        <button
                          type="button"
                          onClick={() => removePhoto(index)}
                          className="rounded bg-red-600 px-3 py-1 text-sm font-medium text-white opacity-0 group-hover:opacity-100"
                        >
                          Remove
                        </button>
                      </div>
                      <p className="mt-1 text-center text-xs text-slate-500">
                        {photo.timestamp.toLocaleTimeString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mb-8">
              <h2 className="mb-4 text-xl font-semibold text-slate-900">Description</h2>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Brief description of the change or condition"
                rows={4}
                className="w-full resize-none rounded-lg border border-slate-300 px-4 py-3 focus:border-transparent focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              type="button"
              onClick={handleGenerate}
              disabled={loading || !contract || photos.length === 0 || !projectName || !gcName}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-4 px-6 font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {loading ? (
                <>
                  <div className="h-5 w-5 animate-spin rounded-full border-b-2 border-white" />
                  Processing…
                </>
              ) : (
                <>
                  <FileText className="h-5 w-5" />
                  Generate notice
                </>
              )}
            </button>

            {(!contract || photos.length === 0 || !projectName || !gcName) && (
              <div className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50 p-4 text-amber-700">
                <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0" />
                <p className="text-sm">Upload contract, at least one photo, and project / GC to generate.</p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="rounded-xl bg-white p-8 shadow-lg">
              <h2 className="mb-6 text-2xl font-semibold text-slate-900">Generated notice</h2>
              <pre className="max-w-none whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-6 font-sans text-sm leading-relaxed text-slate-700">
                {generatedNotice}
              </pre>
            </div>

            <div className="rounded-xl bg-white p-6 shadow-lg">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <button
                  type="button"
                  onClick={handleDownloadPDF}
                  disabled={loading}
                  className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 py-3 px-6 font-semibold text-white transition-colors hover:bg-blue-700 disabled:bg-slate-300"
                >
                  <Download className="h-5 w-5" />
                  Download PDF
                </button>
                <button
                  type="button"
                  onClick={handleEmail}
                  className="flex items-center justify-center gap-2 rounded-lg bg-green-600 py-3 px-6 font-semibold text-white transition-colors hover:bg-green-700"
                >
                  <Mail className="h-5 w-5" />
                  Open email draft
                </button>
                <button
                  type="button"
                  onClick={resetNoticeFlow}
                  className="flex items-center justify-center gap-2 rounded-lg bg-slate-600 py-3 px-6 font-semibold text-white transition-colors hover:bg-slate-700"
                >
                  <Upload className="h-5 w-5" />
                  New notice
                </button>
              </div>
            </div>

            <MockFinancialLayer
              key={noticeGeneratedAt || 'mock'}
              projectName={projectName}
              gcName={gcName}
              subName={subName}
              noticeGeneratedAt={noticeGeneratedAt}
            />
          </div>
        )}
      </div>
    </main>
  )
}
