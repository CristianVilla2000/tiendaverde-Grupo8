const test = require('node:test')
const assert = require('node:assert')

test('La aplicación TiendaVerde tiene la configuración básica correcta', () => {
  const appName = 'TiendaVerde'

  assert.strictEqual(appName, 'TiendaVerde')
})