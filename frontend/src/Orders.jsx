import { useEffect, useState } from 'react';

const FULFILLMENT_STATUSES = {
  PREPARING: 'Preparing',
  SHIPPED: 'Shipped',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered',
};
const STATUS_LABELS = { CONFIRMED: 'Confirmed', ...FULFILLMENT_STATUSES, CANCELED: 'Canceled' };
const CANCELABLE_STATUSES = ['CONFIRMED','PREPARING'];

const formatPrice = (price) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(price);

function OrderCard({ order }) {
  return (
    <article className="order-card">
      <div className="order-card-header">
        <h2>
          <a href={`/orders/${order.id}`}>
            ORDER #{order.id}
          </a>
        </h2>

        <span className={`order-status${order.status === 'CANCELED' ? ' order-status-canceled' : ''}`}>
          {STATUS_LABELS[order.status] || order.status}
        </span>
      </div>

      <div className="order-card-items">
        {order.items?.map((item, index) => (
          <div className="order-card-item" key={index}>
            <div>
              <strong>{item.productName}</strong>
              <p>Quantity: {item.quantity}</p>
            </div>

            <span>
              Subtotal: {formatPrice(item.subtotal)}
            </span>
          </div>
        ))}
      </div>

      <div className="order-card-total">
        <strong>Total</strong>
        <strong>{formatPrice(order.total)}</strong>
      </div>
    </article>
  );
}

export default function Orders({ id }) {
  const [state, setState] = useState({ status: 'loading' });
  const [selection, setSelection] = useState('');
  const [saveStatus, setSaveStatus] = useState('idle');
  const [cancelStatus, setCancelStatus] = useState('idle');
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const endpoint = id ? `/api/orders/${id}` : '/api/orders';

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };

    async function load() {
      try {
        const [account, response] = await Promise.all([
          fetch('/api/auth/me', options),
          fetch(endpoint, options),
        ]);
        if (controller.signal.aborted) return;
        if (account.status === 401 || response.status === 401) {
          window.location.href = '/login';
          return;
        }
        if (response.status === 404) {
          setState({ status: 'missing' });
          return;
        }
        if (!account.ok || !response.ok) throw new Error('Request failed');
        const [{ role }, data] = await Promise.all([account.json(), response.json()]);
        if (controller.signal.aborted) return;
        setState({ status: 'ready', role, data });
        if (id && data.status !== 'CONFIRMED') setSelection(data.status);
      } catch {
        if (!controller.signal.aborted) setState({ status: 'error' });
      }
    }

    load();
    return () => controller.abort();
  }, [endpoint, id]);

  async function save(event) {
    event.preventDefault();
    setSaveStatus('saving');
    try {
      const response = await fetch(`${endpoint}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: selection }),
      });
      if (response.status === 401) {
        window.location.href = '/login';
        return;
      }
      if (!response.ok) throw new Error('Update failed');
      setState((current) => ({ ...current, data: { ...current.data, status: selection } }));
      setSaveStatus('saved');
    } catch {
      setSaveStatus('error');
    }
  }

  async function cancelOrder(){
    setConfirmingCancel(false);
    setCancelStatus('canceling');
    try {
      const response = await fetch(`${endpoint}/cancel`, {method: 'POST'});
      if (response.status === 401){
        window.location.href = '/login';
        return;
      }
      if (!response.ok) throw new Error('Cancel Fail');
      setState((current) => ({ ...current, data: { ...current.data, status: 'CANCELED' } }));
      setCancelStatus('canceled');
    } catch{
      setCancelStatus('error')
    }
  }

  const { status, role, data } = state;

  return (
    <main>
      {id && <a href="/orders">← Back to Orders</a>}
      <h1>{id ? `Order #${id}` : 'Orders'}</h1>
      {status === 'loading' && <p role="status">Loading orders…</p>}
      {status === 'missing' && <p>Order not found.</p>}
      {status === 'error' && <p role="alert">Unable to load orders. Please try again.</p>}
      {status === 'ready' && !id && (data.length ? (
        <div className="orders-list">
          {data.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      ) : <p>No orders yet.</p>)}
      {status === 'ready' && id && (
        <article>
          <OrderCard order={data} />
          {role === 'CUSTOMER' && CANCELABLE_STATUSES.includes(data.status) && (
            <div className="order-actions">
              <button type="button" className="order-cancel-button" onClick={() => setConfirmingCancel(true)} disabled={cancelStatus === 'canceling'}>
                {cancelStatus === 'canceling' ? 'Canceling…' : 'Cancel Order'}
              </button>
            </div>
          )}
          {cancelStatus === 'canceled' && <p className="order-message order-message-success" role="status">Order canceled.</p>}
          {cancelStatus === 'error' && (
            <p className="order-message order-message-error" role = "alert">Unable to Cancel Order. Could already be shipped</p>
          )}
          {confirmingCancel && (
            <div className="payment-overlay" onClick={() => setConfirmingCancel(false)}>
              <section className="payment-modal confirm-modal" role="dialog" aria-modal="true"
                aria-labelledby="cancel-title" onClick={(event) => event.stopPropagation()}>
                <h2 id="cancel-title">Cancel this order?</h2>
                <p>Order #{data.id} will be canceled. This can't be undone.</p>
                <div className="confirm-actions">
                  <button type="button" className="confirm-keep-button"
                    onClick={() => setConfirmingCancel(false)}>
                    Keep order
                  </button>
                  <button type="button" className="confirm-danger-button" onClick={cancelOrder}>
                    Yes, cancel order
                  </button>
                </div>
              </section>
            </div>
          )}
          {role === 'VENDOR' && data.status !== 'CANCELED' && (
            <form onSubmit={save}>
              <label htmlFor="order-status">Update status</label>
              <select id="order-status" value={selection} disabled={saveStatus === 'saving'}
                onChange={(event) => {
                  setSelection(event.target.value);
                  setSaveStatus('idle');
                }}>
                <option value="" disabled>Select a status</option>
                {Object.entries(FULFILLMENT_STATUSES).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
              <button disabled={!selection || selection === data.status || saveStatus === 'saving'}>
                {saveStatus === 'saving' ? 'Saving…' : 'Save status'}
              </button>
            </form>
          )}
          {saveStatus === 'saved' && <p role="status">Order status saved.</p>}
          {saveStatus === 'error' && <p role="alert">Unable to save the order status. Please try again.</p>}
        </article>
      )}
    </main>
  );
}
