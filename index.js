require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

app.use(cors());
app.use(express.json());

async function ensureSchema() {
  const schema = require('fs').readFileSync(require('path').join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(schema);
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.post('/api/seed', async (_req, res) => {
  try {
    await ensureSchema();
    await pool.query(`INSERT INTO categories (name) VALUES ('Shirts'), ('Jeans'), ('Dresses'), ('T-Shirts') ON CONFLICT (name) DO NOTHING`);
    await pool.query(`
      INSERT INTO products (name, sku, category_id, price, stock, color)
      SELECT v.name, v.sku, c.id, v.price, v.stock, v.color
      FROM (VALUES
        ('Classic Oxford Shirt','SH-1042',48::numeric,42,'#8CA7C7','Shirts'),
        ('Slim Fit Denim','DN-2081',72::numeric,18,'#5D7A99','Jeans'),
        ('Summer Linen Dress','DR-3018',95::numeric,8,'#E7C3A6','Dresses'),
        ('Essential Cotton Tee','TE-4104',28::numeric,6,'#B9C8B2','T-Shirts')
      ) AS v(name, sku, price, stock, color, category)
      JOIN categories c ON c.name=v.category
      ON CONFLICT (sku) DO NOTHING
    `);
    await pool.query(`INSERT INTO customers (name,email) VALUES ('Olivia Martin','olivia@example.com'),('Noah Williams','noah@example.com'),('Emma Davis','emma@example.com') ON CONFLICT (email) DO NOTHING`);
    res.json({ status: 'seeded' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/products', async (_req, res) => {
  try {
    const result = await pool.query(`SELECT p.*, c.name AS category FROM products p LEFT JOIN categories c ON c.id=p.category_id ORDER BY p.id DESC`);
    res.json(result.rows);
  } catch (error) { res.status(500).json({ error: 'Unable to load products' }); }
});

app.post('/api/products', async (req, res) => {
  const { name, sku, category = 'New', price = 0, stock = 0, color = '#DCE4F2' } = req.body;
  if (!name?.trim() || !sku?.trim()) return res.status(400).json({ error: 'Name and SKU are required' });
  try {
    await pool.query(`INSERT INTO categories (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`, [category]);
    const result = await pool.query(`
      INSERT INTO products (name, sku, category_id, price, stock, color)
      SELECT $1,$2,id,$3,$4,$5 FROM categories WHERE name=$6 RETURNING *
    `, [name.trim(), sku.trim(), price, stock, color, category]);
    res.status(201).json(result.rows[0]);
  } catch (error) { res.status(400).json({ error: 'Unable to create product' }); }
});

app.patch('/api/products/:id', async (req, res) => {
  const { price, stock } = req.body;
  try {
    const result = await pool.query('UPDATE products SET price=COALESCE($1,price), stock=COALESCE($2,stock) WHERE id=$3 RETURNING *', [price, stock, req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Product not found' });
    res.json(result.rows[0]);
  } catch (error) { res.status(400).json({ error: 'Unable to update product' }); }
});

app.get('/api/customers', async (_req, res) => {
  try {
    const result = await pool.query(`SELECT c.*, COALESCE(COUNT(o.id),0)::int AS order_count, COALESCE(SUM(o.total),0)::numeric AS total_spent FROM customers c LEFT JOIN orders o ON o.customer_id=c.id GROUP BY c.id ORDER BY c.id DESC`);
    res.json(result.rows);
  } catch (error) { res.status(500).json({ error: 'Unable to load customers' }); }
});

app.post('/api/customers', async (req, res) => {
  const { name, email } = req.body;
  if (!name?.trim() || !email?.trim()) return res.status(400).json({ error: 'Name and email are required' });
  try {
    const result = await pool.query('INSERT INTO customers (name,email) VALUES ($1,$2) RETURNING *', [name.trim(), email.trim().toLowerCase()]);
    res.status(201).json(result.rows[0]);
  } catch (error) { res.status(400).json({ error: 'Unable to create customer' }); }
});

app.get('/api/suppliers', async (_req, res) => {
  try {
    const result = await pool.query('SELECT id, name, email, phone FROM suppliers ORDER BY id DESC');
    res.json(result.rows);
  } catch (error) { res.status(500).json({ error: 'Unable to load suppliers' }); }
});

app.post('/api/suppliers', async (req, res) => {
  const { name, email = null, phone = null } = req.body;
  if (typeof name !== 'string' || !name.trim()) return res.status(400).json({ error: 'Supplier name is required' });
  try {
    const result = await pool.query(
      'INSERT INTO suppliers (name, email, phone) VALUES ($1, $2, $3) RETURNING id, name, email, phone',
      [name.trim(), typeof email === 'string' && email.trim() ? email.trim().toLowerCase() : null, typeof phone === 'string' && phone.trim() ? phone.trim() : null],
    );
    res.status(201).json(result.rows[0]);
  } catch (error) { res.status(400).json({ error: 'Unable to create supplier' }); }
});

app.get('/api/purchases', async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT p.*, s.name AS supplier_name
      FROM purchases p
      LEFT JOIN suppliers s ON s.id=p.supplier_id
      ORDER BY p.created_at DESC
    `);
    res.json(result.rows);
  } catch (error) { res.status(500).json({ error: 'Unable to load purchases' }); }
});

app.post('/api/purchases', async (req, res) => {
  const supplierId = Number(req.body.supplierId);
  const total = Number(req.body.total);
  if (!Number.isInteger(supplierId) || supplierId <= 0) return res.status(400).json({ error: 'Choose a supplier' });
  if (!Number.isFinite(total) || total < 0) return res.status(400).json({ error: 'Purchase total must be a non-negative number' });
  try {
    const result = await pool.query(`
      INSERT INTO purchases (supplier_id, status, total)
      VALUES ($1, 'pending', $2)
      RETURNING *
    `, [supplierId, total]);
    res.status(201).json(result.rows[0]);
  } catch (error) { res.status(400).json({ error: 'Unable to create purchase' }); }
});

app.get('/api/orders', async (_req, res) => {
  try {
    const result = await pool.query(`SELECT o.*, c.name AS customer_name FROM orders o LEFT JOIN customers c ON c.id=o.customer_id ORDER BY o.created_at DESC`);
    res.json(result.rows);
  } catch (error) { res.status(500).json({ error: 'Unable to load orders' }); }
});

app.post('/api/orders', async (req, res) => {
  const { customerId = null, items } = req.body;
  if (!Array.isArray(items) || !items.length) return res.status(400).json({ error: 'At least one item is required' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const total = items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0);
    const order = await client.query('INSERT INTO orders (customer_id,status,total) VALUES ($1,$2,$3) RETURNING *', [customerId, 'processing', total]);
    for (const item of items) {
      await client.query('INSERT INTO order_items (order_id,product_id,quantity,unit_price) VALUES ($1,$2,$3,$4)', [order.rows[0].id, item.productId || null, item.quantity, item.price]);
      if (item.productId) await client.query('UPDATE products SET stock=GREATEST(stock-$1,0) WHERE id=$2', [item.quantity, item.productId]);
    }
    await client.query('COMMIT');
    res.status(201).json(order.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    res.status(400).json({ error: 'Unable to create order' });
  } finally { client.release(); }
});

app.get('/api/dashboard', async (_req, res) => {
  try {
    const [orders, products, customers] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS count, COALESCE(SUM(total),0)::numeric AS sales FROM orders`),
      pool.query(`SELECT COUNT(*)::int AS count, COUNT(*) FILTER (WHERE stock<=8)::int AS low_stock FROM products`),
      pool.query(`SELECT COUNT(*)::int AS count FROM customers`),
    ]);
    res.json({ orders: orders.rows[0], products: products.rows[0], customers: customers.rows[0] });
  } catch (error) { res.status(500).json({ error: 'Unable to load dashboard' }); }
});

const port = process.env.PORT || 4000;
ensureSchema()
  .then(() => app.listen(port, () => console.log(`Store API listening on port ${port}`)))
  .catch((error) => {
    console.error('Database schema could not be initialized:', error.message);
    process.exitCode = 1;
  });
