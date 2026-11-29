import { setTimeout as sleep } from 'node:timers/promises'
import { parseArgs } from 'node:util'

import { firstPage, openBrowser, rand } from './lib/browser'
import { PRIMARY_FOLLOW_BUTTON } from './lib/selectors'

const { positionals: handles } = parseArgs({
    allowPositionals: true,
    options: {},
})

if (!handles.length) {
    console.error('Usage: bun run refollow <handle> <handle> ...')
    process.exit(1)
}

const ctx = await openBrowser(true)

try {
    const page = await firstPage(ctx)

    for (const handle of handles) {
        await page.goto(`https://x.com/${handle}`, {
            waitUntil: 'domcontentloaded',
        })
        try {
            const btn = page.locator(PRIMARY_FOLLOW_BUTTON).first()
            await btn.waitFor({ timeout: 15000 })
            await btn.click()
            console.log(`followed @${handle}`)
        } catch (error) {
            const reason = error instanceof Error ? error.message : error
            console.error(
                `no follow button for @${handle} (already following?): ${String(reason).split('\n')[0]}`
            )
        }
        await sleep(rand(3000, 6000))
    }
} finally {
    await ctx.close()
}
