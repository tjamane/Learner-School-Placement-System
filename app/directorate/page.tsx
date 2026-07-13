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
  HeartHandshake,
  Gavel,
  X,
  Check,
} from 'lucide-react'
import { toast } from 'sonner'
import { useApp } from '@/lib/store'
import { GRADES } from '@/lib/data'
import { SEN_CATEGORIES } from '@/lib/types'
import type { SenCategory, DisputeCase } from '@/lib/types'
import { PortalShell } from '@/components/portal-shell'
import { StatusBadge } from '@/components/status-badge'
import { DirectorateReports } from '@/components/directorate/reports'
import { CapacityBar } from '@/components/capacity-bar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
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
  { id: 'escalations', label: 'Escalations', icon: Gavel },
  { id: 'capacities', label: 'School Capacities', icon: Sliders },
  { id: 'sen', label: 'SEN Overview', icon: HeartHandshake },
  { id: 'applications', label: 'All Applications', icon: ClipboardList },
  { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
]

// Circuit mapping (school id -> circuit name)
const SCHOOL_CIRCUIT: Record<string, string> = {
  'windhoek-primary': 'Windhoek Central',
  'eros-primary': 'Windhoek Central',
  'delta-primary': 'Pioneerspark',
  'khomasdal-primary': 'Khomasdal',
  'windhoek-high': 'Olympia',
}
const CIRCUITS = ['All', 'Windhoek Central', 'Pioneerspark', 'Khomasdal', 'Olympia']

const TODAY_D = '2026-07-13'

function getDispSlaStatus(disp: DisputeCase): 'On Track' | 'At Risk' | 'Breach' {
  if (disp.status === 'Resolved') return 'On Track'
  const target = new Date(disp.targetResolution)
  const today = new Date(TODAY_D)
  const diffDays = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  if (diffDays < 0) return 'Breach'
  if (diffDays <= 2) return 'At Risk'
  return 'On Track'
}

function DispSlaChip({ status }: { status: 'On Track' | 'At Risk' | 'Breach' }) {
  const cls =
    status === 'Breach'
      ? 'bg-destructive/10 text-destructive'
      : status === 'At Risk'
      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
      : 'bg-success/15 text-success'
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${cls}`}>
      <span className="size-1.5 rounded-full bg-current" />
      {status === 'Breach' ? '⚠ SLA Breach' : status}
    </span>
  )
}

export default function DirectoratePortal() {
  const {
    applications,
    exceptions,
    disputes,
    schools,
    runPlacementEngine,
    resolveException,
    configureCapacity,
    schoolById,
    updateDisputeNotes,
    assignDisputeOfficer,
    resolveDispute,
  } = useApp()

  const [tab, setTab] = useState('dashboard')

  // Search & Filter state for Applications tab
  const [appSearch, setAppSearch] = useState('')
  const [appStatusFilter, setAppStatusFilter] = useState('all')

  // SEN filter state
  const [senCategoryFilter, setSenCategoryFilter] = useState<'all' | SenCategory>('all')

  // Selected school for Capacities editor tab
  const [selectedSchoolId, setSelectedSchoolId] = useState(schools[0]?.id ?? '')

  // Escalations filter state
  const [escalationTierFilter, setEscalationTierFilter] = useState<'All' | 'School' | 'Directorate'>('All')
  const [escalationCircuitFilter, setEscalationCircuitFilter] = useState('All')
  const [selectedEscalation, setSelectedEscalation] = useState<DisputeCase | null>(null)
  const [escEditNotes, setEscEditNotes] = useState('')
  const [escEditOfficer, setEscEditOfficer] = useState('')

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

  // ── SEN computations ─────────────────────────────────────────────────────
  const senApps = useMemo(
    () => applications.filter((a) => a.sen?.hasSen === true),
    [applications],
  )

  const filteredSenApps = useMemo(() => {
    if (senCategoryFilter === 'all') return senApps
    return senApps.filter((a) => a.sen?.category === senCategoryFilter)
  }, [senApps, senCategoryFilter])

  const senPlaced = useMemo(
    () =>
      senApps.filter((a) =>
        ['School Assigned', 'Accepted', 'Confirmed'].includes(a.status),
      ).length,
    [senApps],
  )

  const senWaitlisted = useMemo(
    () => senApps.filter((a) => a.status === 'Waitlisted').length,
    [senApps],
  )

  const senExceptions = useMemo(
    () => senApps.filter((a) => a.status === 'Exception').length,
    [senApps],
  )

  // Filtered escalation/disputes list
  const filteredEscalations = useMemo(() => {
    return disputes.filter((d) => {
      const matchesTier = escalationTierFilter === 'All' || d.level === escalationTierFilter
      const circuit = d.targetSchoolId ? (SCHOOL_CIRCUIT[d.targetSchoolId] ?? 'Unknown') : 'Unknown'
      const matchesCircuit = escalationCircuitFilter === 'All' || circuit === escalationCircuitFilter
      return matchesTier && matchesCircuit
    })
  }, [disputes, escalationTierFilter, escalationCircuitFilter])

  const openDisputes = disputes.filter((d) => d.status === 'Open').length
  const breachDisputes = disputes.filter((d) => getDispSlaStatus(d) === 'Breach').length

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

      {/* Tab: SEN Overview */}
      {tab === 'sen' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <HeartHandshake className="size-6 text-violet-600" />
              SEN Overview
            </h1>
            <p className="text-sm text-muted-foreground">
              Region-wide view of Special Educational Needs applications, placements, and school capacity quotas.
            </p>
          </div>

          {/* Summary cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SenStatCard title="Total SEN Applications" value={senApps.length} />
            <SenStatCard title="SEN Placed / Assigned" value={senPlaced} tone="success" />
            <SenStatCard title="SEN Waitlisted" value={senWaitlisted} tone="warning" />
            <SenStatCard title="SEN Exceptions" value={senExceptions} tone="destructive" />
          </div>

          {/* Category filter + table */}
          <Card className="border border-border/80 shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-base">SEN Applications</CardTitle>
                  <CardDescription>Filtered by SEN category across all schools in the region.</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Filter className="size-4 text-muted-foreground shrink-0" />
                  <Select
                    value={senCategoryFilter}
                    onValueChange={(v) => setSenCategoryFilter(v as 'all' | SenCategory)}
                  >
                    <SelectTrigger className="w-[200px]">
                      <SelectValue placeholder="All categories" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Categories</SelectItem>
                      {SEN_CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>App ID</TableHead>
                      <TableHead>Learner</TableHead>
                      <TableHead>Grade</TableHead>
                      <TableHead>SEN Category</TableHead>
                      <TableHead>Document</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Assigned School</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredSenApps.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                          No SEN applications found{senCategoryFilter !== 'all' ? ` for category: ${senCategoryFilter}` : ''}.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredSenApps.map((app) => {
                        const assignedSchool = app.assignedSchoolId ? schoolById(app.assignedSchoolId)?.name : null
                        const waitSchool = app.waitlist?.schoolId ? schoolById(app.waitlist.schoolId)?.name : null
                        return (
                          <TableRow key={app.id}>
                            <TableCell className="font-mono font-semibold text-xs">{app.id}</TableCell>
                            <TableCell className="font-medium">
                              {app.learner.firstName} {app.learner.lastName}
                            </TableCell>
                            <TableCell>{app.learner.grade}</TableCell>
                            <TableCell>
                              <span className="inline-flex items-center rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-semibold text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
                                {app.sen?.category ?? '—'}
                              </span>
                            </TableCell>
                            <TableCell>
                              {app.sen?.supportingDocument ? (
                                <span className="inline-flex items-center gap-1 text-xs text-success font-medium">
                                  <CheckCircle className="size-3" /> Attached
                                </span>
                              ) : (
                                <span className="text-xs text-muted-foreground">None</span>
                              )}
                            </TableCell>
                            <TableCell><StatusBadge status={app.status} /></TableCell>
                            <TableCell>
                              {assignedSchool ? (
                                <span className="font-medium text-foreground text-sm">{assignedSchool}</span>
                              ) : waitSchool ? (
                                <span className="text-xs text-warning-foreground">Waitlist #{app.waitlist?.position} – {waitSchool}</span>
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
            </CardContent>
          </Card>

          {/* SEN Capacity roll-up per school */}
          <Card className="border border-border/80 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <SchoolIcon className="size-4 text-violet-600" /> SEN Capacity Roll-up by School
              </CardTitle>
              <CardDescription>
                Reserved SEN places vs. filled SEN seats across all schools and grades in the Khomas region.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>School</TableHead>
                      <TableHead>Grade</TableHead>
                      <TableHead>General Filled / Cap</TableHead>
                      <TableHead>SEN Filled / Quota</TableHead>
                      <TableHead className="w-48">Utilisation</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {schools.flatMap((school) =>
                      GRADES.filter((g) => school.grades[g]).map((g) => {
                        const gradeInfo = school.grades[g]
                        // Compute live SEN filled from applications
                        const liveSenFilled = applications.filter(
                          (a) =>
                            a.assignedSchoolId === school.id &&
                            a.learner.grade === g &&
                            a.sen?.hasSen === true &&
                            !['Did Not Report', 'Declined'].includes(a.status),
                        ).length
                        return (
                          <TableRow key={`${school.id}-${g}`}>
                            <TableCell className="font-medium">
                              {school.name}
                              <span className="block text-[11px] text-muted-foreground font-normal">{school.suburb}</span>
                            </TableCell>
                            <TableCell>{g}</TableCell>
                            <TableCell className="font-mono tabular-nums">
                              {gradeInfo.filled}/{gradeInfo.capacity}
                            </TableCell>
                            <TableCell>
                              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                <span className="size-2 rounded-full bg-violet-500 inline-block" />
                                {liveSenFilled}/{gradeInfo.senCapacity ?? 0}
                              </span>
                            </TableCell>
                            <TableCell>
                              <CapacityBar
                                filled={gradeInfo.filled}
                                capacity={gradeInfo.capacity}
                                senFilled={liveSenFilled}
                                senCapacity={gradeInfo.senCapacity}
                              />
                            </TableCell>
                          </TableRow>
                        )
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ── Tab: Escalations Dashboard ── */}
      {tab === 'escalations' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Escalations Dashboard</h1>
            <p className="text-sm text-muted-foreground">
              Region-wide disputes and appeals, including SLA breach tracking and officer assignments.
            </p>
          </div>

          {/* Summary chips */}
          <div className="flex flex-wrap gap-3">
            <div className="rounded-xl border border-border bg-card px-4 py-3 shadow-sm text-center min-w-[110px]">
              <p className="text-xs text-muted-foreground">Total Disputes</p>
              <p className="text-2xl font-extrabold text-primary tabular-nums">{disputes.length}</p>
            </div>
            <div className="rounded-xl border border-border bg-card px-4 py-3 shadow-sm text-center min-w-[110px]">
              <p className="text-xs text-muted-foreground">Open</p>
              <p className="text-2xl font-extrabold text-amber-600 tabular-nums">{openDisputes}</p>
            </div>
            <div className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 shadow-sm text-center min-w-[110px]">
              <p className="text-xs text-muted-foreground">SLA Breaches</p>
              <p className="text-2xl font-extrabold text-destructive tabular-nums">{breachDisputes}</p>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-3 items-end">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">Filter by Tier</label>
              <select
                value={escalationTierFilter}
                onChange={(e) => setEscalationTierFilter(e.target.value as any)}
                className="rounded-lg border border-border bg-card px-3 py-2 text-sm"
              >
                <option value="All">All Tiers</option>
                <option value="School">School</option>
                <option value="Directorate">Directorate</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">Filter by Circuit</label>
              <select
                value={escalationCircuitFilter}
                onChange={(e) => setEscalationCircuitFilter(e.target.value)}
                className="rounded-lg border border-border bg-card px-3 py-2 text-sm"
              >
                {CIRCUITS.map((c) => (
                  <option key={c} value={c}>{c === 'All' ? 'All Circuits' : c}</option>
                ))}
              </select>
            </div>
          </div>

          {filteredEscalations.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No disputes match the selected filters.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ref</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Tier</TableHead>
                    <TableHead>Circuit</TableHead>
                    <TableHead>Opened</TableHead>
                    <TableHead>Target</TableHead>
                    <TableHead>Officer</TableHead>
                    <TableHead>SLA</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEscalations.map((disp) => {
                    const sla = getDispSlaStatus(disp)
                    const circuit = disp.targetSchoolId
                      ? (SCHOOL_CIRCUIT[disp.targetSchoolId] ?? 'Unknown')
                      : 'Unknown'
                    return (
                      <TableRow
                        key={disp.id}
                        className={sla === 'Breach' ? 'bg-destructive/5' : undefined}
                      >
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
                        <TableCell className="text-xs">{circuit}</TableCell>
                        <TableCell className="text-xs">{disp.opened}</TableCell>
                        <TableCell className="text-xs">{disp.targetResolution}</TableCell>
                        <TableCell className="text-xs">{disp.officer}</TableCell>
                        <TableCell><DispSlaChip status={sla} /></TableCell>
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
                              setSelectedEscalation(disp)
                              setEscEditNotes(disp.resolutionNotes)
                              setEscEditOfficer(disp.officer)
                            }}
                          >
                            Open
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

      {/* Case drill-down modal */}
      {selectedEscalation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-card border border-border shadow-xl p-6 space-y-5">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-bold">Case: {selectedEscalation.reference}</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {selectedEscalation.id} · Opened {selectedEscalation.opened} · Target: {selectedEscalation.targetResolution}
                </p>
              </div>
              <button
                onClick={() => setSelectedEscalation(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-muted-foreground">Type</span>
                <p className="font-semibold mt-0.5">{selectedEscalation.type}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Level</span>
                <p className="font-semibold mt-0.5">{selectedEscalation.level}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Circuit</span>
                <p className="font-semibold mt-0.5">
                  {selectedEscalation.targetSchoolId
                    ? (SCHOOL_CIRCUIT[selectedEscalation.targetSchoolId] ?? 'Unknown')
                    : 'Unknown'}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">SLA</span>
                <div className="mt-0.5"><DispSlaChip status={getDispSlaStatus(selectedEscalation)} /></div>
              </div>
            </div>

            <div className="rounded-lg bg-muted/60 p-3 text-xs">
              <p className="font-semibold text-foreground">Description</p>
              <p className="text-muted-foreground mt-1 leading-relaxed">{selectedEscalation.description}</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground block">Assigned Officer</label>
              <Input
                value={escEditOfficer}
                onChange={(e) => setEscEditOfficer(e.target.value)}
                placeholder="Enter officer name..."
                className="text-sm"
                disabled={selectedEscalation.status === 'Resolved'}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground block">Resolution Notes</label>
              <Textarea
                value={escEditNotes}
                onChange={(e) => setEscEditNotes(e.target.value)}
                placeholder="Enter resolution notes..."
                rows={3}
                disabled={selectedEscalation.status === 'Resolved'}
                className="text-sm resize-none"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                size="sm"
                variant="outline"
                disabled={selectedEscalation.status === 'Resolved'}
                onClick={() => {
                  if (escEditOfficer.trim()) assignDisputeOfficer(selectedEscalation.id, escEditOfficer.trim())
                  updateDisputeNotes(selectedEscalation.id, escEditNotes)
                  toast.success('Case updated.')
                }}
              >
                Save Changes
              </Button>
              {selectedEscalation.status === 'Open' && (
                <Button
                  size="sm"
                  onClick={() => {
                    if (escEditOfficer.trim()) assignDisputeOfficer(selectedEscalation.id, escEditOfficer.trim())
                    resolveDispute(selectedEscalation.id, escEditNotes)
                    toast.success('Case resolved.')
                    setSelectedEscalation(null)
                  }}
                >
                  <Check className="size-3.5 mr-1" /> Resolve Case
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </PortalShell>
  )
}

function SenStatCard({
  title,
  value,
  tone = 'violet',
}: {
  title: string
  value: number
  tone?: 'violet' | 'success' | 'warning' | 'destructive'
}) {
  const styles = {
    violet: 'border-violet-200 bg-violet-50 text-violet-600 dark:border-violet-800/40 dark:bg-violet-950/20 dark:text-violet-300',
    success: 'border-success/20 bg-success/5 text-success',
    warning: 'border-warning/30 bg-warning/5 text-warning-foreground',
    destructive: 'border-destructive/20 bg-destructive/5 text-destructive',
  }[tone]
  return (
    <Card className={`border shadow-sm ${styles}`}>
      <CardHeader className="p-4 pb-2">
        <CardDescription className="text-xs font-medium uppercase tracking-wide">{title}</CardDescription>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        <p className="text-2xl font-extrabold tabular-nums">{value}</p>
      </CardContent>
    </Card>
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
