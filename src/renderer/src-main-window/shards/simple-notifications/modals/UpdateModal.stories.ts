import type { AkariContactChannels } from '@shared/shards/akari-api'
import type { SelfUpdateReleaseInfo } from '@shared/shards/self-update'
import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { NButton } from 'naive-ui'
import { ref, watch } from 'vue'

import UpdateModal from './UpdateModal.vue'

const releaseDescription = `
## League Akari v1.6.0

这是原版项目发布的版本说明示例。当前修改版只显示提醒，不会下载安装包。

### 新增

- 自动选择英雄支持更清晰的顺序编辑器
- 对局卡片补充更多队伍和玩家信息
- 原版版本提醒会显示在侧边栏

### 修复

- 修复部分网络环境下的连接问题
- 修复英文界面中少量文字溢出
`

const release: SelfUpdateReleaseInfo = {
  version: 'v1.6.0',
  currentVersion: 'v1.5.1',
  publishedAt: '2026-07-26T00:00:00.000Z',
  description: releaseDescription,
  isNew: true,
  isUpdateSupported: true,
  artifact: {
    platform: 'win32',
    arch: 'x64',
    fileName: 'LeagueAkari-v1.6.0-win.7z',
    size: 128 * 1024 * 1024,
    downloadUrl: 'https://example.com/LeagueAkari-v1.6.0-win.7z',
    contentType: 'application/x-7z-compressed',
    sha256: null
  }
}

const versionFeaturesRelease: SelfUpdateReleaseInfo = {
  ...release,
  version: release.currentVersion,
  isNew: false,
  artifact: null
}

const contactChannels: AkariContactChannels = {
  updatedAt: '2026-07-26T09:30:00+08:00',
  channels: [
    {
      id: 'qq-group',
      platform: 'qq',
      name: 'League Akari 反馈与问题交流总群',
      identifier: '123456789',
      url: 'https://example.com/qq-group',
      password: 'akari'
    },
    {
      id: 'website',
      platform: 'website',
      name: 'League Akari 项目主页与故障排查文档',
      identifier: 'league-akari.example.com/support/troubleshooting',
      url: 'https://example.com/league-akari',
      password: null
    }
  ]
}

const meta = {
  title: 'Main Window/Notifications/Update Modal',
  component: UpdateModal,
  args: {
    release,
    contactChannels,
    ignoreVersion: null
  },
  render: (args) => ({
    components: { NButton, UpdateModal },
    setup() {
      const show = ref(true)
      const ignoreVersion = ref(args.ignoreVersion)

      watch(
        () => args.ignoreVersion,
        (value) => {
          ignoreVersion.value = value
        }
      )

      const handleIgnoreVersion = (version: string, ignore: boolean) => {
        ignoreVersion.value = ignore ? version : null
      }

      return {
        args,
        show,
        ignoreVersion,
        handleIgnoreVersion
      }
    },
    template: `
      <div class="flex min-h-64 items-center justify-center">
        <NButton secondary @click="show = true">重新打开更新弹窗</NButton>
        <UpdateModal
          v-model:show="show"
          :release="args.release"
          :contact-channels="args.contactChannels"
          :ignore-version="ignoreVersion"
          @ignore-version="handleIgnoreVersion"
        />
      </div>
    `
  }),
  parameters: {
    layout: 'fullscreen',
    akariStoryPanelMaxWidth: '100%'
  }
} satisfies Meta<typeof UpdateModal>

export default meta

type Story = StoryObj<typeof meta>

export const Available: Story = {}

export const IgnoredVersion: Story = {
  args: {
    ignoreVersion: release.version
  }
}

export const VersionFeatures: Story = {
  args: {
    release: versionFeaturesRelease
  }
}
