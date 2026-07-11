import { cn } from '@/lib/utils'

export function CapacityBar({
  filled,
  capacity,
  label,
}: {
  filled: number
  capacity: number
  label?: string
}) {
  const pct = capacity === 0 ? 0 : Math.min(100, Math.round((filled / capacity) * 100))
  const full = filled >= capacity
  const nearlyFull = pct >= 85 && !full
  return (
    <div className="w-full">
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-medium text-foreground">{label}</span>
        <span className="tabular-nums text-muted-foreground">
          {filled}/{capacity}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            'h-full rounded-full transition-all',
            full ? 'bg-destructive' : nearlyFull ? 'bg-warning' : 'bg-primary',
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
