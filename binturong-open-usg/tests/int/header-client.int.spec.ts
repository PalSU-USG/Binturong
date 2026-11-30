import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

describe('HeaderClient', () => {
  it('does not set state synchronously in an effect', async () => {
    const eslint = new ESLint({ cwd: process.cwd() })
    const results = await eslint.lintFiles(['src/Header/Component.client.tsx'])
    const messages = results.flatMap((result) => result.messages)
    expect(messages.filter((message) => message.ruleId === 'react-hooks/set-state-in-effect')).toEqual([])
  })
})
