import { ExitRun, firstLine } from './exit-run'

export interface Cell {
    canUnfollow(): Promise<boolean>
    followsYou(): Promise<boolean>
    handle(): Promise<null | string>
    unfollow(): Promise<boolean>
}

export interface SweepOptions {
    limit: number
    log: (message: string) => void
    maxConsecutiveFailures: number
    maxStaleScrolls: number
    pauseAfterUnfollow: () => Promise<void>
}

export interface Timeline {
    cells(): Promise<Cell[]>
    scroll(): Promise<void>
}

type Outcome = 'duplicate' | 'failed' | 'seen' | 'skipped' | 'unfollowed'

export const sweep = async (timeline: Timeline, options: SweepOptions) => {
    const { limit, log, maxConsecutiveFailures, maxStaleScrolls } = options
    const processed = new Set<string>()
    let unfollowed = 0
    let staleScrolls = 0
    let consecutiveFailures = 0

    const processCell = async (cell: Cell): Promise<Outcome> => {
        const user = await cell.handle()

        if (!user) {
            return 'duplicate'
        }

        if (processed.has(user)) {
            return 'duplicate'
        }

        processed.add(user)

        try {
            if (await cell.followsYou()) {
                return 'skipped'
            }

            if (!(await cell.canUnfollow())) {
                return 'skipped'
            }

            if (!(await cell.unfollow())) {
                log(`FAILED @${user}: X did not process the unfollow`)

                return 'failed'
            }

            unfollowed++
            log(`unfollowed @${user} (${unfollowed}/${limit})`)
            await options.pauseAfterUnfollow()

            return 'unfollowed'
        } catch (error) {
            log(`ERROR @${user}: ${firstLine(error)}`)

            return 'failed'
        }
    }

    while (unfollowed < limit && staleScrolls < maxStaleScrolls) {
        let sawNew = false

        for (const cell of await timeline.cells()) {
            if (unfollowed >= limit) {
                break
            }

            let outcome: Outcome

            try {
                outcome = await processCell(cell)
            } catch (error) {
                log(`ERROR reading a user cell: ${firstLine(error)}`)
                continue
            }

            if (outcome === 'duplicate') {
                continue
            }

            sawNew = true

            if (outcome === 'failed') {
                consecutiveFailures++
            } else if (outcome === 'unfollowed') {
                consecutiveFailures = 0
            }

            if (consecutiveFailures >= maxConsecutiveFailures) {
                log(`${unfollowed} unfollowed before stopping`)
                throw new ExitRun(
                    `ERROR: X stopped accepting unfollows after ${consecutiveFailures} failures in a row: try again later`,
                    1
                )
            }
        }

        staleScrolls = sawNew ? 0 : staleScrolls + 1
        await timeline.scroll()
    }

    log(
        `done: ${unfollowed} unfollowed, ${processed.size} accounts scanned${unfollowed >= limit ? ' (limit reached, run again to continue)' : ''}`
    )
}
