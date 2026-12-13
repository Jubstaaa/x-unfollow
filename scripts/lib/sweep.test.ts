import { describe, expect, it } from 'vitest'

import { ExitRun } from './exit-run'
import { type Cell, sweep, type Timeline } from './sweep'

interface Spec {
    followsYou?: boolean
    handle: string
    result?: 'fail' | 'ok' | 'throw'
}

const cellOf = (spec: Spec, unfollowed: string[]): Cell => ({
    canUnfollow: async () => true,
    followsYou: async () => spec.followsYou ?? false,
    handle: async () => spec.handle,
    unfollow: async () => {
        if (spec.result === 'throw') {
            throw new Error('boom')
        }

        if (spec.result === 'fail') {
            return false
        }

        unfollowed.push(spec.handle)

        return true
    },
})

const setup = (pages: Spec[][]) => {
    const unfollowed: string[] = []
    const logs: string[] = []
    let page = 0
    const timeline: Timeline = {
        cells: async () =>
            (pages[Math.min(page, pages.length - 1)] ?? []).map(spec =>
                cellOf(spec, unfollowed)
            ),
        scroll: async () => {
            page++
        },
    }
    const options = {
        limit: 3,
        log: (message: string) => logs.push(message),
        maxConsecutiveFailures: 3,
        maxStaleScrolls: 5,
        pauseAfterUnfollow: async () => {},
    }

    return { logs, options, timeline, unfollowed }
}

const handles = (names: string[], extra: Partial<Spec> = {}): Spec[] =>
    names.map(handle => ({ handle, ...extra }))

describe('sweep', () => {
    it('stops at the limit', async () => {
        const { options, timeline, unfollowed } = setup([
            handles(['a', 'b', 'c', 'd', 'e']),
        ])

        await sweep(timeline, options)
        expect(unfollowed).toEqual(['a', 'b', 'c'])
    })

    it('stops after the stale scrolls on a repeating page', async () => {
        const { logs, options, timeline, unfollowed } = setup([handles(['a'])])

        await sweep(timeline, options)
        expect(unfollowed).toEqual(['a'])
        expect(logs.at(-1)).toContain('1 accounts scanned')
    })

    it('skips accounts that follow you', async () => {
        const { options, timeline, unfollowed } = setup([
            [{ followsYou: true, handle: 'friend' }, { handle: 'other' }],
        ])

        await sweep(timeline, options)
        expect(unfollowed).toEqual(['other'])
    })

    it('stops with exit code 1 after consecutive failures', async () => {
        const { options, timeline } = setup([
            [
                ...handles(['a', 'b'], { result: 'fail' }),
                ...handles(['c'], { result: 'throw' }),
                ...handles(['d']),
            ],
        ])
        const error = await sweep(timeline, options).then(
            () => null,
            (caught: unknown) => caught
        )

        expect(error).toBeInstanceOf(ExitRun)
        expect(error).toMatchObject({ code: 1 })
    })

    it('resets the failure count after a success', async () => {
        const { options, timeline, unfollowed } = setup([
            [
                ...handles(['a', 'b'], { result: 'fail' }),
                { handle: 'c' },
                ...handles(['d', 'e'], { result: 'fail' }),
                { handle: 'f' },
            ],
        ])

        await sweep(timeline, { ...options, limit: 10 })
        expect(unfollowed).toEqual(['c', 'f'])
    })
})
