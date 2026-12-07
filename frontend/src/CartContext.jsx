import {
  createContext,
  useContext,
  useEffect,
  useState
} from 'react';

const CartContext = createContext(null);

function redirectToLogin() {
  const returnTo =
    window.location.pathname + window.location.search;

  window.location.href =
    `/login?redirect=${encodeURIComponent(returnTo)}`;
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState({
    items: [],
    totalQuantity: 0,
    totalPrice: 0
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function handleResponse(response) {
    if (response.status === 401) {
      redirectToLogin();
      throw new Error('Please log in first.');
    }

    if (response.status === 403) {
      throw new Error(
        'Only customers can use the shopping cart.'
      );
    }

    if (!response.ok) {
      throw new Error('Shopping cart request failed.');
    }

    const data = await response.json();
    setCart(data);
    setError('');

    return data;
  }

  async function loadCart() {
    setLoading(true);

    try {
      const response = await fetch('/api/cart');

      // Do not redirect when merely loading the app.
      if (response.status === 401 ||
          response.status === 403) {
        setCart({
          items: [],
          totalQuantity: 0,
          totalPrice: 0
        });
        return;
      }

      await handleResponse(response);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCart();
  }, []);

  async function addToCart(productId, quantity = 1) {
    try {
      const response = await fetch('/api/cart/items', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          productId: Number(productId),
          quantity: Number(quantity)
        })
      });

      return await handleResponse(response);
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }

  async function updateQuantity(productId, quantity) {
    try {
      const response = await fetch(
        `/api/cart/items/${encodeURIComponent(productId)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            quantity: Number(quantity)
          })
        }
      );

      return await handleResponse(response);
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }

  async function removeFromCart(productId) {
    try {
      const response = await fetch(
        `/api/cart/items/${encodeURIComponent(productId)}`,
        { method: 'DELETE' }
      );

      return await handleResponse(response);
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }

  async function checkout(selectedProductIds) {
    if (!selectedProductIds.length) {
      throw new Error('Please select at least one product.');
    }

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          selectedProductIds
        })
      });

      if (response.status === 401) {
        redirectToLogin();
        throw new Error('Please log in first.');
      }

      if (response.status === 403) {
        throw new Error('Only customers can place orders.');
      }

      if (!response.ok) {
        throw new Error('Unable to place your order.');
      }

      const result = await response.json();

      // Refresh the cart after successful checkout.
      await loadCart();

      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }

  async function clearCart() {
    const response = await fetch('/api/cart', {
      method: 'DELETE'
    });

    if (response.status === 204) {
      setCart({
        items: [],
        totalQuantity: 0,
        totalPrice: 0
      });
      setError('');
      return;
    }

    if (response.status === 401) {
      redirectToLogin();
      return;
    }

    throw new Error('Unable to clear cart.');
  }

  return (
    <CartContext.Provider
      value={{
        items: cart.items,
        count: cart.totalQuantity,
        total: cart.totalPrice,
        loading,
        error,
        loadCart,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        checkout
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error(
      'useCart must be used inside CartProvider'
    );
  }

  return context;
}
