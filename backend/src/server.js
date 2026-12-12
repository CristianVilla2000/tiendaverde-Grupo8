const express = require('express')
const cors = require('cors')

const app = express()
const PORT = process.env.PORT || 3000

const client = require('prom-client')

const register = new client.Registry()

client.collectDefaultMetrics({
  register,
  prefix: 'tiendaverde_'
})


app.use(cors())
app.use(express.json())

// Métricas HTTP para Prometheus
const httpRequestsTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total de solicitudes HTTP',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register]
})

const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duración de solicitudes HTTP en segundos',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.3, 0.5, 1, 2, 5],
  registers: [register]
})

app.use((req, res, next) => {
  if (req.path === '/metrics') return next()

  const start = process.hrtime()

  res.on('finish', () => {
    const duration = process.hrtime(start)
    const seconds = duration[0] + duration[1] / 1e9
    const route = req.route?.path
      ? `${req.baseUrl}${req.route.path}`
      : req.path

    const labels = {
      method: req.method,
      route,
      status_code: String(res.statusCode)
    }

    httpRequestsTotal.inc(labels)
    httpRequestDuration.observe(labels, seconds)
  })

  next()
})


const products = [
  { id: 1, name: 'Café Orgánico', price: 28000, icon: '☕' },
  { id: 2, name: 'Bolsa Reutilizable', price: 18000, icon: '🛍️' },
  { id: 3, name: 'Jabón Natural', price: 15000, icon: '🧼' }
]

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', service: 'TiendaVerde API' })
})

app.get('/api/products', (req, res) => {
  res.json(products)
})

// Endpoint de métricas Prometheus
app.get('/metrics', async (req, res) => {
  try {
    res.set('Content-Type', register.contentType)
    res.end(await register.metrics())
  } catch (error) {
    res.status(500).end(error.message)
  }
})

app.listen(PORT, () => {
  console.log(`Backend ejecutándose en el puerto ${PORT}`)
})
