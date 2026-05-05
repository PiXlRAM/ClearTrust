'use client'

import type { ContractData } from '@/lib/contract-parser-ai'

type Props = {
  contractData: ContractData | null
  onChange: (next: ContractData | null) => void
  disabled?: boolean
}

export function ContractTrustPanel({ contractData, onChange, disabled }: Props) {
  if (!contractData) return null

  const update = (patch: Partial<ContractData>) =>
    onChange({ ...contractData, ...patch })

  const setReq = (i: number, value: string) => {
    const noticeRequirements = [...contractData.noticeRequirements]
    noticeRequirements[i] = value
    update({ noticeRequirements })
  }

  const setClause = (i: number, field: 'number' | 'title' | 'text', value: string) => {
    const relevantClauses = contractData.relevantClauses.map((c, j) =>
      i === j ? { ...c, [field]: value } : c
    )
    update({ relevantClauses })
  }

  return (
    <div className="mb-8 rounded-lg border border-slate-200 bg-slate-50 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">Contract summary — review before generating</h3>
        <span className="text-xs text-slate-500">Edit if the AI misread a clause</span>
      </div>
      <div className="space-y-3">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">Notice window</span>
          <input
            disabled={disabled}
            value={contractData.noticeWindow}
            onChange={(e) => update({ noticeWindow: e.target.value })}
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
          />
        </label>
        <div>
          <span className="mb-1 block text-xs font-medium text-slate-600">Required notice elements</span>
          <ul className="space-y-2">
            {contractData.noticeRequirements.map((req, i) => (
              <li key={i}>
                <input
                  disabled={disabled}
                  value={req}
                  onChange={(e) => setReq(i, e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
                />
              </li>
            ))}
          </ul>
        </div>
        <div>
          <span className="mb-1 block text-xs font-medium text-slate-600">Cited clauses</span>
          <div className="space-y-3">
            {contractData.relevantClauses.map((c, i) => (
              <div key={i} className="rounded border border-white bg-white p-3 shadow-sm">
                <div className="grid gap-2 md:grid-cols-2">
                  <input
                    disabled={disabled}
                    value={c.number}
                    onChange={(e) => setClause(i, 'number', e.target.value)}
                    placeholder="Section"
                    className="rounded border border-slate-300 px-2 py-1 text-sm"
                  />
                  <input
                    disabled={disabled}
                    value={c.title}
                    onChange={(e) => setClause(i, 'title', e.target.value)}
                    placeholder="Title"
                    className="rounded border border-slate-300 px-2 py-1 text-sm"
                  />
                </div>
                <textarea
                  disabled={disabled}
                  value={c.text}
                  onChange={(e) => setClause(i, 'text', e.target.value)}
                  rows={2}
                  className="mt-2 w-full rounded border border-slate-300 px-2 py-1 text-sm"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
