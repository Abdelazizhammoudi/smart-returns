import React from 'react';
import { labels } from '../config/fit';

/** Displays retailer catalog products and their available size measurements. */
/** Render the original read-only sample garment catalog. */
export function RetailerView({ products }) {
  return (
    <section className="panel retailer">
      <div className="eyebrow">PILOT CATALOG</div>
      <h2>Products & size charts</h2>
      <p>Explore the sample garment measurements below. Editing currently requires authorized Django staff; a dedicated retailer editor is planned.</p>
      <a
        className="primary link"
        href={import.meta.env.VITE_ADMIN_URL || (import.meta.env.DEV ? 'http://127.0.0.1:8000/admin/' : '/admin/')}
        target="_blank"
        rel="noreferrer"
      >
        Open staff catalog administration ↗
      </a>
      {products.map((product) => (
        <article key={product.id}>
          <h3>{product.name}</h3>
          <p>{product.store} · {product.fabric}</p>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Size</th>
                  {product.required_measurements.filter((key) => key !== 'height').map((key) => (
                    <th key={key}>{labels[key]} (cm)</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {product.sizes.map((size) => (
                  <tr key={size.id}>
                    <td>{size.label}</td>
                    {product.required_measurements.filter((key) => key !== 'height').map((key) => (
                      <td key={key}>{size.measurements[key]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      ))}
    </section>
  );
}
