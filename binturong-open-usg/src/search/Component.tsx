import React from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { SearchType } from './params'

/** Plain GET form: works without JavaScript and adds no history entry per keystroke. */
export const Search: React.FC<{
  q?: string | null
  type?: SearchType
  showLabel?: boolean
  children?: React.ReactNode
}> = ({ q, type = 'all', showLabel = false, children }) => (
  <form action="/search" method="get" role="search" className="flex flex-col gap-2">
    <Label
      htmlFor="search"
      className={showLabel ? 'text-sm font-medium leading-none text-foreground' : 'sr-only'}
    >
      Title, document number, or keyword
    </Label>
    <div className="flex flex-wrap items-stretch gap-2">
      <div className="min-w-0 flex-[1_1_15rem]">
        <Input
          id="search"
          name="q"
          type="search"
          defaultValue={q ?? ''}
          maxLength={100}
          autoComplete="off"
          placeholder="Search by title or document number"
        />
      </div>
      {type !== 'all' && <input type="hidden" name="type" value={type} />}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" className="px-4 motion-reduce:transition-none">
          Search
        </Button>
        {children}
      </div>
    </div>
  </form>
)