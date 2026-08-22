import type { SelfUpdateReleaseInfo } from '@shared/shards/self-update'
import { describe, expect, it } from 'vitest'

import { resolveUpdateStatusDisplay } from './status'

const release: SelfUpdateReleaseInfo = {
  version: 'v1.6.0',
  currentVersion: 'v1.5.0',
  publishedAt: '2026-07-19T00:00:00.000Z',
  description: '',
  isNew: true,
  isUpdateSupported: true,
  artifact: {
    platform: 'win32',
    arch: 'x64',
    fileName: 'LeagueAkari-v1.6.0-win.7z',
    size: 1024,
    downloadUrl: 'https://example.com/LeagueAkari-v1.6.0-win.7z',
    contentType: 'application/x-7z-compressed',
    sha256: null
  }
}

describe('resolveUpdateStatusDisplay', () => {
  it('shows an upstream release reminder unless that version is ignored', () => {
    expect(resolveUpdateStatusDisplay(release, null, null)).toEqual({
      kind: 'available',
      phase: 'available',
      progress: 100
    })
    expect(resolveUpdateStatusDisplay(release, null, release.version)).toBeNull()
    expect(
      resolveUpdateStatusDisplay({ ...release, isUpdateSupported: false }, null, null)
    ).toEqual({
      phase: 'available',
      kind: 'available',
      progress: 100
    })
  })

  it('does not show a reminder for the current release', () => {
    expect(resolveUpdateStatusDisplay({ ...release, isNew: false }, null, null)).toBeNull()
  })
})
