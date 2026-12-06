'use client'

import { Sparklines, SparklinesLine, SparklinesSpots } from 'react-sparklines'

type Props = {
  data: number[]
  color?: string
}

export function MetricSparkline({ data, color = '#8b5cf6' }: Props) {
  // If no data or empty array, render nothing to avoid react-sparklines returning null
  if (!data || data.length === 0) {
    return null
  }

  // If all zeros, show flat line in muted color (no spots)
  const hasData = data.some(d => d > 0)

  // react-sparklines uses React.cloneElement on children. To avoid passing
  // null/false children (which can break with cloneElement), we render
  // different component trees based on the condition.
  if (hasData) {
    return (
      <Sparklines data={data} width={80} height={20} margin={2}>
        <SparklinesLine
          color={color}
          style={{ fill: 'none', strokeWidth: 1.5 }}
        />
        <SparklinesSpots size={2} spotColors={{ '-1': color }} />
      </Sparklines>
    )
  }

  return (
    <Sparklines data={data} width={80} height={20} margin={2}>
      <SparklinesLine
        color="#d1d5db"
        style={{ fill: 'none', strokeWidth: 1.5 }}
      />
    </Sparklines>
  )
}
