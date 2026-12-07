import { officialConfig, validateConfig } from './domain/config'
import { mountGame } from './ui/game'

const root = document.querySelector<HTMLElement>('#app')
const practice = validateConfig({
  ...officialConfig,
  profileId: 'practice',
  orders: [{ ...officialConfig.orders[0], deadlineAtMs: 300_000 }],
  winThreshold: 1,
  bellAtMs: null,
})
if (root) mountGame(root, officialConfig, practice.ok ? practice.config : undefined)
