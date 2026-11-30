import { useEffect, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

function App() {
  const [products, setProducts] = useState([])
  const [cart, setCart] = useState([])
  const [apiStatus, setApiStatus] = useState('Sin comprobar')

  useEffect(() => {
    fetch(`${API_URL}/api/products`)
      .then(response => {
        if (!response.ok) {
          throw new Error('No fue posible obtener los productos')
        }

        return response.json()
      })
      .then(data => setProducts(data))
      .catch(error => {
        console.error('Error cargando productos:', error)
      })
  }, [])

  const addToCart = product => {
    setCart(currentCart => [...currentCart, product])
  }

  const testApi = () => {
    fetch(`${API_URL}/api/health`)
      .then(response => {
        if (!response.ok) {
          throw new Error('API no disponible')
        }

        return response.json()
      })
      .then(data => setApiStatus(data.status))
      .catch(() => setApiStatus('ERROR'))
  }

  const total = cart.reduce((sum, product) => {
    return sum + product.price
  }, 0)

  return (
    <div className="app">
      <header>
        <h1>🌱 TiendaVerde</h1>
        <p>Productos para un consumo más sostenible</p>
      </header>

      <main>
        <section className="products">
          <h2>Productos</h2>

          <div className="product-grid">
            {products.map(product => (
              <article className="product" key={product.id}>
                <div className="icon">{product.icon}</div>

                <h3>{product.name}</h3>

                <p>${product.price.toLocaleString('es-CO')} COP</p>

                <button onClick={() => addToCart(product)}>
                  Agregar al carrito
                </button>
              </article>
            ))}
          </div>
        </section>

        <aside className="cart">
          <h2>🛒 Carrito</h2>

          <p>Productos: {cart.length}</p>

          <p>
            Total: ${total.toLocaleString('es-CO')} COP
          </p>

          <p>Estado API: {apiStatus}</p>

          <button
            onClick={testApi}
            className="api-button"
          >
            Probar API
          </button>
        </aside>
      </main>
    </div>
  )
}

export default App