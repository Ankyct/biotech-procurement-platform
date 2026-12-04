import { useState } from 'react';

export default function AccountLayout({ section, children }) {
  const [expanded, setExpanded] = useState(
    () => sessionStorage.getItem('account-navigation') !== 'collapsed'
  );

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
          <a href="/orders" aria-current={section === 'orders' ? 'true' : undefined}>Orders</a>
        </nav>
      </aside>
      {children}
    </div>
  );
}
