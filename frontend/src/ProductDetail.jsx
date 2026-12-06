import { useEffect, useState } from 'react';
import { useCart } from './CartContext';

export default function ProductDetail({ id }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const { addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [cartError, setCartError] = useState('');

  async function handleAddToCart() {
    setAdding(true);
    setAdded(false);
    setCartError('');

    try {
      await addToCart(id, quantity);
      setAdded(true);
    } catch (error) {
      setCartError(error.message);
    } finally {
      setAdding(false);
    }
  }

  const [state, setState] = useState({ id, status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ id, status: 'loading' });
    fetch(`/api/products/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then(async response => {
        if (response.status === 404) return { id, status: 'missing' };
        if (!response.ok) throw new Error('Request failed');
        return { id, status: 'ready', product: await response.json() };
      })
      .then(result => { if (!controller.signal.aborted) setState(result); })
      .catch(() => { if (!controller.signal.aborted) setState({ id, status: 'error' }); });
    return () => controller.abort();
  }, [id, attempt]);


  useEffect(() => {
    let active = true;

    async function checkUser() {
      try {
        const response = await fetch('/api/auth/me');

        const data = response.ok
          ? await response.json()
          : null;

        if (active) {
          setUser(data);
        }
      } catch {
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    }

    checkUser();

    return () => {
      active = false;
    };
  }, []);

  const isVendor = user?.role === 'VENDOR';

  const status = state.id === id ? state.status : 'loading';
  return <main>
    <a href="/">← Back to Search Results</a>
    {status === 'loading' && <p role="status">Loading product details…</p>}
    {status === 'missing' && <h1>Product not found</h1>}
    {status === 'error' && <div role="alert"><p>Unable to load product details. Please try again.</p><button onClick={() => setAttempt(attempt + 1)}>Retry</button></div>}
    {status === 'ready' && (<article className={`product-detail-card${!authLoading && isVendor ? ' product-detail-no-cart' : ''}`}>
      <div className="product-detail-info">
        <p className="eyebrow">PRODUCTS & SERVICES</p>
        <h1>{state.product.name}</h1>
        <p>{state.product.vendorId
          ? <a href={`/vendors/${encodeURIComponent(state.product.vendorId)}`}>{state.product.vendor}</a>
          : state.product.vendor}</p>
        <p className="price">{new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(state.product.price)}</p>
        <p>{state.product.description}</p>
        <h2>Specifications</h2>
        {Object.keys(state.product.specifications ?? {}).length ? <dl>{Object.entries(state.product.specifications).map(([key, value]) => <div className="spec" key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl> : <p>No additional specifications provided.</p>}
      </div>
        {!authLoading && !isVendor && (
          <aside className="product-purchase-panel">
          <div className="product-quantity-row">
            <label htmlFor="product-quantity">
              Quantity
            </label>

            <select
              id="product-quantity"
              value={quantity}
              onChange={(event) => {
                setQuantity(Number(event.target.value));
                setAdded(false);
              }}
            >
              {Array.from({ length: 10 }, (_, i) => i + 1)
                .map((number) => (
                  <option key={number} value={number}>
                    {number}
                  </option>
                ))}
            </select>
          </div>

          <button
            type="button"
            className="cart-add-button"
            onClick={handleAddToCart}
            disabled={adding}
          >
            {adding ? 'Adding...' : 'Add to cart'}
          </button>

          {added && (
            <p className="cart-added-message" role="status">
              Added to cart! <a href="/cart">View cart</a>
            </p>
          )}

          {cartError && (
            <p className="cart-error" role="alert">
              {cartError}
            </p>
          )}

          <button
            type="button"
            className="buy-now-button"
            disabled
          >
            Buy Now (Coming Soon)
          </button>
        </aside>
      )}
    </article>)}
  </main>;
}
