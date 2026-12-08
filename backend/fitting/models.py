"""Database models for stores, garments, sizes, and fit feedback."""

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models

from .engine import validate_garment


class Store(models.Model):
    """A retail store that owns one or more published products."""

    name = models.CharField(max_length=120)
    website = models.URLField(blank=True)
    widget_color = models.CharField(max_length=7,default="#245943")
    widget_language = models.CharField(max_length=2,default="en")
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="stores",
    )

    def __str__(self):
        return self.name


class Product(models.Model):
    """A garment offered by a store."""

    CATEGORIES = [
        ("tee", "T-shirt"),
        ("trousers", "Trousers"),
    ]

    store = models.ForeignKey(
        Store,
        on_delete=models.CASCADE,
        related_name="products",
    )
    name = models.CharField(max_length=150)
    sku = models.CharField(max_length=80)
    category = models.CharField(max_length=20, choices=CATEGORIES)
    fabric = models.CharField(max_length=120, blank=True)
    description = models.TextField(blank=True)
    published = models.BooleanField(default=False)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["store", "sku"],
                name="unique_store_sku",
            ),
        ]

    def clean(self):
        """Prevent category changes while existing size charts would become invalid."""
        super().clean()
        if self.pk and self.sizes.exists():
            previous_category = (
                Product.objects.filter(pk=self.pk)
                .values_list("category", flat=True)
                .first()
            )
            if previous_category != self.category:
                raise ValidationError(
                    {
                        "category": (
                            "Remove existing sizes before changing category."
                        ),
                    }
                )

    def __str__(self):
        return self.name


class ProductSize(models.Model):
    """One labeled set of measured garment dimensions."""

    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="sizes",
    )
    label = models.CharField(max_length=20)
    measurements = models.JSONField(
        default=dict,
        help_text=(
            "Actual garment dimensions in cm. T-shirt: chest, waist, "
            "shoulder. Trousers: waist, hips, thigh, inseam. "
            "Circumferences, not flat widths."
        ),
    )
    available = models.BooleanField(default=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["product", "label"],
                name="unique_product_size",
            ),
        ]
        ordering = ["id"]

    def clean(self):
        """Validate the dimensions against the product category before saving."""
        super().clean()
        if self.product_id:
            try:
                validate_garment(self.product.category, self.measurements)
            except ValueError as exc:
                raise ValidationError(
                    {"measurements": str(exc)}
                ) from exc

    def __str__(self):
        return f"{self.product} / {self.label}"


class Feedback(models.Model):
    """A customer's reported fit outcome for a specific garment size."""

    size = models.ForeignKey(
        ProductSize,
        on_delete=models.CASCADE,
        related_name="feedback",
    )
    outcome = models.CharField(
        max_length=20,
        choices=[
            ("good", "Fit well"),
            ("tight", "Too tight"),
            ("loose", "Too loose"),
            ("other", "Other"),
        ],
    )
    created_at = models.DateTimeField(auto_now_add=True)


# Account identity and subscription ledger.
class AccountProfile(models.Model):
    """Associate a public user with the shopper or retailer role."""

    user = models.OneToOneField(settings.AUTH_USER_MODEL,on_delete=models.CASCADE,related_name="smart_profile")
    role = models.CharField(max_length=12,choices=[("shopper","Shopper"),("retailer","Retailer")])
    created_at = models.DateTimeField(auto_now_add=True)


class RetailSubscription(models.Model):
    """Store the current account-wide sandbox subscription and expiry."""

    owner = models.OneToOneField(settings.AUTH_USER_MODEL,on_delete=models.PROTECT,related_name="retail_subscription")
    plan = models.CharField(max_length=12)
    cohort = models.CharField(max_length=8)
    interval = models.CharField(max_length=8)
    amount_cents = models.PositiveIntegerField()
    status = models.CharField(max_length=12,default="active")
    ends_at = models.DateField()
    updated_at = models.DateTimeField(auto_now=True)


class PaymentRecord(models.Model):
    """Record an idempotent simulated subscription transaction in euro cents."""

    owner = models.ForeignKey(settings.AUTH_USER_MODEL,on_delete=models.PROTECT,related_name="subscription_payments")
    plan = models.CharField(max_length=12)
    interval = models.CharField(max_length=8)
    amount_cents = models.PositiveIntegerField()
    currency = models.CharField(max_length=3,default="EUR")
    status = models.CharField(max_length=16,default="simulated")
    reference = models.CharField(max_length=64,unique=True)
    created_at = models.DateTimeField(auto_now_add=True)


# External merchant purchases and return outcomes.
class RetailOrder(models.Model):
    """Track an external merchant order using a pseudonymous customer reference."""

    store = models.ForeignKey(Store,on_delete=models.PROTECT,related_name="tracked_orders")
    external_ref = models.CharField(max_length=100)
    buyer_ref = models.CharField(max_length=100,blank=True,help_text="Pseudonymous reference from the retailer, not an email address.")
    amount_cents = models.PositiveIntegerField()
    status = models.CharField(max_length=12,choices=[("placed","Placed"),("kept","Kept"),("returned","Returned")],default="placed")
    ordered_at = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)
    class Meta:
        constraints = [models.UniqueConstraint(fields=["store","external_ref"],name="unique_tracked_order")]


class AuthBucket(models.Model):
    """Short-lived HMAC-keyed counters shared by all workers."""
    key = models.CharField(max_length=64,primary_key=True)
    count = models.PositiveIntegerField(default=0)
    expires_at = models.DateTimeField(db_index=True)


# Persistent retailer support conversations.
class SupportTicket(models.Model):
    """Persist one retailer support request and its queue status."""

    owner = models.ForeignKey(settings.AUTH_USER_MODEL,on_delete=models.CASCADE,related_name="support_tickets")
    subject = models.CharField(max_length=120)
    priority = models.BooleanField(default=False)
    status = models.CharField(max_length=12,default="open",choices=[("open","Open"),("answered","Answered"),("closed","Closed")])
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class SupportMessage(models.Model):
    """Persist a retailer or administrator message in a support thread."""

    ticket = models.ForeignKey(SupportTicket,on_delete=models.CASCADE,related_name="messages")
    sender = models.CharField(max_length=12,choices=[("retailer","Retailer"),("admin","Support")])
    text = models.TextField(max_length=2000)
    created_at = models.DateTimeField(auto_now_add=True)
