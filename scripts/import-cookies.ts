import { readFileSync } from 'node:fs'
import { parseArgs } from 'node:util'

import { firstPage, openBrowser } from './lib/browser'
import { resolveCookies } from './lib/cookies'
import { PROFILE_LINK } from './lib/selectors'

const USAGE =
    'Usage: X_AUTH_TOKEN=<auth_token> [X_CT0=<ct0>] bun run import-cookies\n   or: bun run import-cookies --file <path>   (lines: auth_token=..., ct0=...)'

const { values } = parseArgs({
    options: {
        file: { type: 'string' },
        help: { type: 'boolean' },
    },
})

if (values.help) {
    console.log(USAGE)
    process.exit(0)
}

const cookies = (() => {
    try {
        return resolveCookies(
            process.env,
            values.file ? readFileSync(values.file, 'utf8') : undefined
        )
    } catch (error) {
        console.error(error instanceof Error ? error.message : error)
        console.error(USAGE)

        return process.exit(1)
    }
})()

const ctx = await openBrowser(true)

try {
    await ctx.addCookies([
        {
            domain: '.x.com',
            httpOnly: true,
            name: 'auth_token',
            path: '/',
            sameSite: 'None' as const,
            secure: true,
            value: cookies.authToken,
        },
        ...(cookies.ct0
            ? [
                  {
                      domain: '.x.com',
                      name: 'ct0',
                      path: '/',
                      sameSite: 'Lax' as const,
                      secure: true,
                      value: cookies.ct0,
                  },
              ]
            : []),
    ])

    const page = await firstPage(ctx)

    await page.goto('https://x.com/home', { waitUntil: 'domcontentloaded' })

    try {
        await page.waitForSelector(PROFILE_LINK, { timeout: 30000 })
        console.log('Session imported. unfollow.ts will now use this session.')
    } catch {
        console.error(
            'The import did not work: check the auth_token value (make sure it was copied in full).'
        )
        process.exitCode = 1
    }
} finally {
    await ctx.close()
}
