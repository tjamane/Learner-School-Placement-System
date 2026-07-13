export type Role = 'parent' | 'school' | 'directorate'

export type ApplicationStatus =
  | 'Submitted'
  | 'Validation'
  | 'Placement'
  | 'School Assigned'
  | 'Waitlisted'
  | 'Exception'
  | 'Accepted'
  | 'Declined'
  | 'Confirmed'
  | 'Did Not Report'

export const STATUS_TIMELINE: ApplicationStatus[] = [
  'Submitted',
  'Validation',
  'Placement',
  'School Assigned',
  'Accepted',
]

// ─── SEN ─────────────────────────────────────────────────────────────────────

export type SenCategory =
  | 'Visual'
  | 'Hearing'
  | 'Physical'
  | 'Intellectual'
  | 'Autism Spectrum'
  | 'Other'

export const SEN_CATEGORIES: SenCategory[] = [
  'Visual',
  'Hearing',
  'Physical',
  'Intellectual',
  'Autism Spectrum',
  'Other',
]

export interface SenInfo {
  hasSen: boolean
  category?: SenCategory
  /** dummy filename stored on submission, e.g. "sen-supporting-document.pdf" */
  supportingDocument?: string
}

// ─── School ───────────────────────────────────────────────────────────────────

export interface School {
  id: string
  name: string
  phase: 'Primary' | 'Combined' | 'Secondary'
  suburb: string
  town: string
  /** suburbs that fall within this school's catchment zone */
  catchment: string[]
  /** capacity and current filled seats per grade (includes optional SEN quota) */
  grades: Record<
    string,
    {
      capacity: number
      filled: number
      senCapacity?: number
      senFilled?: number
    }
  >
}

export interface Learner {
  firstName: string
  lastName: string
  dob: string
  gender: 'Male' | 'Female'
  nationality: string
  grade: string
}

export interface Guardian {
  name: string
  idNumber: string
  phone: string
  email: string
  relationship: string
}

export interface Address {
  street: string
  houseNumber: string
  suburb: string
  town: string
  region: string
}

export type DocumentStatus =
  | 'Pending Review'
  | 'Verified'
  | 'Flagged'
  | 'Alternative – Needs Manual Verification'

export interface DocumentReview {
  status: DocumentStatus
  comment: string
}

export interface Application {
  id: string
  learner: Learner
  guardian: Guardian
  address: Address
  /** ordered list of preferred school ids (max 3) */
  preferences: string[]
  documents: string[]
  documentReviews?: Record<string, DocumentReview>
  hasSibling: boolean
  /** SEN information collected during the application wizard */
  sen?: SenInfo
  submittedAt: number
  status: ApplicationStatus
  assignedSchoolId: string | null
  waitlist: { schoolId: string; position: number } | null
  /** owning parent account email */
  ownerEmail: string
}


export interface Notification {
  id: string
  applicationId: string
  ownerEmail: string
  channel: 'SMS' | 'Email'
  message: string
  createdAt: number
  read: boolean
}

export interface ExceptionCase {
  id: string
  applicationId: string
  reason: string
  raisedBy: string
  status: 'Open' | 'Resolved'
  createdAt: number
}

export interface ParentAccount {
  name: string
  email: string
  password: string
}

export type DisputeType = 'Catchment' | 'Proof of Residence' | 'Placement Decision' | 'Other'

export interface DisputeCase {
  id: string
  reference: string // Application ID
  type: DisputeType
  description: string
  level: 'School' | 'Directorate'
  officer: string
  opened: string // YYYY-MM-DD
  targetResolution: string // YYYY-MM-DD
  resolutionNotes: string
  status: 'Open' | 'Resolved'
  targetSchoolId: string | null
  documentName?: string
}

