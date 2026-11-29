import type { BrowserContext, Page } from 'playwright'

import { join } from 'node:path'
import { chromium } from 'playwright'

const ROOT = join(import.meta.dirname, '..', '..')

export const PROFILE = join(ROOT, 'browser-profile')
export const LOG = join(ROOT, 'log.txt')

export const rand = (min: number, max: number) =>
    min + Math.random() * (max - min)

export const openBrowser = (headless: boolean): Promise<BrowserContext> =>
    chromium.launchPersistentContext(PROFILE, {
        channel: 'chromium',
        headless,
        viewport: { height: 900, width: 1280 },
    })

export const firstPage = async (ctx: BrowserContext): Promise<Page> =>
    ctx.pages()[0] ?? (await ctx.newPage())
