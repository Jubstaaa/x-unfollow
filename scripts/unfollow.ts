import type { BrowserContext, Locator, Page } from 'playwright'

import { appendFileSync } from 'node:fs'
import { setTimeout as sleep } from 'node:timers/promises'

import { firstPage, LOG, openBrowser, rand } from './lib/browser'
import {
    CONFIRM_SHEET,
    FOLLOW_BUTTON,
    FOLLOWS_YOU,
    PROFILE_LINK,
    UNFOLLOW_BUTTON,
    USER_CELL,
} from './lib/selectors'

const DAILY_LIMIT = Number(process.env.LIMIT) || 150
const MAX_STALE_SCROLLS = 5

class ExitRun extends Error {
    readonly code: number

    constructor(message: string, code: number) {
        super(message)
        this.code = code
    }
}

const log = (msg: string) => {
    const line = `${new Date().toISOString()} ${msg}`
    console.log(line)
    appendFileSync(LOG, line + '\n')
}

const describe = (error: unknown) =>
    (error instanceof Error ? error.message : String(error)).split('\n')[0]

const goto = async (page: Page, url: string) => {
    try {
        await page.goto(url, { waitUntil: 'domcontentloaded' })
    } catch {
        throw new ExitRun(
            'could not connect (no internet?): check the connection and run again',
            0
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
        if ((await btn.count()) === 0) return false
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
        if (res?.ok() && flipped) return true
        await sleep(rand(5000, 10000))
    }
    return false
}

const processCell = async (
    page: Page,
    cell: Locator,
    processed: Set<string>,
    count: () => number,
    onUnfollowed: () => void
) => {
    const href = await cell
        .locator('a[role="link"]')
        .first()
        .getAttribute('href', { timeout: 3000 })
    if (!href) return false
    const user = href.slice(1)
    if (processed.has(user)) return false
    processed.add(user)

    try {
        if ((await cell.locator(FOLLOWS_YOU).count()) > 0) return true
        if ((await cell.locator(UNFOLLOW_BUTTON).count()) === 0) return true

        if (!(await unfollow(page, cell))) {
            log(`FAILED @${user}: X did not process the unfollow`)
            return true
        }
        onUnfollowed()
        log(`unfollowed @${user} (${count()}/${DAILY_LIMIT})`)
        await sleep(rand(3000, 8000))
    } catch (error) {
        log(`ERROR @${user}: ${describe(error)}`)
    }
    return true
}

const sweep = async (page: Page) => {
    const processed = new Set<string>()
    let unfollowed = 0
    let staleScrolls = 0

    while (unfollowed < DAILY_LIMIT && staleScrolls < MAX_STALE_SCROLLS) {
        let sawNew = false
        for (const cell of await page.locator(USER_CELL).all()) {
            if (unfollowed >= DAILY_LIMIT) break
            try {
                const isNew = await processCell(
                    page,
                    cell,
                    processed,
                    () => unfollowed,
                    () => {
                        unfollowed++
                    }
                )
                sawNew ||= isNew
            } catch (error) {
                log(`ERROR reading a user cell: ${describe(error)}`)
            }
        }
        staleScrolls = sawNew ? 0 : staleScrolls + 1
        await page.mouse.wheel(0, 1400)
        await sleep(rand(1200, 2500))
    }

    log(
        `done: ${unfollowed} unfollowed, ${processed.size} accounts scanned${unfollowed >= DAILY_LIMIT ? ' (limit reached, run again to continue)' : ''}`
    )
}

const run = async (ctx: BrowserContext) => {
    const page = await firstPage(ctx)
    const handle = await readHandle(page)
    await goto(page, `https://x.com/${handle}/following`)
    await page.waitForSelector(USER_CELL, { timeout: 30000 })
    await sweep(page)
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
