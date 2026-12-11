# x-unfollow

Walks the accounts you follow on X through a logged-in Playwright browser profile and unfollows them, up to a daily limit.

## Getting started

The scripts run on the host with [Bun](https://bun.sh), because they drive a Chromium window you sign in to and keep its profile on disk.

```bash
bun run setup
bun run login
```

`setup` installs the dependencies and Chromium. `login` opens a browser once so you can sign in; the session is kept in `browser-profile/`.

Development needs Docker only. This installs the dependencies inside the container and runs the unit tests in watch mode; the first run also installs the lefthook hooks:

```bash
docker compose up --watch
```

If the hooks are missing, write them with `docker compose run --rm dev bunx lefthook install`. Run the full checks with `docker compose run --rm dev bun run verify`.

### Environment

Copy `.env.example` to `.env`; Bun loads it for every script.

| Variable       | Purpose                                                | Example |
| -------------- | ------------------------------------------------------ | ------- |
| `LIMIT`        | Most accounts one `unfollow` run touches (default 150) | `100`   |
| `HEADFUL`      | `1` shows the browser window                           | `1`     |
| `X_AUTH_TOKEN` | `auth_token` cookie for `import-cookies`               | `...`   |
| `X_CT0`        | `ct0` cookie for `import-cookies` (optional)           | `...`   |

## Usage

```bash
bun run unfollow
bun run unfollow:watch
bun run refollow <handle> <handle>
bun run import-cookies --file cookies.txt
```

`unfollow` skips accounts that follow you, stops after `LIMIT` accounts and logs each one to `log.txt`; run it again the next day to continue. It also stops after three failed unfollows in a row, which usually means X is rate limiting the account. `unfollow:watch` does the same with the browser visible. `refollow` follows the handles you pass it again. Keep a personal list of handles in `refollow-later.txt`; the file is gitignored.

`import-cookies` copies an existing X session into the browser profile instead of logging in. The `auth_token` and `ct0` cookies never go on the command line: set `X_AUTH_TOKEN` (and `X_CT0`) in the environment, or pass `--file <path>` pointing at a file with `auth_token=...` and `ct0=...` lines.

## Privacy and account risk

- `browser-profile/` holds a signed-in X session, and `.env` or a cookie file holds the same access. Anyone who gets them can use your account: keep them private and delete them when you are done.
- Nothing is sent anywhere except to x.com, through the browser you signed in to.
- X's rules restrict automated actions, and unfollowing many accounts quickly can get the account limited or suspended. The daily limit, the random pauses and the stop after repeated failures keep the pace close to a person's, but they do not remove that risk. Use it on your own account and at your own risk.

## License

[MIT](LICENSE)
