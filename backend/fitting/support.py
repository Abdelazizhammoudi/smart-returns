"""Persistent account support with tier checks and admin replies.
Messages stay in the portal; this is not an SMTP or live-agent chat service.
"""
from datetime import timedelta
from django.contrib.auth import get_user_model
from django.db import transaction
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_http_methods, require_GET, require_POST
from .models import SupportTicket, SupportMessage
from .saas import role, active, text_field, reject
from .views import payload, error

User=get_user_model()
HELP={
    "catalog":"Open Catalog, create a product, add garment size measurements, then publish its widget with an active subscription.",
    "billing":"Open Plans & billing to change your subscription. The current platform uses sandbox payments only; payment history is saved in your account.",
    "avatar":"Pro and Max offer the anatomical 3D fitting preview. Edit height, weight or optional measurements; recalculate for fit-zone colors. Standard has no avatar.",
    "orders":"Use Orders & returns to enter an external order or import a CSV. Use pseudonymous customer references and update kept/returned status.",
    "widget":"Pro and Max can save a color and language for an individual store in Widget settings. Max also supports multiple stores.",
}
def current_plan(user):
    """Resolve a retailer's currently active package."""
    sub=active(user)
    return sub["plan"] if sub else None

def serialize(ticket,staff=False,detail=False):
    """Return ticket metadata and optionally the bounded message thread."""
    data={"id":ticket.pk,"subject":ticket.subject,"status":ticket.status,"priority":ticket.priority,
          "created_at":ticket.created_at,"updated_at":ticket.updated_at}
    if staff: data["owner"]=ticket.owner.email
    if detail: data["messages"]=list(ticket.messages.order_by("id").values("sender","text","created_at")[:100])
    return data

def authorized(request):
    """Allow retailer accounts and privileged administrators only."""
    return role(request.user) in ("retailer","admin")

def scope(request):
    """Limit queries to the ticket owner unless the caller is an administrator."""
    q=SupportTicket.objects.select_related("owner")
    return q if role(request.user)=="admin" else q.filter(owner=request.user)

@never_cache
@require_http_methods(["GET","POST"])
def tickets(request):
    """List scoped support requests or create a plan-authorized ticket."""
    if not authorized(request):return reject("Retailer or administrator account required.",403)
    staff=role(request.user)=="admin"
    if request.method=="GET":
        q=scope(request).order_by("-priority","-updated_at")[:100]
        plan=None if staff else current_plan(request.user)
        return JsonResponse({"tickets":[serialize(t,staff) for t in q],"can_create":plan in ("standard","pro","max"),"assistant":plan in ("pro","max")})
    if staff:return reject("Administrators reply to existing tickets.",403)
    try:
        d=payload(request);subject=text_field(d,"subject",120);message=text_field(d,"message",2000)
        with transaction.atomic():
            User.objects.select_for_update().get(pk=request.user.pk)
            plan=current_plan(request.user)
            if plan not in ("standard","pro","max"):return reject("An active subscription is required.",403)
            if SupportTicket.objects.filter(owner=request.user,created_at__gte=timezone.now()-timedelta(days=1)).count()>=10:
                return reject("Daily ticket limit reached.",429)
            ticket=SupportTicket.objects.create(owner=request.user,subject=subject,priority=plan=="max")
            SupportMessage.objects.create(ticket=ticket,sender="retailer",text=message)
        return JsonResponse({"ticket":serialize(ticket,detail=True)},status=201)
    except ValueError as exc:return error(exc)

@never_cache
@require_http_methods(["GET","POST"])
def ticket_detail(request,ticket_id):
    """Read, reply to or close a permitted ticket using transactional updates."""
    if not authorized(request):return reject("Retailer or administrator account required.",403)
    staff=role(request.user)=="admin"
    if request.method=="GET":
        t=scope(request).filter(pk=ticket_id).first()
        return JsonResponse({"ticket":serialize(t,staff,True)}) if t else reject("Ticket not found.",404)
    try:
        d=payload(request)
        with transaction.atomic():
            if not staff:User.objects.select_for_update().get(pk=request.user.pk)
            t=scope(request).select_for_update().filter(pk=ticket_id).first()
            if not t:return reject("Ticket not found.",404)
            action=d.get("action")
            if action=="close":
                t.status="closed"
            elif action=="reply":
                if t.status=="closed":return reject("This ticket is closed.",409)
                if not staff and current_plan(request.user) not in ("standard","pro","max"):
                    return reject("An active subscription is required to send a reply.",403)
                if t.messages.count()>=100:return reject("Thread message limit reached. Open a new ticket.",429)
                message=text_field(d,"message",2000)
                SupportMessage.objects.create(ticket=t,sender="admin" if staff else "retailer",text=message)
                t.status="answered" if staff else "open"
            else:raise ValueError("Unknown support action.")
            t.save(update_fields=["status","updated_at"])
        return JsonResponse({"ticket":serialize(t,staff,True)})
    except ValueError as exc:return error(exc)

@never_cache
@require_POST
def assistant(request):
    """Return predefined help for Pro and Max retailers; no AI service is called."""
    if role(request.user)!="retailer" or current_plan(request.user) not in ("pro","max"):
        return reject("The guided support assistant requires Pro or Max.",403)
    try:
        topic=payload(request).get("topic")
        if not isinstance(topic,str) or topic not in HELP:raise ValueError("Choose a supported help topic.")
        return JsonResponse({"answer":HELP[topic],"kind":"guided_help"})
    except ValueError as exc:return error(exc)
