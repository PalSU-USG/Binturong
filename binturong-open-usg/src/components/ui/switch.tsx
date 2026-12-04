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
        'relative inline-flex size-[var(--target-hit)] shrink-0 items-center rounded-full px-[5px] focus-visible:outline-accent-gold before:pointer-events-none before:absolute before:inset-x-1 before:h-5 before:rounded-full before:bg-input data-[state=checked]:before:bg-primary disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          'pointer-events-none relative group flex size-[1.125rem] items-center justify-center rounded-full bg-background text-foreground motion-safe:transition-transform data-[state=checked]:translate-x-4 data-[state=checked]:bg-primary-foreground data-[state=checked]:text-primary',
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
