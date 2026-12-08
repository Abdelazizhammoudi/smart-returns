from django.contrib import admin
from .models import Store, Product, ProductSize, Feedback

@admin.register(Store)
class StoreAdmin(admin.ModelAdmin):
    list_display = ['name','owner','website']

class SizeInline(admin.TabularInline):
    model = ProductSize
    extra = 1

@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ['name','store','sku','category','published']
    list_filter = ['store','category','published']
    inlines = [SizeInline]

@admin.register(ProductSize)
class SizeAdmin(admin.ModelAdmin):
    list_display = ['product','label','available']

@admin.register(Feedback)
class FeedbackAdmin(admin.ModelAdmin):
    list_display = ['size','outcome','created_at']
    readonly_fields = ['created_at']
