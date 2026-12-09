"""Pure Python fit model. Rules are hypotheses, not validated sizing standards."""
import math

# zone: (preferred minimum ease, maximum ease, kind, weight)
RULES = {
    'tee': {'chest': (6, 12, 'circumference', 3), 'waist': (6, 14, 'circumference', 2), 'shoulder': (-1, 2, 'width', 2)},
    'trousers': {'waist': (1, 5, 'circumference', 3), 'hips': (4, 9, 'circumference', 3), 'thigh': (3, 7, 'circumference', 2), 'inseam': (-2, 2, 'length', 2)},
}
LIMITS = {'height': (100, 230), 'chest': (45, 200), 'waist': (40, 200), 'hips': (45, 210), 'shoulder': (25, 75), 'thigh': (25, 120), 'inseam': (40, 115)}
PREFERENCES = ('slim', 'regular', 'relaxed')


def number(value, name, limits):
    """Validate a finite numeric value within the supplied measurement limits."""
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or not limits[0] <= value <= limits[1]:
        raise ValueError(f'{name} must be a number between {limits[0]} and {limits[1]} cm.')
    return float(value)


def validate_body(category, body):
    """Validate required body measurements for the garment category."""
    if category not in RULES or not isinstance(body, dict):
        raise ValueError('Unsupported category or invalid measurements.')
    required = ('height', *RULES[category])
    return {key: number(body.get(key), key, LIMITS[key]) for key in required}


def validate_garment(category, measurements):
    """Validate garment measurements against category-specific bounds."""
    if category not in RULES or not isinstance(measurements, dict):
        raise ValueError('Unsupported category or invalid garment measurements.')
    return {key: number(measurements.get(key), key, (LIMITS[key][0] * .7, LIMITS[key][1] * 1.5)) for key in RULES[category]}


def evaluate(category, body, variant, preference='regular'):
    """Compute zone ease, fit labels and weighted penalty for one garment size."""
    garment = validate_garment(category, variant['measurements'])
    zones, penalty = [], 0.0
    for name, (low, high, kind, weight) in RULES[category].items():
        # Preference alters circumference ease, not shoulder width or inseam.
        shift = {'slim': -3, 'regular': 0, 'relaxed': 5}[preference] if kind == 'circumference' else 0
        low, high = low + shift, high + shift
        # Never suggest negative ease as desirable for this non-stretch MVP.
        if kind == 'circumference': low = max(0, low)
        high = max(low + 1, high)
        # Ease is the garment dimension minus the corresponding body dimension in cm.
        ease = garment[name] - body[name]
        state = ('short' if kind == 'length' else 'tight') if ease < low else ('long' if kind == 'length' else 'loose') if ease > high else 'good'
        # Distance outside the acceptable interval dominates the smaller center-distance term.
        miss = max(low - ease, ease - high, 0)
        center = (low + high) / 2
        penalty += weight * (miss + .08 * abs(ease - center))
        # Strongly penalize a garment physically smaller than the body.
        if kind == 'circumference' and ease < 0: penalty += weight * abs(ease) * 3
        zones.append({'zone': name, 'body_cm': body[name], 'garment_cm': garment[name], 'ease_cm': round(ease, 2), 'target_cm': [low, high], 'status': state})
    return {'size': variant['label'], 'variant_id': variant['id'], 'zones': zones, 'penalty': round(penalty, 4), 'all_zones_good': all(z['status']=='good' for z in zones)}


def recommend(category, body, variants, preference='regular'):
    """Rank available sizes by acceptable zones, penalty and deterministic tie-breaker."""
    if preference not in PREFERENCES: raise ValueError('Invalid fit preference.')
    body = validate_body(category, body)
    results = [evaluate(category, body, v, preference) for v in variants]
    if not results: raise ValueError('No available size measurements for this product.')
    # Prefer sizes with every zone acceptable, then lower penalty, then stable ID.
    results.sort(key=lambda r: (not r['all_zones_good'], r['penalty'], r['variant_id']))
    best = results[0]
    return {'recommended_size': best['size'], 'recommended_variant_id': best['variant_id'], 'has_good_match': best['all_zones_good'], 'results': results, 'model_version': 'ease-v1', 'notice': 'Estimated fit only. Rules and demo garment data are not clinically or commercially validated.'}
