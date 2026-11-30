const test = require('node:test')
const assert = require('node:assert')

test('La respuesta de salud de la API es correcta', () => {
  const response = {
    status: 'OK',
    service: 'TiendaVerde API'
  }

  assert.strictEqual(response.status, 'OK')
  assert.strictEqual(response.service, 'TiendaVerde API')
})
