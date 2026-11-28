import type { Locator } from 'playwright'

import { appendFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'

const PROFILE = join(import.meta.dir, '..', 'browser-profile')
const LOG = join(import.meta.dir, '..', 'log.txt')
const DAILY_LIMIT = Number(process.env.LIMIT) || 150

const log = (msg: string) => {
    const line = `${new Date().toISOString()} ${msg}`
    console.log(line)
    appendFileSync(LOG, line + '\n')
}
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
const rand = (min: number, max: number) => min + Math.random() * (max - min)

const ctx = await chromium.launchPersistentContext(PROFILE, {
    channel: 'chromium',
    headless: process.env.HEADFUL !== '1',
    viewport: { height: 900, width: 1280 },
})
const page = ctx.pages()[0] ?? (await ctx.newPage())

const goto = async (url: string) => {
    try {
        await page.goto(url, { waitUntil: 'domcontentloaded' })
    } catch {
        log(
            'bağlanamadı (internet yok?) — bağlantıyı kontrol edip tekrar çalıştır'
        )
        await ctx.close()
        process.exit(0)
    }
}

await goto('https://x.com/home')
const profileLink = page.locator('[data-testid="AppTabBar_Profile_Link"]')
try {
    await profileLink.waitFor({ timeout: 30000 })
} catch {
    log(
        'ERROR: oturum yok veya düşmüş — `bun run login` çalıştırıp tekrar giriş yap'
    )
    await ctx.close()
    process.exit(1)
}
const profileHref = await profileLink.getAttribute('href')
if (!profileHref) {
    console.error('Could not read the profile link; is the session logged in?')
    await ctx.close()
    process.exit(1)
}
const handle = profileHref.slice(1)

await goto(`https://x.com/${handle}/following`)
await page.waitForSelector('[data-testid="UserCell"]', { timeout: 30000 })

const unfollow = async (cell: Locator) => {
    for (let attempt = 0; attempt < 3; attempt++) {
        const btn = cell.locator('[data-testid$="-unfollow"]')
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
        await page
            .locator('[data-testid="confirmationSheetConfirm"]')
            .click({ timeout: 10000 })
        const res = await response
        const flipped = await cell
            .locator('[data-testid$="-follow"]')
            .waitFor({ timeout: 5000 })
            .then(() => true)
            .catch(() => false)
        if (res?.ok() && flipped) return true
        await sleep(rand(5000, 10000))
    }
    return false
}

const processed = new Set<string>()
let unfollowed = 0
let staleScrolls = 0

while (unfollowed < DAILY_LIMIT && staleScrolls < 5) {
    let sawNew = false
    for (const cell of await page.locator('[data-testid="UserCell"]').all()) {
        if (unfollowed >= DAILY_LIMIT) break
        try {
            const href = await cell
                .locator('a[role="link"]')
                .first()
                .getAttribute('href', { timeout: 3000 })
            if (!href) continue
            const user = href.slice(1)
            if (processed.has(user)) continue
            processed.add(user)
            sawNew = true

            const followsYou = await cell
                .locator('[data-testid="userFollowIndicator"]')
                .count()
            if (followsYou > 0) continue

            const btn = cell.locator('[data-testid$="-unfollow"]')
            if ((await btn.count()) === 0) continue

            if (!(await unfollow(cell))) {
                log(`FAILED @${user}: X unfollow'u işlemedi`)
                continue
            }
            unfollowed++
            log(`unfollowed @${user} (${unfollowed}/${DAILY_LIMIT})`)
            await sleep(rand(3000, 8000))
        } catch {
            continue
        }
    }
    staleScrolls = sawNew ? 0 : staleScrolls + 1
    await page.mouse.wheel(0, 1400)
    await sleep(rand(1200, 2500))
}

log(
    `bitti: ${unfollowed} unfollow, ${processed.size} hesap tarandı${unfollowed >= DAILY_LIMIT ? ' (limit doldu, devamı için tekrar çalıştır)' : ''}`
)
await ctx.close()
