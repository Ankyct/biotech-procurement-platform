import { useEffect, useState } from 'react';
import { useCart } from './CartContext';

const formatPrice = (price) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(price);

export default function Cart() {
  const {
    items,
    count,
    total,
    loading,
    error,
    updateQuantity,
    removeFromCart
  } = useCart();

  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [accessError, setAccessError] = useState('');

  // Redirect users who are not logged in.
  useEffect(() => {
    async function checkAccess() {
      try {
        const response = await fetch('/api/cart');

        if (response.status === 401) {
          window.location.href =
            '/login?redirect=%2Fcart';
        } else if (response.status === 403) {
          setAccessError(
            'Only customers can use the shopping cart.'
          );
        }
      } catch {
        setAccessError(
          'Unable to verify your account.'
        );
      }
    }

    checkAccess();
  }, []);

  async function changeQuantity(productId, quantity) {
    setBusyId(productId);
    setActionError('');

    try {
      await updateQuantity(productId, quantity);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function removeItem(productId) {
    setBusyId(productId);
    setActionError('');

    try {
      await removeFromCart(productId);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="cart-page">
      <h1>Shopping Cart</h1>

      {accessError && (
        <p role="alert">{accessError}</p>
      )}

      {(error || actionError) && (
        <p role="alert">
          {actionError || error}
        </p>
      )}

      {loading ? (
        <p>Loading cart...</p>
      ) : accessError ? null : items.length === 0 ? (
        <div className="cart-empty">
          <p>Your cart is empty.</p>
        </div>
      ) : (
        <>
          <div className="cart-items">
            {items.map((item) => (
              <article
                className="cart-item"
                key={item.productId}
              >
                <div className="cart-item-info">
                  <h2>
                    <a href={`/products/${item.productId}`}>
                      {item.name}
                    </a>
                  </h2>

                  <p>Vendor: {item.vendor}</p>

                  <p>
                    Price: {formatPrice(item.price)}
                  </p>
                </div>

                <div className="cart-item-actions">
                    <button
                        type="button"
                        className="cart-remove-icon-button"
                        disabled={busyId !== null}
                        onClick={() => removeItem(item.productId)}
                        aria-label={`Remove ${item.name} from cart`}
                        title="Remove from cart"
                    >
                        &times;
                    </button>

                    <div className="cart-quantity-row">
                        <label htmlFor={`quantity-${item.productId}`}>
                        Quantity
                        </label>

                        <select
                        id={`quantity-${item.productId}`}
                        value={item.quantity}
                        disabled={busyId !== null}
                        onChange={(event) =>
                            changeQuantity(
                            item.productId,
                            Number(event.target.value)
                            )
                        }
                        >
                        {Array.from(
                            {
                            length: Math.max(10, item.quantity)
                            },
                            (_, index) => index + 1
                        ).map((number) => (
                            <option
                            key={number}
                            value={number}
                            >
                            {number}
                            </option>
                        ))}
                        </select>
                    </div>

                    <strong className="cart-subtotal">
                        Subtotal: {formatPrice(item.subtotal)}
                    </strong>
                </div>
              </article>
            ))}
          </div>

          <div className="cart-summary">
            <h2>Cart Summary</h2>

            <p>
              Total Items: {count}
            </p>

            <h3>
              Total: {formatPrice(total)}
            </h3>

            <p>
              Checkout will be available later.
            </p>
          </div>
        </>
      )}
    </main>
  );
}
