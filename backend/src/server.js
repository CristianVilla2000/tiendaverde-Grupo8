const express = require('express')
const cors = require('cors')

const app = express()
const PORT = process.env.PORT || 3000

app.use(cors())
app.use(express.json())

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

app.listen(PORT, () => {
  console.log(`Backend ejecutándose en el puerto ${PORT}`)
})
