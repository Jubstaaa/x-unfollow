export class ExitRun extends Error {
    readonly code: number

    constructor(message: string, code: number) {
        super(message)
        this.code = code
    }
}

export const firstLine = (error: unknown) =>
    (error instanceof Error ? error.message : String(error)).split('\n')[0]
