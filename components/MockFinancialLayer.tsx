'use client'

import { useMemo, useState } from 'react'
import { Landmark, Shield, FileCheck, Unlock } from 'lucide-react'

type Step = 0 | 1 | 2 | 3

type Props = {
  projectName: string
  gcName: string
  subName: string
  noticeGeneratedAt: string | null
}

const STEPS = [
  { title: 'Documentation package', icon: FileCheck, detail: 'Timestamped notice + field evidence on file (simulated audit trail).' },
  { title: 'Compliance gates', icon: Shield, detail: 'COI / lien waiver placeholders — future integrations with GC workflows.' },
  { title: 'Neutral hold (simulated)', icon: Landmark, detail: 'Funds routing would sit here — escrow partner TBD. No money moves in this demo.' },
  { title: 'Release conditions', icon: Unlock, detail: 'GC acknowledgment + verified extras gate payout — prototype only.' },
] as const

export function MockFinancialLayer({ projectName, gcName, subName, noticeGeneratedAt }: Props) {
  const [step, setStep] = useState<Step>(0)
  const mockHeld = useMemo(
    () => ({ amount: 42_750, currency: 'USD' as const, label: 'Illustrative extra work hold' }),
    []
  )

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-6 shadow-inner">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-900">Neutral financial layer — prototype</p>
          <p className="mt-1 text-sm text-amber-950/90">
            Simulated path from verified documentation to settlement. Not a bank or escrow service.
          </p>
        </div>
      </div>

      <div className="mb-6 grid gap-2 md:grid-cols-4">
        {STEPS.map((s, i) => {
          const Icon = s.icon
          const active = step === i
          const done = step > i
          return (
            <button
              key={s.title}
              type="button"
              onClick={() => done && setStep(i as Step)}
              className={`flex flex-col items-start rounded-lg border p-3 text-left transition ${
                active
                  ? 'border-amber-500 bg-white shadow'
                  : done
                    ? 'border-green-200 bg-green-50/80'
                    : 'border-slate-200 bg-white/50 opacity-70'
              }`}
            >
              <Icon className={`mb-1 h-5 w-5 ${active ? 'text-amber-700' : done ? 'text-green-700' : 'text-slate-400'}`} />
              <span className="text-xs font-semibold text-slate-900">{s.title}</span>
            </button>
          )
        })}
      </div>

      <div className="rounded-lg border border-amber-100 bg-white p-4">
        <p className="text-sm font-medium text-slate-900">{STEPS[step].title}</p>
        <p className="mt-1 text-sm text-slate-600">{STEPS[step].detail}</p>

        <dl className="mt-4 grid gap-2 text-sm text-slate-700 md:grid-cols-2">
          <div>
            <dt className="text-xs text-slate-500">Project</dt>
            <dd>{projectName || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Parties</dt>
            <dd>
              {subName || 'Subcontractor'} → {gcName || 'GC'}
            </dd>
          </div>
          {noticeGeneratedAt && (
            <div className="md:col-span-2">
              <dt className="text-xs text-slate-500">Notice timestamp</dt>
              <dd>{noticeGeneratedAt}</dd>
            </div>
          )}
        </dl>

        {step === 2 && (
          <div className="mt-4 rounded border border-slate-200 bg-slate-50 p-3 font-mono text-sm">
            <span className="text-slate-500">Simulated hold · </span>
            <span className="font-semibold text-slate-900">
              {mockHeld.currency} {mockHeld.amount.toLocaleString()}
            </span>
            <span className="block text-xs text-slate-500">{mockHeld.label}</span>
          </div>
        )}

        {step < 3 ? (
          <button
            type="button"
            onClick={() => setStep((s) => (s < 3 ? ((s + 1) as Step) : s))}
            className="mt-4 w-full rounded-lg bg-amber-700 py-2.5 text-sm font-semibold text-white hover:bg-amber-800 md:w-auto md:px-8"
          >
            {step === 0 ? 'Mark documentation verified' : step === 1 ? 'Complete compliance (demo)' : 'Simulate escrow funding'}
          </button>
        ) : (
          <p className="mt-4 text-sm text-green-800">
            Prototype complete: in production, verified extras would trigger release per contract + lien waiver.
          </p>
        )}
      </div>
    </div>
  )
}
