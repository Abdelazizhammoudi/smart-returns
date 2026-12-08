import React from 'react';
import { guidance, labels } from '../config/fit';

/** Collects garment, body measurement, and preferred-fit inputs from the shopper. */
/** Render the legacy category-specific body measurement form. */
export function MeasurementsPanel({
  products,
  product,
  productId,
  body,
  preference,
  loading,
  onProductChange,
  onBodyChange,
  onPreferenceChange,
  onSubmit,
}) {
  return (
    <section className="panel inputs">
      <div className="step">01 / YOUR MEASUREMENTS</div>
      <h2>Make it personal.</h2>
      <form onSubmit={onSubmit}>
        <label className="field">
          Choose a garment
          <select disabled={loading} value={productId} onChange={(event) => onProductChange(Number(event.target.value))}>
            {products.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </label>
        <div className="fabric">{product.fabric}</div>
        <div className="measurements">
          {product.required_measurements.map((key) => (
            <label className="field" key={key}>
              {labels[key]}
              <span className="measure-help" title={guidance[key]}>?</span>
              <div className="unit">
                <input
                  required
                  type="number"
                  min="1"
                  max="300"
                  step="0.1"
                  disabled={loading}
                  value={body[key]}
                  onChange={(event) => onBodyChange(key, event.target.value)}
                />
                <span>cm</span>
              </div>
              <small>{guidance[key]}</small>
            </label>
          ))}
        </div>
        <label className="field">How do you like your fit?</label>
        <div className="segments">
          {['slim', 'regular', 'relaxed'].map((fit) => (
            <button
              type="button"
              disabled={loading}
              className={fit === preference ? 'chosen' : ''}
              key={fit}
              onClick={() => onPreferenceChange(fit)}
            >
              {fit}
            </button>
          ))}
        </div>
        <button className="primary" disabled={loading} type="submit">
          {loading ? 'Calculating…' : 'Find my size'} <span>→</span>
        </button>
        <p className="privacy">Your measurements are used for this calculation and are not saved to the database.</p>
      </form>
    </section>
  );
}
