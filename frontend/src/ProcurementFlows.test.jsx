import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import AccountLayout from './AccountLayout';
import Orders from './Orders';
import VendorProfile from './VendorProfile';
import { CartProvider } from './CartContext';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  sessionStorage.removeItem('account-navigation');
});

const ok = (data) => ({ ok: true, json: async () => data });

it.each(['https://example.com', null])('shows the vendor website only when supplied (%s)', async (website) => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok({ name: 'Demo Supplier', website })));
  render(<VendorProfile id="demo-supplier" />);
  await screen.findByRole('heading', { name: 'Demo Supplier' });
  const link = screen.queryByRole('link', { name: /visit official website/i });
  if (website) {
    expect(link.getAttribute('href')).toBe(website);
    expect(link.getAttribute('target')).toBe('_blank');
  } else {
    expect(link).toBeNull();
  }
});

it('lets the vendor save an order status', async () => {
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(ok({ role: 'VENDOR' }))
    .mockResolvedValueOnce(ok({ id: 1001, itemName: 'PCR Kit', status: 'CONFIRMED' }))
    .mockResolvedValueOnce({ ok: true, status: 204 });
  vi.stubGlobal('fetch', fetchMock);
  render(<Orders id="1001" />);
  fireEvent.change(await screen.findByLabelText('Update status'), { target: { value: 'OUT_FOR_DELIVERY' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save status' }));
  await screen.findByText('Order status saved.');
  expect(screen.getByText('Out for Delivery', { selector: '.order-status' })).toBeTruthy();
  expect(fetchMock).toHaveBeenLastCalledWith('/api/orders/1001/status', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'OUT_FOR_DELIVERY' }),
  });
});

it('shows the saved status to the customer without edit controls', async () => {
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(ok({ role: 'CUSTOMER' }))
    .mockResolvedValueOnce(ok({ id: 1001, itemName: 'PCR Kit', status: 'DELIVERED' })));
  render(<Orders id="1001" />);
  expect(await screen.findByText('Delivered')).toBeTruthy();
  expect(screen.queryByLabelText('Update status')).toBeNull();
});

it('collapses account navigation while keeping the current content visible', () => {
  const orders = render(<CartProvider><AccountLayout section="orders"><main><h1>Orders</h1></main></AccountLayout></CartProvider>);
  const links = screen.getAllByRole('link');

  expect(links.map(link => link.textContent)).toEqual([
    'Account',
    'Search',
    'Orders',
    'Cart'
  ]);
  expect(links[2].getAttribute('href')).toBe('/orders');
  expect(links[2].getAttribute('aria-current')).toBe('true');

  fireEvent.click(screen.getByRole('button', { name: 'Collapse account navigation' }));
  expect(screen.queryByRole('navigation')).toBeNull();
  expect(screen.getByRole('heading', { name: 'Orders' })).toBeTruthy();

  orders.unmount();
  render(<CartProvider><AccountLayout><main><h1>Products &amp; Services</h1></main></AccountLayout></CartProvider>);
  expect(screen.queryByRole('navigation')).toBeNull();
  expect(screen.getByRole('heading', { name: 'Products & Services' })).toBeTruthy();

  const expand = screen.getByRole('button', { name: 'Expand account navigation' });
  expect(expand.getAttribute('aria-expanded')).toBe('false');
  fireEvent.click(expand);
  expect(screen.getByRole('navigation')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Orders' }).hasAttribute('aria-current')).toBe(false);
});

it('lets the customer cancel an unshipped order after confirming in the dialog', async () => {
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(ok({ role: 'CUSTOMER' }))
    .mockResolvedValueOnce(ok({ id: 1001, itemName: 'PCR Kit', status: 'CONFIRMED' }))
    .mockResolvedValueOnce({ ok: true, status: 204 });
  vi.stubGlobal('fetch', fetchMock);
  render(<Orders id="1001" />);
  fireEvent.click(await screen.findByRole('button', { name: 'Cancel Order' }));
  expect(screen.getByRole('dialog', { name: 'Cancel this order?' })).toBeTruthy();
  expect(fetchMock).toHaveBeenCalledTimes(2);
  fireEvent.click(screen.getByRole('button', { name: 'Yes, cancel order' }));
  await screen.findByText('Order canceled.');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByText('Canceled', { selector: '.order-status' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Cancel Order' })).toBeNull();
  expect(fetchMock).toHaveBeenLastCalledWith('/api/orders/1001/cancel', { method: 'POST' });
});

it('does not cancel the order when the customer keeps it in the dialog', async () => {
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(ok({ role: 'CUSTOMER' }))
    .mockResolvedValueOnce(ok({ id: 1001, itemName: 'PCR Kit', status: 'CONFIRMED' }));
  vi.stubGlobal('fetch', fetchMock);
  render(<Orders id="1001" />);
  fireEvent.click(await screen.findByRole('button', { name: 'Cancel Order' }));
  fireEvent.click(screen.getByRole('button', { name: 'Keep order' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(screen.getByText('Confirmed', { selector: '.order-status' })).toBeTruthy();
});

it.each(['SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'])(
  'does not offer cancel once the order is %s', async (orderStatus) => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(ok({ role: 'CUSTOMER' }))
      .mockResolvedValueOnce(ok({ id: 1001, itemName: 'PCR Kit', status: orderStatus })));
    render(<Orders id="1001" />);
    await screen.findByText('ORDER #1001');
    expect(screen.queryByRole('button', { name: 'Cancel Order' })).toBeNull();
  });

it('does not offer cancel to vendors', async () => {
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(ok({ role: 'VENDOR' }))
    .mockResolvedValueOnce(ok({ id: 1001, itemName: 'PCR Kit', status: 'CONFIRMED' })));
  render(<Orders id="1001" />);
  await screen.findByLabelText('Update status');
  expect(screen.queryByRole('button', { name: 'Cancel Order' })).toBeNull();
});
