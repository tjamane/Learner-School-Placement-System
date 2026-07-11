import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { STATUS_TIMELINE, type ApplicationStatus } from '@/lib/types'

// map any status onto the linear tracking timeline
function stageIndex(status: ApplicationStatus): number {
  switch (status) {
    case 'Submitted':
      return 0
    case 'Validation':
      return 1
    case 'Placement':
    case 'Exception':
    case 'Waitlisted':
      return 2
    case 'School Assigned':
      return 3
    case 'Accepted':
    case 'Confirmed':
      return 4
    case 'Declined':
    case 'Did Not Report':
      return 3
    default:
      return 0
  }
}

export function StatusTimeline({ status }: { status: ApplicationStatus }) {
  const current = stageIndex(status)
  const isBlocked = status === 'Exception' || status === 'Declined' || status === 'Did Not Report'

  return (
    <ol className="flex items-start justify-between gap-1">
      {STATUS_TIMELINE.map((label, i) => {
        const done = i < current
        const active = i === current
        return (
          <li key={label} className="flex flex-1 flex-col items-center text-center">
            <div className="flex w-full items-center">
              <span
                className={cn(
                  'h-0.5 flex-1',
                  i === 0 ? 'opacity-0' : done ? 'bg-primary' : 'bg-border',
                )}
              />
              <span
                className={cn(
                  'flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors',
                  done && 'border-primary bg-primary text-primary-foreground',
                  active && !isBlocked && 'border-primary bg-primary/10 text-primary',
                  active && isBlocked && 'border-destructive bg-destructive/10 text-destructive',
                  !done && !active && 'border-border bg-card text-muted-foreground',
                )}
              >
                {done ? <Check className="size-3.5" /> : i + 1}
              </span>
              <span
                className={cn(
                  'h-0.5 flex-1',
                  i === STATUS_TIMELINE.length - 1
                    ? 'opacity-0'
                    : i < current
                      ? 'bg-primary'
                      : 'bg-border',
                )}
              />
            </div>
            <span
              className={cn(
                'mt-2 text-[11px] leading-tight',
                active ? 'font-semibold text-foreground' : 'text-muted-foreground',
              )}
            >
              {label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
