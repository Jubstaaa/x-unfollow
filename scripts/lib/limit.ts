import { z } from 'zod'

const DEFAULT_LIMIT = 150

const limitSchema = z.coerce.number().int().positive().default(DEFAULT_LIMIT)

/** Reads the daily limit from LIMIT; an empty value (as `.env` leaves it) means the default. */
export const parseLimit = (value: string | undefined): number => {
    const result = limitSchema.safeParse(value || undefined)
    if (!result.success) {
        throw new Error(`LIMIT must be a positive whole number, got "${value}"`)
    }
    return result.data
}
