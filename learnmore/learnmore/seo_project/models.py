from django.db import models
from django.utils import timezone

class KeywordRanking(models.Model):
    keyword = models.CharField(max_length=255)
    url = models.URLField(max_length=500)
    position = models.IntegerField(null=True, blank=True)
    title = models.CharField(max_length=500, blank=True, null=True)
    snippet = models.TextField(blank=True, null=True)
    checked_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-checked_at']
        indexes = [
            models.Index(fields=['keyword', 'url']),
            models.Index(fields=['-checked_at']),
        ]
    
    def __str__(self):
        return f"{self.keyword} - Position: {self.position} - {self.checked_at.strftime('%Y-%m-%d %H:%M')}"
    
    @property
    def is_found(self):
        return self.position is not None and self.position > 0
    
    @property
    def rank_category(self):
        if not self.is_found:
            return "Not Found"
        elif self.position <= 3:
            return "Top 3"
        elif self.position <= 10:
            return "Page 1"
        elif self.position <= 30:
            return "Top 30"
        else:
            return "Top 100"


class ScheduledCheck(models.Model):
    """For scheduling automatic rank checks"""
    name = models.CharField(max_length=255)
    keywords = models.JSONField(default=list)  # List of keywords to check
    urls = models.JSONField(default=list)      # List of URLs to check
    is_active = models.BooleanField(default=True)
    schedule_time = models.TimeField(null=True, blank=True)
    last_run = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return self.name