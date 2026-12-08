# syntax=docker/dockerfile:1
FROM oven/bun:1.4.4-alpine@sha256:4cf82f5686b196504fe119db3fcd9185b191f82ece82c40680e597228ec6070a AS dev
RUN apk add --no-cache git \
    && git config --system safe.directory /app \
    && install -d -o bun -g bun /app/node_modules
WORKDIR /app
USER bun
# The node_modules volume goes stale when the lockfile changes, so every start reinstalls; a no-op install takes milliseconds.
ENTRYPOINT ["sh", "-c", "bun install --frozen-lockfile && exec \"$@\"", "--"]
CMD ["bun", "run", "dev"]
