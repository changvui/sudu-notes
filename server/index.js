import express from 'express'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import notesRouter from './routes/notes.js'
import { DB_PATH } from './db.js'
import { seedIfEmpty } from './seed.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.join(here, '..', 'dist')
const isProd = process.env.NODE_ENV === 'production'
const PORT = Number(process.env.PORT) || 3000

const app = express()

app.disable('x-powered-by')
app.use(express.json({ limit: '256kb' }))

// Compact request log while developing; silent in production.
if (!isProd) {
  app.use((req, res, next) => {
    const started = Date.now()
    res.on('finish', () => {
      const ms = Date.now() - started
      console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${ms}ms)`)
    })
    next()
  })
}

/* ------------------------------- API ------------------------------- */

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: Math.round(process.uptime()) })
})

app.use('/api/notes', notesRouter)

// Unknown /api path -> JSON 404 (never fall through to the SPA).
app.use('/api', (req, res) => {
  res.status(404).json({ error: { message: `No API route for ${req.method} ${req.originalUrl}` } })
})

/* --------------------------- Static client -------------------------- */

const hasBuild = existsSync(path.join(distDir, 'index.html'))

if (hasBuild) {
  app.use(
    express.static(distDir, {
      index: false,
      maxAge: isProd ? '1h' : 0,
      setHeaders(res, filePath) {
        // Hashed asset names are content-addressed, so cache them hard.
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
        }
      },
    })
  )

  // SPA fallback: anything that is not an API call gets index.html.
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next()
    // A missing build asset is a real 404, not a client-side route.
    if (req.path.startsWith('/assets/')) return res.status(404).end()
    res.sendFile(path.join(distDir, 'index.html'))
  })
} else {
  app.get('/', (req, res) => {
    res.status(503).type('text/plain').send(
      [
        'The frontend has not been built yet.',
        '',
        'Run  npm run build  and restart, or use  npm run dev  for hot reload.',
        'The API is already live at /api/notes.',
      ].join('\n')
    )
  })
}

/* ---------------------------- Error handler ------------------------- */

// eslint-disable-next-line no-unused-vars -- Express needs the 4-arg signature
app.use((err, req, res, next) => {
  const status = err.status ?? (err.type === 'entity.parse.failed' ? 400 : 500)

  if (status >= 500) {
    console.error(err)
  }

  if (res.headersSent) return

  res.status(status).json({
    error: {
      message:
        status === 400 && err.type === 'entity.parse.failed'
          ? 'Request body is not valid JSON.'
          : status >= 500
            ? 'Something went wrong on the server.'
            : err.message,
    },
  })
})

/* ------------------------------- Boot ------------------------------- */

// Free hosting tiers wipe the filesystem whenever the container restarts, so
// the public demo re-seeds itself to avoid greeting every visitor with an
// empty app. No-op unless SEED_ON_EMPTY=true.
const seeded = seedIfEmpty()

const server = app.listen(PORT, () => {
  console.log(`\n  Sudu Notes API  http://localhost:${PORT}/api/notes`)
  console.log(`  database        ${DB_PATH}`)
  if (seeded) console.log(`  seeded          ${seeded} demo notes`)
  if (hasBuild) console.log(`  frontend        http://localhost:${PORT}`)
  console.log('')
})

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    console.log(`\n${signal} received — shutting down.`)
    server.close(() => process.exit(0))
  })
}

export default app
