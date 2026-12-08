import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

import { initialBody } from './config/fit';
import { api } from './services/api';
import { Pricing } from './components/Pricing';
import { RoleWorkspace } from './components/RoleWorkspace';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { MeasurementsPanel } from './components/MeasurementsPanel';
import { FitVisualization } from './components/FitVisualization';
import { RecommendationPanel } from './components/RecommendationPanel';

/** Coordinates catalog data, shopper input, fit recommendations, and feedback state. */
function App() {
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState(null);
  const [body, setBody] = useState(initialBody);
  const [preference, setPreference] = useState('regular');
  const [result, setResult] = useState(null);
  const [variantId, setVariantId] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [route, setRoute] = useState(window.location.pathname + window.location.search);
  const pathname = route.split('?')[0];
  const view = pathname === '/pricing/analytics/' || pathname.startsWith('/management/') ? 'management'
    : pathname.startsWith('/retailer/') || ['/pricing/subscription/','/pricing/payment/'].includes(pathname) ? 'retailer'
    : pathname.startsWith('/pricing') ? 'pricing' : 'shopper';
  const billingFlow = pathname.startsWith('/pricing/') && pathname !== '/pricing/analytics/';
  const catalogView = view === 'retailer' && !billingFlow && pathname !== '/retailer/savings/';

  useEffect(() => {
    const onPop = () => setRoute(window.location.pathname + window.location.search);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  function navigatePath(next) {
    if (next !== window.location.pathname + window.location.search) {
      window.history.pushState(null, '', next);
      setRoute(next);
      window.scrollTo(0, 0);
    }
  }

  function navigate(next) {
    navigatePath(next === 'pricing' ? '/pricing/' : next === 'retailer' ? '/retailer/' : next === 'management' ? '/management/revenue/' : '/');
  }

  const product = products.find((item) => item.id === productId);
  const selected = result?.results.find((item) => item.variant_id === variantId);

  useEffect(() => {
    api('products')
      .then((data) => {
        setProducts(data.products);
        setProductId(data.products[0]?.id ?? null);
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setCatalogLoading(false));
  }, []);

  /** Clears stale recommendation and feedback state after an input or view change. */
  function reset() {
    setResult(null);
    setVariantId(null);
    setFeedback('');
    setError('');
  }

  /** Sends the selected garment and body measurements to calculate a size recommendation. */
  async function runRecommendation(event) {
    event.preventDefault();
    setLoading(true);
    reset();

    try {
      const measurements = Object.fromEntries(
        product.required_measurements.map((key) => [key, Number(body[key])]),
      );
      const data = await api('recommend', {
        product_id: productId,
        body: measurements,
        preference,
      });
      setResult(data);
      setVariantId(data.recommended_variant_id);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  /** Saves a shopper's real-world fit feedback for the selected garment variant. */
  async function sendFeedback(outcome) {
    try {
      await api('feedback', { variant_id: variantId, outcome });
      setFeedback('Thanks! Fit feedback saved.');
    } catch (requestError) {
      setFeedback(requestError.message);
    }
  }

  /** Updates the selected product and resets fit results that belong to it. */
  function changeProduct(nextProductId) {
    setProductId(nextProductId);
    reset();
  }

  /** Updates one body measurement and clears results affected by that measurement. */
  function changeBody(key, value) {
    setBody((currentBody) => ({ ...currentBody, [key]: value }));
    reset();
  }

  /** Updates the preferred fit style and resets the previous recommendation. */
  function changePreference(nextPreference) {
    setPreference(nextPreference);
    reset();
  }

  /** Selects a garment size to inspect and clears the previous feedback message. */
  function changeVariant(nextVariantId) {
    setVariantId(nextVariantId);
    setFeedback('');
  }

  return (
    <>
      <Header view={view} onViewChange={navigate} />
      <main>
        {view === 'shopper' && <Hero view={view} />}
        {(view === 'shopper' || catalogView) && error && <div className="alert" role="alert">{error}</div>}
        {(view === 'shopper' || catalogView) && catalogLoading && <p>Loading catalog…</p>}

        {billingFlow ? <Pricing route={route} onNavigate={navigatePath} /> : view === 'retailer' || view === 'management' ? (
          <RoleWorkspace view={view} pathname={pathname} products={products} onNavigate={navigatePath} />
        ) : product ? (
          <div className="workspace">
            <MeasurementsPanel
              products={products}
              product={product}
              productId={productId}
              body={body}
              preference={preference}
              loading={loading}
              onProductChange={changeProduct}
              onBodyChange={changeBody}
              onPreferenceChange={changePreference}
              onSubmit={runRecommendation}
            />
            <FitVisualization
              body={body}
              product={product}
              selected={selected}
              variantId={variantId}
              result={result}
              loading={loading}
              onVariantChange={changeVariant}
            />
            <RecommendationPanel
              result={result}
              selected={selected}
              feedback={feedback}
              onFeedback={sendFeedback}
            />
          </div>
        ) : !catalogLoading ? (
          <p>No published demo products. Run the Django seed command.</p>
        ) : null}

        <footer>
          <span>SMART RETURNS © Prototype</span>
          <span>Demo data · Rule-based estimates · No fit guarantee</span>
        </footer>
      </main>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
