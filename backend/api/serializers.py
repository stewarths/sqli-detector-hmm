from django.contrib.auth.models import User
from rest_framework import serializers
from .models import SQLDataset, DetectionLog, SystemStats

class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    is_active = serializers.BooleanField(required=False)
    
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'is_active', 'is_staff', 'date_joined', 'password']
        read_only_fields = ['date_joined']

    def create(self, validated_data):
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            instance.set_password(password)
        instance.save()
        return instance

class SQLDatasetSerializer(serializers.ModelSerializer):
    class Meta:
        model = SQLDataset
        fields = ["id", "query_text", "query_type", "source", "confidence_score", "is_active", "created_at", "updated_at", "tags", "notes"]

class DetectionLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = DetectionLog
        fields = ["id", "query_text", "is_malicious", "confidence_score", "log_likelihood", "threshold", "ip_address", "user_agent", "detected_at", "status"]

class SystemStatsSerializer(serializers.ModelSerializer):
    class Meta:
        model = SystemStats
        fields = ["id", "stat_name", "stat_value", "stat_count", "last_updated"]
   