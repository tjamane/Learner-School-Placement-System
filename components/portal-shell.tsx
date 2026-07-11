'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { GraduationCap, LogOut } from 'lucide-react'
import { useApp } from '@/lib/store'
import type { Role } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface Tab {
  id: string
  label: string
  icon: React.ComponentType<{ className?: string }>
}

export function PortalShell({
  role,
  roleLabel,
  tabs,
  active,
  onTabChange,
  children,
}: {
  role: Role
  roleLabel: string
  tabs: Tab[]
  active: string
  onTabChange: (id: string) => void
  children: React.ReactNode
}) {
  const { session, logout } = useApp()
  const router = useRouter()

  useEffect(() => {
    if (!session || session.role !== role) {
      router.replace('/')
    }
  }, [session, role, router])

  if (!session || session.role !== role) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-muted-foreground">
        Redirecting…
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <GraduationCap className="size-5" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold text-foreground">Khomas Placement</p>
              <p className="text-xs text-muted-foreground">{roleLabel}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-foreground">{session.name}</p>
              <p className="text-xs text-muted-foreground">{session.email}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                logout()
                router.replace('/')
              }}
            >
              <LogOut className="size-4" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>
        <nav className="mx-auto max-w-6xl overflow-x-auto px-2">
          <ul className="flex gap-1">
            {tabs.map((tab) => {
              const Icon = tab.icon
              const isActive = tab.id === active
              return (
                <li key={tab.id}>
                  <button
                    type="button"
                    onClick={() => onTabChange(tab.id)}
                    className={cn(
                      'flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'border-primary text-primary'
                        : 'border-transparent text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <Icon className="size-4" />
                    {tab.label}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  )
}
