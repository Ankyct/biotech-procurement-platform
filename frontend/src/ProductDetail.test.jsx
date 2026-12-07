import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import ProductDetail from './ProductDetail';
import { CartProvider } from './CartContext';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const product = { name: 'Sterile Pipette Tips', description: 'Laboratory tips.', price: 24.99, vendor: 'Example Vendor', vendorId: 'example-vendor', specifications: { Material: 'Polypropylene' } };

it('loads details from the API and renders vendor specifications', async () => {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => product });
  vi.stubGlobal('fetch', fetchMock);
  render(
    <CartProvider>
      <ProductDetail id="1" />
    </CartProvider>
  );
  expect(screen.getByRole('status').textContent).toContain('Loading');
  expect(await screen.findByRole('heading', { name: product.name })).toBeTruthy();
  for (const text of ['$24.99', product.vendor, product.description, 'Polypropylene']) expect(screen.getByText(text)).toBeTruthy();
  expect(screen.getByRole('link', { name: product.vendor }).getAttribute('href')).toBe('/vendors/example-vendor');
  expect(fetchMock).toHaveBeenCalledWith('/api/products/1', expect.any(Object));
});

it('shows not found for a missing ID', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 404 }));
  render(
    <CartProvider>
      <ProductDetail id="999" />
    </CartProvider>
  );
  expect(await screen.findByRole('heading', { name: 'Product not found' })).toBeTruthy();
});

it('lets the customer retry a failed request', async () => {
  let productAttempts = 0;

  vi.stubGlobal('fetch', vi.fn((url) => {
    if (url === '/api/products/1') {
      productAttempts++;

      if (productAttempts === 1) {
        return Promise.reject(new Error('offline'));
      }

      return Promise.resolve({
        ok: true,
        json: async () => product
      });
    }

    if (url === '/api/auth/me') {
      return Promise.resolve({ ok: false, status: 401 });
    }

    if (url === '/api/cart') {
      return Promise.resolve({ ok: false, status: 401 });
    }

    return Promise.reject(new Error(`Unexpected URL: ${url}`));
  }));

  render(
    <CartProvider>
      <ProductDetail id="1" />
    </CartProvider>
  );
  expect(await screen.findByRole('alert')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByRole('heading', { name: product.name })).toBeTruthy();
});

it('ignores a stale response when navigating between products', async () => {
  let resolveFirst;
  const first = new Promise(resolve => { resolveFirst = resolve; });

  vi.stubGlobal('fetch', vi.fn((url) => {
    if (url === '/api/products/1') {
      return first;
    }

    if (url === '/api/products/2') {
      return Promise.resolve({
        ok: true,
        json: async () => ({
          ...product,
          name: 'PCR Kit'
        })
      });
    }

    if (url === '/api/auth/me' || url === '/api/cart') {
      return Promise.resolve({
        ok: false,
        status: 401
      });
    }

    return Promise.reject(new Error(`Unexpected URL: ${url}`));
  }));

  const view = render(
    <CartProvider>
      <ProductDetail id="1" />
    </CartProvider>
  );
  view.rerender(
    <CartProvider>
      <ProductDetail id="2" />
    </CartProvider>
  );
  expect(await screen.findByRole('heading', { name: 'PCR Kit' })).toBeTruthy();
  await act(async () => { resolveFirst({ ok: true, json: async () => product }); });
  expect(screen.queryByRole('heading', { name: product.name })).toBeNull();
});
