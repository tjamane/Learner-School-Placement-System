'use client'

import { useMemo, useState } from 'react'
import {
  LayoutDashboard,
  Users,
  Armchair,
  Check,
  UserX,
  Flag,
  Eye,
  FileText,
  Scale,
  ChevronDown,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { useApp } from '@/lib/store'
import { GRADES } from '@/lib/data'
import { PortalShell } from '@/components/portal-shell'
import { StatusBadge } from '@/components/status-badge'
import { CapacityBar } from '@/components/capacity-bar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
import { cn } from '@/lib/utils'
import type { Application, DisputeCase } from '@/lib/types'

const getDocLabel = (fileName: string) => {
  if (fileName.includes('birth')) return 'Birth Certificate'
  if (fileName.includes('residence')) return 'Proof of Residence'
  if (fileName.includes('report')) return 'Previous School Report'
  if (fileName.includes('sen')) return 'SEN Supporting Document'
  return `Alternative Document (${fileName})`
}

const getOverallDocStatus = (app: Application) => {
  if (!app.documents || app.documents.length === 0) return 'No Documents'

  let hasFlagged = false
  let hasPending = false
  let hasAlternative = false
  let allVerified = true

  app.documents.forEach((doc) => {
    const review = app.documentReviews?.[doc]
    const status = review?.status ?? (
      !['birth-certificate.pdf', 'proof-of-residence.pdf', 'school-report.pdf', 'sen-supporting-document.pdf'].includes(doc)
        ? 'Alternative – Needs Manual Verification'
        : 'Pending Review'
    )
    if (status === 'Flagged') {
      hasFlagged = true
    } else if (status === 'Pending Review') {
      hasPending = true
    } else if (status === 'Alternative – Needs Manual Verification') {
      hasAlternative = true
    }

    if (status !== 'Verified') {
      allVerified = false
    }
  })

  if (hasFlagged) return 'Flagged'
  if (allVerified) return 'Verified'
  if (hasAlternative) return 'Needs Verification'
  return 'Pending'
}

function DocumentStatusBadge({ status }: { status: string }) {
  const classes = {
    Verified: 'bg-success/15 text-success',
    Flagged: 'bg-destructive/10 text-destructive',
    Pending: 'bg-warning/20 text-warning-foreground',
    'Needs Verification': 'bg-primary/10 text-primary',
    'No Documents': 'bg-muted text-muted-foreground',
  }[status] ?? 'bg-muted text-muted-foreground'

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${classes}`}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {status}
    </span>
  )
}

const areAllDocsApproved = (app: Application) => {
  if (!app.documents || app.documents.length === 0) return false
  return app.documents.every((doc) => {
    const review = app.documentReviews?.[doc]
    return review?.status === 'Verified'
  })
}


const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'applications', label: 'Applications', icon: Users },
  { id: 'capacity', label: 'Capacity', icon: Armchair },
  { id: 'disputes', label: 'Disputes & Escalations', icon: Scale },
]

// ── SLA status helpers ────────────────────────────────────────────────────────
const TODAY = '2026-07-13'

function getSlaStatus(disp: DisputeCase): 'On Track' | 'At Risk' | 'Breach' {
  if (disp.status === 'Resolved') return 'On Track'
  const target = new Date(disp.targetResolution)
  const today = new Date(TODAY)
  const diffDays = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  if (diffDays < 0) return 'Breach'
  if (diffDays <= 2) return 'At Risk'
  return 'On Track'
}

function SlaChip({ status }: { status: 'On Track' | 'At Risk' | 'Breach' }) {
  const cls =
    status === 'Breach'
      ? 'bg-destructive/10 text-destructive'
      : status === 'At Risk'
      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
      : 'bg-success/15 text-success'
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${cls}`}>
      <span className="size-1.5 rounded-full bg-current" />
      {status}
    </span>
  )
}

export default function SchoolPortal() {
  const {
    session,
    schools,
    applications,
    disputes,
    confirmAttendance,
    markDidNotReport,
    flagIssue,
    updateDocumentReviewStatus,
    escalateDispute,
    updateDisputeNotes,
    resolveDispute,
  } = useApp()
  const [tab, setTab] = useState('dashboard')

  // Dispute panel state
  const [selectedDispute, setSelectedDispute] = useState<DisputeCase | null>(null)
  const [editingNotes, setEditingNotes] = useState('')

  // Flag modal states
  const [flaggingAppId, setFlaggingAppId] = useState<string | null>(null)
  const [discrepancyType, setDiscrepancyType] = useState('Address / Catchment Zone Mismatch')
  const [discrepancyDetails, setDiscrepancyDetails] = useState('')

  // Document review modal states
  const [reviewingAppId, setReviewingAppId] = useState<string | null>(null)
  const [previewDoc, setPreviewDoc] = useState<{ name: string; fileName: string } | null>(null)

  const reviewingApp = useMemo(() => {
    return applications.find((a) => a.id === reviewingAppId)
  }, [applications, reviewingAppId])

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

  // SEN learners assigned to this school
  const senLearners = useMemo(
    () =>
      applications.filter(
        (a) =>
          a.assignedSchoolId === schoolId &&
          a.sen?.hasSen === true &&
          !['Did Not Report', 'Declined'].includes(a.status),
      ).length,
    [applications, schoolId],
  )

  // Per-grade SEN filled counts (from applications)
  const senFilledByGrade = useMemo(() => {
    const map: Record<string, number> = {}
    applications.forEach((a) => {
      if (
        a.assignedSchoolId === schoolId &&
        a.sen?.hasSen === true &&
        !['Did Not Report', 'Declined'].includes(a.status)
      ) {
        map[a.learner.grade] = (map[a.learner.grade] ?? 0) + 1
      }
    })
    return map
  }, [applications, schoolId])

  // Detailed per-grade counts for General & SEN places (accepted / pending / remaining)
  const gradeDetails = useMemo(() => {
    if (!school) return {}
    const details: Record<
      string,
      {
        generalAccepted: number
        generalPending: number
        generalRemaining: number
        senAccepted: number
        senPending: number
        senRemaining: number
      }
    > = {}

    GRADES.forEach((g) => {
      const gradeInfo = school.grades[g]
      if (!gradeInfo) return

      const totalCapacity = gradeInfo.capacity
      const totalFilled = gradeInfo.filled
      const senCapacity = gradeInfo.senCapacity ?? 0
      const generalCapacity = Math.max(0, totalCapacity - senCapacity)

      // Active applications assigned to this school and grade
      const gradeApps = applications.filter(
        (a) =>
          a.assignedSchoolId === schoolId &&
          a.learner.grade === g &&
          !['Did Not Report', 'Declined'].includes(a.status)
      )

      const senApps = gradeApps.filter((a) => a.sen?.hasSen === true)
      const generalApps = gradeApps.filter((a) => !a.sen?.hasSen)

      const senAcceptedCount = senApps.filter(
        (a) => a.status === 'Confirmed' || a.status === 'Accepted'
      ).length
      const senPendingCount = senApps.filter(
        (a) => a.status === 'School Assigned'
      ).length

      const generalAcceptedAppsCount = generalApps.filter(
        (a) => a.status === 'Confirmed' || a.status === 'Accepted'
      ).length
      const generalPendingCount = generalApps.filter(
        (a) => a.status === 'School Assigned'
      ).length

      // Historical pre-filled seats (total filled - known applications placed)
      const totalAppFilled = gradeApps.length
      const historicalFilled = Math.max(0, totalFilled - totalAppFilled)

      // Historical filled counts are assumed to be general accepted
      const generalAcceptedCount = generalAcceptedAppsCount + historicalFilled

      details[g] = {
        generalAccepted: generalAcceptedCount,
        generalPending: generalPendingCount,
        generalRemaining: Math.max(0, generalCapacity - generalAcceptedCount - generalPendingCount),
        senAccepted: senAcceptedCount,
        senPending: senPendingCount,
        senRemaining: Math.max(0, senCapacity - senAcceptedCount - senPendingCount),
      }
    })

    return details
  }, [applications, schoolId, school])

  // Disputes raised against this school
  const schoolDisputes = useMemo(
    () => disputes.filter((d) => d.targetSchoolId === schoolId),
    [disputes, schoolId],
  )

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

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Total capacity" value={totals.capacity} tone="primary" />
            <Stat label="Seats filled" value={totals.filled} tone="success" />
            <Stat label="Waitlisted" value={waitlisted.length} tone="warning" />
            <StatSen label="SEN Learners" value={senLearners} />
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="mb-4 font-semibold">Capacity by grade</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {GRADES.filter((g) => school.grades[g]).map((g) => {
                const details = gradeDetails[g] ?? {
                  generalAccepted: 0,
                  generalPending: 0,
                  generalRemaining: 0,
                  senAccepted: 0,
                  senPending: 0,
                  senRemaining: 0,
                }
                return (
                  <CapacityBar
                    key={g}
                    label={g}
                    filled={school.grades[g].filled}
                    capacity={school.grades[g].capacity}
                    senFilled={senFilledByGrade[g] ?? school.grades[g].senFilled ?? 0}
                    senCapacity={school.grades[g].senCapacity}
                    generalAccepted={details.generalAccepted}
                    generalPending={details.generalPending}
                    generalRemaining={details.generalRemaining}
                    senAccepted={details.senAccepted}
                    senPending={details.senPending}
                    senRemaining={details.senRemaining}
                    variant="detailed"
                  />
                )
              })}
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
                      <TableHead>Document Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {placed.map((a) => {
                      const allApproved = areAllDocsApproved(a)
                      return (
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
                            <DocumentStatusBadge status={getOverallDocStatus(a)} />
                          </TableCell>
                          <TableCell>
                            <div className="flex justify-end gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setReviewingAppId(a.id)}
                                className="bg-primary/5 border-primary/20 hover:bg-primary/10 text-primary hover:text-primary-foreground"
                              >
                                <FileText className="size-4" /> Review Documents
                              </Button>
                              <Button
                                size="sm"
                                disabled={a.status === 'Confirmed' || !allApproved}
                                onClick={() => {
                                  confirmAttendance(a.id)
                                  toast.success('Attendance confirmed')
                                }}
                                title={
                                  !allApproved && a.status !== 'Confirmed'
                                    ? 'All uploaded documents must be approved before confirming attendance'
                                    : undefined
                                }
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
                      )
                    })}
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
                        senFilled={senFilledByGrade[g] ?? school.grades[g].senFilled ?? 0}
                        senCapacity={school.grades[g].senCapacity}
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

      {/* Document Review Modal */}
      {reviewingAppId && reviewingApp && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 backdrop-blur-xs overflow-y-auto p-4 animate-in fade-in-50 duration-150">
          <div className="relative w-full max-w-3xl rounded-2xl border border-border bg-card p-6 shadow-xl animate-in zoom-in-95 duration-150 my-8">
            <div className="flex items-center justify-between border-b border-border pb-4 mb-4">
              <div>
                <h3 className="text-lg font-bold">Review Documents</h3>
                <p className="text-xs text-muted-foreground">
                  Review files for {reviewingApp.learner.firstName} {reviewingApp.learner.lastName} (ID: {reviewingApp.id})
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setReviewingAppId(null)}>
                Close
              </Button>
            </div>

            <div className="space-y-6 max-h-[60vh] overflow-y-auto pr-2">
              {reviewingApp.documents.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No documents uploaded for this application.</p>
              ) : (
                reviewingApp.documents.map((doc) => {
                  const label = getDocLabel(doc)
                  const review = reviewingApp.documentReviews?.[doc]
                  const currentStatus = review?.status ?? (
                    !['birth-certificate.pdf', 'proof-of-residence.pdf', 'school-report.pdf', 'sen-supporting-document.pdf'].includes(doc)
                      ? 'Alternative – Needs Manual Verification'
                      : 'Pending Review'
                  )
                  const comment = review?.comment ?? ''

                  return (
                    <div key={doc} className="rounded-xl border border-border bg-muted/20 p-4 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <h4 className="font-semibold text-sm">{label}</h4>
                          <span className="font-mono text-xs text-muted-foreground">{doc}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground font-medium">Status:</span>
                          <span className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
                            currentStatus === 'Verified' && 'bg-success/15 text-success',
                            currentStatus === 'Flagged' && 'bg-destructive/10 text-destructive',
                            currentStatus === 'Pending Review' && 'bg-warning/20 text-warning-foreground',
                            currentStatus === 'Alternative – Needs Manual Verification' && 'bg-primary/10 text-primary',
                          )}>
                            {currentStatus}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setPreviewDoc({ name: label, fileName: doc })}
                          className="gap-1.5"
                        >
                          <Eye className="size-3.5" /> View
                        </Button>
                        <Button
                          size="sm"
                          variant={currentStatus === 'Verified' ? 'default' : 'outline'}
                          onClick={() => updateDocumentReviewStatus(reviewingApp.id, doc, 'Verified', comment)}
                          className={cn(currentStatus === 'Verified' && 'bg-success hover:bg-success/90 text-success-foreground')}
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant={currentStatus === 'Flagged' ? 'destructive' : 'outline'}
                          onClick={() => updateDocumentReviewStatus(reviewingApp.id, doc, 'Flagged', comment)}
                        >
                          Flag
                        </Button>
                        <Button
                          size="sm"
                          variant={currentStatus === 'Alternative – Needs Manual Verification' ? 'secondary' : 'outline'}
                          onClick={() => updateDocumentReviewStatus(reviewingApp.id, doc, 'Alternative – Needs Manual Verification', comment)}
                        >
                          Alternative Verification
                        </Button>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor={`comment-${doc}`} className="text-xs text-muted-foreground">Review Notes / Comments</Label>
                        <Input
                          id={`comment-${doc}`}
                          placeholder="e.g. Birth certificate is legible. Or: Incorrect address on proof of residence."
                          value={comment}
                          onChange={(e) => updateDocumentReviewStatus(reviewingApp.id, doc, currentStatus, e.target.value)}
                          className="h-8 text-sm"
                        />
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            <div className="mt-6 flex justify-end border-t border-border pt-4">
              <Button onClick={() => setReviewingAppId(null)}>Done</Button>
            </div>
          </div>
        </div>
      )}

      {/* Document Preview Modal */}
      {previewDoc && reviewingApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in-50 duration-150">
          <div className="relative w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-2xl animate-in zoom-in-95 duration-150">
            <h4 className="text-base font-bold mb-1">Viewing Document: {previewDoc.name}</h4>
            <p className="text-xs text-muted-foreground mb-4">File: {previewDoc.fileName}</p>

            <div className="rounded-xl border border-dashed border-border bg-muted/30 p-8 flex flex-col items-center justify-center min-h-[250px] overflow-y-auto">
              <div className="w-full max-w-xs bg-white text-black p-6 rounded shadow-md border border-gray-200 text-center font-serif space-y-4">
                <div className="text-[10px] font-bold tracking-widest uppercase">Republic of Namibia</div>
                <div className="text-[12px] font-bold border-b border-black pb-2 uppercase">{previewDoc.name}</div>
                <div className="text-[9px] text-left space-y-2 font-sans text-gray-700">
                  <div><span className="font-semibold text-gray-950">Ref ID:</span> NAM-{reviewingApp.id}-{previewDoc.fileName.slice(0, 3).toUpperCase()}</div>
                  <div><span className="font-semibold text-gray-950">Learner:</span> {reviewingApp.learner.firstName} {reviewingApp.learner.lastName}</div>
                  <div><span className="font-semibold text-gray-950">Date of Birth:</span> {reviewingApp.learner.dob}</div>
                  <div><span className="font-semibold text-gray-950">Nationality:</span> {reviewingApp.learner.nationality}</div>
                  <div><span className="font-semibold text-gray-950">Guardian:</span> {reviewingApp.guardian.name}</div>
                  <div><span className="font-semibold text-gray-950">Verification Date:</span> {new Date(reviewingApp.submittedAt).toLocaleDateString()}</div>
                </div>
                <div className="pt-4 text-[8px] text-gray-400 font-sans italic border-t border-gray-100">
                  Official Prototype Verification System System-Generated Document
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <Button onClick={() => setPreviewDoc(null)}>Close Preview</Button>
            </div>
          </div>
        </div>
      )}

      {/* ── Tab: Disputes & Escalations ── */}
      {tab === 'disputes' && (
        <div className="space-y-5">
          <div>
            <h1 className="text-xl font-bold">Disputes &amp; Escalations</h1>
            <p className="text-sm text-muted-foreground">
              Review, respond to, and escalate formal appeals submitted against your school.
            </p>
          </div>

          {schoolDisputes.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No disputes have been raised against your school.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ref</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Level</TableHead>
                    <TableHead>Opened</TableHead>
                    <TableHead>Target Date</TableHead>
                    <TableHead>Officer</TableHead>
                    <TableHead>SLA</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {schoolDisputes.map((disp) => {
                    const sla = getSlaStatus(disp)
                    return (
                      <TableRow key={disp.id} className={cn(sla === 'Breach' && 'bg-destructive/5')}>
                        <TableCell className="font-mono text-xs font-semibold">{disp.reference}</TableCell>
                        <TableCell className="text-xs">{disp.type}</TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            disp.level === 'Directorate'
                              ? 'bg-primary/10 text-primary'
                              : 'bg-muted text-muted-foreground'
                          }`}>
                            {disp.level}
                          </span>
                        </TableCell>
                        <TableCell className="text-xs">{disp.opened}</TableCell>
                        <TableCell className="text-xs">{disp.targetResolution}</TableCell>
                        <TableCell className="text-xs">{disp.officer}</TableCell>
                        <TableCell><SlaChip status={sla} /></TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            disp.status === 'Resolved'
                              ? 'bg-success/15 text-success'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                          }`}>
                            {disp.status}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedDispute(disp)
                              setEditingNotes(disp.resolutionNotes)
                            }}
                          >
                            <Eye className="size-3.5 mr-1" /> Review
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      )}

      {/* Dispute detail panel */}
      {selectedDispute && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-card border border-border shadow-xl p-6 space-y-5">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-bold">Dispute — {selectedDispute.reference}</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Opened {selectedDispute.opened} · Target: {selectedDispute.targetResolution}
                </p>
              </div>
              <button onClick={() => setSelectedDispute(null)} className="text-muted-foreground hover:text-foreground">
                <X className="size-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-muted-foreground">Type</span>
                <p className="font-semibold mt-0.5">{selectedDispute.type}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Current Level</span>
                <p className="font-semibold mt-0.5">{selectedDispute.level}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Assigned Officer</span>
                <p className="font-semibold mt-0.5">{selectedDispute.officer}</p>
              </div>
              <div>
                <span className="text-muted-foreground">SLA Status</span>
                <div className="mt-0.5"><SlaChip status={getSlaStatus(selectedDispute)} /></div>
              </div>
            </div>

            <div className="rounded-lg bg-muted/60 p-3 text-xs">
              <p className="font-semibold text-foreground">Parent Description</p>
              <p className="text-muted-foreground mt-1 leading-relaxed">{selectedDispute.description}</p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Resolution Notes</Label>
              <Textarea
                value={editingNotes}
                onChange={(e) => setEditingNotes(e.target.value)}
                placeholder="Enter resolution notes or actions taken..."
                rows={3}
                disabled={selectedDispute.status === 'Resolved'}
                className="text-sm resize-none"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                size="sm"
                variant="outline"
                disabled={selectedDispute.status === 'Resolved'}
                onClick={() => {
                  updateDisputeNotes(selectedDispute.id, editingNotes)
                  toast.success('Resolution notes saved.')
                }}
              >
                Save Notes
              </Button>

              {selectedDispute.level === 'School' && selectedDispute.status === 'Open' && (
                <Button
                  size="sm"
                  variant="outline"
                  className="border-primary/40 text-primary"
                  onClick={() => {
                    updateDisputeNotes(selectedDispute.id, editingNotes)
                    escalateDispute(selectedDispute.id)
                    toast.success('Dispute escalated to Directorate.')
                    setSelectedDispute(null)
                  }}
                >
                  Escalate to Directorate
                </Button>
              )}

              {selectedDispute.status === 'Open' && (
                <Button
                  size="sm"
                  onClick={() => {
                    resolveDispute(selectedDispute.id, editingNotes)
                    toast.success('Dispute marked as resolved.')
                    setSelectedDispute(null)
                  }}
                >
                  <Check className="size-3.5 mr-1" /> Mark Resolved
                </Button>
              )}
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

function StatSen({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-violet-200 bg-violet-50 p-5 shadow-sm dark:border-violet-800/40 dark:bg-violet-950/20">
      <p className="text-sm text-violet-700 dark:text-violet-400">{label}</p>
      <p className="mt-1 text-3xl font-extrabold tabular-nums text-violet-600 dark:text-violet-300">
        {value}
      </p>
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
