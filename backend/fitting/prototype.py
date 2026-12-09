"""Presentation prototype: sample reviews, estimated fit, and plan-gated tools."""
import math
import re
from collections import Counter
from django.http import JsonResponse
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST
from .entitlements import entitlement, WORK
from .views import payload, error, variant
from .models import Product
from .engine import RULES, LIMITS, recommend, number, PREFERENCES

def workspace(request):
    """Return the legacy preview settings and permitted support options."""
    saved = request.session.get(WORK) or {}
    e = entitlement(request)
    stores = saved.get("stores", ["Studio Essentials (demo)"]) if "stores" in e["features"] else ["Studio Essentials (demo)"]
    selected = saved.get("selected", stores[0])
    if selected not in stores:
        selected = stores[0]
    channels = [k for k in ("email","chat","priority") if k in e["features"]]
    return {"stores": stores, "selected": selected,
            "language": saved.get("language", "en") if saved.get("language") in e["languages"] else "en",
            "color": saved.get("color", "#245943") if "colors" in e["features"] else "#245943",
            "tickets": [t for t in saved.get("tickets",[]) if t["channel"] in channels],
            "onboarding": saved.get("onboarding", []) if "onboarding" in e["features"] else []}

@require_GET
@ensure_csrf_cookie
def profile(request):
    """Expose the current preview entitlement and workspace."""
    return JsonResponse({"entitlement": entitlement(request), "workspace": workspace(request), "mode": "simulation"})

def deny(request, feature):
    """Check whether a capability is absent from the current entitlement."""
    return feature not in entitlement(request)["features"]

def sample_reviews(sizes):
    """Generate fictional kept-size examples for demonstration only."""
    rows = []
    profiles = [(163,53),(178,73),(187,87),(193,101)]
    offsets = [(-5,-6),(-2,-3),(0,0),(2,3),(5,5)]
    for index, size in enumerate(sizes):
        h,w = profiles[min(index,3)]
        for dh,dw in offsets:
            rows.append({"height":h+dh,"weight":w+dw,"size":size["label"],"variant_id":size["id"]})
    return rows

@require_POST
def advise(request):
    """Recommend a sample-catalog size and return entitled fit details."""
    try:
        data=payload(request)
        e=entitlement(request)
        h=number(data.get("height"),"Height",(100,230))
        w=number(data.get("weight"),"Weight",(30,250))
        if type(data.get("product_id")) is not int:
            raise ValueError("Invalid product ID.")
        product=Product.objects.get(id=data["product_id"],published=True,store__owner__username="demo-owner")
        sizes=[variant(s) for s in product.sizes.filter(available=True)]
        if not sizes:
            raise ValueError("No available sizes.")
        rows=sample_reviews(sizes)
        # Compare the five closest fictional examples using normalized squared distance.
        # Dividing height by 12 and weight by 10 prevents raw units dominating the vote.
        nearest=sorted(rows,key=lambda r: ((r["height"]-h)/12)**2+((r["weight"]-w)/10)**2)[:5]
        # Majority vote selects the size most often kept by those similar examples.
        tally=Counter(r["variant_id"] for r in nearest)
        best_id=tally.most_common(1)[0][0]
        best=next(s for s in sizes if s["id"]==best_id)
        advanced="avatar" in e["features"]
        optional=data.get("measurements") or {}
        if optional and not advanced:
            return error("Optional measurements require Pro or Max.",403)
        if not isinstance(optional,dict):
            raise ValueError("Invalid measurements.")
        # Height and weight estimate circumferences; actual measurements can override them.
        scale=math.sqrt(w/75)*(h/180)**.25
        estimated={"height":h,"chest":94*scale,"waist":88*scale,"shoulder":44*(h/180)**.5*(w/75)**.15,
                   "hips":98*scale,"thigh":56*scale,"inseam":78*h/175}
        body={k:round(max(LIMITS[k][0],min(LIMITS[k][1],v)),1) for k,v in estimated.items()}
        for k,v in optional.items():
            if k not in RULES[product.category]:
                raise ValueError("Unknown optional measurement.")
            body[k]=number(v,k,LIMITS[k])
        result={"recommended_size":best["label"],"variant_id":best_id,"similar_count":len(nearest),
                "matching_count":tally[best_id],"synthetic":True,"nearby_examples":nearest,
                "reason_type":"sample_reviews","advanced":advanced}
        if advanced:
            pref=data.get("preference","regular")
            if pref not in PREFERENCES:
                raise ValueError("Invalid fit preference.")
            fit=recommend(product.category,body,sizes,pref)
            # Optional measurements switch the recommendation to chart-based scoring.
            if optional:
                result.update(recommended_size=fit["recommended_size"],variant_id=fit["recommended_variant_id"],reason_type="measurements",
                              matching_count=tally[fit["recommended_variant_id"]])
            result.update(body=body,variants=fit["results"],measured=list(optional),has_good_match=next(r["all_zones_good"] for r in fit["results"] if r["variant_id"]==result["variant_id"]))
        return JsonResponse(result)
    except Product.DoesNotExist:
        return error("Product not found.",404)
    except ValueError as exc:
        return error(exc)

def statistics(request):
    """Construct an explicitly fictional return comparison."""
    settings=workspace(request)
    index=settings["stores"].index(settings["selected"])
    orders=300+index*100
    before=round(orders*.35)
    after=round(orders*.25)
    return {"synthetic":True,"store":settings["selected"],"orders":orders,"before":before,"after":after,
            "avoided":before-after,"cost_per_return":19,
            "rows":[{"category":"T-shirts","orders":orders//2,"before":before//2,"after":after//2},
                    {"category":"Trousers","orders":orders-orders//2,"before":before-before//2,"after":after-after//2}]}

@require_GET
def stats(request):
    """Expose legacy sample statistics only to eligible demo users."""
    if request.user.is_authenticated:
        return error("Use the account dashboard for recorded order statistics.",403)
    if deny(request,"basic_stats"):
        return error("Activate a retailer package to access return statistics.",403)
    result=statistics(request)
    if deny(request,"analytics"):
        result.pop("rows")
    return JsonResponse(result)

@require_GET
def integration(request):
    """Return a gated legacy integration sample, not a live store connection."""
    if request.user.is_authenticated:
        return error("Store integration is not configured for this account.",403)
    if deny(request,"api"):
        return error("Integration API requires Max.",403)
    products=Product.objects.filter(published=True,store__owner__username="demo-owner").order_by("id")[:100]
    return JsonResponse({"mode":"sample integration","store":workspace(request)["selected"],
                         "products":[{"sku":p.sku,"name":p.name,"category":p.category} for p in products]})

@require_GET
def report(request):
    """Calculate a fictional savings scenario for the legacy preview."""
    if request.user.is_authenticated:
        return error("Use recorded order data in the account dashboard.",403)
    if deny(request,"report"):
        return error("Savings reports require Max.",403)
    s=statistics(request)
    sub=request.session.get("billing_demo_v1",{})
    monthly=sub.get("amount_eur",59)/(12 if sub.get("interval")=="annual" else 1)
    gross=s["avoided"]*s["cost_per_return"]
    return JsonResponse({**s,"gross_eur":gross,"subscription_monthly_eur":round(monthly,2),
                         "net_eur":round(gross-monthly,2),"period":"Illustrative month"})

@require_POST
def tools(request):
    """Validate and apply a supported legacy preview configuration action."""
    try:
        data=payload(request)
        action=data.get("action")
        gates={"color":"colors","language":"widget","add_store":"stores","select_store":"stores","ticket":"email","onboarding":"onboarding"}
        if not isinstance(action,str) or action not in gates:
            raise ValueError("Unknown feature action.")
        if request.user.is_authenticated and action not in ("language","color"):
            return error("Use the account dashboard for store and support operations.",403)
        if deny(request,gates[action]):
            return error("This feature is not included in your current package.",403)
        state=workspace(request)
        e=entitlement(request)
        value=data.get("value")
        if action=="color":
            if not isinstance(value,str) or not re.fullmatch(r"#[0-9a-fA-F]{6}",value):
                raise ValueError("Invalid color.")
            state["color"]=value
        elif action=="language":
            if value not in e["languages"]:
                return error("Language not available in this package.",403)
            state["language"]=value
        elif action=="add_store":
            if not isinstance(value,str) or not 1<=len(value.strip())<=60:
                raise ValueError("Enter a demo store name (1–60 characters).")
            value=value.strip()
            if value in state["stores"] or len(state["stores"])>=5:
                raise ValueError("Store already exists or five-store demo limit reached.")
            state["stores"]=[*state["stores"],value]
            state["selected"]=value
        elif action=="select_store":
            if value not in state["stores"]:
                raise ValueError("Unknown demo store.")
            state["selected"]=value
        elif action=="ticket":
            channel=data.get("channel","email")
            if channel not in ("email","chat","priority") or deny(request,channel):
                return error("Support channel not available in your package.",403)
            if not isinstance(value,str) or not 1<=len(value.strip())<=300:
                raise ValueError("Enter a fictional message (1–300 characters).")
            text = value.lower()
            if "size" in text or "chart" in text:
                answer = "Open Catalog to inspect garment dimensions. For a fit result, enter height and weight in the fitting room."
            elif "payment" in text or "plan" in text or "trial" in text:
                answer = "Open Plans & billing to choose a package, then simulate payment. My subscription shows the active plan."
            elif "return" in text or "report" in text:
                answer = "Open Return statistics to see the illustrative data. Max includes the downloadable savings report."
            else:
                answer = "This is the demo assistant. Try asking about size charts, subscriptions or return statistics."
            state["tickets"]=([*state["tickets"],{"channel":channel,"message":value.strip(),"status":"Demo received — not sent","reply":answer if channel=="chat" else ""}])[-10:]
        else:
            if value not in ("catalog","widget","report"):
                raise ValueError("Unknown onboarding step.")
            state["onboarding"]=list(set([*state["onboarding"],value]))
        request.session[WORK]=state
        return JsonResponse({"workspace":state,"entitlement":e})
    except ValueError as exc:
        return error(exc)
