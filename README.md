# x-unfollow

Walks the accounts you follow on X through a logged-in Playwright browser profile and unfollows them, up to a daily limit.

## Architecture

```mermaid
flowchart LR
    login[login or import-cookies] --> profile[(browser-profile/)]
    profile --> pw[Playwright Chromium]
    unfollow[unfollow, refollow] --> pw
    pw --> x[x.com following page]
    unfollow --> log[log.txt]
```

Each script is a Bun entry point in `scripts/` that launches Chromium with the persistent profile, so the X session survives between runs; the browser bootstrap, selectors and cookie handling are shared in `scripts/lib/`. It drives the web page rather than the API, and the daily limit caps how many accounts one run touches.

## Getting started

The scripts run on the host with [Bun](https://bun.sh), because they drive a Chromium window you sign in to and keep its profile on disk; development needs Docker only (see Development).

```bash
bun run setup
bun run login
```

`setup` installs the dependencies and Chromium. `login` opens a browser once so you can sign in; the session is kept in `browser-profile/`.

## Usage

```bash
bun run unfollow
bun run unfollow:watch
bun run refollow <handle> <handle>
bun run import-cookies --file cookies.txt
```

`unfollow` stops after 150 accounts, or `LIMIT=<n>`, and logs each one to `log.txt`; run it again the next day to continue. `unfollow:watch` does the same with the browser visible. `refollow` follows the handles you pass it again. Keep a personal list of handles in `refollow-later.txt`; the file is gitignored.

`import-cookies` copies an existing X session into the browser profile instead of logging in. The `auth_token` and `ct0` cookies never go on the command line: set `X_AUTH_TOKEN` (and `X_CT0`) in the environment, or pass `--file <path>` pointing at a file with `auth_token=...` and `ct0=...` lines.

## Development

Copy `.env.example` to `.env`; Bun loads it for every script. `LIMIT` sets the daily limit, `HEADFUL=1` shows the browser, and `X_AUTH_TOKEN` with `X_CT0` feed `import-cookies`.

Development requires Docker only.

```bash
docker compose up --watch
```

This installs the dependencies inside the container and runs the unit tests in watch mode; saving a file reruns them. The first run also installs the lefthook hooks, which run ESLint and Prettier on the staged files before each commit and `typecheck` before each push, in the container; if the hooks are missing, write them with `docker compose run --rm dev bunx lefthook install`. Run the full checks by hand with:

```bash
docker compose run --rm dev bun run verify
```

## License

[MIT](LICENSE)
