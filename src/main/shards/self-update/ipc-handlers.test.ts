import { describe, expect, it, vi } from 'vitest'

import {
  REMINDER_ONLY_REASON,
  SELF_UPDATE_MAIN_NAMESPACE,
  type SelfUpdateMainContext
} from './context'
import { SelfUpdateIpcHandlers } from './ipc-handlers'

describe('SelfUpdateIpcHandlers', () => {
  it('keeps all update execution calls in reminder-only mode', async () => {
    const callbacks = new Map<string, (...args: unknown[]) => unknown>()
    const context = {
      namespace: SELF_UPDATE_MAIN_NAMESPACE,
      ipc: {
        onCall: vi.fn(
          (_namespace: string, name: string, callback: (...args: unknown[]) => unknown) => {
            callbacks.set(name, callback)
          }
        )
      }
    } as unknown as SelfUpdateMainContext

    const handlers = new SelfUpdateIpcHandlers(
      context,
      { uninstallApp: vi.fn() } as never,
      { checkLatestRelease: vi.fn() } as never
    )
    handlers.register()

    for (const name of ['startUpdate', 'forceStartUpdate', 'cancelUpdate', 'openNewUpdatesDir']) {
      expect(await callbacks.get(name)?.({})).toEqual({
        result: 'failed',
        reason: REMINDER_ONLY_REASON
      })
    }
  })
})
