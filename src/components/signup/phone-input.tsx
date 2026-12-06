'use client'

import { PhoneInput as InternationalPhoneInput } from 'react-international-phone'
import 'react-international-phone/style.css'

type Props = {
  value: string
  onChange: (value: string) => void
  error?: string
  disabled?: boolean
}

export function PhoneInput({ value, onChange, error, disabled }: Props) {
  return (
    <div className="w-full">
      <InternationalPhoneInput
        defaultCountry="us"
        value={value}
        onChange={(phone) => onChange(phone)}
        disabled={disabled}
        inputClassName="h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
        countrySelectorStyleProps={{
          buttonClassName: 'h-9 rounded-l-md border border-r-0 border-input bg-transparent hover:bg-accent transition-colors',
          buttonContentWrapperClassName: 'px-2',
        }}
      />
      {error && <p className="text-sm text-destructive mt-1.5">{error}</p>}
    </div>
  )
}
