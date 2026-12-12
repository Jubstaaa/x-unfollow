import { setTimeout as sleep } from 'node:timers/promises'

export const pause = (min: number, max: number) =>
    sleep(min + Math.random() * (max - min))
