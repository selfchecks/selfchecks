# syntax=docker/dockerfile:1

FROM node:26.15.1-bookworm-slim@sha256:91800df00693b328158b9ed5ed77eb28d63afdba500fed37789eed57dc17e214 AS node-runtime

FROM mcr.microsoft.com/playwright:v1.64.1-noble AS app

# Replace Playwright's bundled Node for both web and worker.
COPY --from=node-runtime /usr/local/bin/node /usr/bin/node
RUN test "$(node --version)" = "v26.15.1"

ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

WORKDIR /app

RUN npm install --global --force corepack@0.35.0 && corepack enable

COPY . .

# Yarn 4.13 can throw onCancel when retrying a failed HTTP request.
RUN --mount=type=cache,id=selfchecks-yarn,target=/root/.yarn/berry/cache \
  YARN_HTTP_RETRY=0 yarn install --immutable
RUN --mount=type=secret,id=APPNOTES_KEY \
  if [ -s /run/secrets/APPNOTES_KEY ]; then \
    export NEXT_PUBLIC_APPNOTES_PROJECT_KEY="$(cat /run/secrets/APPNOTES_KEY)"; \
  fi; \
  yarn build
RUN chmod 0755 /app/packages/cli/dist/index.js \
  && ln -s /app/packages/cli/dist/index.js /usr/local/bin/selfchecks \
  && test -x /usr/local/bin/selfchecks

ENV NODE_ENV=production

EXPOSE 3000

FROM app AS web
CMD ["yarn", "workspace", "@selfchecks/web", "start"]

FROM app AS worker
CMD ["yarn", "workspace", "@selfchecks/worker", "start"]

FROM node:24.22.2-bookworm-slim AS cli-build

WORKDIR /app

RUN corepack enable

COPY . .

RUN yarn install --immutable
RUN yarn workspace @selfchecks/core build \
  && yarn workspace @selfchecks/db build \
  && yarn workspace @selfchecks/selfchecks build \
  && yarn workspace @selfchecks/cli build \
  && yarn workspaces focus @selfchecks/cli --production

FROM node:24.22.2-bookworm-slim AS cli

ENV NODE_ENV=production

WORKDIR /app

COPY --from=cli-build /app /app

RUN chmod 0755 /app/packages/cli/dist/index.js \
  && ln -s /app/packages/cli/dist/index.js /usr/local/bin/selfchecks \
  && test -x /usr/local/bin/selfchecks

CMD ["selfchecks", "--help"]
