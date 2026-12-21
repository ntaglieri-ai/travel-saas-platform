FROM node:24-bookworm-slim AS build
WORKDIR /app
RUN npm install --global pnpm@12.3.4
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
ARG ANON
ENV NEXT_TELEMETRY_DISABLED=1 NEXT_PUBLIC_LOCAL_DESK=1 NEXT_PUBLIC_SUPABASE_URL=http://gateway:8080 NEXT_PUBLIC_SUPABASE_ANON_KEY=$ANON
RUN pnpm exec next build --webpack
FROM node:24-bookworm-slim
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3210
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/.next/static ./.next/static
USER node
CMD ["node","server.js"]
