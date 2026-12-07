import { validateConfig } from '../../src/domain/config'
import { mountGame } from '../../src/ui/game'

const validated = validateConfig({
  profileId: 'fixture',
  orders: [
    { id: 'S1', customerBadge: 'S1', arrivalAtMs: 0, deadlineAtMs: 12000, food: 'empanada', drink: 'cafe' },
    { id: 'S2', customerBadge: 'S2', arrivalAtMs: 1000, deadlineAtMs: 13000, food: 'empanada', drink: 'jugo' },
  ],
  cookDurationsMs: { pastelito: 6000, empanada: 4000, arepa: 5000 },
  winThreshold: 2,
  bellAtMs: 12000,
})
const root = document.querySelector<HTMLElement>('#app')
if (!validated.ok || !root) throw new Error('No se puede arrancar el fixture de SLICE-01.')
mountGame(root, validated.config)
