const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const app = require('../src/app');
const { dataStore, counters } = require('../src/data');

function resetStore() {
  dataStore.users.length = 0;
  dataStore.products.length = 0;
  dataStore.sales.length = 0;
  counters.userId = 1;
  counters.productId = 1;
  counters.saleId = 1;
}

test.beforeEach(() => {
  resetStore();
});

test('flujo completo: registro, login, producto y venta', async () => {
  const register = await request(app)
    .post('/auth/register')
    .send({ username: 'admin', password: '123456' });

  assert.equal(register.statusCode, 201);

  const login = await request(app)
    .post('/auth/login')
    .send({ username: 'admin', password: '123456' });

  assert.equal(login.statusCode, 200);
  assert.ok(login.body.token);

  const token = login.body.token;

  const product = await request(app)
    .post('/products')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Laptop', price: 1200, stock: 5 });

  assert.equal(product.statusCode, 201);
  assert.equal(product.body.name, 'Laptop');

  const sale = await request(app)
    .post('/sales')
    .set('Authorization', `Bearer ${token}`)
    .send({ items: [{ productId: product.body.id, quantity: 2 }] });

  assert.equal(sale.statusCode, 201);
  assert.equal(sale.body.total, 2400);

  const products = await request(app)
    .get('/products')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(products.statusCode, 200);
  assert.equal(products.body[0].stock, 3);
});

test('bloquea rutas protegidas sin token', async () => {
  const response = await request(app).get('/products');
  assert.equal(response.statusCode, 401);
});
