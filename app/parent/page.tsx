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
    schoolById,
    acceptPlacement,
    declinePlacement,
    markNotificationsRead,
  } = useApp()
  const [tab, setTab] = useState('dashboard')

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

  const tabsWithBadge = TABS.map((t) =>
    t.id === 'notifications' && unread > 0 ? { ...t, label: `Notifications (${unread})` } : t,
  )

  function handleTab(id: string) {
    setTab(id)
    if (id === 'notifications' && unread > 0) markNotificationsRead(email)
  }

  return (
    <PortalShell
      role="parent"
      roleLabel="Parent / Guardian Portal"
      tabs={tabsWithBadge}
      active={tab}
      onTabChange={handleTab}
    >
      {tab === 'dashboard' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold">My learners</h1>
              <p className="text-sm text-muted-foreground">
                Track each application from submission to a confirmed seat.
              </p>
            </div>
            <Button onClick={() => setTab('apply')}>
              <Plus className="size-4" /> New application
            </Button>
          </div>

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
