import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor
} from '@testing-library/react';

import { CartProvider } from './CartContext';
import Cart from './Cart';
import CartQuantityControl from './CartQuantityControl';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

// Simulate backend cart data.
function setupCartMock(initialQuantity = 0) {
  let quantity = initialQuantity;

  const getCart = () => ({
    items: quantity > 0
      ? [{
          productId: 2,
          name: 'PCR Kit',
          vendor: 'Example BioSupplier',
          price: 120,
          quantity,
          subtotal: quantity * 120
        }]
      : [],
    totalQuantity: quantity,
    totalPrice: quantity * 120
  });

  const fetchMock = vi.fn(async (url, options = {}) => {
    const method = options.method || 'GET';

    if (url === '/api/cart' && method === 'GET') {
      return {
        ok: true,
        status: 200,
        json: async () => getCart()
      };
    }

    if (url === '/api/cart/items' && method === 'POST') {
      const body = JSON.parse(options.body);
      quantity += body.quantity;
    } else if (
      url === '/api/cart/items/2' &&
      method === 'PATCH'
    ) {
      quantity = JSON.parse(options.body).quantity;
    } else if (
      url === '/api/cart/items/2' &&
      method === 'DELETE'
    ) {
      quantity = 0;
    } else {
      throw new Error(`Unexpected request: ${method} ${url}`);
    }

    return {
      ok: true,
      status: 200,
      json: async () => getCart()
    };
  });

  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const product = {
  id: 2,
  name: 'PCR Kit',
  vendor: 'Example BioSupplier',
  price: 120
};

it('adds a product to the cart', async () => {
  const fetchMock = setupCartMock();

  render(
    <CartProvider>
      <CartQuantityControl product={product} />
    </CartProvider>
  );

  fireEvent.click(
    screen.getByRole('button', { name: 'Add to cart' })
  );

  await waitFor(() => {
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/cart/items',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          productId: 2,
          quantity: 1
        })
      })
    );
  });

  expect(
    await screen.findByText(/1 added|1 in cart/i)
  ).toBeTruthy();
});

it('displays cart items and calculates total', async () => {
  setupCartMock(2);

  render(
    <CartProvider>
      <Cart />
    </CartProvider>
  );

  expect(
    await screen.findByRole('heading', { name: 'PCR Kit' })
  ).toBeTruthy();

  expect(screen.getByText('Price: $120.00')).toBeTruthy();
  expect(screen.getByText('Subtotal: $240.00')).toBeTruthy();
  expect(screen.getByText('Total: $0.00')).toBeTruthy();

  fireEvent.click(
    screen.getByRole('checkbox', { name: 'Select PCR Kit' })
  );

  expect(screen.getByText('Total: $240.00')).toBeTruthy();
});

it('updates the quantity of a cart item', async () => {
  const fetchMock = setupCartMock(2);

  render(
    <CartProvider>
      <Cart />
    </CartProvider>
  );

  const quantitySelect = await screen.findByLabelText('Quantity');

  fireEvent.change(quantitySelect, {
    target: { value: '3' }
  });

  await waitFor(() => {
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/cart/items/2',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ quantity: 3 })
      })
    );
  });

  expect(
    await screen.findByText('Subtotal: $360.00')
  ).toBeTruthy();
});

it('removes a product from the cart', async () => {
  const fetchMock = setupCartMock(1);

  render(
    <CartProvider>
      <Cart />
    </CartProvider>
  );

  const removeButton = await screen.findByRole('button', {
    name: 'Remove PCR Kit from cart'
  });

  fireEvent.click(removeButton);

  await waitFor(() => {
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/cart/items/2',
      expect.objectContaining({
        method: 'DELETE'
      })
    );
  });

  expect(
    await screen.findByText('Your cart is empty.')
  ).toBeTruthy();
});

it('checks out only selected products', async () => {
  let cartItems = [
    {
      productId: 1,
      name: 'Sterile Pipette Tips',
      vendor: 'Example Vendor',
      price: 24.99,
      quantity: 1,
      subtotal: 24.99
    },
    {
      productId: 2,
      name: 'PCR Kit',
      vendor: 'Example BioSupplier',
      price: 120,
      quantity: 2,
      subtotal: 240
    }
  ];

  const getCart = () => ({
    items: cartItems,
    totalQuantity: cartItems.reduce(
      (sum, item) => sum + item.quantity, 0
    ),
    totalPrice: cartItems.reduce(
      (sum, item) => sum + item.subtotal, 0
    )
  });

  const fetchMock = vi.fn(async (url, options = {}) => {
    const method = options.method || 'GET';

    if (url === '/api/cart' && method === 'GET') {
      return {
        ok: true,
        status: 200,
        json: async () => getCart()
      };
    }

    if (url === '/api/orders' && method === 'POST') {
      const { selectedProductIds } = JSON.parse(options.body);

      cartItems = cartItems.filter(
        (item) => !selectedProductIds.includes(item.productId)
      );

      return {
        ok: true,
        status: 201,
        json: async () => ({ orderIds: [1001] })
      };
    }

    throw new Error(`Unexpected request: ${method} ${url}`);
  });

  vi.stubGlobal('fetch', fetchMock);

  // Prevent navigation from affecting the test.
  const originalLocation = window.location;

  render(
    <CartProvider>
      <Cart />
    </CartProvider>
  );

  expect(
    await screen.findByRole('heading', { name: 'PCR Kit' })
  ).toBeTruthy();

  const checkoutButton = screen.getByRole('button', {
    name: 'Checkout (0)'
  });

  expect(checkoutButton.disabled).toBe(true);

  fireEvent.click(
    screen.getByRole('checkbox', { name: 'Select PCR Kit' })
  );

  expect(screen.getByText('Total: $240.00')).toBeTruthy();

  fireEvent.click(
    screen.getByRole('button', { name: 'Checkout (2)' })
  );

  // Select a demo payment method.
  fireEvent.click(
    screen.getByRole('radio', { name: 'Credit / Debit Card' })
  );

  fireEvent.click(
    screen.getByRole('button', { name: 'Continue' })
  );

  // Complete simulated payment.
  fireEvent.click(
    screen.getByRole('button', { name: 'Success' })
  );

  await waitFor(() => {
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/orders',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          selectedProductIds: [2]
        })
      })
    );
  });
});

it('keeps the cart unchanged when payment fails', async () => {
  const fetchMock = setupCartMock(2);

  render(
    <CartProvider>
      <Cart />
    </CartProvider>
  );

  await screen.findByRole('heading', { name: 'PCR Kit' });

  fireEvent.click(
    screen.getByRole('checkbox', { name: 'Select PCR Kit' })
  );

  fireEvent.click(
    screen.getByRole('button', { name: 'Checkout (2)' })
  );

  fireEvent.click(
    screen.getByRole('radio', { name: 'PayPal' })
  );

  fireEvent.click(
    screen.getByRole('button', { name: 'Continue' })
  );

  fireEvent.click(
    screen.getByRole('button', { name: 'Fail' })
  );

  expect(screen.getByText('Payment Failed')).toBeTruthy();

  // Failed payment must not create an order.
  expect(
    fetchMock.mock.calls.some(
      ([url, options]) =>
        url === '/api/orders' && options?.method === 'POST'
    )
  ).toBe(false);

  // Cart should still contain the same product and quantity.
  expect(screen.getByText('Subtotal: $240.00')).toBeTruthy();
  expect(screen.getByText('Total: $240.00')).toBeTruthy();
});