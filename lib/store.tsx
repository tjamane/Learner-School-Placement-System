'use client'

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  DIRECTORATE_ACCOUNT,
  SCHOOL_ACCOUNTS,
  SCHOOLS,
  SEED_APPLICATIONS,
  SEED_EXCEPTIONS,
  SEED_NOTIFICATIONS,
  SEED_PARENTS,
  SEED_DISPUTES,
} from './data'
import type {
  Application,
  ApplicationStatus,
  ExceptionCase,
  Notification,
  ParentAccount,
  Role,
  School,
  DocumentStatus,
  DocumentReview,
  SenInfo,
  DisputeCase,
} from './types'

export interface Session {
  role: Role
  email: string
  name: string
  schoolId?: string
}

interface NewApplicationInput {
  learner: Application['learner']
  guardian: Application['guardian']
  address: Application['address']
  preferences: string[]
  documents: string[]
  hasSibling: boolean
  sen?: SenInfo
}

interface AppState {
  session: Session | null
  parents: ParentAccount[]
  schools: School[]
  applications: Application[]
  notifications: Notification[]
  exceptions: ExceptionCase[]
  disputes: DisputeCase[]
}

interface AppContextValue extends AppState {
  loginParent: (email: string, password: string) => string | null
  registerParent: (name: string, email: string, password: string) => string | null
  loginSchool: (email: string, password: string) => string | null
  loginDirectorate: (email: string, password: string) => string | null
  logout: () => void
  submitApplication: (input: NewApplicationInput) => string
  runPlacementEngine: () => { placed: number; waitlisted: number; exceptions: number }
  acceptPlacement: (appId: string) => void
  declinePlacement: (appId: string) => void
  confirmAttendance: (appId: string) => void
  markDidNotReport: (appId: string) => void
  flagIssue: (appId: string, reason: string) => void
  resolveException: (excId: string, approve: boolean, note: string) => void
  configureCapacity: (schoolId: string, grade: string, capacity: number) => void
  configureSenCapacity: (schoolId: string, grade: string, senCapacity: number) => void
  markNotificationsRead: (email: string) => void
  schoolById: (id: string | null) => School | undefined
  updateDocumentReviewStatus: (appId: string, docName: string, status: DocumentStatus, comment: string) => void
  raiseDispute: (ref: string, type: DisputeCase['type'], description: string, documentName?: string) => void
  escalateDispute: (id: string) => void
  updateDisputeNotes: (id: string, notes: string) => void
  assignDisputeOfficer: (id: string, officer: string) => void
  resolveDispute: (id: string, notes?: string) => void
}

const AppContext = createContext<AppContextValue | null>(null)

let idCounter = 2000
const nextId = (prefix: string) => `${prefix}-${++idCounter}`

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v))
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => {
    const seedApps = clone(SEED_APPLICATIONS).map((app) => {
      if (!app.documentReviews) {
        app.documentReviews = {}
        app.documents.forEach((doc) => {
          const isAlternative = !['birth-certificate.pdf', 'proof-of-residence.pdf', 'school-report.pdf', 'sen-supporting-document.pdf'].includes(doc)
          app.documentReviews![doc] = {
            status: isAlternative ? 'Alternative – Needs Manual Verification' : 'Pending Review',
            comment: '',
          }
        })
      }
      return app
    })
    return {
      session: null,
      parents: clone(SEED_PARENTS),
      schools: clone(SCHOOLS),
      applications: seedApps,
      notifications: clone(SEED_NOTIFICATIONS),
      exceptions: clone(SEED_EXCEPTIONS),
      disputes: clone(SEED_DISPUTES),
    }
  })

  const schoolById = useCallback(
    (id: string | null) => state.schools.find((s) => s.id === id) ?? undefined,
    [state.schools],
  )

  const loginParent = useCallback((email: string, password: string) => {
    let error: string | null = 'Invalid email or password.'
    setState((prev) => {
      const account = prev.parents.find(
        (p) => p.email.toLowerCase() === email.toLowerCase() && p.password === password,
      )
      if (!account) return prev
      error = null
      return {
        ...prev,
        session: { role: 'parent', email: account.email, name: account.name },
      }
    })
    return error
  }, [])

  const registerParent = useCallback((name: string, email: string, password: string) => {
    let error: string | null = null
    setState((prev) => {
      if (prev.parents.some((p) => p.email.toLowerCase() === email.toLowerCase())) {
        error = 'An account with this email already exists.'
        return prev
      }
      const account: ParentAccount = { name, email, password }
      return {
        ...prev,
        parents: [...prev.parents, account],
        session: { role: 'parent', email, name },
      }
    })
    return error
  }, [])

  const loginSchool = useCallback((email: string, password: string) => {
    let error: string | null = 'Invalid email or password.'
    setState((prev) => {
      const account = SCHOOL_ACCOUNTS[email.toLowerCase()]
      if (!account || account.password !== password) return prev
      const school = prev.schools.find((s) => s.id === account.schoolId)
      error = null
      return {
        ...prev,
        session: {
          role: 'school',
          email,
          name: school?.name ?? 'School Admin',
          schoolId: account.schoolId,
        },
      }
    })
    return error
  }, [])

  const loginDirectorate = useCallback((email: string, password: string) => {
    let error: string | null = 'Invalid email or password.'
    if (
      email.toLowerCase() === DIRECTORATE_ACCOUNT.email &&
      password === DIRECTORATE_ACCOUNT.password
    ) {
      error = null
      setState((prev) => ({
        ...prev,
        session: { role: 'directorate', email, name: 'Directorate Admin' },
      }))
    }
    return error
  }, [])

  const logout = useCallback(() => {
    setState((prev) => ({ ...prev, session: null }))
  }, [])

  const submitApplication = useCallback((input: NewApplicationInput) => {
    const id = nextId('APP')
    setState((prev) => {
      const owner = prev.session?.email ?? input.guardian.email
      const documentReviews: Record<string, DocumentReview> = {}
      input.documents.forEach((doc) => {
        const isAlternative = !['birth-certificate.pdf', 'proof-of-residence.pdf', 'school-report.pdf', 'sen-supporting-document.pdf'].includes(doc)
        documentReviews[doc] = {
          status: isAlternative ? 'Alternative – Needs Manual Verification' : 'Pending Review',
          comment: '',
        }
      })
      const application: Application = {
        id,
        ...input,
        sen: input.sen,
        documentReviews,
        submittedAt: Date.now(),
        status: 'Submitted',
        assignedSchoolId: null,
        waitlist: null,
        ownerEmail: owner,
      }
      const notification: Notification = {
        id: nextId('N'),
        applicationId: id,
        ownerEmail: owner,
        channel: 'Email',
        message: `Application ${id} for ${input.learner.firstName} ${input.learner.lastName} (${input.learner.grade}) has been received and is awaiting validation.`,
        createdAt: Date.now(),
        read: false,
      }
      return {
        ...prev,
        applications: [application, ...prev.applications],
        notifications: [notification, ...prev.notifications],
      }
    })
    return id
  }, [])

  const runPlacementEngine = useCallback(() => {
    const result = { placed: 0, waitlisted: 0, exceptions: 0 }
    setState((prev) => {
      const schools = clone(prev.schools)
      const findSchool = (sid: string) => schools.find((s) => s.id === sid)
      const notifications: Notification[] = []
      const exceptions = [...prev.exceptions]

      const pending = prev.applications.filter((a) =>
        ['Submitted', 'Validation', 'Placement'].includes(a.status),
      )

      // priority: siblings first, then in-catchment, then submission time
      const sorted = [...pending].sort((a, b) => {
        if (a.hasSibling !== b.hasSibling) return a.hasSibling ? -1 : 1
        return a.submittedAt - b.submittedAt
      })

      const updates = new Map<string, Application>()

      for (const app of sorted) {
        const grade = app.learner.grade
        let placedSchool: string | null = null
        let waitCandidate: string | null = null

        for (const sid of app.preferences) {
          const school = findSchool(sid)
          if (!school) continue
          const inCatchment = school.catchment.includes(app.address.suburb)
          if (!inCatchment) continue
          const g = school.grades[grade]
          if (!g) continue
          if (g.filled < g.capacity) {
            g.filled += 1
            placedSchool = sid
            break
          } else if (!waitCandidate) {
            waitCandidate = sid
          }
        }

        const updated: Application = clone(app)
        if (placedSchool) {
          updated.status = 'School Assigned'
          updated.assignedSchoolId = placedSchool
          updated.waitlist = null
          result.placed += 1
          notifications.push({
            id: nextId('N'),
            applicationId: app.id,
            ownerEmail: app.ownerEmail,
            channel: 'SMS',
            message: `Congratulations! ${app.learner.firstName} has been placed at ${findSchool(placedSchool)?.name}. Please accept before the deadline.`,
            createdAt: Date.now(),
            read: false,
          })
        } else if (waitCandidate) {
          const existing = [...prev.applications, ...updates.values()].filter(
            (a) => a.waitlist?.schoolId === waitCandidate,
          ).length
          updated.status = 'Waitlisted'
          updated.assignedSchoolId = null
          updated.waitlist = { schoolId: waitCandidate, position: existing + 1 }
          result.waitlisted += 1
          notifications.push({
            id: nextId('N'),
            applicationId: app.id,
            ownerEmail: app.ownerEmail,
            channel: 'Email',
            message: `${app.learner.firstName} is waitlisted at ${findSchool(waitCandidate)?.name}, position #${existing + 1}.`,
            createdAt: Date.now(),
            read: false,
          })
        } else {
          updated.status = 'Exception'
          result.exceptions += 1
          if (!exceptions.some((e) => e.applicationId === app.id && e.status === 'Open')) {
            exceptions.push({
              id: nextId('EXC'),
              applicationId: app.id,
              reason: `No preferred school in the catchment of suburb "${app.address.suburb}".`,
              raisedBy: 'Placement Engine',
              status: 'Open',
              createdAt: Date.now(),
            })
          }
          notifications.push({
            id: nextId('N'),
            applicationId: app.id,
            ownerEmail: app.ownerEmail,
            channel: 'Email',
            message: `${app.learner.firstName}'s application needs review by the Directorate (catchment exception).`,
            createdAt: Date.now(),
            read: false,
          })
        }
        updates.set(app.id, updated)
      }

      const applications = prev.applications.map((a) => updates.get(a.id) ?? a)
      return {
        ...prev,
        schools,
        applications,
        notifications: [...notifications, ...prev.notifications],
        exceptions,
      }
    })
    return result
  }, [])

  // free a seat and promote the next waitlisted learner (if any)
  const freeSeatAndPromote = (
    schools: School[],
    applications: Application[],
    notifications: Notification[],
    schoolId: string,
    grade: string,
  ) => {
    const school = schools.find((s) => s.id === schoolId)
    if (school?.grades[grade]) {
      school.grades[grade].filled = Math.max(0, school.grades[grade].filled - 1)
    }
    const waitlisted = applications
      .filter((a) => a.status === 'Waitlisted' && a.waitlist?.schoolId === schoolId)
      .sort((a, b) => (a.waitlist!.position - b.waitlist!.position))

    if (waitlisted.length > 0) {
      const promoted = waitlisted[0]
      promoted.status = 'School Assigned'
      promoted.assignedSchoolId = schoolId
      promoted.waitlist = null
      if (school?.grades[promoted.learner.grade]) {
        school.grades[promoted.learner.grade].filled += 1
      }
      // shift remaining positions up
      waitlisted.slice(1).forEach((a) => {
        if (a.waitlist) a.waitlist.position = Math.max(1, a.waitlist.position - 1)
      })
      notifications.push({
        id: nextId('N'),
        applicationId: promoted.id,
        ownerEmail: promoted.ownerEmail,
        channel: 'SMS',
        message: `Good news! A seat opened at ${school?.name}. ${promoted.learner.firstName} has been auto-promoted from the waitlist. Please accept.`,
        createdAt: Date.now(),
        read: false,
      })
    }
  }

  const acceptPlacement = useCallback((appId: string) => {
    setState((prev) => {
      const applications = clone(prev.applications)
      const app = applications.find((a) => a.id === appId)
      if (!app) return prev
      app.status = 'Accepted'
      const school = prev.schools.find((s) => s.id === app.assignedSchoolId)
      const notification: Notification = {
        id: nextId('N'),
        applicationId: appId,
        ownerEmail: app.ownerEmail,
        channel: 'Email',
        message: `You have accepted the placement for ${app.learner.firstName} at ${school?.name}. The school will confirm attendance.`,
        createdAt: Date.now(),
        read: false,
      }
      return { ...prev, applications, notifications: [notification, ...prev.notifications] }
    })
  }, [])

  const declinePlacement = useCallback((appId: string) => {
    setState((prev) => {
      const schools = clone(prev.schools)
      const applications = clone(prev.applications)
      const notifications: Notification[] = []
      const app = applications.find((a) => a.id === appId)
      if (!app) return prev
      const freedSchool = app.assignedSchoolId
      const grade = app.learner.grade
      app.status = 'Declined'
      app.assignedSchoolId = null
      if (freedSchool) freeSeatAndPromote(schools, applications, notifications, freedSchool, grade)
      return {
        ...prev,
        schools,
        applications,
        notifications: [...notifications, ...prev.notifications],
      }
    })
  }, [])

  const confirmAttendance = useCallback((appId: string) => {
    setState((prev) => {
      const applications = clone(prev.applications)
      const app = applications.find((a) => a.id === appId)
      if (!app) return prev
      app.status = 'Confirmed'
      if (!app.assignedSchoolId && prev.session?.schoolId) {
        app.assignedSchoolId = prev.session.schoolId
        const schools = clone(prev.schools)
        const school = schools.find((s) => s.id === prev.session.schoolId)
        if (school && school.grades[app.learner.grade]) {
          school.grades[app.learner.grade].filled += 1
        }
        return { ...prev, applications, schools }
      }
      return { ...prev, applications }
    })
  }, [])

  const markDidNotReport = useCallback((appId: string) => {
    setState((prev) => {
      const schools = clone(prev.schools)
      const applications = clone(prev.applications)
      const notifications: Notification[] = []
      const app = applications.find((a) => a.id === appId)
      if (!app) return prev
      const freedSchool = app.assignedSchoolId
      const grade = app.learner.grade
      app.status = 'Did Not Report'
      app.assignedSchoolId = null
      if (freedSchool) freeSeatAndPromote(schools, applications, notifications, freedSchool, grade)
      return {
        ...prev,
        schools,
        applications,
        notifications: [...notifications, ...prev.notifications],
      }
    })
  }, [])

  const flagIssue = useCallback((appId: string, reason: string) => {
    setState((prev) => {
      const exceptions = [...prev.exceptions]
      const applications = clone(prev.applications)
      const app = applications.find((a) => a.id === appId)
      if (!app) return prev
      app.status = 'Exception'
      exceptions.push({
        id: nextId('EXC'),
        applicationId: appId,
        reason,
        raisedBy: prev.session?.name ?? 'School Admin',
        status: 'Open',
        createdAt: Date.now(),
      })
      return { ...prev, applications, exceptions }
    })
  }, [])

  const resolveException = useCallback((excId: string, approve: boolean, note: string) => {
    setState((prev) => {
      const exceptions = clone(prev.exceptions)
      const applications = clone(prev.applications)
      const exc = exceptions.find((e) => e.id === excId)
      if (!exc) return prev
      exc.status = 'Resolved'
      const app = applications.find((a) => a.id === exc.applicationId)
      const notifications: Notification[] = []
      if (app) {
        app.status = approve ? 'Placement' : 'Declined'
        notifications.push({
          id: nextId('N'),
          applicationId: app.id,
          ownerEmail: app.ownerEmail,
          channel: 'Email',
          message: approve
            ? `Directorate resolved the exception for ${app.learner.firstName}: ${note || 'approved for manual placement'}. Re-run placement to assign a school.`
            : `Directorate reviewed ${app.learner.firstName}'s application: ${note || 'declined'}.`,
          createdAt: Date.now(),
          read: false,
        })
      }
      return {
        ...prev,
        exceptions,
        applications,
        notifications: [...notifications, ...prev.notifications],
      }
    })
  }, [])

  const configureCapacity = useCallback(
    (schoolId: string, grade: string, capacity: number) => {
      setState((prev) => {
        const schools = clone(prev.schools)
        const school = schools.find((s) => s.id === schoolId)
        if (school?.grades[grade]) {
          school.grades[grade].capacity = Math.max(school.grades[grade].filled, capacity)
        }
        return { ...prev, schools }
      })
    },
    [],
  )

  const configureSenCapacity = useCallback(
    (schoolId: string, grade: string, senCapacity: number) => {
      setState((prev) => {
        const schools = clone(prev.schools)
        const school = schools.find((s) => s.id === schoolId)
        if (school?.grades[grade]) {
          school.grades[grade].senCapacity = Math.max(0, senCapacity)
        }
        return { ...prev, schools }
      })
    },
    [],
  )

  const markNotificationsRead = useCallback((email: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.ownerEmail === email ? { ...n, read: true } : n,
      ),
    }))
  }, [])

  const updateDocumentReviewStatus = useCallback(
    (appId: string, docName: string, status: DocumentStatus, comment: string) => {
      setState((prev) => {
        const applications = clone(prev.applications)
        const app = applications.find((a) => a.id === appId)
        if (!app) return prev
        if (!app.documentReviews) {
          app.documentReviews = {}
        }
        app.documentReviews[docName] = { status, comment }
        return { ...prev, applications }
      })
    },
    [],
  )

  const raiseDispute = useCallback(
    (ref: string, type: DisputeCase['type'], description: string, documentName?: string) => {
      setState((prev) => {
        const app = prev.applications.find((a) => a.id === ref)
        const targetSchoolId = app ? (app.assignedSchoolId || app.preferences[0] || null) : null
        
        // Target resolution is 7 days from now (2026-07-13 + 7 = 2026-07-20)
        const newDispute: DisputeCase = {
          id: nextId('DISP'),
          reference: ref,
          type,
          description,
          level: 'School',
          officer: 'Unassigned',
          opened: '2026-07-13',
          targetResolution: '2026-07-20',
          resolutionNotes: '',
          status: 'Open',
          targetSchoolId,
          documentName,
        }
        return {
          ...prev,
          disputes: [...prev.disputes, newDispute],
        }
      })
    },
    [],
  )

  const escalateDispute = useCallback(
    (disputeId: string) => {
      setState((prev) => {
        const disputes = clone(prev.disputes)
        const d = disputes.find((disp) => disp.id === disputeId)
        if (!d) return prev
        d.level = 'Directorate'
        return { ...prev, disputes }
      })
    },
    [],
  )

  const updateDisputeNotes = useCallback(
    (disputeId: string, notes: string) => {
      setState((prev) => {
        const disputes = clone(prev.disputes)
        const d = disputes.find((disp) => disp.id === disputeId)
        if (!d) return prev
        d.resolutionNotes = notes
        return { ...prev, disputes }
      })
    },
    [],
  )

  const assignDisputeOfficer = useCallback(
    (disputeId: string, officer: string) => {
      setState((prev) => {
        const disputes = clone(prev.disputes)
        const d = disputes.find((disp) => disp.id === disputeId)
        if (!d) return prev
        d.officer = officer
        return { ...prev, disputes }
      })
    },
    [],
  )

  const resolveDispute = useCallback(
    (disputeId: string, notes?: string) => {
      setState((prev) => {
        const disputes = clone(prev.disputes)
        const d = disputes.find((disp) => disp.id === disputeId)
        if (!d) return prev
        d.status = 'Resolved'
        if (notes !== undefined) {
          d.resolutionNotes = notes
        }
        return { ...prev, disputes }
      })
    },
    [],
  )

  const value = useMemo<AppContextValue>(
    () => ({
      ...state,
      loginParent,
      registerParent,
      loginSchool,
      loginDirectorate,
      logout,
      submitApplication,
      runPlacementEngine,
      acceptPlacement,
      declinePlacement,
      confirmAttendance,
      markDidNotReport,
      flagIssue,
      resolveException,
      configureCapacity,
      configureSenCapacity,
      markNotificationsRead,
      schoolById,
      updateDocumentReviewStatus,
      raiseDispute,
      escalateDispute,
      updateDisputeNotes,
      assignDisputeOfficer,
      resolveDispute,
    }),
    [
      state,
      loginParent,
      registerParent,
      loginSchool,
      loginDirectorate,
      logout,
      submitApplication,
      runPlacementEngine,
      acceptPlacement,
      declinePlacement,
      confirmAttendance,
      markDidNotReport,
      flagIssue,
      resolveException,
      configureCapacity,
      configureSenCapacity,
      markNotificationsRead,
      schoolById,
      updateDocumentReviewStatus,
      raiseDispute,
      escalateDispute,
      updateDisputeNotes,
      assignDisputeOfficer,
      resolveDispute,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}

export const STATUS_META: Record<
  ApplicationStatus,
  { label: string; tone: 'default' | 'success' | 'warning' | 'destructive' | 'info' }
> = {
  Submitted: { label: 'Submitted', tone: 'info' },
  Validation: { label: 'In Validation', tone: 'info' },
  Placement: { label: 'In Placement', tone: 'info' },
  'School Assigned': { label: 'School Assigned', tone: 'warning' },
  Waitlisted: { label: 'Waitlisted', tone: 'warning' },
  Exception: { label: 'Exception', tone: 'destructive' },
  Accepted: { label: 'Accepted', tone: 'success' },
  Declined: { label: 'Declined', tone: 'destructive' },
  Confirmed: { label: 'Confirmed', tone: 'success' },
  'Did Not Report': { label: 'Did Not Report', tone: 'destructive' },
}
