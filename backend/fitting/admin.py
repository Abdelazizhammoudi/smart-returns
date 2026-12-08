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


from .models import AccountProfile, RetailSubscription, PaymentRecord, RetailOrder
@admin.register(AccountProfile)
class AccountProfileAdmin(admin.ModelAdmin):
    list_display=("user","role","created_at")
    readonly_fields=("user","role","created_at")
    def has_add_permission(self,request): return False
@admin.register(RetailSubscription)
class RetailSubscriptionAdmin(admin.ModelAdmin):
    list_display=("owner","plan","status","ends_at")
    def has_add_permission(self,request): return False
    def has_change_permission(self,request,obj=None): return False
    def has_delete_permission(self,request,obj=None): return False
@admin.register(PaymentRecord)
class PaymentRecordAdmin(admin.ModelAdmin):
    list_display=("owner","plan","amount_cents","status","created_at")
    def has_add_permission(self,request): return False
    def has_change_permission(self,request,obj=None): return False
    def has_delete_permission(self,request,obj=None): return False
@admin.register(RetailOrder)
class RetailOrderAdmin(admin.ModelAdmin):
    list_display=("store","external_ref","status","ordered_at")
    def has_add_permission(self,request): return False
    def has_change_permission(self,request,obj=None): return False
    def has_delete_permission(self,request,obj=None): return False
