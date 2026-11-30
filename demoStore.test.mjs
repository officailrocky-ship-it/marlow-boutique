import assert from 'node:assert/strict';
import test from 'node:test';
import { demoApi } from '../src/services/demoStore.ts';

test('demo catalog records sales and deducts stock', async () => {
  const [product] = await demoApi('/products');
  const stockBefore = product.stock;
  const order = await demoApi('/orders', {
    method: 'POST',
    body: JSON.stringify({
      items: [{ productId: product.id, quantity: 1, price: product.price }],
    }),
  });

  assert.equal(order.total, product.price);
  assert.equal(order.status, 'demo-recorded');
  assert.equal((await demoApi('/products'))[0].stock, stockBefore - 1);
  assert.equal((await demoApi('/dashboard')).orders.count, 1);
});

test('demo catalog rejects a sale that exceeds stock', async () => {
  const [product] = await demoApi('/products');
  const dashboardBefore = await demoApi('/dashboard');
  await assert.rejects(
    demoApi('/orders', {
      method: 'POST',
      body: JSON.stringify({
        items: [{ productId: product.id, quantity: product.stock + 1 }],
      }),
    }),
    /does not have enough stock/,
  );
  assert.equal((await demoApi('/dashboard')).orders.count, dashboardBefore.orders.count);
});

test('demo checkout attaches a selected customer to the recorded order', async () => {
  const [product] = await demoApi('/products');
  const [customer] = await demoApi('/customers');
  const customerBefore = (await demoApi('/customers')).find((entry) => entry.id === customer.id);
  const order = await demoApi('/orders', {
    method: 'POST',
    body: JSON.stringify({
      customerId: customer.id,
      items: [{ productId: product.id, quantity: 1 }],
    }),
  });

  assert.equal(order.customer_name, customer.name);
  const customerAfter = (await demoApi('/customers')).find((entry) => entry.id === customer.id);
  assert.equal(customerAfter.order_count, customerBefore.order_count + 1);
});

test('demo suppliers can be used to record purchases', async () => {
  const [supplier] = await demoApi('/suppliers');
  const purchase = await demoApi('/purchases', {
    method: 'POST',
    body: JSON.stringify({ supplierId: supplier.id, total: 125 }),
  });

  assert.equal(purchase.supplier_name, supplier.name);
  assert.equal(purchase.total, 125);
  assert.equal((await demoApi('/purchases')).length, 1);
});
