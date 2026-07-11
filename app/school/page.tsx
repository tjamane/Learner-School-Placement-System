'use client'

import { useMemo, useState } from 'react'
import {
  LayoutDashboard,
  Users,
  Armchair,
  Check,
  UserX,
  Flag,
} from 'lucide-react'
import { toast } from 'sonner'
import { useApp } from '@/lib/store'
import { GRADES } from '@/lib/data'
import { PortalShell } from '@/components/portal-shell'
import { StatusBadge } from '@/components/status-badge'
import { CapacityBar } from '@/components/capacity-bar'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'applications', label: 'Applications', icon: Users },
  { id: 'capacity', label: 'Capacity', icon: Armchair },
]

export default function SchoolPortal() {
  const {
    session,
    schools,
    applications,
    confirmAttendance,
    markDidNotReport,
    flagIssue,
  } = useApp()
  const [tab, setTab] = useState('dashboard')

  // Flag modal states
  const [flaggingAppId, setFlaggingAppId] = useState<string | null>(null)
  const [discrepancyType, setDiscrepancyType] = useState('Address / Catchment Zone Mismatch')
  const [discrepancyDetails, setDiscrepancyDetails] = useState('')

  const schoolId = session?.schoolId ?? ''
  const school = schools.find((s) => s.id === schoolId)

  const relevantApps = useMemo(
    () =>
      applications.filter(
        (a) =>
          a.assignedSchoolId === schoolId ||
          a.waitlist?.schoolId === schoolId ||
          (!a.assignedSchoolId &&
            a.preferences.includes(schoolId) &&
            ['Submitted', 'Validation', 'Placement'].includes(a.status)),
      ),
    [applications, schoolId],
  )

  const placed = useMemo(
    () =>
      relevantApps.filter(
        (a) =>
          (a.assignedSchoolId === schoolId && a.status !== 'Did Not Report') ||
          (!a.assignedSchoolId &&
            a.preferences.includes(schoolId) &&
            ['Submitted', 'Validation', 'Placement'].includes(a.status)),
      ),
    [relevantApps, schoolId],
  )

  const waitlisted = useMemo(
    () => relevantApps.filter((a) => a.waitlist?.schoolId === schoolId),
    [relevantApps, schoolId],
  )

  const totals = useMemo(() => {
    if (!school) return { capacity: 0, filled: 0 }
    return Object.values(school.grades).reduce(
      (acc, g) => ({ capacity: acc.capacity + g.capacity, filled: acc.filled + g.filled }),
      { capacity: 0, filled: 0 },
    )
  }, [school])

  if (!school) return null

  return (
    <PortalShell
      role="school"
      roleLabel={school.name}
      tabs={TABS}
      active={tab}
      onTabChange={setTab}
    >
      {tab === 'dashboard' && (
        <div className="space-y-5">
          <div>
            <h1 className="text-xl font-bold">{school.name}</h1>
            <p className="text-sm text-muted-foreground">
              {school.suburb} · {school.phase} School
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Stat label="Total capacity" value={totals.capacity} tone="primary" />
            <Stat label="Seats filled" value={totals.filled} tone="success" />
            <Stat label="Waitlisted" value={waitlisted.length} tone="warning" />
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="mb-4 font-semibold">Capacity by grade</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {GRADES.filter((g) => school.grades[g]).map((g) => (
                <CapacityBar
                  key={g}
                  label={g}
                  filled={school.grades[g].filled}
                  capacity={school.grades[g].capacity}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'applications' && (
        <div className="space-y-4">
          <div>
            <h1 className="text-xl font-bold">Applications</h1>
            <p className="text-sm text-muted-foreground">
              Confirm attendance, mark no-shows, or flag issues to the directorate.
            </p>
          </div>

          <Section title={`Placed & Pending Learners (${placed.length})`}>
            {placed.length === 0 ? (
              <Empty text="No placed or pending preferred learners yet." />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Learner</TableHead>
                      <TableHead>Grade</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {placed.map((a) => (
                      <TableRow key={a.id}>
                        <TableCell className="font-medium">
                          {a.learner.firstName} {a.learner.lastName}
                          <span className="block text-xs text-muted-foreground">{a.id}</span>
                        </TableCell>
                        <TableCell>{a.learner.grade}</TableCell>
                        <TableCell>
                          <StatusBadge status={a.status} />
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              disabled={a.status === 'Confirmed'}
                              onClick={() => {
                                confirmAttendance(a.id)
                                toast.success('Attendance confirmed')
                              }}
                            >
                              <Check className="size-4" /> Confirm
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                markDidNotReport(a.id)
                                toast('Marked as no-show — seat freed & waitlist promoted.')
                              }}
                            >
                              <UserX className="size-4" /> Did not report
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setFlaggingAppId(a.id)
                                setDiscrepancyType('Address / Catchment Zone Mismatch')
                                setDiscrepancyDetails('')
                              }}
                            >
                              <Flag className="size-4" /> Flag
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </Section>

          <Section title={`Waitlist (${waitlisted.length})`}>
            {waitlisted.length === 0 ? (
              <Empty text="No learners on the waitlist." />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Position</TableHead>
                      <TableHead>Learner</TableHead>
                      <TableHead>Grade</TableHead>
                      <TableHead>Suburb</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[...waitlisted]
                      .sort((a, b) => (a.waitlist!.position - b.waitlist!.position))
                      .map((a) => (
                        <TableRow key={a.id}>
                          <TableCell className="font-mono font-semibold">
                            #{a.waitlist?.position}
                          </TableCell>
                          <TableCell className="font-medium">
                            {a.learner.firstName} {a.learner.lastName}
                          </TableCell>
                          <TableCell>{a.learner.grade}</TableCell>
                          <TableCell>{a.address.suburb}</TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </Section>
        </div>
      )}

      {tab === 'capacity' && (
        <div className="space-y-4">
          <div>
            <h1 className="text-xl font-bold">Capacity overview</h1>
            <p className="text-sm text-muted-foreground">
              Seats filled versus available per grade.
            </p>
          </div>
          <div className="overflow-x-auto rounded-xl border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Grade</TableHead>
                  <TableHead>Filled</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead className="w-1/3">Utilisation</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {GRADES.filter((g) => school.grades[g]).map((g) => (
                  <TableRow key={g}>
                    <TableCell className="font-medium">{g}</TableCell>
                    <TableCell>{school.grades[g].filled}</TableCell>
                    <TableCell>{school.grades[g].capacity}</TableCell>
                    <TableCell>
                      <CapacityBar
                        filled={school.grades[g].filled}
                        capacity={school.grades[g].capacity}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <p className="text-xs text-muted-foreground">
            Capacity ceilings are configured by the Directorate.
          </p>
        </div>
      )}

      {/* Discrepancy Flagging Modal */}
      {flaggingAppId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl animate-in fade-in-50 zoom-in-95 duration-150">
            <h3 className="text-lg font-bold">Flag Discrepancy</h3>
            <p className="text-xs text-muted-foreground mb-4">
              Identify the discrepancy in application {flaggingAppId} to send back to the Directorate.
            </p>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="discrepancy-type">Discrepancy Type</Label>
                <Select
                  value={discrepancyType}
                  onValueChange={setDiscrepancyType}
                >
                  <SelectTrigger id="discrepancy-type" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Address / Catchment Zone Mismatch">
                      Address / Catchment Zone Mismatch
                    </SelectItem>
                    <SelectItem value="Guardian ID / Document Issue">
                      Guardian ID / Document Issue
                    </SelectItem>
                    <SelectItem value="Learner Age / Grade Ineligibility">
                      Learner Age / Grade Ineligibility
                    </SelectItem>
                    <SelectItem value="Other Discrepancy">
                      Other Discrepancy
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="discrepancy-details">Discrepancy Details / Notes</Label>
                <Textarea
                  id="discrepancy-details"
                  placeholder="Provide details about the discrepancy (e.g. correct address, missing documents, etc.)"
                  value={discrepancyDetails}
                  onChange={(e) => setDiscrepancyDetails(e.target.value)}
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setFlaggingAppId(null)}
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  const finalReason = discrepancyDetails.trim()
                    ? `${discrepancyType}: ${discrepancyDetails.trim()}`
                    : discrepancyType
                  
                  flagIssue(flaggingAppId, finalReason)
                  setFlaggingAppId(null)
                  toast.success('Discrepancy flagged and sent to Directorate')
                }}
              >
                Submit Discrepancy
              </Button>
            </div>
          </div>
        </div>
      )}
    </PortalShell>
  )
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string
  value: number
  tone: 'primary' | 'success' | 'warning'
}) {
  const toneClass = {
    primary: 'text-primary',
    success: 'text-success',
    warning: 'text-warning-foreground',
  }[tone]
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={`mt-1 text-3xl font-extrabold tabular-nums ${toneClass}`}>{value}</p>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{title}</h2>
      {children}
    </div>
  )
}

function Empty({ text }: { text: string }) {
  return (
    <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
      {text}
    </p>
  )
}
