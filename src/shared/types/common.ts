export type AkariSupportedPlatform = 'darwin' | 'win32' | 'unknown'

export interface BaseConfig {
  disableHardwareAcceleration?: boolean
  logLevel?: string
  /** null or omitted follows the operating-system display scale */
  uiScale?: number | null
}

type NativeSupportRequirement = {
  available: boolean
  availableOnCurrentPlatform: boolean
  requiresElevation: boolean
}

export interface NativeSupport {
  nativeInput: NativeSupportRequirement
  getLeagueClientWindowPlacement: NativeSupportRequirement
  adjustLeagueClientWindowSize: NativeSupportRequirement
  isProcessForeground: NativeSupportRequirement
}
