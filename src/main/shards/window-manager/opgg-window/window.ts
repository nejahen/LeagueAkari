import { GameClientMain } from '@main/shards/game-client'
import icon from '@resources/OPGG_ICON.ico?asset'
import { screen } from 'electron'
import { compareShallow, computed, runInAction } from 'mobx'
import { z } from 'zod'

import { BaseAkariWindow } from '../base-akari-window'
import type { WindowManagerMainContext } from '../context'
import { CornerAnchorController } from '../corner-anchor-controller'
import { repositionToAlignLeagueClientUx } from '../window-position-service'
import { getDefaultOpggWindowBounds } from './layout'
import { OpggWindowSettings, OpggWindowState } from './state'

export class AkariOpggWindow extends BaseAkariWindow<OpggWindowState, OpggWindowSettings> {
  static readonly NAMESPACE_SUFFIX = 'opgg-window'
  static readonly HTML_ENTRY = 'opgg-window.html'
  static readonly TITLE = 'OP.GG Akari'
  static readonly BASE_WIDTH = 480
  static readonly BASE_HEIGHT = 720
  static readonly MIN_WIDTH = 440
  static readonly MIN_HEIGHT = 530
  static readonly LAYOUT_VERSION = 1

  public shortcutTargetId: string

  private readonly _cornerAnchorController: CornerAnchorController

  constructor(_context: WindowManagerMainContext) {
    const state = new OpggWindowState()
    const settings = new OpggWindowSettings()

    super(_context, AkariOpggWindow.NAMESPACE_SUFFIX, state, settings, {
      baseWidth: AkariOpggWindow.BASE_WIDTH,
      baseHeight: AkariOpggWindow.BASE_HEIGHT,
      minWidth: AkariOpggWindow.MIN_WIDTH,
      minHeight: AkariOpggWindow.MIN_HEIGHT,
      htmlEntry: AkariOpggWindow.HTML_ENTRY,
      rememberPosition: true,
      rememberSize: true,
      repositionWindowIfInvisible: true,
      settingSchema: {
        enabled: { default: settings.enabled, schema: z.boolean() },
        autoShow: { default: settings.autoShow, schema: z.boolean() },
        showShortcut: { default: settings.showShortcut, schema: z.string().nullable() },
        layoutVersion: { default: settings.layoutVersion, schema: z.number().int().nonnegative() }
      },
      browserWindowOptions: {
        title: AkariOpggWindow.TITLE,
        icon: icon,
        show: false,
        resizable: true,
        fullscreenable: false,
        frame: false,
        maximizable: false,
        titleBarStyle: 'hidden',
        trafficLightPosition: { x: 8, y: 8 }
      }
    })

    this._cornerAnchorController = new CornerAnchorController({
      corner: 'top-right',
      minimumWidth: AkariOpggWindow.MIN_WIDTH,
      minimumHeight: AkariOpggWindow.MIN_HEIGHT
    })
    this.shortcutTargetId = `${this._namespace}/show`
  }

  protected override _createWindow() {
    super._createWindow()

    if (this._window) {
      this._cornerAnchorController.attachWindow(this._window)
    }
  }

  override show(inactive = false) {
    this._cornerAnchorController.anchorNow()
    super.show(inactive)
  }

  override showOrRestore(inactive = false) {
    this._cornerAnchorController.anchorNow()
    super.showOrRestore(inactive)
    this._cornerAnchorController.anchorNow()
  }

  private _watchOpggWindow() {
    const showTiming = computed(() => {
      if (!this.settings.autoShow) {
        return 'ignore'
      }

      if (!this.state.ready) {
        return 'ignore'
      }

      switch (this._context.leagueClient.data.gameflow.phase) {
        case 'ChampSelect':
          return 'show'
      }

      return 'normal'
    })

    // 在英雄选择阶段会主动展示, 其他阶段不会主动关闭
    this._context.mobxUtils.reaction(
      () => showTiming.get(),
      (timing) => {
        if (timing === 'show') {
          this.showOrRestore()
        }
      }
    )

    this._context.mobxUtils.reaction(
      () =>
        [this.settings.enabled, this._context.windowManager.state.isManagerFinishedInit] as const,
      ([enabled, finishedInit]) => {
        if (!finishedInit) {
          return
        }

        if (enabled) {
          this.createWindow()
        } else {
          this.close(true)
        }
      },
      { fireImmediately: true, delay: 500, equals: compareShallow }
    )

    this._ipc.onCall(this._namespace, 'repositionToAlignLeagueClientUx', (_, placement) => {
      if (this._window) {
        repositionToAlignLeagueClientUx(this._window, placement)
      }
    })

    this._mobxUtils.reaction(
      () => this.settings.showShortcut,
      (shortcut) => {
        if (shortcut) {
          try {
            this._keyboardShortcuts.register(
              this.shortcutTargetId,
              shortcut,
              'normal',
              async () => {
                if (!this.state.show && (await GameClientMain.isGameClientForeground())) {
                  this.setPinned(true)
                }

                if (this.state.show) {
                  this.hide()
                } else {
                  this.show()
                }
              }
            )
          } catch {
            this._logger.warn('Failed to register opgg window shortcut')
            this._settingService.set('showShortcut', null)
          }
        } else {
          this._logger.debug('Unregister opgg window shortcut')
          this._keyboardShortcuts.unregisterByTargetId(this.shortcutTargetId)
        }
      },
      { fireImmediately: true }
    )
  }

  override async onInit() {
    await super.onInit()

    if (this.settings.layoutVersion < AkariOpggWindow.LAYOUT_VERSION) {
      const display = screen.getDisplayNearestPoint(screen.getCursorScreenPoint())
      const bounds = getDefaultOpggWindowBounds(display.workArea, {
        minimumWidth: AkariOpggWindow.MIN_WIDTH,
        minimumHeight: AkariOpggWindow.MIN_HEIGHT,
        preferredHeight: AkariOpggWindow.BASE_HEIGHT
      })

      runInAction(() => {
        this.state.setTrackedBounds(bounds)
        this.settings.setLayoutVersion(AkariOpggWindow.LAYOUT_VERSION)
      })
      await this._settingService.set('layoutVersion', AkariOpggWindow.LAYOUT_VERSION)
    }

    this._cornerAnchorController.start()
    this._watchOpggWindow()
  }

  override async onDispose() {
    this._cornerAnchorController.dispose()
    await super.onDispose()
  }

  protected override getSettingPropKeys() {
    return ['enabled', 'autoShow', 'showShortcut'] as const
  }
}
