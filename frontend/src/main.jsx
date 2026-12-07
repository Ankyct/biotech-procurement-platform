import React from 'react';
import { createRoot } from 'react-dom/client';
import ProductDetail from './ProductDetail';
import ProductSearch from './ProductSearch';
import Login from './Login';
import Account from './Account';
import AccountLayout from './AccountLayout';
import VendorProfile from './VendorProfile';
import Orders from './Orders';
import Cart from './Cart';
import VendorInteractions from './VendorInteractions';
import {CartProvider} from './CartContext';
import './styles.css';
import ChatPanel from './chat/ChatPanel';

const path = window.location.pathname;
const match = path.match(/^\/products\/([^/]+)\/?$/);

const order = path.match(/^\/orders\/([0-9]+)\/?$/);
const isOrders = Boolean(order) || path === '/orders' || path === '/orders/';
const isAccount = path === '/account' || path === '/account/';
const isCart = path === '/cart' || path === '/cart/';
const isVendorInteractions = path === '/vendor-interactions' || path === '/vendor-interactions/';

function Page() {
  if (match) return <ProductDetail id={match[1]} />;
  const vendor = path.match(/^\/vendors\/([^/]+)\/?$/);
  if (vendor) return <VendorProfile id={vendor[1]} />;
  if (isOrders) return <Orders id={order?.[1]} />;
  if (isCart) return <Cart />;
  if (path === '/chat') return <main><h1>Chat</h1><ChatPanel /></main>;
  if (isVendorInteractions) return <VendorInteractions />;
  if (path === '/') return <ProductSearch />;
  if (path === '/login') return <Login />;
  if (isAccount) return <Account />;
  return (
    <main>
      <h1>Page not found</h1>
      <a href="/">Back to catalog</a>
    </main>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <CartProvider>
      <AccountLayout section={isAccount ? 'account' : isOrders ? 'orders' : isCart ? 'cart' : isVendorInteractions ? 'vendor-interactions' : path === '/' ? 'search' : undefined}>
        <Page />
      </AccountLayout>
    </CartProvider>
  </React.StrictMode>
);