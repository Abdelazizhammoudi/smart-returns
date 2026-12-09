import React from 'react';

/** Displays the introductory text appropriate to the selected application view. */
/** Display the original prototype introductory section. */
export function Hero({ view }) {
  const shopper = view === 'shopper';

  return (
    <section className="hero">
      <div className="eyebrow">A BETTER WAY TO SHOP ONLINE</div>
      <h1>
        {shopper ? <>Find your fit.<br /><em>Skip the guesswork.</em></> : 'Your catalog, better fitted.'}
      </h1>
      <p>
        {shopper
          ? 'Compare your body measurements with garment dimensions. See how each size is estimated to fit, before you order.'
          : 'Manage size-specific garment dimensions and prepare your products for the Smart Returns fitting widget.'}
      </p>
    </section>
  );
}
