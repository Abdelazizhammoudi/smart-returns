import React from 'react';

/** Renders the application branding and navigation controls. */
export function Header({ view, onViewChange }) {
  return (
    <header>
      <div className="brand">
        <div className="logo">S<span>↗</span></div>
        <div>
          smart<span className="brandAccent">returns.</span>
          <small>FIT INTELLIGENCE</small>
        </div>
      </div>
      <nav>
        <button className={view === 'shopper' ? 'active' : ''} onClick={() => onViewChange('shopper')}>
          Fitting room
        </button>
        <button className={view === 'retailer' ? 'active' : ''} onClick={() => onViewChange('retailer')}>
          Retailer
        </button>
        <button className={view === 'pricing' ? 'active' : ''} onClick={() => onViewChange('pricing')}>Plans & billing</button>
      </nav>
      <span className="tag">MVP / 02</span>
    </header>
  );
}
