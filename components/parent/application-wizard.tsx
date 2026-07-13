'use client'

import { useState } from 'react'
import {
  Baby,
  UserCog,
  MapPin,
  ListOrdered,
  Upload,
  ClipboardCheck,
  ArrowLeft,
  ArrowRight,
  Check,
  X,
  FileText,
  Plus,
  HeartHandshake,
  Paperclip,
} from 'lucide-react'
import { toast } from 'sonner'
import { useApp } from '@/lib/store'
import { GRADES, REGIONS, SUBURBS } from '@/lib/data'
import { SEN_CATEGORIES } from '@/lib/types'
import type { Application, SenInfo, SenCategory } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

const STEPS = [
  { id: 0, label: 'Learner', icon: Baby },
  { id: 1, label: 'Guardian', icon: UserCog },
  { id: 2, label: 'Address', icon: MapPin },
  { id: 3, label: 'Preferences', icon: ListOrdered },
  { id: 4, label: 'SEN', icon: HeartHandshake },
  { id: 5, label: 'Documents', icon: Upload },
  { id: 6, label: 'Review', icon: ClipboardCheck },
]

type Learner = Application['learner']
type Guardian = Application['guardian']
type Address = Application['address']

const emptyLearner: Learner = {
  firstName: '',
  lastName: '',
  dob: '',
  gender: 'Male',
  nationality: 'Namibian',
  grade: 'Grade 1',
}

export function ApplicationWizard({ onDone }: { onDone: () => void }) {
  const { schools, submitApplication, session } = useApp()
  const [step, setStep] = useState(0)

  const [learner, setLearner] = useState<Learner>(emptyLearner)
  const [guardian, setGuardian] = useState<Guardian>({
    name: session?.name ?? '',
    idNumber: '',
    phone: '',
    email: session?.email ?? '',
    relationship: 'Mother',
  })
  const [address, setAddress] = useState<Address>({
    street: '',
    houseNumber: '',
    suburb: SUBURBS[0],
    town: 'Windhoek',
    region: 'Khomas',
  })
  const [preferences, setPreferences] = useState<string[]>([])
  const [documents, setDocuments] = useState<string[]>([])
  const [hasSibling, setHasSibling] = useState(false)

  // SEN state
  const [hasSen, setHasSen] = useState(false)
  const [senCategory, setSenCategory] = useState<SenCategory>('Visual')
  const [senDocAttached, setSenDocAttached] = useState(false)

  function validateStep(): boolean {
    if (step === 0) {
      if (!learner.firstName.trim() || !learner.lastName.trim() || !learner.dob) {
        toast.error('Please complete the learner details.')
        return false
      }
    }
    if (step === 1) {
      if (!guardian.name.trim() || !guardian.idNumber.trim() || !guardian.phone.trim()) {
        toast.error('Please complete the guardian details.')
        return false
      }
    }
    if (step === 2) {
      if (!address.street.trim() || !address.houseNumber.trim()) {
        toast.error('Please complete the address.')
        return false
      }
    }
    if (step === 3 && preferences.length === 0) {
      toast.error('Select at least one preferred school.')
      return false
    }
    return true
  }

  function next() {
    if (!validateStep()) return
    setStep((s) => Math.min(STEPS.length - 1, s + 1))
  }
  function back() {
    setStep((s) => Math.max(0, s - 1))
  }

  function togglePreference(id: string) {
    setPreferences((prev) => {
      if (prev.includes(id)) return prev.filter((p) => p !== id)
      if (prev.length >= 3) {
        toast.error('You can select up to 3 schools.')
        return prev
      }
      return [...prev, id]
    })
  }

  function addDummyDocument() {
    const names = [
      'birth-certificate.pdf',
      'proof-of-residence.pdf',
      'school-report.pdf',
      'passport.pdf',
    ]
    const available = names.find((n) => !documents.includes(n))
    if (available) setDocuments((d) => [...d, available])
    else toast.info('All sample documents already added.')
  }

  function attachSenDocument() {
    if (senDocAttached) {
      toast.info('SEN document already attached.')
      return
    }
    setSenDocAttached(true)
    setDocuments((d) =>
      d.includes('sen-supporting-document.pdf') ? d : [...d, 'sen-supporting-document.pdf'],
    )
    toast.success('SEN supporting document attached.')
  }

  function removeSenDocument() {
    setSenDocAttached(false)
    setDocuments((d) => d.filter((x) => x !== 'sen-supporting-document.pdf'))
  }

  function buildSenInfo(): SenInfo | undefined {
    if (!hasSen) return { hasSen: false }
    return {
      hasSen: true,
      category: senCategory,
      supportingDocument: senDocAttached ? 'sen-supporting-document.pdf' : undefined,
    }
  }

  function handleSubmit() {
    const id = submitApplication({
      learner,
      guardian,
      address,
      preferences,
      documents,
      hasSibling,
      sen: buildSenInfo(),
    })
    toast.success(`Application ${id} submitted!`)
    onDone()
  }

  const schoolName = (id: string) => schools.find((s) => s.id === id)?.name ?? id

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
      {/* Stepper */}
      <ol className="mb-6 flex items-center gap-1 overflow-x-auto">
        {STEPS.map((s, i) => {
          const Icon = s.icon
          const done = i < step
          const active = i === step
          return (
            <li key={s.id} className="flex flex-1 items-center gap-1">
              <div className="flex flex-col items-center gap-1">
                <span
                  className={cn(
                    'flex size-9 items-center justify-center rounded-full border-2 transition-colors',
                    done && 'border-primary bg-primary text-primary-foreground',
                    active && 'border-primary bg-primary/10 text-primary',
                    !done && !active && 'border-border bg-card text-muted-foreground',
                  )}
                >
                  {done ? <Check className="size-4" /> : <Icon className="size-4" />}
                </span>
                <span
                  className={cn(
                    'hidden text-[11px] font-medium sm:block',
                    active ? 'text-foreground' : 'text-muted-foreground',
                  )}
                >
                  {s.label}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <span className={cn('h-0.5 flex-1', done ? 'bg-primary' : 'bg-border')} />
              )}
            </li>
          )
        })}
      </ol>

      <div className="min-h-[280px]">
        {/* Step 0: Learner */}
        {step === 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name">
              <Input
                value={learner.firstName}
                onChange={(e) => setLearner({ ...learner, firstName: e.target.value })}
                placeholder="Lukas"
              />
            </Field>
            <Field label="Last name">
              <Input
                value={learner.lastName}
                onChange={(e) => setLearner({ ...learner, lastName: e.target.value })}
                placeholder="Amupolo"
              />
            </Field>
            <Field label="Date of birth">
              <Input
                type="date"
                value={learner.dob}
                onChange={(e) => setLearner({ ...learner, dob: e.target.value })}
              />
            </Field>
            <Field label="Gender">
              <Select
                value={learner.gender}
                onValueChange={(v) => setLearner({ ...learner, gender: v as Learner['gender'] })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Male">Male</SelectItem>
                  <SelectItem value="Female">Female</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Nationality">
              <Input
                value={learner.nationality}
                onChange={(e) => setLearner({ ...learner, nationality: e.target.value })}
              />
            </Field>
            <Field label="Grade applying for">
              <Select
                value={learner.grade}
                onValueChange={(v) => setLearner({ ...learner, grade: v })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {GRADES.map((g) => (
                    <SelectItem key={g} value={g}>
                      {g}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
        )}

        {/* Step 1: Guardian */}
        {step === 1 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Guardian full name">
              <Input
                value={guardian.name}
                onChange={(e) => setGuardian({ ...guardian, name: e.target.value })}
              />
            </Field>
            <Field label="Relationship">
              <Select
                value={guardian.relationship}
                onValueChange={(v) => setGuardian({ ...guardian, relationship: v })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {['Mother', 'Father', 'Grandparent', 'Legal Guardian', 'Other'].map((r) => (
                    <SelectItem key={r} value={r}>
                      {r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="ID / Passport number">
              <Input
                value={guardian.idNumber}
                onChange={(e) => setGuardian({ ...guardian, idNumber: e.target.value })}
              />
            </Field>
            <Field label="Phone">
              <Input
                value={guardian.phone}
                onChange={(e) => setGuardian({ ...guardian, phone: e.target.value })}
                placeholder="+264 81 000 0000"
              />
            </Field>
            <Field label="Email">
              <Input
                type="email"
                value={guardian.email}
                onChange={(e) => setGuardian({ ...guardian, email: e.target.value })}
              />
            </Field>
          </div>
        )}

        {/* Step 2: Address */}
        {step === 2 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Street">
              <Input
                value={address.street}
                onChange={(e) => setAddress({ ...address, street: e.target.value })}
                placeholder="Sam Nujoma Drive"
              />
            </Field>
            <Field label="House number">
              <Input
                value={address.houseNumber}
                onChange={(e) => setAddress({ ...address, houseNumber: e.target.value })}
                placeholder="12"
              />
            </Field>
            <Field label="Suburb">
              <Select
                value={address.suburb}
                onValueChange={(v) => setAddress({ ...address, suburb: v })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SUBURBS.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Town">
              <Input
                value={address.town}
                onChange={(e) => setAddress({ ...address, town: e.target.value })}
              />
            </Field>
            <Field label="Region">
              <Select
                value={address.region}
                onValueChange={(v) => setAddress({ ...address, region: v })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REGIONS.map((r) => (
                    <SelectItem key={r} value={r}>
                      {r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <div className="flex items-end">
              <p className="text-xs text-muted-foreground">
                Your suburb determines school catchment eligibility during placement.
              </p>
            </div>
          </div>
        )}

        {/* Step 3: Preferences */}
        {step === 3 && (
          <div>
            <p className="mb-3 text-sm text-muted-foreground">
              Select up to 3 schools in order of preference. Selected:{' '}
              <span className="font-semibold text-foreground">{preferences.length}/3</span>
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {schools.map((s) => {
                const idx = preferences.indexOf(s.id)
                const selected = idx !== -1
                const inCatchment = s.catchment.includes(address.suburb)
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => togglePreference(s.id)}
                    className={cn(
                      'flex items-center justify-between gap-2 rounded-xl border p-3 text-left transition-colors',
                      selected ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40',
                    )}
                  >
                    <div>
                      <p className="text-sm font-semibold">{s.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {s.suburb} · {s.phase}
                      </p>
                      {inCatchment && (
                        <span className="mt-1 inline-block rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-semibold text-success">
                          In your catchment
                        </span>
                      )}
                    </div>
                    <span
                      className={cn(
                        'flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                        selected
                          ? 'bg-primary text-primary-foreground'
                          : 'border border-border text-muted-foreground',
                      )}
                    >
                      {selected ? idx + 1 : ''}
                    </span>
                  </button>
                )
              })}
            </div>

            <label className="mt-4 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={hasSibling}
                onChange={(e) => setHasSibling(e.target.checked)}
                className="size-4 accent-[var(--primary)]"
              />
              A sibling already attends one of these schools (placement priority)
            </label>
          </div>
        )}

        {/* Step 4: SEN */}
        {step === 4 && (
          <div className="space-y-5">
            {/* Header */}
            <div className="flex items-start gap-3 rounded-xl border border-violet-200 bg-violet-50 p-4 dark:border-violet-800/40 dark:bg-violet-950/20">
              <HeartHandshake className="mt-0.5 size-5 shrink-0 text-violet-600 dark:text-violet-400" />
              <div>
                <p className="text-sm font-semibold text-violet-900 dark:text-violet-200">
                  Special Educational Needs (SEN)
                </p>
                <p className="mt-0.5 text-xs text-violet-700 dark:text-violet-400">
                  If your child has a recognised SEN, declaring it here allows schools to allocate
                  the appropriate support and reserved places.
                </p>
              </div>
            </div>

            {/* Yes / No toggle */}
            <div className="space-y-2">
              <Label>Does this learner have Special Educational Needs?</Label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setHasSen(false)}
                  className={cn(
                    'flex-1 rounded-xl border py-3 text-sm font-semibold transition-all',
                    !hasSen
                      ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                      : 'border-border bg-card text-muted-foreground hover:border-primary/40',
                  )}
                >
                  No
                </button>
                <button
                  type="button"
                  onClick={() => setHasSen(true)}
                  className={cn(
                    'flex-1 rounded-xl border py-3 text-sm font-semibold transition-all',
                    hasSen
                      ? 'border-violet-600 bg-violet-600 text-white shadow-sm'
                      : 'border-border bg-card text-muted-foreground hover:border-violet-400',
                  )}
                >
                  Yes
                </button>
              </div>
            </div>

            {/* Animated reveal when Yes */}
            {hasSen && (
              <div className="space-y-4 rounded-xl border border-violet-200 bg-violet-50/50 p-4 dark:border-violet-800/40 dark:bg-violet-950/10">
                {/* Category picklist */}
                <Field label="SEN Category">
                  <Select
                    value={senCategory}
                    onValueChange={(v) => setSenCategory(v as SenCategory)}
                  >
                    <SelectTrigger className="w-full border-violet-300 focus:ring-violet-500">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SEN_CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>

                {/* Dummy document upload */}
                <div className="space-y-2">
                  <Label>Supporting Document</Label>
                  {senDocAttached ? (
                    <div className="flex items-center justify-between rounded-lg border border-violet-300 bg-white px-3 py-2 text-sm dark:bg-violet-950/30">
                      <span className="flex items-center gap-2 text-violet-700 dark:text-violet-300">
                        <FileText className="size-4" />
                        sen-supporting-document.pdf
                      </span>
                      <button
                        type="button"
                        onClick={removeSenDocument}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label="Remove SEN document"
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={attachSenDocument}
                      className="flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed border-violet-300 bg-white p-5 text-sm text-violet-600 transition-colors hover:border-violet-500 hover:bg-violet-50 dark:bg-transparent dark:hover:bg-violet-950/20"
                    >
                      <Paperclip className="size-5" />
                      <span className="font-medium">+ Attach SEN supporting document</span>
                      <span className="text-xs text-muted-foreground">
                        (Prototype: click to simulate upload)
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {!hasSen && (
              <p className="rounded-xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                No SEN declared — you can continue to the next step.
              </p>
            )}
          </div>
        )}

        {/* Step 5: Documents */}
        {step === 5 && (
          <div>
            <p className="mb-3 text-sm text-muted-foreground">
              Upload supporting documents. This is a prototype — use the button to add sample files.
            </p>
            <Button variant="outline" onClick={addDummyDocument} type="button">
              <Plus className="size-4" /> Add sample document
            </Button>
            <ul className="mt-4 space-y-2">
              {documents.length === 0 && (
                <li className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                  No documents added yet.
                </li>
              )}
              {documents.map((doc) => (
                <li
                  key={doc}
                  className={cn(
                    'flex items-center justify-between rounded-lg border bg-muted/40 px-3 py-2 text-sm',
                    doc === 'sen-supporting-document.pdf'
                      ? 'border-violet-300 bg-violet-50 dark:bg-violet-950/20'
                      : 'border-border',
                  )}
                >
                  <span className="flex items-center gap-2">
                    <FileText
                      className={cn(
                        'size-4',
                        doc === 'sen-supporting-document.pdf'
                          ? 'text-violet-600'
                          : 'text-primary',
                      )}
                    />
                    {doc}
                    {doc === 'sen-supporting-document.pdf' && (
                      <span className="rounded-full bg-violet-100 px-1.5 py-0.5 text-[10px] font-semibold text-violet-700 dark:bg-violet-900 dark:text-violet-300">
                        SEN
                      </span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (doc === 'sen-supporting-document.pdf') {
                        removeSenDocument()
                      } else {
                        setDocuments((d) => d.filter((x) => x !== doc))
                      }
                    }}
                    className="text-muted-foreground hover:text-destructive"
                    aria-label={`Remove ${doc}`}
                  >
                    <X className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Step 6: Review */}
        {step === 6 && (
          <div className="space-y-4">
            <ReviewBlock title="Learner">
              {learner.firstName} {learner.lastName} · {learner.gender} · {learner.nationality}
              <br />
              Born {learner.dob || '—'} · Applying for {learner.grade}
            </ReviewBlock>
            <ReviewBlock title="Guardian">
              {guardian.name} ({guardian.relationship}) · ID {guardian.idNumber || '—'}
              <br />
              {guardian.phone} · {guardian.email}
            </ReviewBlock>
            <ReviewBlock title="Address">
              {address.houseNumber} {address.street}, {address.suburb}, {address.town},{' '}
              {address.region}
            </ReviewBlock>
            <ReviewBlock title="School preferences">
              {preferences.length === 0
                ? '—'
                : preferences.map((p, i) => `${i + 1}. ${schoolName(p)}`).join('  ')}
              {hasSibling && (
                <span className="ml-1 rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-semibold text-accent">
                  Sibling priority
                </span>
              )}
            </ReviewBlock>

            {/* SEN review block */}
            <div className="rounded-xl border border-violet-200 bg-violet-50/60 p-3 dark:border-violet-800/40 dark:bg-violet-950/10">
              <p className="text-xs font-semibold uppercase tracking-wide text-violet-600 dark:text-violet-400">
                Special Educational Needs (SEN)
              </p>
              <p className="mt-1 text-sm leading-relaxed text-foreground">
                {hasSen ? (
                  <>
                    <span className="font-semibold text-violet-700 dark:text-violet-300">Yes</span>
                    {' · '}Category:{' '}
                    <span className="font-medium">{senCategory}</span>
                    {senDocAttached ? (
                      <>
                        {' · '}
                        <span className="text-success">Document attached</span>
                      </>
                    ) : (
                      <>
                        {' · '}
                        <span className="text-warning-foreground">No document uploaded</span>
                      </>
                    )}
                  </>
                ) : (
                  <span className="text-muted-foreground">No SEN declared</span>
                )}
              </p>
            </div>

            <ReviewBlock title="Documents">
              {documents.length === 0 ? 'None' : documents.join(', ')}
            </ReviewBlock>
          </div>
        )}
      </div>

      {/* Footer nav */}
      <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
        <Button variant="ghost" onClick={step === 0 ? onDone : back} type="button">
          <ArrowLeft className="size-4" />
          {step === 0 ? 'Cancel' : 'Back'}
        </Button>
        {step < STEPS.length - 1 ? (
          <Button onClick={next} type="button">
            Continue <ArrowRight className="size-4" />
          </Button>
        ) : (
          <Button onClick={handleSubmit} type="button">
            <Check className="size-4" /> Submit application
          </Button>
        )}
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  )
}

function ReviewBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-muted/30 p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</p>
      <p className="mt-1 text-sm leading-relaxed text-foreground">{children}</p>
    </div>
  )
}
