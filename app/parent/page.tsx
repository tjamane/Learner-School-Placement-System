'use client'

import { useMemo, useState } from 'react'
import {
  LayoutDashboard,
  Bell,
  FilePlus2,
  Plus,
  Mail,
  MessageSquare,
  Check,
  X,
  AlertCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { useApp } from '@/lib/store'
import { PortalShell } from '@/components/portal-shell'
import { StatusBadge } from '@/components/status-badge'
import { StatusTimeline } from '@/components/status-timeline'
import { ApplicationWizard } from '@/components/parent/application-wizard'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'apply', label: 'New Application', icon: FilePlus2 },
  { id: 'notifications', label: 'Notifications', icon: Bell },
]

export default function ParentPortal() {
  const {
    session,
    applications,
    notifications,
    disputes,
    schoolById,
    acceptPlacement,
    declinePlacement,
    markNotificationsRead,
    raiseDispute,
  } = useApp()
  const [tab, setTab] = useState('dashboard')

  // Dispute form state
  const [showDisputeModal, setShowDisputeModal] = useState(false)
  const [disputeAppId, setDisputeAppId] = useState('')
  const [disputeType, setDisputeType] = useState<'Catchment' | 'Proof of Residence' | 'Placement Decision' | 'Other'>('Catchment')
  const [disputeDescription, setDisputeDescription] = useState('')
  const [disputeDocName, setDisputeDocName] = useState('')

  const email = session?.email ?? ''
  const myApps = useMemo(
    () => applications.filter((a) => a.ownerEmail === email),
    [applications, email],
  )
  const myNotifs = useMemo(
    () => notifications.filter((n) => n.ownerEmail === email),
    [notifications, email],
  )
  const unread = myNotifs.filter((n) => !n.read).length

  const myDisputes = useMemo(() => {
    const appIds = myApps.map((a) => a.id)
    return disputes.filter((d) => appIds.includes(d.reference))
  }, [disputes, myApps])

  const tabsWithBadge = TABS.map((t) =>
    t.id === 'notifications' && unread > 0 ? { ...t, label: `Notifications (${unread})` } : t,
  )

  function handleTab(id: string) {
    setTab(id)
    if (id === 'notifications' && unread > 0) markNotificationsRead(email)
  }

  function resetDisputeForm() {
    setDisputeAppId('')
    setDisputeType('Catchment')
    setDisputeDescription('')
    setDisputeDocName('')
  }

  function handleSubmitDispute() {
    if (!disputeDescription.trim()) {
      toast.error('Please enter a description for your complaint.')
      return
    }
    const appRef = disputeAppId || myApps[0]?.id
    if (!appRef) {
      toast.error('No valid application found.')
      return
    }

    raiseDispute(appRef, disputeType, disputeDescription, disputeDocName || undefined)
    toast.success(`Your dispute has been submitted. Reference: ${appRef}`)
    setShowDisputeModal(false)
    resetDisputeForm()
  }

  return (
    <>
      <PortalShell
      role="parent"
      roleLabel="Parent / Guardian Portal"
      tabs={tabsWithBadge}
      active={tab}
      onTabChange={handleTab}
    >
      {tab === 'dashboard' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold">My learners</h1>
              <p className="text-sm text-muted-foreground">
                Track each application from submission to a confirmed seat.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {myApps.length > 0 && (
                <Button variant="outline" onClick={() => setShowDisputeModal(true)}>
                  <AlertCircle className="size-4 mr-1.5" /> Raise Dispute
                </Button>
              )}
              <Button onClick={() => setTab('apply')}>
                <Plus className="size-4" /> New application
              </Button>
            </div>
          </div>

          {/* Active disputes read-only status section */}
          {myDisputes.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/10 p-5 space-y-4">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  Active Disputes & Escalations
                </h2>
                <p className="text-xs text-muted-foreground">
                  Read-only tracking of submitted appeals. Parents cannot modify notes or details.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {myDisputes.map((disp) => {
                  const daysAgo = Math.max(
                    0,
                    Math.floor(
                      (new Date('2026-07-13').getTime() - new Date(disp.opened).getTime()) /
                        (1000 * 60 * 60 * 24),
                    ),
                  )
                  return (
                    <div
                      key={disp.id}
                      className="rounded-xl border border-border bg-card p-4 shadow-sm relative overflow-hidden space-y-3"
                    >
                      <div className="absolute right-0 top-0 bg-primary/10 text-primary text-[10px] font-bold px-2.5 py-1 rounded-bl-lg uppercase">
                        {disp.id}
                      </div>
                      <div>
                        <h3 className="font-bold text-foreground text-sm">
                          Reference: {disp.reference}
                        </h3>
                        <p className="text-[11px] text-muted-foreground">Type: {disp.type}</p>
                      </div>
                      <div className="space-y-1.5 text-xs text-foreground">
                        <p>
                          Your dispute is currently with:{' '}
                          <span className="font-semibold text-primary">{disp.level}</span>
                        </p>
                        <p className="text-muted-foreground">
                          Opened {daysAgo === 0 ? 'today' : daysAgo === 1 ? '1 day ago' : `${daysAgo} days ago`}
                        </p>
                        <div className="flex items-center gap-1.5 pt-0.5">
                          <span className="text-muted-foreground">Status:</span>
                          <span
                            className={cn(
                              'font-bold px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wide',
                              disp.status === 'Open'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                                : 'bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-300',
                            )}
                          >
                            {disp.status}
                          </span>
                        </div>
                      </div>
                      {disp.officer && disp.officer !== 'Unassigned' && (
                        <p className="text-xs text-muted-foreground pt-2 border-t border-border/50">
                          Assigned Officer:{' '}
                          <span className="text-foreground font-medium">{disp.officer}</span>
                        </p>
                      )}
                      {disp.resolutionNotes && (
                        <div className="bg-muted/80 p-2.5 rounded-lg text-[11px] space-y-1">
                          <span className="font-semibold text-foreground">Resolution Notes:</span>
                          <p className="text-muted-foreground leading-relaxed">
                            {disp.resolutionNotes}
                          </p>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {myApps.length === 0 ? (
            <EmptyState onApply={() => setTab('apply')} />
          ) : (
            <div className="grid gap-4">
              {myApps.map((app) => {
                const assigned = schoolById(app.assignedSchoolId)
                const waitSchool = schoolById(app.waitlist?.schoolId ?? null)
                const canRespond = app.status === 'School Assigned'
                return (
                  <div
                    key={app.id}
                    className="rounded-2xl border border-border bg-card p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-lg font-bold">
                            {app.learner.firstName} {app.learner.lastName}
                          </h2>
                          <StatusBadge status={app.status} />
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {app.learner.grade} · Application {app.id}
                        </p>
                      </div>
                      {assigned && (
                        <div className="rounded-lg bg-primary/5 px-3 py-1.5 text-right">
                          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                            Assigned school
                          </p>
                          <p className="text-sm font-semibold text-primary">{assigned.name}</p>
                        </div>
                      )}
                    </div>

                    <div className="mt-5">
                      <StatusTimeline status={app.status} />
                    </div>

                    {app.status === 'Waitlisted' && waitSchool && (
                      <p className="mt-4 rounded-lg bg-warning/10 px-3 py-2 text-sm text-warning-foreground">
                        Waitlisted at <strong>{waitSchool.name}</strong>, position #
                        {app.waitlist?.position}. We&apos;ll notify you if a seat opens.
                      </p>
                    )}

                    {app.status === 'Exception' && (
                      <p className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                        This application needs directorate review (catchment/eligibility).
                      </p>
                    )}

                    {app.status === 'Accepted' && (
                      <p className="mt-4 rounded-lg bg-success/10 px-3 py-2 text-sm text-success">
                        Offer accepted. Awaiting the school to confirm attendance.
                      </p>
                    )}

                    {app.status === 'Confirmed' && (
                      <p className="mt-4 rounded-lg bg-success/10 px-3 py-2 text-sm text-success">
                        Enrolment confirmed by {assigned?.name}. Congratulations!
                      </p>
                    )}

                    {canRespond && (
                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                        <p className="mr-auto text-sm text-muted-foreground">
                          Respond to your placement offer:
                        </p>
                        <Button
                          size="sm"
                          onClick={() => {
                            acceptPlacement(app.id)
                            toast.success('Placement accepted')
                          }}
                        >
                          <Check className="size-4" /> Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            declinePlacement(app.id)
                            toast('Placement declined — seat released to waitlist.')
                          }}
                        >
                          <X className="size-4" /> Decline
                        </Button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'apply' && (
        <div className="space-y-4">
          <div>
            <h1 className="text-xl font-bold">New learner application</h1>
            <p className="text-sm text-muted-foreground">
              Complete all 6 steps to submit a placement application.
            </p>
          </div>
          <ApplicationWizard onDone={() => setTab('dashboard')} />
        </div>
      )}

      {tab === 'notifications' && (
        <div className="space-y-4">
          <div>
            <h1 className="text-xl font-bold">Notifications</h1>
            <p className="text-sm text-muted-foreground">Dummy SMS and email messages.</p>
          </div>
          {myNotifs.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No notifications yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {myNotifs.map((n) => (
                <li
                  key={n.id}
                  className="flex items-start gap-3 rounded-xl border border-border bg-card p-4"
                >
                  <span
                    className={cn(
                      'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg',
                      n.channel === 'SMS'
                        ? 'bg-accent/15 text-accent'
                        : 'bg-primary/10 text-primary',
                    )}
                  >
                    {n.channel === 'SMS' ? (
                      <MessageSquare className="size-4" />
                    ) : (
                      <Mail className="size-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm text-foreground">{n.message}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {n.channel} · {new Date(n.createdAt).toLocaleString('en-GB')} · {n.applicationId}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </PortalShell>

      {showDisputeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-card p-6 shadow-lg border border-border space-y-4">
            <div>
              <h2 className="text-lg font-bold">Raise a Dispute / Escalation</h2>
              <p className="text-sm text-muted-foreground">
                Submit an appeal for decision review by the School or Directorate.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground text-left block">
                  Application Reference
                </label>
                {myApps.length === 1 ? (
                  <input
                    type="text"
                    disabled
                    value={myApps[0].id}
                    className="w-full mt-1 px-3 py-2 rounded-lg border border-border bg-muted text-sm"
                  />
                ) : (
                  <select
                    value={disputeAppId}
                    onChange={(e) => setDisputeAppId(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-lg border border-border bg-card text-sm"
                  >
                    <option value="">-- Select Application --</option>
                    {myApps.map((app) => (
                      <option key={app.id} value={app.id}>
                        {app.id} - {app.learner.firstName} {app.learner.lastName} ({app.learner.grade})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground text-left block">
                  Complaint Type
                </label>
                <select
                  value={disputeType}
                  onChange={(e) => setDisputeType(e.target.value as any)}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-border bg-card text-sm"
                >
                  <option value="Catchment">Catchment Area Issue</option>
                  <option value="Proof of Residence">Proof of Residence Issue</option>
                  <option value="Placement Decision">Placement Decision Issue</option>
                  <option value="Other">Other / General Appeal</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground text-left block">
                  Description
                </label>
                <textarea
                  value={disputeDescription}
                  onChange={(e) => setDisputeDescription(e.target.value)}
                  placeholder="Explain why you are raising a dispute..."
                  rows={4}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-border bg-card text-sm resize-none focus:outline-primary"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground text-left block">
                  Supporting Documents (Optional)
                </label>
                <div className="mt-1 flex items-center justify-between gap-2 border border-dashed border-border p-3 rounded-lg bg-muted/30">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-muted-foreground">
                      {disputeDocName || 'No document selected'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDisputeDocName('supporting_dispute_document.pdf')}
                    className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                  >
                    Attach Mock File
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setShowDisputeModal(false)
                  resetDisputeForm()
                }}
              >
                Cancel
              </Button>
              <Button onClick={handleSubmitDispute}>
                Submit Dispute
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function EmptyState({ onApply }: { onApply: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-border p-10 text-center">
      <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <FilePlus2 className="size-6" />
      </div>
      <h2 className="mt-4 text-lg font-semibold">No applications yet</h2>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
        Start a new application to place your child at a Khomas school.
      </p>
      <Button className="mt-4" onClick={onApply}>
        <Plus className="size-4" /> Start application
      </Button>
    </div>
  )
}
