from django.contrib import admin
from .models import KeywordRanking, ScheduledCheck

@admin.register(KeywordRanking)
class KeywordRankingAdmin(admin.ModelAdmin):
    list_display = ['keyword', 'url', 'position', 'checked_at', 'rank_category']
    list_filter = ['checked_at', 'position']
    search_fields = ['keyword', 'url']
    readonly_fields = ['checked_at']
    date_hierarchy = 'checked_at'
    
    actions = ['delete_selected']
    
    def rank_category(self, obj):
        return obj.rank_category
    rank_category.short_description = 'Category'


@admin.register(ScheduledCheck)
class ScheduledCheckAdmin(admin.ModelAdmin):
    list_display = ['name', 'is_active', 'schedule_time', 'last_run']
    list_filter = ['is_active']
    search_fields = ['name']