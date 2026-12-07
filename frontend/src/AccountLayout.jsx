import { useEffect, useState } from 'react';
import { useCart } from './CartContext';

export default function AccountLayout({ section, children }) {
  const [expanded, setExpanded] = useState(
    () => sessionStorage.getItem('account-navigation') !== 'collapsed'
  );

  const { count } = useCart();

  const [user, setUser] = useState(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then(response =>
        response.ok ? response.json() : null
      )
      .then(setUser)
      .catch(() => setUser(null));
  }, []);

  const isCustomer = user?.role === 'CUSTOMER';

  function toggleNavigation() {
    sessionStorage.setItem('account-navigation', expanded ? 'collapsed' : 'expanded');
    setExpanded(!expanded);
  }

  return (
    <div className={`account-layout${expanded ? '' : ' account-layout-collapsed'}`}>
      <aside className="account-sidebar">
        <button
          type="button"
          className="account-sidebar-toggle"
          aria-controls="account-navigation"
          aria-expanded={expanded}
          aria-label={expanded ? 'Collapse account navigation' : 'Expand account navigation'}
          onClick={toggleNavigation}
        >
          <span aria-hidden="true">{expanded ? '‹' : '›'}</span>
        </button>
        <nav id="account-navigation" aria-label="Account navigation" hidden={!expanded}>
          <a href="/account" aria-current={section === 'account' ? 'page' : undefined}>Account</a>
          <a href="/" aria-current={section === 'search' ? 'page' : undefined}>Search</a>
          <a href="/orders" aria-current={section === 'orders' ? 'true' : undefined}>Orders</a>

          {isCustomer ? (
            <a href="/vendor-interactions" aria-current={section === 'vendor-interactions' ? 'page' : undefined}>Vendors</a>
          ) : null}

          {!user || isCustomer ? (
            <a href="/cart" aria-current={section === 'cart' ? 'page' : undefined}>Cart{count > 0 ? ` (${count})` : ''}</a>
          ) : null}
        </nav>
      </aside>
      {children}
    </div>
  );
}