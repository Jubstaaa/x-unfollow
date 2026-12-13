import { parseEnv } from 'node:util'

export interface Cookies {
    authToken: string
    ct0: string | undefined
}

export const resolveCookies = (
    env: Record<string, string | undefined>,
    fileText?: string
): Cookies => {
    const fromFile = fileText === undefined ? {} : parseEnv(fileText)
    const authToken = env.X_AUTH_TOKEN || fromFile.auth_token

    if (!authToken) {
        throw new Error(
            'auth_token missing: set X_AUTH_TOKEN (and X_CT0) or pass --file <path> with auth_token=... and ct0=... lines'
        )
    }

    return { authToken, ct0: env.X_CT0 || fromFile.ct0 || undefined }
}
