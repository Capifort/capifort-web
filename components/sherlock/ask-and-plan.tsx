'use client'

import { useState } from 'react'
import { AlertTriangle, FileText, Table2 } from 'lucide-react'
import { Spinner } from '@/components/spinner'
import type { InvestigationIntent, Plan, PlannerQuestion, PlanStep } from '@/lib/sherlock-api'

const WORKING_MESSAGES: Record<string, string> = {
  interpreting: 'Sherlock is reading your question and the workspace…',
  planning: 'Sherlock is drafting the plan…',
}

const AFFECTS_LABELS: Record<string, string> = {
  population: 'Changes which records are tested',
  criteria: 'Changes the test rule',
  classification: 'Changes how exceptions are classified',
}

export function PlannerWorking({ status }: { status: string }) {
  return (
    <div className="flex items-center gap-2 rounded-2xl border border-[#e7e6e1] bg-white px-5 py-3.5 text-sm text-slate-500">
      <Spinner size={14} /> {WORKING_MESSAGES[status] || 'Sherlock is working…'}
    </div>
  )
}

export function IntentCard({ intent }: { intent: InvestigationIntent }) {
  const scope = intent.scope
  const scopeItems = [
    scope?.period_start && scope?.period_end ? `${scope.period_start} to ${scope.period_end}` : '',
    scope?.legal_entities?.length ? scope.legal_entities.join(', ') : '',
    scope?.other || '',
  ].filter(Boolean)

  return (
    <div className="rounded-2xl border border-[#e7e6e1] bg-white p-[22px]">
      <p className="text-[11px] uppercase tracking-[0.14em] text-slate-400">What Sherlock understood</p>
      <p className="mt-2 font-serif text-lg leading-snug text-slate-900">{intent.understood}</p>
      {intent.conditions && intent.conditions.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm text-slate-700">
          {intent.conditions.map((condition) => (
            <li key={condition.id} className="flex gap-2">
              <span className="text-slate-400">{condition.id}</span>
              {condition.description}
            </li>
          ))}
        </ul>
      )}
      {scopeItems.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {scopeItems.map((item) => (
            <span key={item} className="rounded-full border border-slate-200 px-2.5 py-0.5 text-xs text-slate-600">
              {item}
            </span>
          ))}
        </div>
      )}
      {intent.sources && intent.sources.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {intent.sources.map((source) => (
            <span
              key={source.file_id}
              className="flex items-center gap-1.5 rounded-full bg-[#FBFAF7] px-2.5 py-0.5 text-xs text-slate-600"
            >
              {source.tabular ? (
                <Table2 size={12} strokeWidth={1.75} className="text-emerald-600" />
              ) : (
                <FileText size={12} strokeWidth={1.75} className="text-slate-400" />
              )}
              {source.file_name}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

export function ClarifyCard({
  questions,
  submitting,
  onSubmit,
}: {
  questions: PlannerQuestion[]
  submitting: boolean
  onSubmit: (answers: Record<string, string>) => void
}) {
  const [answers, setAnswers] = useState<Record<string, string>>(
    Object.fromEntries(questions.map((question) => [question.id, question.suggested]))
  )
  const [typedAnswers, setTypedAnswers] = useState<Record<string, string>>({})

  const submitAnswers = () => {
    const chosen = Object.fromEntries(
      questions.map((question) => [question.id, (typedAnswers[question.id] || '').trim() || answers[question.id]])
    )
    onSubmit(chosen)
  }

  return (
    <div className="rounded-2xl border border-slate-300 bg-white p-[22px]">
      <p className="text-sm font-semibold text-slate-900">
        {questions.length === 1 ? 'One question before planning' : `${questions.length} questions before planning`}
      </p>
      <div className="mt-3 space-y-5">
        {questions.map((question) => (
          <div key={question.id}>
            <p className="text-sm text-slate-800">{question.text}</p>
            <p className="mt-0.5 text-xs text-slate-400">
              {AFFECTS_LABELS[question.affects]} · {question.why}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {question.options.map((option) => {
                const selected = !typedAnswers[question.id] && answers[question.id] === option.value
                return (
                  <button
                    key={option.value}
                    onClick={() => {
                      setAnswers({ ...answers, [question.id]: option.value })
                      setTypedAnswers({ ...typedAnswers, [question.id]: '' })
                    }}
                    className={`rounded-full border px-3.5 py-1.5 text-xs ${
                      selected
                        ? 'border-slate-900 font-medium text-slate-900 shadow-[inset_0_0_0_1px_#0f172a]'
                        : 'border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {option.label}
                    {option.value === question.suggested && <span className="ml-1 text-slate-400">suggested</span>}
                  </button>
                )
              })}
              <input
                value={typedAnswers[question.id] || ''}
                onChange={(event) => setTypedAnswers({ ...typedAnswers, [question.id]: event.target.value })}
                placeholder="Or type an answer"
                className="min-w-[180px] flex-1 rounded-full border border-slate-200 px-3.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
              />
            </div>
          </div>
        ))}
      </div>
      <button
        onClick={submitAnswers}
        disabled={submitting}
        className="mt-5 h-11 rounded-full bg-[#111729] px-5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-40"
      >
        {submitting ? 'Sending…' : 'Continue to plan'}
      </button>
    </div>
  )
}

function stepParams(step: PlanStep) {
  const params = Object.entries(step.params || {}).map(
    ([name, value]) => `${name}: ${typeof value === 'string' ? value : JSON.stringify(value)}`
  )
  const inputs = Object.entries(step.inputs || {}).map(([role, name]) => `${role} ← ${name}`)
  return [...inputs, ...params]
}

function PlanStepRow({ step, number }: { step: PlanStep; number: number }) {
  const [explaining, setExplaining] = useState(false)
  const params = stepParams(step)

  return (
    <li className="flex gap-[18px] border-b border-[#eeede8] py-[18px]">
      <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border border-[#e3e1d9] text-xs text-slate-600">
        {number}
      </span>
      <div className="min-w-0 flex-1">
        <p className={`text-[15px] font-semibold ${step.gate ? 'text-slate-600' : 'text-slate-900'}`}>{step.title || step.key}</p>
        {params.length > 0 && (
          <p className="mt-1.5 break-words font-mono text-xs leading-relaxed text-slate-600">{params.join(' · ')}</p>
        )}
        <p className="mt-1.5 text-[12.5px] text-slate-500">
          {step.agent}
          {step.after && step.after.length > 0 && ` · after ${step.after.join(', ')}`}
        </p>
        {explaining && (
          <p className="mt-3 max-w-xl rounded-xl bg-[#faf9f6] px-[18px] py-[15px] leading-relaxed text-slate-700">
            <strong className="font-semibold text-slate-900">Why this step.</strong> {step.why}
          </p>
        )}
      </div>
      <div className="flex flex-col items-end gap-2">
        {step.why && (
          <button
            onClick={() => setExplaining((open) => !open)}
            aria-expanded={explaining}
            className="text-[13px] font-medium text-slate-900"
          >
            {explaining ? 'Hide' : 'Explain'}
          </button>
        )}
        {step.gate && (
          <span className="whitespace-nowrap rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">after review</span>
        )}
      </div>
    </li>
  )
}

export function PlanReview({
  plan,
  intent,
  revising,
  onRevise,
}: {
  plan: Plan
  intent: InvestigationIntent | null
  revising: boolean
  onRevise: (instruction: string) => void
}) {
  const [instruction, setInstruction] = useState('')
  const errors = plan.validation?.errors || []
  const assumptions = plan.body.assumptions || []
  const answers = plan.body.answers || []
  const conditions = intent?.conditions || []
  const sources = intent?.sources || []
  const scope = intent?.scope
  const scopeItems = [
    scope?.period_start && scope?.period_end ? `Period: ${scope.period_start} to ${scope.period_end}` : '',
    scope?.legal_entities?.length ? `Entities: ${scope.legal_entities.join(', ')}` : '',
    scope?.other || '',
  ].filter(Boolean)

  return (
    <div className="flex max-w-[1120px] flex-wrap items-start gap-5">
      <div className="min-w-0 flex-[999_1_520px] space-y-5">
        {errors.length > 0 && (
          <div role="alert" className="rounded-2xl border border-red-100 bg-red-50 px-5 py-3.5 text-sm text-red-700">
            <p className="flex items-center gap-2 font-medium">
              <AlertTriangle size={14} /> This plan has {errors.length} problem{errors.length > 1 ? 's' : ''} and cannot be
              approved yet
            </p>
            <ul className="mt-2 space-y-1 text-xs">
              {errors.map((error, index) => (
                <li key={index}>
                  {error.step_key ? `${error.step_key}: ` : ''}
                  {error.message}
                </li>
              ))}
            </ul>
          </div>
        )}

        <section aria-label="Audit procedure" className="rounded-2xl border border-[#e7e6e1] bg-white px-7 pb-5 pt-[26px] shadow-[0_18px_40px_-34px_rgba(17,23,41,0.35)]">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
            Audit procedure{intent?.process ? ` · ${intent.process}` : ''} · Plan v{plan.version}
          </p>
          <h2 className="mt-3.5 font-serif text-2xl leading-snug text-slate-900 sm:text-[29px] sm:leading-[1.4]">
            {intent?.understood || plan.body.understood || plan.body.objective}
          </h2>
          {plan.body.objective && (intent?.understood || plan.body.understood) && (
            <p className="mt-3 text-sm text-slate-600">{plan.body.objective}</p>
          )}
          {conditions.length > 0 && (
            <ul className="mt-3 space-y-1 text-sm text-slate-700">
              {conditions.map((condition) => (
                <li key={condition.id} className="flex gap-2">
                  <span className="text-slate-500">{condition.id}</span>
                  {condition.description}
                </li>
              ))}
            </ul>
          )}
          {scopeItems.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {scopeItems.map((item) => (
                <span key={item} className="rounded-full bg-[#111729] px-3.5 py-1.5 text-[12.5px] font-medium text-white">
                  {item}
                </span>
              ))}
            </div>
          )}

          <ol className="mt-5 border-t border-[#eeede8]">
            {plan.body.steps.map((step, index) => (
              <PlanStepRow key={step.key} step={step} number={index + 1} />
            ))}
          </ol>
          <p className="pt-[18px] text-[12.5px] text-slate-500">
            {plan.body.steps.length} execution {plan.body.steps.length === 1 ? 'step' : 'steps'}
          </p>
        </section>

        <div className="rounded-2xl border border-[#e7e6e1] bg-white p-[22px]">
          <p className="text-[15px] font-semibold text-slate-900">Ask for changes</p>
          <p className="mt-1 text-[13px] text-slate-500">Sherlock writes a new version; this one stays as it is.</p>
          <textarea
            aria-label="Changes to the plan"
            value={instruction}
            onChange={(event) => setInstruction(event.target.value)}
            rows={3}
            placeholder="For example: use a 48 hour window and only legal entity IN01"
            className="mt-3 w-full rounded-xl border border-[#e3e1d9] px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
          />
          <button
            onClick={() => {
              onRevise(instruction)
              setInstruction('')
            }}
            disabled={revising || instruction.trim().length < 3}
            className="mt-2 h-11 rounded-full border border-[#e3e1d9] bg-white px-5 text-sm font-medium text-slate-900 hover:border-slate-300 disabled:opacity-40"
          >
            {revising ? 'Sending…' : 'Revise plan'}
          </button>
        </div>
      </div>

      {(sources.length > 0 || assumptions.length > 0 || answers.length > 0) && (
        <aside className="flex-[1_1_300px] space-y-5">
          {sources.length > 0 && (
            <div className="rounded-2xl border border-[#e7e6e1] bg-white p-[22px]">
              <h2 className="text-[15px] font-semibold text-slate-900">Data this plan reads</h2>
              <ul className="mt-4 space-y-3.5">
                {sources.map((source) => (
                  <li key={source.file_id} className="flex items-center gap-3">
                    <span
                      className={`flex h-[30px] w-[30px] flex-shrink-0 items-center justify-center rounded-[7px] ${
                        source.tabular ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {source.tabular ? <Table2 size={14} strokeWidth={1.75} /> : <FileText size={14} strokeWidth={1.75} />}
                    </span>
                    <span className="min-w-0 break-words text-sm font-medium text-slate-900">{source.file_name}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {(answers.length > 0 || assumptions.length > 0) && (
            <div className="rounded-2xl border border-[#e7e6e1] bg-white p-[22px] text-[13px]">
              {answers.length > 0 && (
                <>
                  <h2 className="text-[15px] font-semibold text-slate-900">Your answers</h2>
                  <ul className="mb-4 mt-3 space-y-2 last:mb-0">
                    {answers.map((item) => (
                      <li key={item.question} className="rounded-lg bg-emerald-50 px-3 py-2 text-emerald-800">
                        {item.question} <span className="font-semibold">{item.answer}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {assumptions.length > 0 && (
                <>
                  <h2 className="text-[15px] font-semibold text-slate-900">Assumptions you can change</h2>
                  <ul className="mt-3 space-y-2">
                    {assumptions.map((assumption) => (
                      <li key={assumption.key} className="rounded-lg bg-slate-50 px-3 py-2 text-slate-600">
                        {assumption.key}: {assumption.value}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
        </aside>
      )}
    </div>
  )
}
