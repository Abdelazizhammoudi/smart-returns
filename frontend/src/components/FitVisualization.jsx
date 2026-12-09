import React from 'react';
import { Avatar } from './Avatar';
import { colors, statusLabel } from '../config/fit';

/** Displays the schematic garment avatar and available size comparisons. */
/** Legacy size comparison panel combining the SVG avatar and fit-zone results. */
export function FitVisualization({ body, product, selected, variantId, result, loading, onVariantChange }) {
  return (
    <section className="panel fitting">
      <div className="step">02 / FIT VISUALIZATION</div>
      <h2>See your fit.</h2>
      <div className="avatar-stage">
        <span className="stage-label">FRONT VIEW / SCHEMATIC</span>
        <Avatar body={body} category={product.category} zones={selected?.zones} />
        <div className="legend">
          {['good', 'tight', 'loose'].map((status) => (
            <span key={status}>
              <i style={{ background: colors[status] }} />
              {statusLabel[status]}
            </span>
          ))}
        </div>
      </div>
      <div className="size-label">Compare available sizes</div>
      <div className="segments sizes">
        {product.sizes.map((size) => (
          <button
            key={size.id}
            disabled={!result || loading}
            onClick={() => onVariantChange(size.id)}
            className={variantId === size.id ? 'chosen' : ''}
          >
            {size.label}
          </button>
        ))}
      </div>
      <small>Colours indicate estimated fit; not a physical fabric simulation.</small>
    </section>
  );
}
