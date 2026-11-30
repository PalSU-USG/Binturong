'use client'

import * as SwitchPrimitive from '@radix-ui/react-switch'
import * as React from 'react'

import { cn } from '@/utilities/ui'

function Switch({
  className,
  checkedIcon,
  uncheckedIcon,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root> & {
  checkedIcon?: React.ReactNode
  uncheckedIcon?: React.ReactNode
}) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        'peer data-[state=checked]:bg-primary data-[state=unchecked]:bg-input focus-visible:border-ring focus-visible:ring-ring/50 dark:data-[state=unchecked]:bg-input/80 inline-flex h-[1.25rem] w-9 max-h-full shrink-0 data-[state=unchecked]:text-black items-center rounded-full border border-transparent shadow-xs transition-all outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          'bg-background dark:data-[state=unchecked]:bg-foreground dark:data-[state=checked]:bg-primary-foreground pointer-events-none group flex size-[1.125rem] items-center justify-center rounded-full ring-0 transition-transform data-[state=checked]:translate-x-[calc(100%-2px)] data-[state=unchecked]:translate-x-0',
        )}
      >
        {uncheckedIcon ? (
          <span className="flex items-center justify-center group-data-[state=checked]:hidden">
            {uncheckedIcon}
          </span>
        ) : null}
        {checkedIcon ? (
          <span className="hidden items-center justify-center group-data-[state=checked]:flex">
            {checkedIcon}
          </span>
        ) : null}
      </SwitchPrimitive.Thumb>
    </SwitchPrimitive.Root>
  )
}

export { Switch }
