'use client'

import { useMemo, useState } from 'react'
import {
  LayoutDashboard,
  AlertTriangle,
  Sliders,
  ClipboardList,
  BarChart3,
  Play,
  CheckCircle,
  XCircle,
  Search,
  Filter,
  ArrowRight,
  TrendingUp,
  School as SchoolIcon,
  HelpCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { useApp } from '@/lib/store'
import { GRADES } from '@/lib/data'
import { PortalShell } from '@/components/portal-shell'
import { StatusBadge } from '@/components/status-badge'
import { DirectorateReports } from '@/components/directorate/reports'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'exceptions', label: 'Exceptions & Disputes', icon: AlertTriangle },
  { id: 'capacities', label: 'School Capacities', icon: Sliders },
  { id: 'applications', label: 'All Applications', icon: ClipboardList },
  { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
]

export default function DirectoratePortal() {
  const {
    applications,
    exceptions,
    schools,
    runPlacementEngine,
    resolveException,
    configureCapacity,
    schoolById,
  } = useApp()

  const [tab, setTab] = useState('dashboard')

  // Search & Filter state for Applications tab
  const [appSearch, setAppSearch] = useState('')
  const [appStatusFilter, setAppStatusFilter] = useState('all')

  // Selected school for Capacities editor tab
  const [selectedSchoolId, setSelectedSchoolId] = useState(schools[0]?.id ?? '')

  // Temp capacities map for local edits before submitting
  const [tempCapacities, setTempCapacities] = useState<Record<string, number>>({})

  // Open exception resolution notes
  const [resolvingId, setResolvingId] = useState<string | null>(null)
  const [resolutionNote, setResolutionNote] = useState('')

  const activeSchool = schools.find((s) => s.id === selectedSchoolId)

  // Compute overall counts
  const totalApps = applications.length
  const openExceptions = exceptions.filter((e) => e.status === 'Open').length
  const placedApps = applications.filter((a) =>
    ['School Assigned', 'Accepted', 'Confirmed'].includes(a.status),
  ).length
  const waitlistedApps = applications.filter((a) => a.status === 'Waitlisted').length
  const pendingApps = applications.filter((a) =>
    ['Submitted', 'Validation', 'Placement'].includes(a.status),
  ).length

  // Filtered Applications list
  const filteredApps = useMemo(() => {
    return applications.filter((app) => {
      const matchesSearch =
        `${app.learner.firstName} ${app.learner.lastName}`
          .toLowerCase()
          .includes(appSearch.toLowerCase()) || app.id.toLowerCase().includes(appSearch.toLowerCase())
      
      const matchesStatus =
        appStatusFilter === 'all' || app.status.toLowerCase() === appStatusFilter.toLowerCase()

      return matchesSearch && matchesStatus
    })
  }, [applications, appSearch, appStatusFilter])

  // Run placement engine action handler
  function handleRunPlacement() {
    const result = runPlacementEngine()
    toast.success(
      `Placement Run Complete: Placed: ${result.placed}, Waitlisted: ${result.waitlisted}, Exceptions Raised: ${result.exceptions}`,
      { duration: 6000 }
    )
  }

  // Handle local change in capacity input field
  function handleLocalCapacityChange(grade: string, val: string) {
    const num = Math.max(0, parseInt(val) || 0)
    setTempCapacities((prev) => ({ ...prev, [`${selectedSchoolId}-${grade}`]: num }))
  }

  // Save new capacity to state store
  function saveCapacity(grade: string) {
    const key = `${selectedSchoolId}-${grade}`
    const capacityVal = tempCapacities[key] ?? activeSchool?.grades[grade]?.capacity ?? 0
    configureCapacity(selectedSchoolId, grade, capacityVal)
    toast.success(`Updated capacity for ${activeSchool?.name} (${grade}) to ${capacityVal}`)
  }

  return (
    <PortalShell
      role="directorate"
      roleLabel="Regional Directorate Portal"
      tabs={TABS}
      active={tab}
      onTabChange={setTab}
    >
      {/* Tab: Dashboard */}
      {tab === 'dashboard' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Directorate Dashboard</h1>
            <p className="text-sm text-muted-foreground">
              Overview of the regional placement system and automation triggers.
            </p>
          </div>

          {/* Stat Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard title="Total Applications" value={totalApps} tone="info" />
            <StatCard title="Pending Placement" value={pendingApps} tone="warning" />
            <StatCard title="Placed Learners" value={placedApps} tone="success" />
            <StatCard title="Waitlisted" value={waitlistedApps} tone="warning" />
            <StatCard title="Open Exceptions" value={openExceptions} tone="destructive" />
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Run placement engine card */}
            <Card className="border border-border/80 shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="size-5 text-primary" /> Placement Engine
                </CardTitle>
                <CardDescription>
                  Trigger the catchment-and-capacity-based allocation process for all pending applications.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-lg bg-muted/65 p-4 text-sm leading-relaxed text-muted-foreground">
                  <p className="font-semibold text-foreground mb-1">Placement Priority Protocol:</p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>Prioritizes learners who have a sibling already attending.</li>
                    <li>Matches address suburb against school catchment suburbs.</li>
                    <li>Allocates to preferred schools in order (1st, 2nd, 3rd priority).</li>
                    <li>Promotes to waitlist or flags exceptions if capacity limits are hit.</li>
                  </ul>
                </div>
                <Button onClick={handleRunPlacement} size="lg" className="w-full gap-2">
                  <Play className="size-4 fill-current" /> Run Placement Engine Now
                </Button>
              </CardContent>
            </Card>

            {/* Quick exceptions summary card */}
            <Card className="border border-border/80 shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="size-5 text-destructive" /> Exception Alerts
                </CardTitle>
                <CardDescription>
                  Unassigned learners requiring manual catchment or capacity intervention.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {openExceptions === 0 ? (
                  <div className="flex h-36 flex-col items-center justify-center text-center text-muted-foreground">
                    <CheckCircle className="size-8 text-success mb-2" />
                    <p className="text-sm font-medium text-foreground">All exceptions resolved</p>
                    <p className="text-xs">No pending disputes or out-of-catchment issues.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-sm text-muted-foreground">
                      There are currently <strong>{openExceptions}</strong> unresolved application exceptions that require directorate reviews.
                    </p>
                    <Button onClick={() => setTab('exceptions')} variant="outline" className="w-full gap-2">
                      Resolve Exceptions <ArrowRight className="size-4" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Tab: Exceptions */}
      {tab === 'exceptions' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Exceptions & Disputes</h1>
            <p className="text-sm text-muted-foreground">
              Review and resolve applications flagged by the placement engine or school administrators.
            </p>
          </div>

          <div className="space-y-4">
            {exceptions.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
                No exceptions raised in the system.
              </p>
            ) : (
              <div className="grid gap-4">
                {exceptions.map((exc) => {
                  const app = applications.find((a) => a.id === exc.applicationId)
                  if (!app) return null

                  const isResolved = exc.status === 'Resolved'
                  const isResolving = resolvingId === exc.id

                  return (
                    <Card key={exc.id} className={`border border-border/80 shadow-sm ${isResolved ? 'opacity-70' : ''}`}>
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <CardTitle className="text-base flex items-center gap-2">
                              Exception case {exc.id}
                              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                                isResolved ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive'
                              }`}>
                                {exc.status}
                              </span>
                            </CardTitle>
                            <CardDescription>
                              Raised by: {exc.raisedBy} · {new Date(exc.createdAt).toLocaleDateString()}
                            </CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {/* Learner & App details */}
                        <div className="grid gap-3 rounded-lg bg-muted/65 p-3.5 text-sm sm:grid-cols-2">
                          <div>
                            <p className="font-semibold text-foreground">
                              {app.learner.firstName} {app.learner.lastName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Application ID: {app.id} · Grade: {app.learner.grade}
                            </p>
                            <p className="mt-1 text-xs">
                              <span className="font-medium text-foreground">Address:</span> {app.address.street}, {app.address.suburb}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground">PREFERENCES:</p>
                            <ol className="list-decimal pl-4 text-xs space-y-0.5 text-foreground mt-0.5">
                              {app.preferences.map((pId) => (
                                <li key={pId}>{schoolById(pId)?.name ?? pId}</li>
                              ))}
                            </ol>
                          </div>
                        </div>

                        {/* Reason */}
                        <div className="text-sm">
                          <p className="font-semibold text-foreground flex items-center gap-1.5">
                            <AlertTriangle className="size-4 text-destructive shrink-0" /> Reason for Flag:
                          </p>
                          <p className="mt-1 text-muted-foreground leading-relaxed pl-5">{exc.reason}</p>
                        </div>

                        {/* Resolve inline drawer / actions */}
                        {!isResolved && (
                          <div className="border-t border-border pt-4">
                            {!isResolving ? (
                              <Button
                                size="sm"
                                onClick={() => {
                                  setResolvingId(exc.id)
                                  setResolutionNote('')
                                }}
                              >
                                Resolve Case
                              </Button>
                            ) : (
                              <div className="space-y-3 max-w-xl">
                                <div className="space-y-1.5">
                                  <Label htmlFor={`note-${exc.id}`}>Resolution Decision Notes</Label>
                                  <Input
                                    id={`note-${exc.id}`}
                                    value={resolutionNote}
                                    onChange={(e) => setResolutionNote(e.target.value)}
                                    placeholder="Enter reason or instructions for override placement..."
                                    className="h-9"
                                  />
                                </div>
                                <div className="flex gap-2">
                                  <Button
                                    size="sm"
                                    onClick={() => {
                                      resolveException(exc.id, true, resolutionNote.trim())
                                      setResolvingId(null)
                                      toast.success('Exception resolved: Approved for manual placement queue')
                                    }}
                                    className="bg-success text-success-foreground hover:bg-success/90"
                                  >
                                    <CheckCircle className="size-4" /> Approve for Placement
                                  </Button>
                                  <Button
                                    size="sm"
                                    onClick={() => {
                                      resolveException(exc.id, false, resolutionNote.trim())
                                      setResolvingId(null)
                                      toast('Exception resolved: Application Declined')
                                    }}
                                    variant="destructive"
                                  >
                                    <XCircle className="size-4" /> Decline Application
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => setResolvingId(null)}
                                  >
                                    Cancel
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab: Capacities */}
      {tab === 'capacities' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">School Capacities</h1>
            <p className="text-sm text-muted-foreground">
              Configure maximum enrollment limits per grade for schools in the Khomas region.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {/* School Selector list */}
            <Card className="border border-border/80 shadow-sm md:col-span-1">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-1.5">
                  <SchoolIcon className="size-4 text-primary" /> Schools List
                </CardTitle>
                <CardDescription>Select a school to manage.</CardDescription>
              </CardHeader>
              <CardContent className="px-2">
                <div className="flex flex-col gap-1">
                  {schools.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => {
                        setSelectedSchoolId(s.id)
                      }}
                      className={`w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                        s.id === selectedSchoolId
                          ? 'bg-primary/10 text-primary'
                          : 'hover:bg-muted/70 text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {s.name}
                      <span className="block text-[11px] font-normal text-muted-foreground mt-0.5">
                        {s.suburb} · {s.phase}
                      </span>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Capacity grid editor */}
            <Card className="border border-border/80 shadow-sm md:col-span-2">
              <CardHeader>
                <CardTitle className="text-base">
                  Manage Class Capacity - {activeSchool?.name}
                </CardTitle>
                <CardDescription>
                  Adjust capacity ceiling for Grade classes. Changes take effect on next placement run.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {activeSchool && (
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Grade Level</TableHead>
                          <TableHead>Current Filled</TableHead>
                          <TableHead>Max Capacity Ceiling</TableHead>
                          <TableHead className="text-right">Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {GRADES.map((grade) => {
                          const gInfo = activeSchool.grades[grade]
                          if (!gInfo) return null

                          const tempKey = `${activeSchool.id}-${grade}`
                          const currentTempVal =
                            tempCapacities[tempKey] !== undefined
                              ? tempCapacities[tempKey]
                              : gInfo.capacity

                          return (
                            <TableRow key={grade}>
                              <TableCell className="font-semibold">{grade}</TableCell>
                              <TableCell className="font-mono tabular-nums">{gInfo.filled}</TableCell>
                              <TableCell className="w-40">
                                <Input
                                  type="number"
                                  min={gInfo.filled}
                                  value={currentTempVal}
                                  onChange={(e) => handleLocalCapacityChange(grade, e.target.value)}
                                  className="h-8 w-24 font-mono font-bold"
                                />
                              </TableCell>
                              <TableCell className="text-right">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => saveCapacity(grade)}
                                  disabled={currentTempVal === gInfo.capacity}
                                >
                                  Save
                                </Button>
                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Tab: Applications */}
      {tab === 'applications' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">All Applications</h1>
            <p className="text-sm text-muted-foreground">
              Search, filter, and inspect all learner applications in the placement system database.
            </p>
          </div>

          {/* Search bar & Filter */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
              <Input
                placeholder="Search by learner name or App ID..."
                value={appSearch}
                onChange={(e) => setAppSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="size-4 text-muted-foreground shrink-0" />
              <Select value={appStatusFilter} onValueChange={setAppStatusFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="submitted">Submitted</SelectItem>
                  <SelectItem value="validation">Validation</SelectItem>
                  <SelectItem value="placement">Placement</SelectItem>
                  <SelectItem value="school assigned">School Assigned</SelectItem>
                  <SelectItem value="waitlisted">Waitlisted</SelectItem>
                  <SelectItem value="exception">Exception</SelectItem>
                  <SelectItem value="accepted">Accepted</SelectItem>
                  <SelectItem value="declined">Declined</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="did not report">Did Not Report</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Applications list */}
          <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>App ID</TableHead>
                  <TableHead>Learner Name</TableHead>
                  <TableHead>Grade</TableHead>
                  <TableHead>Suburb</TableHead>
                  <TableHead>Sibling Priority</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Assigned School</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredApps.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                      No applications found matching search criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredApps.map((app) => {
                    const schoolName = app.assignedSchoolId ? schoolById(app.assignedSchoolId)?.name : null
                    const waitSchoolName = app.waitlist?.schoolId ? schoolById(app.waitlist.schoolId)?.name : null
                    return (
                      <TableRow key={app.id}>
                        <TableCell className="font-mono font-semibold">{app.id}</TableCell>
                        <TableCell className="font-medium">
                          {app.learner.firstName} {app.learner.lastName}
                        </TableCell>
                        <TableCell>{app.learner.grade}</TableCell>
                        <TableCell>{app.address.suburb}</TableCell>
                        <TableCell>
                          {app.hasSibling ? (
                            <span className="inline-flex items-center rounded-full bg-accent/15 px-2 py-0.5 text-xs font-semibold text-accent">
                              Yes
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">No</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={app.status} />
                        </TableCell>
                        <TableCell>
                          {schoolName ? (
                            <span className="font-medium text-foreground">{schoolName}</span>
                          ) : waitSchoolName ? (
                            <span className="text-xs text-warning-foreground">
                              Waitlist #{app.waitlist?.position} at {waitSchoolName}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* Tab: Reports */}
      {tab === 'reports' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Reports & Analytics</h1>
            <p className="text-sm text-muted-foreground">
              Statistical breakdown of seat capacities, waitlist lengths, and school enrollment metrics in the Khomas region.
            </p>
          </div>

          <DirectorateReports />
        </div>
      )}
    </PortalShell>
  )
}

function StatCard({
  title,
  value,
  tone,
}: {
  title: string
  value: number
  tone: 'info' | 'success' | 'warning' | 'destructive'
}) {
  const textColorClass = {
    info: 'text-primary',
    success: 'text-success',
    warning: 'text-warning-foreground',
    destructive: 'text-destructive',
  }[tone]

  return (
    <Card className="border border-border/80 shadow-sm">
      <CardHeader className="p-4 pb-2">
        <CardDescription className="text-xs font-medium uppercase tracking-wide">
          {title}
        </CardDescription>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        <p className={`text-2xl font-extrabold tabular-nums ${textColorClass}`}>{value}</p>
      </CardContent>
    </Card>
  )
}
