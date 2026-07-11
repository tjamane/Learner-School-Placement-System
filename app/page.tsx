'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  GraduationCap,
  Users,
  School as SchoolIcon,
  Building2,
  ArrowRight,
  MapPin,
} from 'lucide-react'
import { toast } from 'sonner'
import { useApp } from '@/lib/store'
import type { Role } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

const ROLES: {
  id: Role
  label: string
  icon: React.ComponentType<{ className?: string }>
  blurb: string
  demo: { email: string; password: string }
}[] = [
  {
    id: 'parent',
    label: 'Parent / Guardian',
    icon: Users,
    blurb: 'Apply for placement, track status, accept offers.',
    demo: { email: 'parent@demo.na', password: 'demo123' },
  },
  {
    id: 'school',
    label: 'School Admin',
    icon: SchoolIcon,
    blurb: 'Manage capacity, confirm attendance, flag issues.',
    demo: { email: 'admin@windhoekprimary.na', password: 'school123' },
  },
  {
    id: 'directorate',
    label: 'Directorate',
    icon: Building2,
    blurb: 'Run placement engine, resolve exceptions, view reports.',
    demo: { email: 'admin@directorate.gov.na', password: 'admin123' },
  },
]

export default function LandingPage() {
  const router = useRouter()
  const { loginParent, registerParent, loginSchool, loginDirectorate } = useApp()

  const [role, setRole] = useState<Role>('parent')
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const activeRole = ROLES.find((r) => r.id === role)!

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    let error: string | null = null
    if (role === 'parent') {
      error =
        mode === 'register'
          ? registerParent(name.trim(), email.trim(), password)
          : loginParent(email.trim(), password)
    } else if (role === 'school') {
      error = loginSchool(email.trim(), password)
    } else {
      error = loginDirectorate(email.trim(), password)
    }

    if (error) {
      toast.error(error)
      return
    }
    toast.success('Signed in successfully')
    router.push(`/${role}`)
  }

  function useDemo() {
    setMode('login')
    setEmail(activeRole.demo.email)
    setPassword(activeRole.demo.password)
  }

  return (
    <div className="min-h-dvh bg-background flex flex-col justify-between">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <GraduationCap className="size-5" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold">Khomas Placement Portal</p>
              <p className="text-xs text-muted-foreground">Regional Directorate of Education</p>
            </div>
          </div>
          <span className="hidden items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground sm:flex">
            <MapPin className="size-3.5" /> Khomas Region, Namibia
          </span>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          {/* Center Auth Card */}
          <div className="rounded-2xl border border-border bg-card p-8 shadow-md">
            <div className="flex flex-col items-center text-center mb-6">
              <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary mb-3">
                <GraduationCap className="size-6" />
              </div>
              <h2 className="text-xl font-bold">Sign in to your portal</h2>
              <p className="mt-1 text-sm text-muted-foreground">Choose your role to continue.</p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {ROLES.map((r) => {
                const Icon = r.icon
                const isActive = r.id === role
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setRole(r.id)
                      setMode('login')
                      setEmail('')
                      setPassword('')
                    }}
                    className={cn(
                      'flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center transition-colors',
                      isActive
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/40',
                    )}
                  >
                    <Icon
                      className={cn('size-5', isActive ? 'text-primary' : 'text-muted-foreground')}
                    />
                    <span className="text-[11px] font-medium leading-tight">{r.label}</span>
                  </button>
                )
              })}
            </div>

            <p className="mt-3 text-xs text-muted-foreground text-center">{activeRole.blurb}</p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {role === 'parent' && mode === 'register' && (
                <div className="space-y-1.5">
                  <Label htmlFor="name">Full name</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Maria Amupolo"
                    required
                  />
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.na"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>

              <Button type="submit" className="w-full">
                {role === 'parent' && mode === 'register' ? 'Create account' : 'Sign in'}
                <ArrowRight className="size-4" />
              </Button>
            </form>

            <div className="mt-5 flex items-center justify-between text-xs border-t border-border pt-4">
              {role === 'parent' ? (
                <button
                  type="button"
                  className="font-medium text-primary hover:underline"
                  onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
                >
                  {mode === 'login' ? 'New parent? Register here' : 'Have an account? Sign in'}
                </button>
              ) : (
                <span className="text-muted-foreground">Accounts are pre-provisioned.</span>
              )}
              <button
                type="button"
                className="font-medium text-muted-foreground hover:text-foreground hover:underline"
                onClick={useDemo}
              >
                Use demo login
              </button>
            </div>

            <div className="mt-3 rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground text-center">
              <span className="font-semibold text-foreground">Demo credentials:</span>{' '}
              {activeRole.demo.email} / {activeRole.demo.password}
            </div>
          </div>
        </div>
      </div>

      <footer className="border-t border-border py-4 text-center text-xs text-muted-foreground bg-card">
        &copy; {new Date().getFullYear()} Regional Directorate of Education, Khomas Region. All rights reserved.
      </footer>
    </div>
  )
}
