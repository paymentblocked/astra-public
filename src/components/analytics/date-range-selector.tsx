'use client'

type DateRange = '7d' | '14d' | '30d' | 'all'

type Props = {
  value: DateRange
  onChange: (value: DateRange) => void
}

const rangeOptions: { value: DateRange; label: string }[] = [
  { value: '7d', label: 'Last 7 Days' },
  { value: '14d', label: 'Last 14 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: 'all', label: 'All Time' },
]

export function DateRangeSelector({ value, onChange }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      {rangeOptions.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={
            'rounded-full px-4 py-1.5 text-sm font-medium border active:scale-95 transition-transform cursor-pointer ' +
            (value === option.value
              ? 'bg-black text-white border-black'
              : 'bg-white text-black border-gray-200 hover:border-gray-400')
          }
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
