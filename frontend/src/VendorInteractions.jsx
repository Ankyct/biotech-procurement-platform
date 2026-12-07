import { useEffect, useState } from 'react';

const TYPE_LABELS = {
  ORDERED: 'Placed an order',
  CONTACTED: 'Contacted'
};

export default function VendorInteractions() {
  const [state, setState] = useState({ status: 'loading' });

  useEffect(() => {
    const controller = new AbortController();

    fetch('/api/vendor-interactions', { signal: controller.signal })
      .then(async (response) => {
        if (response.status === 401) {
          window.location.href = '/login?redirect=%2Fvendor-interactions';
          return null;
        }
        if (response.status === 403) return { status: 'forbidden' };
        if (!response.ok) throw new Error('Request failed');
        return { status: 'ready', interactions: await response.json() };
      })
      .then((result) => { if (result && !controller.signal.aborted) setState(result); })
      .catch(() => { if (!controller.signal.aborted) setState({ status: 'error' }); });

    return () => controller.abort();
  }, []);

  const { status, interactions } = state;

  return (
    <main>
      <h1>Vendor Interactions</h1>
      <p>Vendors you have contacted or ordered from.</p>

      {status === 'loading' && <p role="status">Loading vendor interactions…</p>}
      {status === 'forbidden' && <p role="alert">Only customers have a vendor interaction log.</p>}
      {status === 'error' && <p role="alert">Unable to load vendor interactions. Please try again.</p>}

      {status === 'ready' && (interactions.length === 0 ? (
        <p>No vendor interactions yet. Place an order or contact a vendor and it will appear here.</p>
      ) : (
        <ul className="interaction-list">
          {interactions.map((item) => (
            <li className="interaction-row" key={`${item.profileId}-${item.type}`}>
              <a href={`/vendors/${encodeURIComponent(item.profileId)}`}>{item.vendorName}</a>
              <span className="interaction-type">
                {TYPE_LABELS[item.type] || item.type}
                {item.count > 1 ? ` (${item.count})` : ''}
              </span>
            </li>
          ))}
        </ul>
      ))}
    </main>
  );
}