import {
  PLATFORM_UNSUPPORTED_REASON,
  REMINDER_ONLY_REASON,
  type SelfUpdateMainContext
} from './context'
import { shouldRunSelfUpdateLifecycle } from './platform'
import type { SelfUpdateUninstaller } from './uninstaller'
import type { SelfUpdateController } from './update-controller'

export class SelfUpdateIpcHandlers {
  constructor(
    private readonly _context: SelfUpdateMainContext,
    private readonly _uninstaller: SelfUpdateUninstaller,
    private readonly _controller: SelfUpdateController
  ) {}

  register() {
    this._context.ipc.onCall(this._context.namespace, 'checkUpdates', async () => {
      if (!shouldRunSelfUpdateLifecycle()) {
        return this._unsupported()
      }

      return await this._checkUpdates()
    })

    this._context.ipc.onCall(this._context.namespace, 'startUpdate', () => this._reminderOnly())

    // 仅仅用于 debug
    this._context.ipc.onCall(this._context.namespace, 'forceStartUpdate', () =>
      this._reminderOnly()
    )

    this._context.ipc.onCall(this._context.namespace, 'cancelUpdate', () => this._reminderOnly())

    this._context.ipc.onCall(this._context.namespace, 'openNewUpdatesDir', () =>
      this._reminderOnly()
    )

    this._context.ipc.onCall(this._context.namespace, 'uninstallApp', async () => {
      if (!shouldRunSelfUpdateLifecycle()) {
        return this._unsupported()
      }

      return await this._uninstaller.uninstallApp()
    })
  }

  private _unsupported() {
    return { result: 'failed', reason: PLATFORM_UNSUPPORTED_REASON }
  }

  private _reminderOnly() {
    return { result: 'failed', reason: REMINDER_ONLY_REASON }
  }

  private async _checkUpdates() {
    try {
      const release = await this._controller.checkLatestRelease()

      if (release?.isNew && release.isUpdateSupported) {
        return { result: 'new-updates' }
      } else {
        return { result: 'no-updates' }
      }
    } catch (error) {
      return { result: 'failed', reason: error instanceof Error ? error.message : String(error) }
    }
  }
}
