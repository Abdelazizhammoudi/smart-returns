import React from 'react';
import { colors, labels, statusLabel } from '../config/fit';

/** Shows the recommended size, fit-zone breakdown, and feedback controls. */
/** Display the original fit recommendation and anonymous feedback controls. */
export function RecommendationPanel({ result, selected, feedback, onFeedback }) {
  return (
    <section className="panel results">
      <div className="step">03 / YOUR RECOMMENDATION</div>
      <h2>Find the right size.</h2>
      {result ? (
        <>
          <div className="recommendation">
            <small>{result.has_good_match ? 'RECOMMENDED SIZE' : 'CLOSEST AVAILABLE SIZE'}</small>
            <strong>{result.recommended_size}</strong>
            <p>
              {result.has_good_match
                ? 'All modeled zones fall within the preferred ranges.'
                : 'No size meets every preferred fit range. Review the trade-offs before ordering.'}
            </p>
          </div>
          <h3>Size {selected?.size} breakdown</h3>
          {selected?.zones.map((zone) => (
            <div className="zone" key={zone.zone}>
              <div>
                <strong>{labels[zone.zone]}</strong>
                <small>
                  {zone.ease_cm > 0 ? '+' : ''}{zone.ease_cm} cm · target {zone.target_cm.join(' to ')}
                </small>
              </div>
              <span className="state" style={{ color: colors[zone.status] }}>
                <i style={{ background: colors[zone.status] }} />
                {statusLabel[zone.status]}
              </span>
            </div>
          ))}
          <div className="feedback">
            <h3>Already tried this size?</h3>
            <p>Share actual fit feedback after trying the garment.</p>
            <div className="segments">
              {['good', 'tight', 'loose', 'other'].map((outcome) => (
                <button key={outcome} onClick={() => onFeedback(outcome)}>
                  {outcome === 'good' ? 'Fit well' : outcome}
                </button>
              ))}
            </div>
            {feedback && <p role="status">{feedback}</p>}
          </div>
        </>
      ) : (
        <div className="empty">
          <span>◎</span>
          <p>Enter your measurements and select <b>Find my size</b> to see a recommendation.</p>
        </div>
      )}
    </section>
  );
}
