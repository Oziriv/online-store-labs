const express = require('express');

const products = [
  {
    id: 1,
    name: 'Ноутбук Aurora 14',
    description: 'Лёгкий ноутбук для работы и учёбы: 16 ГБ RAM, SSD 512 ГБ',
    manufacturer: 'Aurora',
    price: 74990,
  },
  {
    id: 2,
    name: 'Смартфон Nova X',
    description: 'Смартфон с OLED-экраном 6.5", 256 ГБ памяти и камерой 50 Мп',
    manufacturer: 'Nova',
    price: 42990,
  },
  {
    id: 3,
    name: 'Беспроводные наушники Pulse',
    description: 'Накладные Bluetooth-наушники с активным шумоподавлением',
    manufacturer: 'Pulse Audio',
    price: 12990,
  },
];

let nextId = products.length + 1;

const fieldRules = {
  name: { label: 'name', type: 'string', maxLength: 200 },
  description: { label: 'description', type: 'string', maxLength: 5000 },
  manufacturer: { label: 'manufacturer', type: 'string', maxLength: 200 },
  price: { label: 'price', type: 'price' },
};

function validateProduct(payload, { partial = false } = {}) {
  const errors = [];
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return ['Request body must be a JSON object'];
  }

  const keys = Object.keys(fieldRules);
  if (partial && !keys.some((key) => payload[key] !== undefined)) {
    errors.push('Provide at least one product field: name, description, manufacturer or price');
  }

  for (const [field, rule] of Object.entries(fieldRules)) {
    const value = payload[field];
    if (value === undefined) {
      if (!partial) errors.push(`${rule.label} is required`);
      continue;
    }
    if (rule.type === 'price') {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
        errors.push('price must be a non-negative number');
      }
      continue;
    }
    if (typeof value !== 'string' || value.trim().length === 0) {
      errors.push(`${rule.label} must be a non-empty string`);
    } else if (value.trim().length > rule.maxLength) {
      errors.push(`${rule.label} must be at most ${rule.maxLength} characters`);
    }
  }
  return errors;
}

function normalizeProduct(payload) {
  return {
    name: payload.name.trim(),
    description: payload.description.trim(),
    manufacturer: payload.manufacturer.trim(),
    price: payload.price,
  };
}

function parseId(rawId) {
  if (!/^\d+$/.test(rawId)) return null;
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/products', (_req, res) => {
  res.json(products);
});

app.get('/api/products/:id', (req, res) => {
  const id = parseId(req.params.id);
  const product = products.find((item) => item.id === id);
  if (!product) return res.status(404).json({ message: 'Product not found' });
  return res.json(product);
});

app.post('/api/products', (req, res) => {
  const errors = validateProduct(req.body);
  if (errors.length > 0) return res.status(400).json({ message: 'Validation failed', errors });
  const product = { id: nextId++, ...normalizeProduct(req.body) };
  products.push(product);
  return res.status(201).location(`/api/products/${product.id}`).json(product);
});

app.put('/api/products/:id', (req, res) => {
  const id = parseId(req.params.id);
  const index = products.findIndex((item) => item.id === id);
  if (index === -1) return res.status(404).json({ message: 'Product not found' });
  const errors = validateProduct(req.body);
  if (errors.length > 0) return res.status(400).json({ message: 'Validation failed', errors });
  const updated = { id, ...normalizeProduct(req.body) };
  products[index] = updated;
  return res.json(updated);
});

app.patch('/api/products/:id', (req, res) => {
  const id = parseId(req.params.id);
  const index = products.findIndex((item) => item.id === id);
  if (index === -1) return res.status(404).json({ message: 'Product not found' });
  const errors = validateProduct(req.body, { partial: true });
  if (errors.length > 0) return res.status(400).json({ message: 'Validation failed', errors });
  const changes = Object.fromEntries(
    Object.keys(fieldRules)
      .filter((key) => req.body[key] !== undefined)
      .map((key) => [
        key,
        typeof req.body[key] === 'string' ? req.body[key].trim() : req.body[key],
      ]),
  );
  products[index] = { ...products[index], ...changes };
  return res.json(products[index]);
});

app.delete('/api/products/:id', (req, res) => {
  const id = parseId(req.params.id);
  const index = products.findIndex((item) => item.id === id);
  if (index === -1) return res.status(404).json({ message: 'Product not found' });
  products.splice(index, 1);
  return res.status(204).send();
});

app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.method} ${req.path} not found` });
});

// eslint-disable-next-line no-unused-vars
app.use((error, _req, res, _next) => {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Malformed JSON body' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request body is too large' });
  }
  console.error(error);
  return res.status(500).json({ message: 'Internal server error' });
});

module.exports = app;
