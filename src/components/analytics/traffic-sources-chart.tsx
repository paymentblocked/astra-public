'use client'

type Props = {
  data: { direct: number; social: number; referral: number }
}

const sourceConfig = [
  { key: 'direct', label: 'Direct', color: 'bg-gray-800' },
  { key: 'social', label: 'Social', color: 'bg-gray-600' },
  { key: 'referral', label: 'Referral', color: 'bg-gray-400' },
] as const

export function TrafficSourcesChart({ data }: Props) {
  const total = data.direct + data.social + data.referral

  if (total === 0) {
    return (
      <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] bg-white p-6 h-full flex flex-col">
        <h3 className="text-base font-bold text-black">Traffic sources</h3>
        <div className="flex-1 flex items-end pb-4">
          <p className="text-sm text-gray-400">No data available</p>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] bg-white p-6 h-full">
      <h3 className="text-base font-bold text-black mb-6">Traffic sources</h3>
      <div className="space-y-4">
        {sourceConfig.map(({ key, label, color }) => {
          const count = data[key]
          const percentage = Math.round((count / total) * 100)

          return (
            <div key={key} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-black">{label}</span>
                <span className="text-gray-500">{count.toLocaleString()}</span>
              </div>
              <div className="h-6 w-full rounded-md bg-gray-100 overflow-hidden relative">
                <div
                  className={`h-full ${color} rounded-md transition-all duration-300`}
                  style={{ width: `${percentage}%` }}
                />
                {percentage >= 15 && (
                  <span className="absolute inset-0 flex items-center pl-2 text-xs font-medium text-white">
                    {percentage}%
                  </span>
                )}
                {percentage < 15 && percentage > 0 && (
                  <span
                    className="absolute top-1/2 -translate-y-1/2 text-xs font-medium text-gray-500"
                    style={{ left: `calc(${percentage}% + 8px)` }}
                  >
                    {percentage}%
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
