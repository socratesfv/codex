const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const { dataStore, counters } = require('./data');
const { JWT_SECRET, authenticateToken } = require('./middleware');

const app = express();
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.post('/auth/register', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'username y password son obligatorios.' });
  }

  const exists = dataStore.users.find((u) => u.username === username);
  if (exists) {
    return res.status(409).json({ message: 'El usuario ya existe.' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const newUser = {
    id: counters.userId++,
    username,
    passwordHash
  };

  dataStore.users.push(newUser);
  return res.status(201).json({ id: newUser.id, username: newUser.username });
});

app.post('/auth/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'username y password son obligatorios.' });
  }

  const user = dataStore.users.find((u) => u.username === username);
  if (!user) {
    return res.status(401).json({ message: 'Credenciales inválidas.' });
  }

  const validPassword = await bcrypt.compare(password, user.passwordHash);
  if (!validPassword) {
    return res.status(401).json({ message: 'Credenciales inválidas.' });
  }

  const token = jwt.sign(
    { sub: user.id, username: user.username },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  return res.json({ token });
});

app.get('/products', authenticateToken, (_req, res) => {
  res.json(dataStore.products);
});

app.post('/products', authenticateToken, (req, res) => {
  const { name, price, stock } = req.body;
  if (!name || typeof price !== 'number' || typeof stock !== 'number') {
    return res.status(400).json({ message: 'name, price (number) y stock (number) son obligatorios.' });
  }

  const newProduct = {
    id: counters.productId++,
    name,
    price,
    stock
  };

  dataStore.products.push(newProduct);
  return res.status(201).json(newProduct);
});

app.put('/products/:id', authenticateToken, (req, res) => {
  const id = Number(req.params.id);
  const product = dataStore.products.find((p) => p.id === id);

  if (!product) {
    return res.status(404).json({ message: 'Producto no encontrado.' });
  }

  const { name, price, stock } = req.body;

  if (name !== undefined) product.name = name;
  if (price !== undefined) product.price = price;
  if (stock !== undefined) product.stock = stock;

  return res.json(product);
});

app.delete('/products/:id', authenticateToken, (req, res) => {
  const id = Number(req.params.id);
  const idx = dataStore.products.findIndex((p) => p.id === id);

  if (idx === -1) {
    return res.status(404).json({ message: 'Producto no encontrado.' });
  }

  dataStore.products.splice(idx, 1);
  return res.status(204).send();
});

app.post('/sales', authenticateToken, (req, res) => {
  const { items } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'items debe ser un arreglo con al menos un producto.' });
  }

  let total = 0;

  for (const item of items) {
    const product = dataStore.products.find((p) => p.id === item.productId);
    if (!product) {
      return res.status(404).json({ message: `Producto ${item.productId} no encontrado.` });
    }
    if (item.quantity <= 0) {
      return res.status(400).json({ message: 'quantity debe ser mayor a 0.' });
    }
    if (product.stock < item.quantity) {
      return res.status(400).json({ message: `Stock insuficiente para ${product.name}.` });
    }
  }

  const normalizedItems = items.map((item) => {
    const product = dataStore.products.find((p) => p.id === item.productId);
    const subtotal = product.price * item.quantity;
    total += subtotal;

    product.stock -= item.quantity;

    return {
      productId: product.id,
      name: product.name,
      unitPrice: product.price,
      quantity: item.quantity,
      subtotal
    };
  });

  const newSale = {
    id: counters.saleId++,
    userId: req.user.sub,
    items: normalizedItems,
    total,
    createdAt: new Date().toISOString()
  };

  dataStore.sales.push(newSale);
  return res.status(201).json(newSale);
});

app.get('/sales', authenticateToken, (_req, res) => {
  res.json(dataStore.sales);
});

module.exports = app;
