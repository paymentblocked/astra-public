'use client'

import { useState } from 'react'
import { Eye, DollarSign, Users } from 'lucide-react'

export type KpiMetric = 'visits' | 'revenue' | 'leads'

type KpiItem = {
  metric: KpiMetric
  title: string
  value: string
  icon: 'eye' | 'dollar' | 'users'
}

type Props = {
  items: KpiItem[]
  selected?: KpiMetric
  onSelect?: (metric: KpiMetric) => void
}

const iconMap = {
  eye: Eye,
  dollar: DollarSign,
  users: Users,
}

export function KpiCards({ items, selected: controlledSelected, onSelect }: Props) {
  const [internalSelected, setInternalSelected] = useState<KpiMetric>(items[0]?.metric ?? 'visits')
  const selected = controlledSelected ?? internalSelected
  const handleSelect = (metric: KpiMetric) => {
    setInternalSelected(metric)
    onSelect?.(metric)
  }

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {items.map((item) => {
        const Icon = iconMap[item.icon]
        const isActive = selected === item.metric

        return (
          <button
            key={item.metric}
            type="button"
            onClick={() => handleSelect(item.metric)}
            className={
              'rounded-xl border p-5 text-left transition-all cursor-pointer ' +
              (isActive
                ? 'border-black bg-white shadow-sm'
                : 'border-gray-200 bg-white hover:border-gray-300')
            }
          >
            <div className="flex items-center gap-1.5">
              <Icon className={`size-4 ${isActive ? 'text-black' : 'text-gray-400'}`} />
              <p className={`text-sm ${isActive ? 'text-black font-medium' : 'text-gray-500'}`}>{item.title}</p>
            </div>
            <p className="text-4xl font-bold text-black mt-2">{item.value}</p>
          </button>
        )
      })}
    </div>
  )
}
