import { expect, it } from 'vitest'
import { ActiveClock } from '../../src/app/clock'
import { TurnController } from '../../src/app/controller'
import type { Publication } from '../../src/app/controller'
import { officialConfig } from '../../src/domain/config'

function testController() {
  let now = 0
  let visible = true
  let reads = 0
  let notify = () => {}
  const publications: Publication[] = []
  const callbacks: Array<() => void> = []
  const controller = new TurnController(officialConfig, {
    clock: new ActiveClock(() => { reads++; return now }),
    visible: () => visible,
    schedule(callback) {
      callbacks.push(callback)
      return () => {}
    },
    observeVisibility(callback) {
      notify = callback
      return () => { notify = () => {} }
    },
    publish: (_snapshot, publication) => publications.push(publication),
  })
  const dispatch = (action: Parameters<TurnController['dispatch']>[0]['action']) =>
    controller.dispatch({ surface: controller.snapshot.surface, action })
  return {
    controller, callbacks, dispatch, publications, reads: () => reads,
    time: (value: number) => { now = value },
    visibility: (value: boolean) => { visible = value; notify() },
  }
}

it('inicia en t=0 y conserva los eventos temporales cuando una acción queda obsoleta', () => {
  const run = testController()
  run.dispatch('start')
  const { sessionId } = run.controller.snapshot.state
  expect(run.publications[0]?.events.map(event => event.kind)).toEqual(['started', 'arrived'])
  const reads = run.reads()
  run.dispatch({ kind: 'take', sessionId: 'anterior', expectedHeadId: 'O1' })
  expect(run.reads()).toBe(reads)
  run.time(24000)
  run.dispatch({ kind: 'take', sessionId, expectedHeadId: 'O1' })
  expect(run.controller.snapshot.state.queue.map(order => order.id)).toEqual(['O2'])
  expect(run.publications.at(-1)).toMatchObject({
    rejection: 'STALE_HEAD',
    events: [{ kind: 'arrived', orderId: 'O2' }, { kind: 'abandoned', orderId: 'O1' }],
  })
})

it.each([23990, 24000, 24010])('estabiliza a %i antes de pausar al ocultarse', cut => {
  const run = testController()
  run.dispatch('start')
  run.time(cut)
  run.visibility(false)
  expect(run.controller.snapshot).toMatchObject({ pauseReason: 'hidden', state: { phase: 'paused', elapsedMs: cut } })
  expect(run.controller.snapshot.state.queue[0]?.id).toBe(cut < 24000 ? 'O1' : 'O2')
  run.time(cut + 10000)
  run.dispatch('resume')
  expect(run.controller.snapshot.state.phase).toBe('paused')
  run.visibility(true)
  expect(run.controller.snapshot.state.phase).toBe('paused')
  run.dispatch('resume')
  expect(run.controller.snapshot.state.elapsedMs).toBe(cut)
  const reads = run.reads()
  run.callbacks[0]?.()
  expect(run.reads()).toBe(reads)
})

it('invalida la confirmación anterior y arranca una sesión nueva al reiniciar', () => {
  const run = testController()
  run.dispatch('start')
  const session = run.controller.snapshot.state.sessionId
  run.time(5000)
  run.dispatch('pause')
  run.dispatch('confirm')
  const staleSurface = run.controller.snapshot.surface
  run.dispatch('cancel')
  run.dispatch('confirm')
  run.controller.dispatch({ surface: staleSurface, action: 'restart' })
  expect(run.controller.snapshot.state.sessionId).toBe(session)
  run.dispatch('restart')
  expect(run.controller.snapshot.state.sessionId).not.toBe(session)
  expect(run.controller.snapshot.state.elapsedMs).toBe(0)
  expect(run.controller.snapshot.state.queue[0]?.id).toBe('O1')
})

it('un resultado alcanzado al pausar tiene prioridad sobre el diálogo', () => {
  const run = testController()
  run.dispatch('start')
  run.time(68000)
  run.dispatch('pause')
  expect(run.controller.snapshot).toMatchObject({ state: { phase: 'finished', elapsedMs: 68000 }, confirming: false })
  expect(run.publications.at(-1)?.events.at(-1)?.kind).toBe('finished')
})
