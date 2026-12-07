import { useEffect, useState } from 'react';

export default function VendorProfile({ id }) {
  const [state, setState] = useState({ status: 'loading' });

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/vendors/${id}`, { signal: controller.signal })
      .then(async (response) => {
        if (response.status === 404) return { status: 'missing' };
        if (!response.ok) throw new Error('Request failed');
        return { status: 'ready', vendor: await response.json() };
      })
      .then((result) => { if (!controller.signal.aborted) setState(result); })
      .catch(() => { if (!controller.signal.aborted) setState({ status: 'error' }); });
    return () => controller.abort();
  }, [id]);

  return (
    <main>
      <a href="/">← Back to Search</a>
      {state.status === 'loading' && <p role="status">Loading vendor profile…</p>}
      {state.status === 'missing' && <h1>Vendor not found</h1>}
      {state.status === 'error' && <p role="alert">Unable to load the vendor profile.</p>}
      {state.status === 'ready' && (
        <article>
          <h1>{state.vendor.name}</h1>
          {state.vendor.website && (
            <p><a href={state.vendor.website} target="_blank" rel="noopener noreferrer">
              Visit official website (opens in a new tab)
            </a></p>
          )}
        </article>
      )}
    </main>
  );
}
