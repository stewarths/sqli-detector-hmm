from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone

class SQLDataset(models.Model):
    """Dataset untuk training HMM model"""
    
    QUERY_TYPE_CHOICES = [
        ('malicious', 'Malicious (SQL Injection)'),
        ('normal', 'Normal (Legitimate Query)'),
    ]
    
    SOURCE_CHOICES = [
        ('manual', 'Manual Entry'),
        ('simulation', 'Simulation Generated'),
        ('public', 'Public Dataset'),
        ('production', 'Production Logs'),
    ]
    
    query_text = models.TextField(help_text="SQL query text")
    query_type = models.CharField(
        max_length=20, 
        choices=QUERY_TYPE_CHOICES,
        help_text="Type of query"
    )
    source = models.CharField(
        max_length=20,
        choices=SOURCE_CHOICES,
        default='manual',
        help_text="Source of the query"
    )
    confidence_score = models.FloatField(
        default=1.0,
        help_text="Confidence level of classification (0.0 - 1.0)"
    )
    is_active = models.BooleanField(
        default=True,
        help_text="Whether this sample is active for training"
    )
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)
    
    tags = models.CharField(
        max_length=200, 
        blank=True,
        help_text="Comma-separated tags for categorization"
    )
    notes = models.TextField(blank=True, help_text="Additional notes")
    
    class Meta:
        db_table = 'sql_dataset'
        verbose_name = "SQL Dataset"
        verbose_name_plural = "SQL Datasets"
        indexes = [
            models.Index(fields=['query_type']),
            models.Index(fields=['source']),
            models.Index(fields=['is_active']),
            models.Index(fields=['created_at']),
        ]
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.query_type}: {self.query_text[:50]}..."
    
    def get_tags_list(self):
        """Return tags as list"""
        if self.tags:
            return [tag.strip() for tag in self.tags.split(',') if tag.strip()]
        return []

class DetectionLog(models.Model):
    """Log semua deteksi yang dilakukan"""
    
    query_text = models.TextField()
    is_malicious = models.BooleanField()
    confidence_score = models.FloatField()
    log_likelihood = models.FloatField(null=True, blank=True)
    threshold = models.FloatField(null=True, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    detected_at = models.DateTimeField(default=timezone.now)
    
    STATUS_CHOICES = [
        ('detected', 'Detected'),
        ('confirmed', 'Confirmed'),
        ('false_positive', 'False Positive'),
        ('false_negative', 'False Negative'),
    ]
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='detected'
    )
    
    ground_truth_is_malicious = models.BooleanField(null=True, blank=True, help_text="Label sebenarnya dari query. Null jika belum dilabeli.")
 
    labeling_notes = models.TextField(blank=True, help_text="Catatan untuk proses pelabelan.")

    labeled_by = models.CharField(max_length=100, blank=True, help_text="User atau sistem yang memberi label.")
    labeled_at = models.DateTimeField(null=True, blank=True, help_text="Waktu pelabelan.")
    
    class Meta:
        db_table = 'detection_logs'
        verbose_name = "Detection Log"
        verbose_name_plural = "Detection Logs"
        indexes = [
            models.Index(fields=['is_malicious']),
            models.Index(fields=['detected_at']),
            models.Index(fields=['status']),
            models.Index(fields=['ground_truth_is_malicious']),
            models.Index(fields=['labeled_at']),
            models.Index(fields=['labeled_by']),
            models.Index(fields=['labeling_notes']),
        ]
        ordering = ['-detected_at']
    
    def __str__(self):
        status_icon = "⚠️" if self.is_malicious else "✅"
        return f"{status_icon} {self.query_text[:30]}..."

class SystemStats(models.Model):
    """Statistik sistem untuk dashboard"""
    
    stat_name = models.CharField(max_length=100, unique=True)
    stat_value = models.FloatField()
    stat_count = models.IntegerField(default=0)
    last_updated = models.DateTimeField(default=timezone.now)
    
    class Meta:
        db_table = 'system_stats'
        verbose_name = "System Statistic"
        verbose_name_plural = "System Statistics"
    
    def __str__(self):
        return f"{self.stat_name}: {self.stat_value}"