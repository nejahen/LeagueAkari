import { anchorWindowToWorkArea } from '@main/native'
import type { BrowserWindow } from 'electron'
import { screen } from 'electron'

import { type WindowCorner, getCornerAnchoredBounds } from './corner-anchor-layout'

export interface CornerAnchorControllerOptions {
  corner: WindowCorner
  minimumWidth: number
  minimumHeight: number
}

export class CornerAnchorController {
  private _window: BrowserWindow | null = null
  private _anchorTimer: NodeJS.Timeout | null = null
  private _releaseWindowEventsTimer: NodeJS.Timeout | null = null
  private _ignoreWindowEvents = false
  private _started = false

  private readonly _handleWindowMoveOrResize = () => {
    if (!this._ignoreWindowEvents) {
      this.scheduleAnchor()
    }
  }
  private readonly _handleWindowShowOrRestore = () => this.scheduleAnchor(0)
  private readonly _handleWindowClosed = () => this.detachWindow()
  private readonly _handleDisplayChange = () => this.scheduleAnchor(0)

  constructor(private readonly _options: CornerAnchorControllerOptions) {}

  start() {
    if (this._started) {
      return
    }

    this._started = true
    screen.on('display-added', this._handleDisplayChange)
    screen.on('display-removed', this._handleDisplayChange)
    screen.on('display-metrics-changed', this._handleDisplayChange)
  }

  attachWindow(window: BrowserWindow) {
    this.detachWindow()
    this._window = window
    window.on('move', this._handleWindowMoveOrResize)
    window.on('resize', this._handleWindowMoveOrResize)
    window.on('show', this._handleWindowShowOrRestore)
    window.on('restore', this._handleWindowShowOrRestore)
    window.on('closed', this._handleWindowClosed)
    this.anchorNow()
  }

  detachWindow() {
    this._clearAnchorTimer()
    this._clearReleaseWindowEventsTimer()
    this._ignoreWindowEvents = false

    if (this._window && !this._window.isDestroyed()) {
      this._window.off('move', this._handleWindowMoveOrResize)
      this._window.off('resize', this._handleWindowMoveOrResize)
      this._window.off('show', this._handleWindowShowOrRestore)
      this._window.off('restore', this._handleWindowShowOrRestore)
      this._window.off('closed', this._handleWindowClosed)
    }

    this._window = null
  }

  scheduleAnchor(delayMs = 150) {
    this._clearAnchorTimer()
    this._anchorTimer = setTimeout(() => {
      this._anchorTimer = null
      this.anchorNow()
    }, delayMs)
  }

  anchorNow() {
    const window = this._window

    if (!window || window.isDestroyed() || window.isMinimized()) {
      return
    }

    const currentBounds = window.getBounds()
    const workArea = screen.getDisplayMatching(currentBounds).workArea
    const minimumWidth = Math.max(1, Math.min(this._options.minimumWidth, workArea.width))
    const minimumHeight = Math.max(1, Math.min(this._options.minimumHeight, workArea.height))

    window.setMinimumSize(minimumWidth, minimumHeight)

    if (process.platform === 'win32') {
      this._ignoreOwnWindowEvents()

      try {
        if (anchorWindowToWorkArea(window.getNativeWindowHandle(), this._options.corner)) {
          return
        }
      } catch {
        // Fall back to Electron's window positioning API.
      }
    }

    const nextBounds = getCornerAnchoredBounds(
      workArea,
      {
        width: Math.max(currentBounds.width, minimumWidth),
        height: Math.max(currentBounds.height, minimumHeight)
      },
      this._options.corner
    )

    const samePosition = currentBounds.x === nextBounds.x && currentBounds.y === nextBounds.y
    const sameSize =
      currentBounds.width === nextBounds.width && currentBounds.height === nextBounds.height

    if (samePosition && sameSize) {
      return
    }

    this._ignoreOwnWindowEvents()

    if (!samePosition) {
      window.setPosition(nextBounds.x, nextBounds.y)
    }

    const boundsAfterMove = window.getBounds()
    if (
      boundsAfterMove.width !== nextBounds.width ||
      boundsAfterMove.height !== nextBounds.height
    ) {
      window.setSize(nextBounds.width, nextBounds.height)
    }
  }

  dispose() {
    this.detachWindow()

    if (!this._started) {
      return
    }

    screen.off('display-added', this._handleDisplayChange)
    screen.off('display-removed', this._handleDisplayChange)
    screen.off('display-metrics-changed', this._handleDisplayChange)
    this._started = false
  }

  private _clearAnchorTimer() {
    if (this._anchorTimer) {
      clearTimeout(this._anchorTimer)
      this._anchorTimer = null
    }
  }

  private _ignoreOwnWindowEvents() {
    this._clearReleaseWindowEventsTimer()
    this._ignoreWindowEvents = true
    this._releaseWindowEventsTimer = setTimeout(() => {
      this._releaseWindowEventsTimer = null
      this._ignoreWindowEvents = false
    }, 200)
  }

  private _clearReleaseWindowEventsTimer() {
    if (this._releaseWindowEventsTimer) {
      clearTimeout(this._releaseWindowEventsTimer)
      this._releaseWindowEventsTimer = null
    }
  }
}
