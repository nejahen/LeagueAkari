import { describe, expect, test } from 'vitest'

import { getAdministratorRelaunchArguments } from './administrator-relaunch'

describe('getAdministratorRelaunchArguments', () => {
  test('launches the packaged executable directly', () => {
    expect(
      getAdministratorRelaunchArguments({
        executablePath: 'C:\\Program Files\\League Akari\\LeagueAkari.exe',
        applicationPath: 'C:\\Program Files\\League Akari\\resources\\app.asar',
        isPackaged: true
      })
    ).toEqual(['C:\\Program Files\\League Akari\\LeagueAkari.exe'])
  })

  test('passes the application path to Electron in development', () => {
    expect(
      getAdministratorRelaunchArguments({
        executablePath: 'E:\\Codex\\LeagueAkari\\node_modules\\electron\\dist\\electron.exe',
        applicationPath: 'E:\\Codex\\LeagueAkari',
        isPackaged: false
      })
    ).toEqual([
      'E:\\Codex\\LeagueAkari\\node_modules\\electron\\dist\\electron.exe',
      'E:\\Codex\\LeagueAkari'
    ])
  })
})
