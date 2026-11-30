# Product Management Guide

**Manage product catalogs and retail orders using the WIIL Platform JS SDK**

**Setup Time**: ~15 minutes

---

## Overview

The Product Management system provides comprehensive tools for managing product catalogs, variants, and customer orders.

**Key Resources:**
- `client.products` - Categories and products
- `client.productVariants` - Product variations (size, color)
- `client.productVariantAxes` - Define variation axes
- `client.productOrders` - Customer orders

---

## Prerequisites

1. Active WIIL Platform account
2. API key with business management permissions
3. Node.js project with wiil-js SDK installed

---

## Quick Start

```typescript
import { WiilClient } from 'wiil-js';

const client = new WiilClient({ apiKey: process.env.WIIL_API_KEY! });

// 1. Create a product category
const category = await client.products.createCategory({
  name: 'Electronics',
  description: 'Electronic devices and accessories',
  isDefault: false,
});

// 2. Create a product with required variants (SKUs live on the variants)
const product = await client.products.create({
  categoryId: category.id,
  name: 'Wireless Mouse',
  description: 'Ergonomic wireless mouse with 6 buttons',
  price: 29.99,
  trackInventory: true,
  isActive: true,
  isAlcoholic: false,
  variants: [
    {
      axisValues: {},
      sku: 'WM-2024-BLK',
      price: 29.99,
      isDefault: true,
      isActive: true,
    },
  ],
});

// 3. Create an order (requires variantId)
const variant = product.variants[0];
const order = await client.productOrders.create({
  customerId: 'cust_123',
  orderDate: Date.now(),
  items: [
    {
      productId: product.id,
      variantId: variant.id,
      itemName: product.name,
      sku: variant.sku,
      quantity: 2,
      unitPrice: 29.99,
      totalPrice: 59.98,
    },
  ],
  pricing: {
    subtotal: 59.98,
    total: 59.98,
  },
});

console.log(`Order Created: ${order.id}`);
```

---

## Product Categories

### Create Category

```typescript
const category = await client.products.createCategory({
  name: 'Electronics',
  description: 'Electronic devices and accessories',
  isDefault: false,
});

console.log(`Category Created: ${category.id}`);
```

### Get Category

```typescript
const category = await client.products.getCategory('category_123');

console.log(`Category: ${category.name}`);
```

### List Categories

```typescript
const result = await client.products.listCategories();

console.log(`Categories: ${result.data.length}`);
result.data.forEach(cat => {
  console.log(`- ${cat.name}`);
});
```

### Update Category

```typescript
const updated = await client.products.updateCategory({
  id: 'category_123',
  description: 'Updated description for electronics',
});

console.log(`Updated: ${updated.description}`);
```

### Delete Category

```typescript
await client.products.deleteCategory('category_123');
console.log('Category deleted');
```

### Batch Create Categories

```typescript
const result = await client.products.createCategoryBatch([
  { name: 'Electronics', description: 'Electronic devices', isDefault: false },
  { name: 'Accessories', description: 'Computer peripherals', isDefault: false },
  { name: 'Software', description: 'Digital products', isDefault: false },
]);

console.log(`Created ${result.data.length} categories`);
```

---

## Products

Products **require at least one variant**. The product carries a base `price`; each variant may set its own `price` (variants without one inherit the product's). SKU, barcode and stock live on each variant; the product only has an optional `skuPattern` and `barcodeFormat`. `create` and `createBatch` return the product with its `variants` and a computed `priceRange`.

### Create Product

```typescript
const product = await client.products.create({
  categoryId: 'category_123',
  name: 'Wireless Headphones',
  description: 'Premium noise-canceling wireless headphones',
  price: 199.99,
  trackInventory: true,
  isActive: true,
  isAlcoholic: false,
  variants: [
    {
      axisValues: {},
      sku: 'WH-2024-BLK',
      price: 199.99,
      stockQuantity: 25,
      isDefault: true,
      isActive: true,
    },
  ],
});

console.log(`Product Created: ${product.id}`);
console.log(`Variant ID: ${product.variants[0].id} (SKU ${product.variants[0].sku})`);
```

### Create Product with Multiple Variants

`axisValues` maps a variant axis ID to one of that axis's value IDs. Create the axes first (see [Variant Axes](#variant-axes)), bind them to the product with `axisBindings` (accepted only at creation), then select a value per axis on each variant.

```typescript
// IDs of axes created with client.productVariantAxes.create (see Variant Axes)
const SIZE_AXIS_ID = 'axis_size';   // values: 'sm', 'md', 'lg'
const COLOR_AXIS_ID = 'axis_color'; // values: 'black', 'white'

const tshirt = await client.products.create({
  categoryId: 'category_apparel',
  name: 'Classic T-Shirt',
  description: 'Comfortable cotton t-shirt',
  price: 24.99,
  skuPattern: 'TS-{size}-{color}',
  trackInventory: true,
  isActive: true,
  isAlcoholic: false,
  axisBindings: [
    { axisId: SIZE_AXIS_ID, displayOrder: 0 },
    { axisId: COLOR_AXIS_ID, displayOrder: 1 },
  ],
  variants: [
    {
      axisValues: { [SIZE_AXIS_ID]: 'sm', [COLOR_AXIS_ID]: 'black' },
      sku: 'TS-SM-BLK',
      price: 24.99,
      isDefault: true,
      isActive: true,
    },
    {
      axisValues: { [SIZE_AXIS_ID]: 'md', [COLOR_AXIS_ID]: 'black' },
      sku: 'TS-MD-BLK',
      price: 24.99,
      isDefault: false,
      isActive: true,
    },
    {
      axisValues: { [SIZE_AXIS_ID]: 'lg', [COLOR_AXIS_ID]: 'black' },
      sku: 'TS-LG-BLK',
      price: 26.99,
      isDefault: false,
      isActive: true,
    },
  ],
});

console.log(`Created product with ${tshirt.variants.length} variants`);
if (tshirt.priceRange) {
  console.log(`Price range: $${tshirt.priceRange.min} - $${tshirt.priceRange.max}`);
}
```

### Get Product

`get` returns the product without its variants; fetch variants through `client.productVariants`.

```typescript
const product = await client.products.get('product_123');

console.log(`Product: ${product.name}`);
console.log(`Base price: $${product.price}`);

const defaultVariant = await client.productVariants.getDefault(product.id);
if (defaultVariant) {
  console.log(`Default variant: ${defaultVariant.sku} - $${defaultVariant.price ?? product.price}`);
}
```

### List Products

```typescript
const result = await client.products.list();

console.log(`Products: ${result.data.length}`);
```

### Update Product

```typescript
const updated = await client.products.update({
  id: 'product_123',
  price: 179.99,
});

console.log(`Updated price: $${updated.price}`);
```

### Delete Product

```typescript
await client.products.delete('product_123');
console.log('Product deleted');
```

### Batch Create Products

```typescript
const result = await client.products.createBatch([
  {
    categoryId: 'cat_accessories',
    name: 'Wireless Mouse',
    description: 'Ergonomic wireless mouse',
    price: 29.99,
    trackInventory: true,
    isActive: true,
    isAlcoholic: false,
    variants: [{ axisValues: {}, sku: 'WM-001', price: 29.99, isDefault: true, isActive: true }],
  },
  {
    categoryId: 'cat_accessories',
    name: 'Mechanical Keyboard',
    description: 'RGB backlit mechanical keyboard',
    price: 89.99,
    trackInventory: true,
    isActive: true,
    isAlcoholic: false,
    variants: [{ axisValues: {}, sku: 'KB-001', price: 89.99, isDefault: true, isActive: true }],
  },
]);

console.log(`Created ${result.data.length} products`);
result.data.forEach(p => console.log(`- ${p.name}: ${p.variants.length} variant(s)`));
```

---

## Product Variants

Manage product variations separately. Each variant carries its own `sku`, and `axisValues` maps axis IDs to value IDs.

### Create Variant

```typescript
const SIZE_AXIS_ID = 'axis_size';
const COLOR_AXIS_ID = 'axis_color';

const variant = await client.productVariants.create({
  productId: 'product_123',
  axisValues: { [SIZE_AXIS_ID]: 'xl', [COLOR_AXIS_ID]: 'blue' },
  sku: 'TS-XL-BL',
  price: 29.99,
  isDefault: false,
  isActive: true,
});

console.log(`Variant Created: ${variant.id}`);
```

### Get Variant

```typescript
const variant = await client.productVariants.get('variant_123');

console.log(`Variant: ${variant.sku} - $${variant.price}`);
console.log(`Axis Values: ${JSON.stringify(variant.axisValues)}`); // { axisId: valueId }
```

### Get Variant by SKU

```typescript
const variant = await client.productVariants.getBySku('TS-XL-BL');

if (variant) {
  console.log(`Found: ${variant.sku} - $${variant.price}`);
}
```

### Get Default Variant

```typescript
const defaultVariant = await client.productVariants.getDefault('product_123');

if (defaultVariant) {
  console.log(`Default: ${defaultVariant.sku} - $${defaultVariant.price}`);
}
```

### Update Variant

```typescript
const updated = await client.productVariants.update('variant_123', {
  id: 'variant_123',
  price: 32.99,
  isActive: true,
});

console.log(`Updated price: $${updated.price}`);
```

### Delete Variant

```typescript
await client.productVariants.delete('variant_123');
console.log('Variant deleted');
```

### Batch Create Variants

```typescript
const SIZE_AXIS_ID = 'axis_size';
const COLOR_AXIS_ID = 'axis_color';

const result = await client.productVariants.createBatch([
  {
    productId: 'product_123',
    axisValues: { [SIZE_AXIS_ID]: 'md', [COLOR_AXIS_ID]: 'red' },
    sku: 'TS-MD-RD',
    price: 24.99,
    isDefault: false,
    isActive: true,
  },
  {
    productId: 'product_123',
    axisValues: { [SIZE_AXIS_ID]: 'lg', [COLOR_AXIS_ID]: 'white' },
    sku: 'TS-LG-WH',
    price: 26.99,
    isDefault: false,
    isActive: true,
  },
]);

console.log(`Created ${result.data.length} variants`);
```

---

## Variant Axes

Define the axes for product variations (Size, Color, Material, etc.). Axes are organization-level; you supply each value's `id`, and the server assigns the axis `id`. A variant's `axisValues` uses `{ [axis.id]: value.id }`.

### Create Axis

```typescript
import { VariantAxisType } from 'wiil-core-js';

const sizeAxis = await client.productVariantAxes.create({
  name: 'Size',
  type: VariantAxisType.TEXT,
  values: [
    { id: 'sm', label: 'Small', sortOrder: 0 },
    { id: 'md', label: 'Medium', sortOrder: 1 },
    { id: 'lg', label: 'Large', sortOrder: 2 },
    { id: 'xl', label: 'Extra Large', sortOrder: 3 },
  ],
  isActive: true,
});

console.log(`Axis Created: ${sizeAxis.id}`);
```

### Create Color Axis with Swatches

```typescript
import { VariantAxisType } from 'wiil-core-js';

const colorAxis = await client.productVariantAxes.create({
  name: 'Color',
  type: VariantAxisType.SWATCH,
  values: [
    { id: 'black', label: 'Black', swatchColor: '#000000', sortOrder: 0 },
    { id: 'white', label: 'White', swatchColor: '#FFFFFF', sortOrder: 1 },
    { id: 'red', label: 'Red', swatchColor: '#FF0000', sortOrder: 2 },
    { id: 'blue', label: 'Blue', swatchColor: '#0000FF', sortOrder: 3 },
  ],
  isActive: true,
});

console.log(`Color Axis Created: ${colorAxis.id}`);
```

### Get Axis

```typescript
const axis = await client.productVariantAxes.get('axis_123');

console.log(`Axis: ${axis.name}`);
console.log(`Type: ${axis.type}`);
console.log(`Values: ${axis.values.length}`);
```

### Get Axis by Name

```typescript
const axis = await client.productVariantAxes.getByName('Size');

if (axis) {
  console.log(`Found: ${axis.name} with ${axis.values.length} values`);
}
```

### List Axes

```typescript
const result = await client.productVariantAxes.list();

console.log(`Axes: ${result.data.length}`);
result.data.forEach(axis => {
  console.log(`- ${axis.name} (${axis.type}): ${axis.values.length} values`);
});
```

### Update Axis

```typescript
const updated = await client.productVariantAxes.update('axis_123', {
  id: 'axis_123',
  values: [
    { id: 'xs', label: 'Extra Small', sortOrder: 0 },
    { id: 'sm', label: 'Small', sortOrder: 1 },
    { id: 'md', label: 'Medium', sortOrder: 2 },
    { id: 'lg', label: 'Large', sortOrder: 3 },
    { id: 'xl', label: 'Extra Large', sortOrder: 4 },
  ],
});

console.log(`Updated: ${updated.values.length} values`);
```

### Delete Axis

```typescript
await client.productVariantAxes.delete('axis_123');
console.log('Axis deleted');
```

### Batch Create Axes

```typescript
import { VariantAxisType } from 'wiil-core-js';

const result = await client.productVariantAxes.createBatch([
  {
    name: 'Material',
    type: VariantAxisType.TEXT,
    values: [
      { id: 'cotton', label: 'Cotton', sortOrder: 0 },
      { id: 'polyester', label: 'Polyester', sortOrder: 1 },
    ],
    isActive: true,
  },
  {
    name: 'Style',
    type: VariantAxisType.TEXT,
    values: [
      { id: 'slim', label: 'Slim Fit', sortOrder: 0 },
      { id: 'regular', label: 'Regular Fit', sortOrder: 1 },
    ],
    isActive: true,
  },
]);

console.log(`Created ${result.data.length} axes`);
```

---

## Product Orders

### Create Order

```typescript
const order = await client.productOrders.create({
  customerId: 'cust_456',
  orderDate: Date.now(),
  items: [
    {
      productId: 'product_123',
      variantId: 'variant_456',
      itemName: 'Wireless Headphones',
      quantity: 1,
      unitPrice: 199.99,
      totalPrice: 199.99,
    },
  ],
  pricing: {
    subtotal: 199.99,
    total: 199.99,
  },
});

console.log(`Order Created: ${order.id}`);
```

### Get Order

```typescript
const order = await client.productOrders.get('order_123');

console.log(`Order: ${order.id}`);
console.log(`Status: ${order.status}`);
console.log(`Total: $${order.pricing.total}`);
```

### List Orders

```typescript
const result = await client.productOrders.list();

console.log(`Orders: ${result.data.length}`);
result.data.forEach(order => {
  console.log(`- ${order.id}: ${order.status} ($${order.pricing.total})`);
});
```

### Update Order

```typescript
const updated = await client.productOrders.update({
  id: 'order_123',
  pricing: {
    subtotal: 180.00,
    total: 180.00,
  },
});

console.log(`Updated total: $${updated.pricing.total}`);
```

### Update Order Status

```typescript
import { OrderStatus } from 'wiil-core-js';

// Takes a single object; `id` identifies the order
const updated = await client.productOrders.updateStatus({
  id: 'order_123',
  status: OrderStatus.CONFIRMED,
});

console.log(`Status: ${updated.status}`);

// When the order ships, add the shipped date and tracking number
await client.productOrders.updateStatus({
  id: 'order_123',
  status: OrderStatus.SHIPPED,
  shippedDate: Date.now(),
  trackingNumber: '1Z999AA10123456784',
});
```

`updateStatus` accepts `id` and `status` (required) plus optional `shippedDate`, `deliveredDate` and `trackingNumber`. Shipped and delivered dates are set only through `updateStatus`, not on create.

### Cancel Order

```typescript
const cancelled = await client.productOrders.cancel('order_123', {
  cancelReason: 'Customer requested cancellation',
});

console.log(`Status: ${cancelled.status}`);
```

### Delete Order

```typescript
await client.productOrders.delete('order_123');
console.log('Order deleted');
```

---

## Status Enums

### Order Status

```typescript
import { OrderStatus } from 'wiil-core-js';

// OrderStatus.PENDING        - 'pending'
// OrderStatus.CONFIRMED      - 'confirmed'
// OrderStatus.PREPARING      - 'preparing'
// OrderStatus.READY          - 'ready'
// OrderStatus.SHIPPED        - 'shipped'
// OrderStatus.OUT_FOR_DELIVERY - 'out_for_delivery'
// OrderStatus.COMPLETED      - 'completed'
// OrderStatus.CANCELLED      - 'cancelled'
// OrderStatus.RETURNED       - 'returned'
```

### Variant Axis Type

```typescript
import { VariantAxisType } from 'wiil-core-js';

// VariantAxisType.TEXT    - 'text'    Text labels (Size: Small, Medium, Large)
// VariantAxisType.SWATCH  - 'swatch'  Color swatches (value.swatchColor, e.g. '#FF0000')
// VariantAxisType.IMAGE   - 'image'   Image per value (value.imageId)
// VariantAxisType.NUMERIC - 'numeric' Numeric values (value.numericValue, e.g. 32)
```

---

## Complete Example: Electronics Store

```typescript
import { WiilClient } from 'wiil-js';
import { OrderStatus, VariantAxisType, PreferredContactMethod } from 'wiil-core-js';

async function setupElectronicsStore() {
  const client = new WiilClient({ apiKey: process.env.WIIL_API_KEY! });

  // 1. Create customer
  console.log('Creating customer...');
  const customer = await client.customers.create({
    phone_number: '+15551234567',
    firstname: 'John',
    lastname: 'Doe',
    preferred_language: 'en',
    preferred_contact_method: PreferredContactMethod.EMAIL,
    isValidatedNames: false,
  });
  console.log(`Customer: ${customer.id}`);

  // 2. Create categories
  console.log('\nCreating categories...');
  const computers = await client.products.createCategory({
    name: 'Computers',
    description: 'Laptops and desktops',
    isDefault: false,
  });

  const accessories = await client.products.createCategory({
    name: 'Accessories',
    description: 'Computer peripherals',
    isDefault: false,
  });
  console.log('Categories created');

  // 3. Create variant axes
  console.log('\nCreating variant axes...');
  const colorAxis = await client.productVariantAxes.create({
    name: 'Color',
    type: VariantAxisType.SWATCH,
    values: [
      { id: 'black', label: 'Black', swatchColor: '#000000', sortOrder: 0 },
      { id: 'silver', label: 'Silver', swatchColor: '#C0C0C0', sortOrder: 1 },
    ],
    isActive: true,
  });
  console.log(`Color axis: ${colorAxis.id}`);

  // 4. Create products with variants
  console.log('\nCreating products...');
  const laptop = await client.products.create({
    categoryId: computers.id,
    name: 'Pro Laptop 15"',
    description: '15-inch laptop with 16GB RAM',
    price: 1299.99,
    trackInventory: true,
    isActive: true,
    isAlcoholic: false,
    axisBindings: [{ axisId: colorAxis.id, displayOrder: 0 }],
    variants: [
      { axisValues: { [colorAxis.id]: 'black' }, sku: 'LT-PRO-15-BLK', price: 1299.99, isDefault: true, isActive: true },
      { axisValues: { [colorAxis.id]: 'silver' }, sku: 'LT-PRO-15-SLV', price: 1349.99, isDefault: false, isActive: true },
    ],
  });

  const mouse = await client.products.create({
    categoryId: accessories.id,
    name: 'Wireless Mouse',
    description: 'Ergonomic wireless mouse',
    price: 29.99,
    trackInventory: true,
    isActive: true,
    isAlcoholic: false,
    variants: [
      { axisValues: {}, sku: 'MS-WL', price: 29.99, isDefault: true, isActive: true },
    ],
  });
  console.log('Products created');

  // 5. Create order (unit prices from the variants, falling back to the product price)
  console.log('\nCreating order...');
  const laptopBlack = laptop.variants[0];
  const mouseDefault = mouse.variants[0];
  const laptopPrice = laptopBlack.price ?? laptop.price;
  const mousePrice = mouseDefault.price ?? mouse.price;
  const subtotal = laptopPrice + mousePrice * 2;

  const order = await client.productOrders.create({
    customerId: customer.id,
    orderDate: Date.now(),
    items: [
      {
        productId: laptop.id,
        variantId: laptopBlack.id,
        itemName: 'Pro Laptop 15" (Black)',
        sku: laptopBlack.sku,
        quantity: 1,
        unitPrice: laptopPrice,
        totalPrice: laptopPrice,
      },
      {
        productId: mouse.id,
        variantId: mouseDefault.id,
        itemName: 'Wireless Mouse',
        sku: mouseDefault.sku,
        quantity: 2,
        unitPrice: mousePrice,
        totalPrice: mousePrice * 2,
      },
    ],
    pricing: {
      subtotal,
      total: subtotal,
    },
  });
  console.log(`Order Created: ${order.id}`);

  // 6. Update order status through lifecycle
  console.log('\nProcessing order...');

  await client.productOrders.updateStatus({
    id: order.id,
    status: OrderStatus.CONFIRMED,
  });
  console.log('Order confirmed');

  await client.productOrders.updateStatus({
    id: order.id,
    status: OrderStatus.SHIPPED,
    shippedDate: Date.now(),
    trackingNumber: '1Z999AA10123456784',
  });
  console.log('Order shipped');

  await client.productOrders.updateStatus({
    id: order.id,
    status: OrderStatus.COMPLETED,
    deliveredDate: Date.now(),
  });
  console.log('Order completed');

  return { customer, categories: [computers, accessories], products: [laptop, mouse], order };
}

setupElectronicsStore().catch(console.error);
```

---

## Best Practices

### 1. Always Include Variants

```typescript
// Every product needs at least one variant; the SKU goes on the variant
const product = await client.products.create({
  categoryId: 'cat_123',
  name: 'Widget',
  price: 19.99,
  trackInventory: true,
  isActive: true,
  isAlcoholic: false,
  variants: [
    { axisValues: {}, sku: 'WGT-001', price: 19.99, isDefault: true, isActive: true },
  ],
});
```

### 2. Use variantId in Orders

```typescript
// Order items require variantId; a variant without a price uses the product price
const variant = product.variants[0];
const unitPrice = variant.price ?? product.price;

const order = await client.productOrders.create({
  customerId: customer.id,
  orderDate: Date.now(),
  items: [
    {
      productId: product.id,
      variantId: variant.id,  // Required
      itemName: product.name,
      sku: variant.sku,
      quantity: 1,
      unitPrice,
      totalPrice: unitPrice,
    },
  ],
  pricing: { subtotal: unitPrice, total: unitPrice },
});
```

### 3. Define Axes for Complex Products

```typescript
import { VariantAxisType } from 'wiil-core-js';

// Create axes first; you choose the value IDs, the server assigns the axis ID
const sizeAxis = await client.productVariantAxes.create({
  name: 'Size',
  type: VariantAxisType.TEXT,
  values: [
    { id: 'sm', label: 'Small', sortOrder: 0 },
    { id: 'md', label: 'Medium', sortOrder: 1 },
    { id: 'lg', label: 'Large', sortOrder: 2 },
  ],
  isActive: true,
});

// Bind the axis to the product, then map axis ID -> value ID on each variant
const product = await client.products.create({
  categoryId: 'cat_apparel',
  name: 'Hoodie',
  price: 24.99,
  axisBindings: [{ axisId: sizeAxis.id, displayOrder: 0 }],
  variants: [
    { axisValues: { [sizeAxis.id]: 'sm' }, sku: 'HD-SM', isDefault: true, isActive: true },
    { axisValues: { [sizeAxis.id]: 'md' }, sku: 'HD-MD', isDefault: false, isActive: true },
    { axisValues: { [sizeAxis.id]: 'lg' }, sku: 'HD-LG', price: 26.99, isDefault: false, isActive: true },
  ],
});
// Small and Medium inherit the product price (24.99); Large overrides it
```

### 4. Status Progression

```typescript
// Follow the standard order lifecycle
// pending → confirmed → preparing → ready → shipped / out_for_delivery → completed
// Set shippedDate and trackingNumber when shipping, deliveredDate on completion
```

---

## Troubleshooting

### Missing variants

**Problem**: "Product must have at least one variant"

**Solution**: Include the `variants` array when creating products:
```typescript
const product = await client.products.create({
  // ... other fields
  variants: [
    { axisValues: {}, price: 29.99, isDefault: true, isActive: true },
  ],
});
```

### Missing variantId in order

**Problem**: "variantId is required for order items"

**Solution**: Include variantId for each order item:
```typescript
const order = await client.productOrders.create({
  items: [
    {
      productId: product.id,
      variantId: product.variants[0].id,  // Required
      // ... other fields
    },
  ],
  // ...
});
```

### Invalid order status update

**Problem**: Status update fails

**Solution**: Pass a single object with `id` and `status`:
```typescript
await client.productOrders.updateStatus({
  id: orderId,  // Required
  status: OrderStatus.CONFIRMED,
});
```

---

[Back to Examples](../README.md)
