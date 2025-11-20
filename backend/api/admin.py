from django.contrib import admin
from api.models import SQLDataset, DetectionLog, SystemStats

admin.site.register(SQLDataset),
admin.site.register(DetectionLog),
admin.site.register(SystemStats),
