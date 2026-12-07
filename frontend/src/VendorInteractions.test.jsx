import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import VendorInteractions from './VendorInteractions';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const ok = (data) => ({ ok: true, status: 200, json: async () => data });

it('lists each vendor with its interaction type and links to the vendor profile', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok([
    { profileId: 'example-biosupplier', vendorName: 'Example BioSupplier', type: 'ORDERED', count: 2 },
    { profileId: 'example-biosupplier', vendorName: 'Example BioSupplier', type: 'CONTACTED', count: 1 },
    { profileId: 'example-vendor', vendorName: 'Example Vendor', type: 'CONTACTED', count: 1 }
  ])));

  render(<VendorInteractions />);

  const links = await screen.findAllByRole('link', { name: 'Example BioSupplier' });
  expect(links).toHaveLength(2);
  expect(links[0].getAttribute('href')).toBe('/vendors/example-biosupplier');
  expect(screen.getByText('Placed an order (2)')).toBeTruthy();
  expect(screen.getAllByText('Contacted')).toHaveLength(2);
  expect(screen.getByRole('link', { name: 'Example Vendor' }).getAttribute('href')).toBe('/vendors/example-vendor');
});

it('shows an empty state when there are no interactions', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok([])));
  render(<VendorInteractions />);
  expect(await screen.findByText(/No vendor interactions yet/)).toBeTruthy();
});

it('tells vendors the log is for customers', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 403 }));
  render(<VendorInteractions />);
  expect((await screen.findByRole('alert')).textContent).toContain('Only customers');
});