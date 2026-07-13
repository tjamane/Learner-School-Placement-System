import type {
  Application,
  ExceptionCase,
  Notification,
  ParentAccount,
  School,
  DisputeCase,
} from './types'

export const GRADES = [
  'Grade 1',
  'Grade 2',
  'Grade 3',
  'Grade 4',
  'Grade 5',
  'Grade 6',
  'Grade 7',
]

export const REGIONS = ['Khomas']

export const SUBURBS = [
  'Windhoek Central',
  'Klein Windhoek',
  'Eros',
  'Pioneerspark',
  'Khomasdal',
  'Katutura',
  'Olympia',
  'Academia',
  'Dorado Park',
  'Hochland Park',
]

const seat = (
  capacity: number,
  filled: number,
  senCapacity?: number,
  senFilled?: number,
) => ({ capacity, filled, senCapacity, senFilled })

function gradeMap(entries: Record<string, [number, number]>) {
  const out: School['grades'] = {}
  for (const g of GRADES) {
    const e = entries[g] ?? [100, 60]
    // SEN quota ≈ 10% of capacity (min 5)
    const senCap = Math.max(5, Math.round(e[0] * 0.1))
    out[g] = seat(e[0], e[1], senCap, 0)
  }
  return out
}

export const SCHOOLS: School[] = [
  {
    id: 'windhoek-primary',
    name: 'Windhoek Primary School',
    phase: 'Primary',
    suburb: 'Windhoek Central',
    town: 'Windhoek',
    catchment: ['Windhoek Central', 'Klein Windhoek', 'Eros'],
    grades: gradeMap({
      'Grade 1': [120, 118],
      'Grade 2': [100, 92],
      'Grade 3': [100, 74],
      'Grade 4': [90, 61],
    }),
  },
  {
    id: 'delta-primary',
    name: 'Delta Primary School',
    phase: 'Primary',
    suburb: 'Pioneerspark',
    town: 'Windhoek',
    catchment: ['Pioneerspark', 'Dorado Park', 'Hochland Park'],
    grades: gradeMap({
      'Grade 1': [110, 110],
      'Grade 2': [100, 88],
      'Grade 3': [100, 70],
    }),
  },
  {
    id: 'eros-primary',
    name: 'Eros Primary School',
    phase: 'Primary',
    suburb: 'Eros',
    town: 'Windhoek',
    catchment: ['Eros', 'Klein Windhoek', 'Olympia'],
    grades: gradeMap({
      'Grade 1': [100, 64],
      'Grade 2': [90, 55],
      'Grade 3': [90, 40],
    }),
  },
  {
    id: 'khomasdal-primary',
    name: 'Khomasdal Primary School',
    phase: 'Primary',
    suburb: 'Khomasdal',
    town: 'Windhoek',
    catchment: ['Khomasdal', 'Katutura', 'Academia'],
    grades: gradeMap({
      'Grade 1': [130, 96],
      'Grade 2': [120, 80],
      'Grade 3': [120, 66],
    }),
  },
  {
    id: 'windhoek-high',
    name: 'Windhoek High School',
    phase: 'Combined',
    suburb: 'Olympia',
    town: 'Windhoek',
    catchment: ['Olympia', 'Academia', 'Windhoek Central'],
    grades: gradeMap({
      'Grade 1': [90, 55],
      'Grade 2': [90, 48],
      'Grade 3': [90, 39],
    }),
  },
]

export const SCHOOL_ACCOUNTS: Record<string, { password: string; schoolId: string }> = {
  'admin@windhoekprimary.na': { password: 'school123', schoolId: 'windhoek-primary' },
  'admin@deltaprimary.na': { password: 'school123', schoolId: 'delta-primary' },
  'admin@erosprimary.na': { password: 'school123', schoolId: 'eros-primary' },
  'admin@khomasdal.na': { password: 'school123', schoolId: 'khomasdal-primary' },
  'admin@windhoekhigh.na': { password: 'school123', schoolId: 'windhoek-high' },
}

export const DIRECTORATE_ACCOUNT = {
  email: 'admin@directorate.gov.na',
  password: 'admin123',
}

export const SEED_PARENTS: ParentAccount[] = [
  { name: 'Maria Amupolo', email: 'parent@demo.na', password: 'demo123' },
  { name: 'Johannes Shikongo', email: 'j.shikongo@demo.na', password: 'demo123' },
]

const now = Date.now()
const day = 24 * 60 * 60 * 1000

export const SEED_APPLICATIONS: Application[] = [
  {
    id: 'APP-1001',
    learner: {
      firstName: 'Lukas',
      lastName: 'Amupolo',
      dob: '2019-04-12',
      gender: 'Male',
      nationality: 'Namibian',
      grade: 'Grade 1',
    },
    guardian: {
      name: 'Maria Amupolo',
      idNumber: '89042100123',
      phone: '+264 81 123 4567',
      email: 'parent@demo.na',
      relationship: 'Mother',
    },
    address: {
      street: 'Sam Nujoma Drive',
      houseNumber: '12',
      suburb: 'Windhoek Central',
      town: 'Windhoek',
      region: 'Khomas',
    },
    preferences: ['windhoek-primary', 'eros-primary', 'delta-primary'],
    documents: ['birth-certificate.pdf', 'proof-of-residence.pdf'],
    hasSibling: true,
    submittedAt: now - 6 * day,
    status: 'School Assigned',
    assignedSchoolId: 'windhoek-primary',
    waitlist: null,
    ownerEmail: 'parent@demo.na',
  },
  {
    id: 'APP-1002',
    learner: {
      firstName: 'Ndapewa',
      lastName: 'Amupolo',
      dob: '2017-09-03',
      gender: 'Female',
      nationality: 'Namibian',
      grade: 'Grade 3',
    },
    guardian: {
      name: 'Maria Amupolo',
      idNumber: '89042100123',
      phone: '+264 81 123 4567',
      email: 'parent@demo.na',
      relationship: 'Mother',
    },
    address: {
      street: 'Sam Nujoma Drive',
      houseNumber: '12',
      suburb: 'Windhoek Central',
      town: 'Windhoek',
      region: 'Khomas',
    },
    preferences: ['eros-primary', 'windhoek-primary'],
    documents: ['birth-certificate.pdf', 'sen-supporting-document.pdf'],
    hasSibling: true,
    sen: { hasSen: true, category: 'Visual', supportingDocument: 'sen-supporting-document.pdf' },
    submittedAt: now - 5 * day,
    status: 'Submitted',
    assignedSchoolId: null,
    waitlist: null,
    ownerEmail: 'parent@demo.na',
  },
  {
    id: 'APP-1003',
    learner: {
      firstName: 'Tomas',
      lastName: 'Shikongo',
      dob: '2019-01-22',
      gender: 'Male',
      nationality: 'Namibian',
      grade: 'Grade 1',
    },
    guardian: {
      name: 'Johannes Shikongo',
      idNumber: '85110200456',
      phone: '+264 85 987 6543',
      email: 'j.shikongo@demo.na',
      relationship: 'Father',
    },
    address: {
      street: 'Rehobother Road',
      houseNumber: '48',
      suburb: 'Pioneerspark',
      town: 'Windhoek',
      region: 'Khomas',
    },
    preferences: ['delta-primary', 'khomasdal-primary'],
    documents: ['birth-certificate.pdf', 'proof-of-residence.pdf'],
    hasSibling: false,
    submittedAt: now - 4 * day,
    status: 'Waitlisted',
    assignedSchoolId: null,
    waitlist: { schoolId: 'delta-primary', position: 12 },
    ownerEmail: 'j.shikongo@demo.na',
  },
  {
    id: 'APP-1004',
    learner: {
      firstName: 'Selma',
      lastName: 'Nangolo',
      dob: '2018-06-30',
      gender: 'Female',
      nationality: 'Namibian',
      grade: 'Grade 2',
    },
    guardian: {
      name: 'Rebekka Nangolo',
      idNumber: '90030300789',
      phone: '+264 81 456 7890',
      email: 'r.nangolo@demo.na',
      relationship: 'Mother',
    },
    address: {
      street: 'Independence Avenue',
      houseNumber: '5',
      suburb: 'Khomasdal',
      town: 'Windhoek',
      region: 'Khomas',
    },
    preferences: ['khomasdal-primary', 'delta-primary'],
    documents: ['birth-certificate.pdf', 'sen-supporting-document.pdf'],
    hasSibling: false,
    sen: { hasSen: true, category: 'Hearing', supportingDocument: 'sen-supporting-document.pdf' },
    submittedAt: now - 3 * day,
    status: 'Validation',
    assignedSchoolId: null,
    waitlist: null,
    ownerEmail: 'r.nangolo@demo.na',
  },
  {
    id: 'APP-1005',
    learner: {
      firstName: 'David',
      lastName: 'Kauluma',
      dob: '2019-11-08',
      gender: 'Male',
      nationality: 'Angolan',
      grade: 'Grade 1',
    },
    guardian: {
      name: 'Paulo Kauluma',
      idNumber: 'A1234567',
      phone: '+264 81 222 3344',
      email: 'p.kauluma@demo.na',
      relationship: 'Father',
    },
    address: {
      street: 'Frans Indongo Street',
      houseNumber: '77',
      suburb: 'Katutura',
      town: 'Windhoek',
      region: 'Khomas',
    },
    preferences: ['windhoek-primary', 'eros-primary'],
    documents: ['passport.pdf'],
    hasSibling: false,
    submittedAt: now - 2 * day,
    status: 'Exception',
    assignedSchoolId: null,
    waitlist: null,
    ownerEmail: 'p.kauluma@demo.na',
  },
  {
    id: 'APP-1006',
    learner: {
      firstName: 'Anna',
      lastName: 'Iipinge',
      dob: '2018-02-14',
      gender: 'Female',
      nationality: 'Namibian',
      grade: 'Grade 2',
    },
    guardian: {
      name: 'Helena Iipinge',
      idNumber: '88070500321',
      phone: '+264 85 111 2233',
      email: 'h.iipinge@demo.na',
      relationship: 'Mother',
    },
    address: {
      street: 'Nelson Mandela Avenue',
      houseNumber: '23',
      suburb: 'Eros',
      town: 'Windhoek',
      region: 'Khomas',
    },
    preferences: ['eros-primary', 'windhoek-primary'],
    documents: ['birth-certificate.pdf', 'proof-of-residence.pdf'],
    hasSibling: false,
    submittedAt: now - 6 * day,
    status: 'Confirmed',
    assignedSchoolId: 'eros-primary',
    waitlist: null,
    ownerEmail: 'h.iipinge@demo.na',
  },
]

export const SEED_NOTIFICATIONS: Notification[] = [
  {
    id: 'N-1',
    applicationId: 'APP-1001',
    ownerEmail: 'parent@demo.na',
    channel: 'SMS',
    message:
      'Congratulations! Lukas has been placed at Windhoek Primary School. Please accept before 20 January.',
    createdAt: now - 2 * day,
    read: false,
  },
  {
    id: 'N-2',
    applicationId: 'APP-1003',
    ownerEmail: 'j.shikongo@demo.na',
    channel: 'Email',
    message:
      'Tomas is waitlisted at Delta Primary School, position #12. You will be notified if a seat opens.',
    createdAt: now - 1 * day,
    read: false,
  },
]

export const SEED_EXCEPTIONS: ExceptionCase[] = [
  {
    id: 'EXC-1',
    applicationId: 'APP-1005',
    reason: 'Address suburb (Katutura) is outside the catchment of both preferred schools.',
    raisedBy: 'Placement Engine',
    status: 'Open',
    createdAt: now - 2 * day,
  },
]

export const SEED_DISPUTES: DisputeCase[] = [
  {
    id: 'DISP-3001',
    reference: 'APP-1001',
    type: 'Placement Decision',
    description: 'We prefer Eros Primary instead of Windhoek Primary due to distance.',
    level: 'School',
    officer: 'Unassigned',
    opened: '2026-07-10',
    targetResolution: '2026-07-17',
    resolutionNotes: '',
    status: 'Open',
    targetSchoolId: 'windhoek-primary',
  },
  {
    id: 'DISP-3002',
    reference: 'APP-1004',
    type: 'Proof of Residence',
    description: 'Utility bill submitted was not processed, catchment zone is correct.',
    level: 'Directorate',
    officer: 'John Smith',
    opened: '2026-07-05',
    targetResolution: '2026-07-12',
    resolutionNotes: 'Awaiting directorate catchment override.',
    status: 'Open',
    targetSchoolId: 'khomasdal-primary',
  },
]

