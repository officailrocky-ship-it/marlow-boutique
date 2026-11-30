export type DemoProduct = {
  id: number | string;
  name: string;
  sku: string;
  category?: string;
  stock: number;
  price: number;
  color?: string;
};

type DemoCustomer = {
  id: number;
  name: string;
  email: string;
};

type DemoSupplier = {
  id: number;
  name: string;
  email: string;
  phone: string;
};

type DemoPurchase = {
  id: number;
  supplier_id: number;
  supplier_name: string;
  status: string;
  total: number;
};

type DemoOrder = {
  id: number;
  total: number;
  status: string;
  customer_name: string | null;
};

type DemoRequestBody = {
  name?: string;
  sku?: string;
  category?: string;
  price?: number;
  stock?: number;
  email?: string;
  phone?: string;
  customerId?: number;
  supplierId?: number;
  total?: number;
  items?: {
    productId: number | string;
    quantity: number;
  }[];
};

export const DEMO_PRODUCTS: DemoProduct[] = [
  { id: '1', name: 'Classic Oxford Shirt', sku: 'SH-1042', category: 'Shirts', stock: 42, price: 48, color: '#8CA7C7' },
  { id: '2', name: 'Slim Fit Denim', sku: 'DN-2081', category: 'Jeans', stock: 18, price: 72, color: '#5D7A99' },
  { id: '3', name: 'Summer Linen Dress', sku: 'DR-3018', category: 'Dresses', stock: 8, price: 95, color: '#E7C3A6' },
  { id: '4', name: 'Essential Cotton Tee', sku: 'TE-4104', category: 'T-Shirts', stock: 6, price: 28, color: '#B9C8B2' },
];

const products = DEMO_PRODUCTS.map((product) => ({ ...product }));
const customers: DemoCustomer[] = [
  { id: 1, name: 'Olivia Martin', email: 'olivia@example.com' },
  { id: 2, name: 'Noah Williams', email: 'noah@example.com' },
  { id: 3, name: 'Emma Davis', email: 'emma@example.com' },
];
const suppliers: DemoSupplier[] = [
  { id: 1, name: 'Northline Apparel', email: 'orders@northline.example', phone: '555-0101' },
  { id: 2, name: 'Thread & Co.', email: 'hello@thread.example', phone: '555-0102' },
];
const purchases: DemoPurchase[] = [];
const orders: DemoOrder[] = [];

let nextProductId = 5;
let nextCustomerId = 4;
let nextSupplierId = 3;
let nextPurchaseId = 1;
let nextOrderId = 1;

function getDashboard() {
  return {
    orders: {
      count: orders.length,
      sales: orders.reduce((total, order) => total + order.total, 0),
    },
    products: {
      count: products.length,
      low_stock: products.filter((product) => product.stock <= 8).length,
    },
    customers: { count: customers.length },
  };
}

export async function demoApi<T>(path: string, options?: RequestInit): Promise<T> {
  const method = options?.method ?? 'GET';
  const body = options?.body
    ? JSON.parse(String(options.body)) as DemoRequestBody
    : {};
  let result: unknown;

  if (method === 'GET' && path === '/dashboard') {
    result = getDashboard();
  } else if (method === 'GET' && path === '/products') {
    result = products.map((product) => ({ ...product }));
  } else if (method === 'POST' && path === '/products') {
    const name = body.name?.trim();
    const sku = body.sku?.trim();
    if (!name || !sku) throw new Error('Name and SKU are required');
    if (products.some((product) => product.sku.toLowerCase() === sku.toLowerCase())) {
      throw new Error('A product with this SKU already exists');
    }

    const product: DemoProduct = {
      id: nextProductId++,
      name,
      sku,
      category: body.category?.trim() || 'New',
      price: Number(body.price ?? 0),
      stock: Number(body.stock ?? 0),
      color: '#DCE4F2',
    };
    if (!Number.isFinite(product.price) || product.price < 0 ||
      !Number.isInteger(product.stock) || product.stock < 0) {
      throw new Error('Price and stock must be valid non-negative numbers');
    }
    products.unshift(product);
    result = { ...product };
  } else if (method === 'GET' && path === '/customers') {
    result = customers.map((customer) => {
      const customerOrders = orders.filter((order) => order.customer_name === customer.name);
      return {
        ...customer,
        order_count: customerOrders.length,
        total_spent: customerOrders.reduce((total, order) => total + order.total, 0),
      };
    });
  } else if (method === 'POST' && path === '/customers') {
    const name = body.name?.trim();
    const email = body.email?.trim().toLowerCase();
    if (!name || !email) throw new Error('Name and email are required');
    if (customers.some((customer) => customer.email === email)) {
      throw new Error('A customer with this email already exists');
    }
    const customer = { id: nextCustomerId++, name, email };
    customers.unshift(customer);
    result = { ...customer };
  } else if (method === 'GET' && path === '/suppliers') {
    result = suppliers.map((supplier) => ({ ...supplier }));
  } else if (method === 'POST' && path === '/suppliers') {
    const name = body.name?.trim();
    if (!name) throw new Error('Supplier name is required');
    const supplier = {
      id: nextSupplierId++,
      name,
      email: body.email?.trim() ?? '',
      phone: body.phone?.trim() ?? '',
    };
    suppliers.unshift(supplier);
    result = { ...supplier };
  } else if (method === 'GET' && path === '/purchases') {
    result = purchases.map((purchase) => ({ ...purchase }));
  } else if (method === 'POST' && path === '/purchases') {
    const supplier = suppliers.find((candidate) => candidate.id === Number(body.supplierId));
    const total = Number(body.total);
    if (!supplier) throw new Error('Choose a supplier');
    if (!Number.isFinite(total) || total < 0) throw new Error('Purchase total must be a non-negative number');
    const purchase: DemoPurchase = {
      id: nextPurchaseId++,
      supplier_id: supplier.id,
      supplier_name: supplier.name,
      status: 'pending',
      total,
    };
    purchases.unshift(purchase);
    result = { ...purchase };
  } else if (method === 'GET' && path === '/orders') {
    result = orders.map((order) => ({ ...order }));
  } else if (method === 'POST' && path === '/orders') {
    if (!Array.isArray(body.items) || body.items.length === 0) {
      throw new Error('At least one item is required');
    }

    const lines = body.items.map((item) => {
      const product = products.find((candidate) => String(candidate.id) === String(item.productId));
      if (!product) throw new Error('A cart item is no longer available');
      if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
        throw new Error('Item quantities must be positive whole numbers');
      }
      if (product.stock < item.quantity) {
        throw new Error(`${product.name} does not have enough stock`);
      }
      return { product, quantity: item.quantity };
    });

    const customer = customers.find((candidate) => candidate.id === body.customerId);
    const order: DemoOrder = {
      id: nextOrderId++,
      total: lines.reduce((total, line) => total + line.product.price * line.quantity, 0),
      status: 'demo-recorded',
      customer_name: customer?.name ?? null,
    };
    lines.forEach(({ product, quantity }) => {
      product.stock -= quantity;
    });
    orders.unshift(order);
    result = { ...order };
  } else {
    throw new Error(`Demo mode does not support ${method} ${path}`);
  }

  return result as T;
}
