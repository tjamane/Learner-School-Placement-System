import { cn } from '@/lib/utils'

export function CapacityBar({
  filled,
  capacity,
  label,
  senFilled = 0,
  senCapacity = 0,
  generalAccepted = 0,
  generalPending = 0,
  generalRemaining = 0,
  senAccepted = 0,
  senPending = 0,
  senRemaining = 0,
  variant = 'simple',
}: {
  filled: number
  capacity: number
  label?: string
  senFilled?: number
  senCapacity?: number
  generalAccepted?: number
  generalPending?: number
  generalRemaining?: number
  senAccepted?: number
  senPending?: number
  senRemaining?: number
  variant?: 'simple' | 'detailed'
}) {
  const pct = capacity === 0 ? 0 : Math.round((filled / capacity) * 100)

  // simple mode logic
  if (variant === 'simple') {
    const hasSen = senCapacity !== undefined && senCapacity > 0
    const pctCapped = capacity === 0 ? 0 : Math.min(100, Math.round((filled / capacity) * 100))
    const full = filled >= capacity
    const nearlyFull = pctCapped >= 85 && !full

    // SEN segment — expressed as % of the total capacity bar width
    const senPct = hasSen && senCapacity && capacity > 0
      ? Math.min(100, Math.round((senFilled / capacity) * 100))
      : 0

    return (
      <div className="w-full">
        {label && (
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="font-medium text-foreground">{label}</span>
            <span className="tabular-nums text-muted-foreground">
              {filled}/{capacity}
            </span>
          </div>
        )}

        {/* Main bar */}
        <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-muted">
          {/* General fill */}
          <div
            className={cn(
              'absolute left-0 top-0 h-full rounded-full transition-all',
              full ? 'bg-destructive' : nearlyFull ? 'bg-warning' : 'bg-primary',
            )}
            style={{ width: `${pctCapped}%` }}
          />
          {/* SEN fill (overlaid at the right edge of general fill) */}
          {hasSen && senPct > 0 && (
            <div
              className="absolute top-0 h-full rounded-full bg-violet-500 opacity-80 transition-all"
              style={{ left: `${pctCapped}%`, width: `${Math.min(senPct, 100 - pctCapped)}%` }}
            />
          )}
        </div>

        {/* SEN legend */}
        {hasSen && (
          <div className="mt-1.5 flex items-center gap-3 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <span className={cn(
                'inline-block size-2 rounded-full',
                full ? 'bg-destructive' : nearlyFull ? 'bg-warning' : 'bg-primary',
              )} />
              General {Math.max(0, filled - senFilled)}/{Math.max(0, capacity - senCapacity)}
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block size-2 rounded-full bg-violet-500" />
              SEN {senFilled}/{senCapacity}
            </span>
          </div>
        )}
      </div>
    )
  }

  // Detailed mode logic (renders a full card)
  const isOversubscribed = pct >= 95 || filled >= capacity
  const isNearCapacity = pct >= 80 && pct < 95 && !isOversubscribed

  let statusLabel = 'Healthy'
  let statusClass = 'bg-success/15 text-success'
  if (isOversubscribed) {
    statusLabel = 'Oversubscribed'
    statusClass = 'bg-destructive/10 text-destructive'
  } else if (isNearCapacity) {
    statusLabel = 'Near Capacity'
    statusClass = 'bg-warning/20 text-warning-foreground'
  }

  const generalCapacity = Math.max(0, capacity - senCapacity)

  // Calculate percentages inside General and SEN bars for styling
  const genAcceptedPct = generalCapacity > 0 ? Math.min(100, Math.round((generalAccepted / generalCapacity) * 100)) : 0
  const genPendingPct = generalCapacity > 0 ? Math.min(100 - genAcceptedPct, Math.round((generalPending / generalCapacity) * 100)) : 0
  
  const senAcceptedPct = senCapacity > 0 ? Math.min(100, Math.round((senAccepted / senCapacity) * 100)) : 0
  const senPendingPct = senCapacity > 0 ? Math.min(100 - senAcceptedPct, Math.round((senPending / senCapacity) * 100)) : 0

  return (
    <div className="rounded-xl border border-border/80 bg-card p-4 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-foreground">
          {label} — <span className="tabular-nums font-bold text-primary">{pct}% filled</span>
        </span>
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${statusClass}`}>
          <span className="size-1.5 rounded-full bg-current" aria-hidden />
          {statusLabel}
        </span>
      </div>

      {/* Split Capacity Bar */}
      <div className="flex items-center gap-4 w-full">
        {/* General Places progress bar */}
        {generalCapacity > 0 && (
          <div 
            className="flex-1 flex flex-col gap-1"
            style={{ flexGrow: generalCapacity }}
          >
            <div className="relative h-3 w-full rounded-full bg-muted overflow-hidden">
              <div 
                className={cn(
                  "absolute left-0 top-0 h-full rounded-full transition-all",
                  isOversubscribed ? "bg-destructive" : isNearCapacity ? "bg-warning" : "bg-primary"
                )}
                style={{ width: `${genAcceptedPct}%` }}
              />
              <div 
                className="absolute top-0 h-full rounded-full bg-amber-400 opacity-60 transition-all"
                style={{ left: `${genAcceptedPct}%`, width: `${genPendingPct}%` }}
              />
            </div>
            <span className="text-[10px] text-muted-foreground font-semibold text-center mt-0.5">
              General
            </span>
          </div>
        )}

        {/* SEN Places progress bar */}
        {senCapacity > 0 && (
          <div 
            className="flex flex-col gap-1"
            style={{ flexGrow: senCapacity }}
          >
            <div className="relative h-3 w-full rounded-full bg-muted overflow-hidden">
              <div 
                className="absolute left-0 top-0 h-full rounded-full bg-violet-600 transition-all"
                style={{ width: `${senAcceptedPct}%` }}
              />
              <div 
                className="absolute top-0 h-full rounded-full bg-violet-400 opacity-60 transition-all animate-pulse"
                style={{ left: `${senAcceptedPct}%`, width: `${senPendingPct}%` }}
              />
            </div>
            <span className="text-[10px] text-violet-600 dark:text-violet-400 font-semibold text-center mt-0.5">
              SEN
            </span>
          </div>
        )}
      </div>

      {/* Detailed Counts Legend Grid */}
      <div className="grid grid-cols-2 gap-4 pt-3 border-t border-border/40 text-xs">
        {/* General column */}
        {generalCapacity > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-foreground">
              <span className={cn(
                "size-2 rounded-full",
                isOversubscribed ? "bg-destructive" : isNearCapacity ? "bg-warning" : "bg-primary"
              )} />
              <span>General ({generalCapacity} seats)</span>
            </div>
            <div className="pl-3.5 space-y-1 text-[11px] text-muted-foreground font-medium">
              <div className="flex justify-between">
                <span>Accepted:</span>
                <span className="font-mono tabular-nums text-foreground">{generalAccepted}</span>
              </div>
              <div className="flex justify-between">
                <span>Pending:</span>
                <span className="font-mono tabular-nums text-foreground">{generalPending}</span>
              </div>
              <div className="flex justify-between border-t border-border/20 pt-1">
                <span>Remaining:</span>
                <span className="font-mono tabular-nums font-semibold text-foreground">{generalRemaining}</span>
              </div>
            </div>
          </div>
        )}

        {/* SEN column */}
        {senCapacity > 0 && (
          <div className="space-y-1.5 border-l border-border/40 pl-4">
            <div className="flex items-center gap-1.5 font-semibold text-violet-700 dark:text-violet-300">
              <span className="size-2 rounded-full bg-violet-500" />
              <span>SEN ({senCapacity} seats)</span>
            </div>
            <div className="pl-3.5 space-y-1 text-[11px] text-muted-foreground font-medium">
              <div className="flex justify-between">
                <span>Accepted:</span>
                <span className="font-mono tabular-nums text-foreground">{senAccepted}</span>
              </div>
              <div className="flex justify-between">
                <span>Pending:</span>
                <span className="font-mono tabular-nums text-foreground">{senPending}</span>
              </div>
              <div className="flex justify-between border-t border-border/20 pt-1">
                <span>Remaining:</span>
                <span className="font-mono tabular-nums font-semibold text-foreground">{senRemaining}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
