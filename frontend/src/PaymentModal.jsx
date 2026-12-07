import { useState } from 'react';
import { useCart } from './CartContext';

const formatPrice = (price) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(price);

export default function PaymentModal({
  total,
  selectedProductIds,
  onClose,
  onSuccess
}) {
  const { checkout } = useCart();

  const [step, setStep] = useState('method');
  const [method, setMethod] = useState('');
  const [error, setError] = useState('');
  const [orderIds, setOrderIds] = useState([]);

  async function simulateSuccess() {
    if (step === 'processing') return;

    setStep('processing');
    setError('');

    try {
      const result = await checkout(selectedProductIds);
      setOrderIds(result.orderIds);
      setStep('success');
    } catch (err) {
      setError(err.message);
      setStep('error');
    }
  }

  function simulateFailure() {
    setError('Payment was declined. Please try again.');
    setStep('error');
  }

  function closeModal() {
    if (step !== 'processing') {
      onClose();
    }
  }

  return (
    <div
      className="payment-overlay"
      onClick={closeModal}
    >
      <section
        className="payment-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-title"
        onClick={(event) => event.stopPropagation()}
      >
        {step !== 'processing' && (
          <button
            type="button"
            className="payment-close"
            onClick={closeModal}
            aria-label="Close payment"
          >
            &times;
          </button>
        )}

        {step === 'method' && (
          <>
            <h2 id="payment-title">Checkout</h2>

            <div className="payment-total">
              <span>Order Total</span>
              <strong>{formatPrice(total)}</strong>
            </div>

            <h3>Select Payment Method</h3>

            <div className="payment-methods">
              {[
                ['card', 'Credit / Debit Card'],
                ['paypal', 'PayPal'],
                ['venmo', 'Venmo']
              ].map(([value, label]) => (
                <label
                  className="payment-method"
                  key={value}
                >
                  <input
                    type="radio"
                    name="payment-method"
                    value={value}
                    checked={method === value}
                    onChange={() => setMethod(value)}
                  />
                  {label}
                </label>
              ))}
            </div>

            <p className="payment-note">
              Demo payment only. No real money will be charged.
            </p>

            <button
              type="button"
              className="payment-primary-button"
              disabled={!method}
              onClick={() => setStep('simulate')}
            >
              Continue
            </button>
          </>
        )}

        {step === 'simulate' && (
          <>
            <h2 id="payment-title">Simulate Payment</h2>

            <div className="payment-total">
              <span>Order Total</span>
              <strong>{formatPrice(total)}</strong>
            </div>

            <p>
              Payment Method: {
                {
                  card: 'Credit / Debit Card',
                  paypal: 'PayPal',
                  venmo: 'Venmo'
                }[method]
              }
            </p>

            <p>
              Choose an option to simulate the payment.
            </p>

            <div className="payment-test-actions">
              <button
                type="button"
                className="payment-success-button"
                onClick={simulateSuccess}
              >
                Success
              </button>

              <button
                type="button"
                className="payment-fail-button"
                onClick={simulateFailure}
              >
                Fail
              </button>
            </div>

            <button
              type="button"
              className="payment-back-button"
              onClick={() => setStep('method')}
            >
              Back
            </button>
          </>
        )}

        {step === 'processing' && (
          <div className="payment-result">
            <h2 id="payment-title">Processing Payment...</h2>
            <p>Please do not close this window.</p>
          </div>
        )}

        {step === 'success' && (
          <div className="payment-result">
            <div
              className="payment-result-icon payment-result-success"
              aria-hidden="true"
            >
              ✓
            </div>

            <h2 id="payment-title">Payment Successful!</h2>

            <p>Your order has been placed successfully.</p>

            <p>
              Order Number: {orderIds.map((id) => `#${id}`).join(', ')}
            </p>

            <button
              type="button"
              className="payment-primary-button"
              onClick={() => onSuccess(orderIds)}
            >
              View Orders
            </button>
          </div>
        )}

        {step === 'error' && (
          <div className="payment-result">
            <div
              className="payment-result-icon payment-result-error"
              aria-hidden="true"
            >
              ✕
            </div>

            <h2 id="payment-title">Payment Failed</h2>

            <p role="alert">
              {error}
            </p>

            <p>
              No order was placed. Your shopping cart is unchanged.
            </p>

            <button
              type="button"
              className="payment-primary-button"
              onClick={() => {
                setError('');
                setStep('simulate');
              }}
            >
              Try Again
            </button>

            <button
              type="button"
              className="payment-back-button"
              onClick={closeModal}
            >
              Back to Cart
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
