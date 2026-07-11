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

export interface School {
  id: string
  name: string
  phase: 'Primary' | 'Combined' | 'Secondary'
  suburb: string
  town: string
  /** suburbs that fall within this school's catchment zone */
  catchment: string[]
  /** capacity and current filled seats per grade */
  grades: Record<string, { capacity: number; filled: number }>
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

export interface Application {
  id: string
  learner: Learner
  guardian: Guardian
  address: Address
  /** ordered list of preferred school ids (max 3) */
  preferences: string[]
  documents: string[]
  hasSibling: boolean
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
