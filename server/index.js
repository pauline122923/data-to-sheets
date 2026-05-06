const express = require('express')
const cors = require('cors')
const path = require('path')

const app = express()
app.use(cors())
app.use(express.json({ limit: '50mb' }))

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))
app.use('/api', require('./routes/process'))

// In production, serve the built React app from the same server
if (process.env.NODE_ENV === 'production') {
  const dist = path.join(__dirname, '../client/dist')
  app.use(express.static(dist))
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')))
}

const PORT = process.env.PORT || 3001
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`))
