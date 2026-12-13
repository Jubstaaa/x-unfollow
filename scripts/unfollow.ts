import type { BrowserContext, Locator, Page } from 'playwright'

import { appendFileSync } from 'node:fs'

import { firstPage, LOG, openBrowser } from './lib/browser'
import { ExitRun, firstLine } from './lib/exit-run'
import { handleFromHref, userCellXPath } from './lib/handle'
import { parseLimit } from './lib/limit'
import { pause } from './lib/pause'
import {
    confirmUnfollow,
    followButton,
    followsYou,
    profileLink,
    unfollowButton,
    userCells,
} from './lib/selectors'
import { type Cell, sweep, type Timeline } from './lib/sweep'

const DAILY_LIMIT = parseLimit(process.env.LIMIT)
const MAX_STALE_SCROLLS = 5
const MAX_CONSECUTIVE_FAILURES = 3

const log = (msg: string) => {
    const line = `${new Date().toISOString()} ${msg}`

    console.log(line)
    appendFileSync(LOG, line + '\n')
}

const goto = async (page: Page, url: string) => {
    try {
        await page.goto(url, { waitUntil: 'domcontentloaded' })
    } catch (error) {
        throw new ExitRun(
            `ERROR: could not open ${url}: ${firstLine(error)}`,
            1
        )
    }
}

const readHandle = async (page: Page) => {
    await goto(page, 'https://x.com/home')
    const link = profileLink(page)

    try {
        await link.waitFor({ timeout: 30000 })
    } catch {
        throw new ExitRun(
            'ERROR: no session or it expired: run `bun run login` and sign in again',
            1
        )
    }

    const href = await link.getAttribute('href')

    if (!href) {
        throw new ExitRun(
            'ERROR: could not read the profile link; is the session logged in?',
            1
        )
    }

    return href.slice(1)
}

const unfollow = async (page: Page, cell: Locator, handle: string) => {
    for (let attempt = 0; attempt < 3; attempt++) {
        if (attempt > 0 && (await followButton(cell, handle).count()) > 0) {
            return true
        }

        const btn = unfollowButton(cell, handle)

        if ((await btn.count()) !== 1) {
            return false
        }

        const response = page
            .waitForResponse(
                r =>
                    r.request().method() === 'POST' &&
                    /friendships\/destroy|unfollow/i.test(r.url()),
                { timeout: 15000 }
            )
            .catch(() => null)

        await btn.click()
        await confirmUnfollow(page)
            .click({ timeout: 10000 })
            .catch(() => {})
        const res = await response

        if (res && !res.ok()) {
            return false
        }

        const flipped = await followButton(cell, handle)
            .waitFor({ timeout: 5000 })
            .then(() => true)
            .catch(() => false)

        if (flipped) {
            return true
        }

        await pause(5000, 10000)
    }

    return false
}

const toCell = (page: Page, handle: string): Cell => {
    const cell = page.locator(userCellXPath(handle))

    return {
        canUnfollow: async () =>
            (await cell.count()) === 1 &&
            (await unfollowButton(cell, handle).count()) === 1,
        followsYou: async () => (await followsYou(cell).count()) > 0,
        handle: () => Promise.resolve(handle),
        unfollow: () => unfollow(page, cell, handle),
    }
}

const toTimeline = (page: Page): Timeline => ({
    cells: async () => {
        const hrefs = await userCells(page).evaluateAll(cells =>
            cells.map(cell => cell.querySelector('a')?.getAttribute('href'))
        )

        return hrefs.flatMap(href => {
            const handle = handleFromHref(href)

            return handle ? [toCell(page, handle)] : []
        })
    },
    scroll: async () => {
        await page.mouse.wheel(0, 1400)
        await pause(1200, 2500)
    },
})

const run = async (ctx: BrowserContext) => {
    const page = await firstPage(ctx)
    const handle = await readHandle(page)

    await goto(page, `https://x.com/${handle}/following`)
    await userCells(page).first().waitFor({ timeout: 30000 })
    await sweep(toTimeline(page), {
        limit: DAILY_LIMIT,
        log,
        maxConsecutiveFailures: MAX_CONSECUTIVE_FAILURES,
        maxStaleScrolls: MAX_STALE_SCROLLS,
        pauseAfterUnfollow: () => pause(3000, 8000),
    })
}

const ctx = await openBrowser(process.env.HEADFUL !== '1')

try {
    await run(ctx)
} catch (error) {
    if (!(error instanceof ExitRun)) {
        throw error
    }

    log(error.message)
    process.exitCode = error.code
} finally {
    await ctx.close()
}
