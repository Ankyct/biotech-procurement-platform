import { useState } from 'react';
import { useCart } from './CartContext';

export default function CartQuantityControl({ product }) {
  const {
    items,
    addToCart,
    updateQuantity,
    removeFromCart
  } = useCart();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [activated, setActivated] = useState(false);
  const [sessionQuantity, setSessionQuantity] = useState(0);

  const cartItem = items.find(
    item => String(item.productId) === String(product.id)
  );

  const quantity = cartItem?.quantity ?? 0;

  async function handleAdd() {
    setBusy(true);
    setError('');

    try {
      await addToCart(product.id, 1);
      setActivated(true);
      setSessionQuantity(current => current + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDecrease() {
    setBusy(true);
    setError('');

    try {
      if (sessionQuantity === 1) {
        // Only remove the item if the total cart quantity is 1.
        if (quantity === 1) {
          await removeFromCart(product.id);
        } else {
          await updateQuantity(product.id, quantity - 1);
        }

        setSessionQuantity(0);
        setActivated(false);
      } else {
        await updateQuantity(product.id, quantity - 1);
        setSessionQuantity(current => current - 1);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="product-cart-actions">
      {!activated ? (
        <button
          type="button"
          className="cart-add-button"
          onClick={handleAdd}
          disabled={busy}
        >
          {busy ? 'Adding...' : 'Add to cart'}
        </button>
      ) : (
        <div className="cart-quantity-control">
          <button
            type="button"
            onClick={handleDecrease}
            disabled={busy}
            aria-label="Decrease quantity"
          >
            −
          </button>

          <span>{sessionQuantity} added</span>

          <button
            type="button"
            onClick={handleAdd}
            disabled={busy}
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>
      )}

      {error && (
        <p className="cart-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
