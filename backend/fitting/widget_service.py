"""Public, product-specific fit calculation using merchant garment charts.
No invented reviews, no persistent body measurements, no promise of exact fit.
"""
import math
from .engine import LIMITS, RULES, number, recommend

def estimate_body(height,weight,category,optional=None):
    """Estimate body dimensions from height and weight and validate optional overrides."""
    h=number(height,"Height",LIMITS["height"])
    w=number(weight,"Weight",(30,250))
    # Estimate dimensions using the same baseline as the frontend avatar.
    scale=math.sqrt(w/75)*(h/180)**.25
    raw={"height":h,"chest":94*scale,"waist":88*scale,"shoulder":44*(h/180)**.5*(w/75)**.15,
         "hips":98*scale,"thigh":56*scale,"inseam":78*h/175}
    body={k:round(max(LIMITS[k][0],min(LIMITS[k][1],v)),1) for k,v in raw.items()}
    if optional is None: optional={}
    if not isinstance(optional,dict): raise ValueError("Invalid optional measurements.")
    for key,value in optional.items():
        if key not in RULES[category]: raise ValueError("Unknown optional measurement.")
        body[key]=number(value,key,LIMITS[key])
    return body

def advise_product(product,variants,plan,data):
    """Calculate the closest chart-based size; expose detailed zones only to eligible plans."""
    advanced=plan in ("pro","max")
    optional=data.get("measurements",{})
    if not isinstance(optional,dict): raise ValueError("Invalid optional measurements.")
    if optional and not advanced: raise PermissionError("Optional measurements require Pro or Max.")
    pref=data.get("preference","regular") if advanced else "regular"
    body=estimate_body(data.get("height"),data.get("weight"),product.category,optional)
    # Unlike the fictional preview, this path ranks actual merchant size-chart variants.
    fit=recommend(product.category,body,variants,pref)
    result={"recommended_size":fit["recommended_size"],"variant_id":fit["recommended_variant_id"],
            "has_good_match":fit["has_good_match"],"advanced":advanced,"model_version":"chart-estimate-v1",
            "reason":"Closest garment chart match to estimated body dimensions." if not optional else "Closest garment chart match after refining supplied measurements.",
            "notice":"Height and weight do not uniquely determine body dimensions. This estimate is not a validated fit guarantee."}
    if advanced:
        result.update(body=body,variants=fit["results"],measured=list(optional))
    return result
