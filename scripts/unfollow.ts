import type { BrowserContext, Locator, Page } from 'playwright'

import { appendFileSync } from 'node:fs'

import { firstPage, LOG, openBrowser } from './lib/browser'
import { ExitRun, firstLine } from './lib/exit-run'
import { parseLimit } from './lib/limit'
import { pause } from './lib/pause'
import {
    CONFIRM_SHEET,
    FOLLOW_BUTTON,
    FOLLOWS_YOU,
    PROFILE_LINK,
    UNFOLLOW_BUTTON,
    USER_CELL,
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
    const profileLink = page.locator(PROFILE_LINK)
    try {
        await profileLink.waitFor({ timeout: 30000 })
    } catch {
        throw new ExitRun(
            'ERROR: no session or it expired: run `bun run login` and sign in again',
            1
        )
    }
    const href = await profileLink.getAttribute('href')
    if (!href) {
        throw new ExitRun(
            'ERROR: could not read the profile link; is the session logged in?',
            1
        )
    }
    return href.slice(1)
}

const unfollow = async (page: Page, cell: Locator) => {
    for (let attempt = 0; attempt < 3; attempt++) {
        const btn = cell.locator(UNFOLLOW_BUTTON)
        // On a retry, a missing button means the previous attempt went through late.
        if ((await btn.count()) === 0) return attempt > 0
        const response = page
            .waitForResponse(
                r =>
                    r.request().method() === 'POST' &&
                    /friendships\/destroy|unfollow/i.test(r.url()),
                { timeout: 15000 }
            )
            .catch(() => null)
        await btn.first().click()
        await page.locator(CONFIRM_SHEET).click({ timeout: 10000 })
        const res = await response
        const flipped = await cell
            .locator(FOLLOW_BUTTON)
            .waitFor({ timeout: 5000 })
            .then(() => true)
            .catch(() => false)
        // X flips the button before the server answers and reverts it on a rejection, so a
        // response that did arrive decides; without one (renamed endpoint, timeout) the flip does.
        if (res ? res.ok() && flipped : flipped) return true
        await pause(5000, 10000)
    }
    return false
}

const toCell = (page: Page, cell: Locator): Cell => ({
    canUnfollow: async () => (await cell.locator(UNFOLLOW_BUTTON).count()) > 0,
    followsYou: async () => (await cell.locator(FOLLOWS_YOU).count()) > 0,
    handle: async () => {
        const href = await cell
            .locator('a[role="link"]')
            .first()
            .getAttribute('href', { timeout: 3000 })
        return href ? href.slice(1) : null
    },
    unfollow: () => unfollow(page, cell),
})

const toTimeline = (page: Page): Timeline => ({
    cells: async () =>
        (await page.locator(USER_CELL).all()).map(cell => toCell(page, cell)),
    scroll: async () => {
        await page.mouse.wheel(0, 1400)
        await pause(1200, 2500)
    },
})

const run = async (ctx: BrowserContext) => {
    const page = await firstPage(ctx)
    const handle = await readHandle(page)
    await goto(page, `https://x.com/${handle}/following`)
    await page.waitForSelector(USER_CELL, { timeout: 30000 })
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
    if (!(error instanceof ExitRun)) throw error
    log(error.message)
    process.exitCode = error.code
} finally {
    await ctx.close()
}
