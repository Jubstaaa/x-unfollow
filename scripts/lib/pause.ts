import { setTimeout as sleep } from 'node:timers/promises'

/** Waits a random time between min and max milliseconds, so the pace does not look scripted. */
export const pause = (min: number, max: number) =>
    sleep(min + Math.random() * (max - min))
