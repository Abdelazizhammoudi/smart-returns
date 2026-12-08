"""Database models for stores, garments, sizes, and fit feedback."""

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models

from .engine import validate_garment


class Store(models.Model):
    """A retail store that owns one or more published products."""

    name = models.CharField(max_length=120)
    website = models.URLField(blank=True)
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
