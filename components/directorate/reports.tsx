'use client'

import { useMemo } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from 'recharts'
import { useApp } from '@/lib/store'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'

export function DirectorateReports() {
  const { schools, applications } = useApp()

  const perSchool = useMemo(
    () =>
      schools.map((s) => {
        const placed = applications.filter(
          (a) =>
            a.assignedSchoolId === s.id &&
            ['School Assigned', 'Accepted', 'Confirmed'].includes(a.status),
        ).length
        const waitlisted = applications.filter((a) => a.waitlist?.schoolId === s.id).length
        return {
          name: s.name.replace(' School', '').replace(' Primary', ' Pr.'),
          placed,
          waitlisted,
        }
      }),
    [schools, applications],
  )

  const utilisation = useMemo(
    () =>
      schools.map((s) => {
        const totals = Object.values(s.grades).reduce(
          (acc, g) => ({ cap: acc.cap + g.capacity, filled: acc.filled + g.filled }),
          { cap: 0, filled: 0 },
        )
        return {
          name: s.name.replace(' School', '').replace(' Primary', ' Pr.'),
          utilisation: totals.cap ? Math.round((totals.filled / totals.cap) * 100) : 0,
        }
      }),
    [schools],
  )

  const statusBreakdown = useMemo(() => {
    const groups: Record<string, number> = {
      Placed: 0,
      Waitlisted: 0,
      Pending: 0,
      Exception: 0,
    }
    for (const a of applications) {
      if (['School Assigned', 'Accepted', 'Confirmed'].includes(a.status)) groups.Placed += 1
      else if (a.status === 'Waitlisted') groups.Waitlisted += 1
      else if (a.status === 'Exception') groups.Exception += 1
      else if (['Submitted', 'Validation', 'Placement'].includes(a.status)) groups.Pending += 1
    }
    return Object.entries(groups).map(([name, value]) => ({ name, value }))
  }, [applications])

  const barConfig: ChartConfig = {
    placed: { label: 'Placed', color: 'var(--chart-1)' },
    waitlisted: { label: 'Waitlisted', color: 'var(--chart-3)' },
  }
  const utilConfig: ChartConfig = {
    utilisation: { label: 'Utilisation %', color: 'var(--chart-2)' },
  }
  const pieConfig: ChartConfig = {
    Placed: { label: 'Placed', color: 'var(--chart-1)' },
    Waitlisted: { label: 'Waitlisted', color: 'var(--chart-3)' },
    Pending: { label: 'Pending', color: 'var(--chart-5)' },
    Exception: { label: 'Exception', color: 'var(--destructive)' },
  }
  const pieColors = ['var(--chart-1)', 'var(--chart-3)', 'var(--chart-5)', 'var(--destructive)']

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard title="Applications per school" description="Placed vs waitlisted learners">
        <ChartContainer config={barConfig} className="h-64 w-full">
          <BarChart data={perSchool} margin={{ left: -10 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="name"
              tickLine={false}
              axisLine={false}
              fontSize={11}
              interval={0}
              angle={-15}
              textAnchor="end"
              height={50}
            />
            <YAxis tickLine={false} axisLine={false} fontSize={11} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="placed" fill="var(--color-placed)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="waitlisted" fill="var(--color-waitlisted)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartContainer>
      </ChartCard>

      <ChartCard title="Capacity utilisation" description="Percentage of seats filled per school">
        <ChartContainer config={utilConfig} className="h-64 w-full">
          <BarChart data={utilisation} layout="vertical" margin={{ left: 20 }}>
            <CartesianGrid horizontal={false} strokeDasharray="3 3" />
            <XAxis type="number" domain={[0, 100]} tickLine={false} axisLine={false} fontSize={11} />
            <YAxis
              type="category"
              dataKey="name"
              tickLine={false}
              axisLine={false}
              width={90}
              fontSize={11}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="utilisation" fill="var(--color-utilisation)" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ChartContainer>
      </ChartCard>

      <ChartCard title="Application status breakdown" description="Across all schools">
        <ChartContainer config={pieConfig} className="mx-auto h-64 w-full">
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent />} />
            <Pie data={statusBreakdown} dataKey="value" nameKey="name" innerRadius={55} strokeWidth={2}>
              {statusBreakdown.map((entry, i) => (
                <Cell key={entry.name} fill={pieColors[i % pieColors.length]} />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          {statusBreakdown.map((s, i) => (
            <span key={s.name} className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span
                className="size-2.5 rounded-full"
                style={{ backgroundColor: pieColors[i % pieColors.length] }}
              />
              {s.name} ({s.value})
            </span>
          ))}
        </div>
      </ChartCard>

      <ChartCard title="Waitlist by school" description="Learners currently waiting">
        <ul className="space-y-3">
          {perSchool.map((s) => (
            <li key={s.name} className="flex items-center justify-between text-sm">
              <span className="text-foreground">{s.name}</span>
              <span className="font-semibold tabular-nums text-warning-foreground">
                {s.waitlisted}
              </span>
            </li>
          ))}
        </ul>
      </ChartCard>
    </div>
  )
}

function ChartCard({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <h3 className="font-semibold">{title}</h3>
      <p className="mb-3 text-xs text-muted-foreground">{description}</p>
      {children}
    </div>
  )
}
