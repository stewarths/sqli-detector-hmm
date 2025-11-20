from django.shortcuts import render
from django.contrib.auth.models import User
from rest_framework import generics
from .serializers import UserSerializer, SQLDatasetSerializer, DetectionLogSerializer, SystemStatsSerializer
from rest_framework.permissions import IsAuthenticated, AllowAny
from .models import SQLDataset

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
import json
import datetime
from django.views import View
from ml_models.hmm_detector import detector

from django.core.paginator import Paginator
from django.db.models import Count, Q
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django.utils.decorators import method_decorator
from api.models import DetectionLog
from . import metrics 
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from datetime import timedelta

@method_decorator(csrf_exempt, name='dispatch')
class SQLIDetectionAPIView(View):
    def post(self, request):
        try:
            print("Receiving detection request...")
            
            if request.content_type and 'application/json' in request.content_type:
                try:
                    data = json.loads(request.body.decode('utf-8'))
                    print(f"JSON data: {data}")
                except Exception as e:
                    print(f"JSON parse error: {e}")
                    data = {}
            else:
                data = request.POST
                print(f"POST data: {dict(data)}")
            
            query = data.get('query', '')
            print(f"Query received: {repr(query)}")
            
            if not query:
                return JsonResponse({
                    'status': 'error',
                    'message': 'Query is required',
                    'is_safe': False,
                    'is_malicious': True
                }, status=400)
            
            # Dapatkan IP address untuk logging
            ip_address = self.get_client_ip(request)
            user_agent = request.META.get('HTTP_USER_AGENT', '')
            
            # Deteksi dengan HMM
            result = detector.detect_sqli(query, ip_address, user_agent)
            print(f"Detection result: {result}")
            
            # Format respon
            response_data = {
                'status': 'success',
                'is_safe': not result.get('is_malicious', False),
                'is_malicious': result.get('is_malicious', False),
                'confidence': round(result.get('confidence', 0), 3),
                'message': 'Query is safe' if not result.get('is_malicious') else 'Malicious query detected',
                'query': query[:100] + '...' if len(query) > 100 else query
            }
            
            print(f"Sending response: {response_data}")
            return JsonResponse(response_data)
            
        except Exception as e:
            print(f"Error in API: {e}")
            import traceback
            traceback.print_exc()
            return JsonResponse({
                'status': 'error',
                'message': str(e),
                'is_safe': False,
                'is_malicious': True 
            }, status=500)
    
    def get_client_ip(self, request):
        """Dapatkan IP address client"""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip
    
    def get(self, request):
        return JsonResponse({
            'status': 'online',
            'service': 'SQLI Detection API for Negeri Urimessing',
            'model_ready': detector.is_trained
        })

@method_decorator(csrf_exempt, name='dispatch')
class HealthCheckView(View):
    def get(self, request):
        return JsonResponse({
            'status': 'online',
            'timestamp': '2024-08-13 15:00:00',
            'model_ready': detector.is_trained
        })


@api_view(['GET'])
def dataset_list(request):
    serializer_class = SQLDatasetSerializer
    permission_classes = [IsAuthenticated]
    
    """List dataset dengan pagination dan filter"""
    try:
        query_type = request.GET.get('type', '')
        source = request.GET.get('source', '')
        search = request.GET.get('search', '')
        page = int(request.GET.get('page', 1))
        per_page = int(request.GET.get('per_page', 20))
        
        queryset = SQLDataset.objects.all()
        
        if query_type:
            queryset = queryset.filter(query_type=query_type)
        
        if source:
            queryset = queryset.filter(source=source)
        
        if search:
            queryset = queryset.filter(
                Q(query_text__icontains=search) | Q(tags__icontains=search)
            )
        
        paginator = Paginator(queryset, per_page)
        page_obj = paginator.get_page(page)
        
        data = []
        for item in page_obj:
            data.append({
                'id': item.id,
                'query_text': item.query_text,
                'query_type': item.query_type,
                'source': item.source,
                'confidence_score': item.confidence_score,
                'is_active': item.is_active,
                'tags': item.get_tags_list(),
                'notes': item.notes,
                'created_at': item.created_at.isoformat() if item.created_at else None,
                'updated_at': item.updated_at.isoformat() if item.updated_at else None
            })
        
        return Response({
            'data': data,
            'total': paginator.count,
            'pages': paginator.num_pages,
            'current_page': page,
            'filters': {
                'type': query_type,
                'source': source,
                'search': search
            }
        })
    except Exception as e:
        return Response({
            'data': [],
            'total': 0,
            'pages': 0,
            'current_page': 1,
            'error': str(e)
        })

@api_view(['POST'])
def dataset_create(request):
    serializer_class = SQLDatasetSerializer
    permission_classes = [IsAuthenticated]
    
    """Membuat entri dataset baru"""
    try:
        data = request.data
        
        query_text = data.get('query_text', '').strip()
        if not query_text:
            return Response({'error': 'Query text is required.'}, status=400)

        dataset_data = {
            'query_text': query_text,
            'query_type': data.get('query_type', 'normal'),
            'source': data.get('source', 'import'),
            'confidence_score': float(data.get('confidence_score', 1.0)),
            'is_active': data.get('is_active', True),
            'tags': data.get('tags', ''),
            'notes': data.get('notes', ''),
        }
        
        # Validasi query_type
        if dataset_data['query_type'] not in ['normal', 'malicious']:
             dataset_data['query_type'] = 'normal'

        # Validasi source
        valid_sources = ['manual', 'simulation', 'public', 'production', 'import']
        if dataset_data['source'] not in valid_sources:
             dataset_data['source'] = 'import'

        # Validasi confidence_score
        try:
            cs = float(dataset_data['confidence_score'])
            dataset_data['confidence_score'] = max(0.0, min(1.0, cs))
        except (ValueError, TypeError):
            dataset_data['confidence_score'] = 1.0 

        dataset = SQLDataset.objects.create(**dataset_data)
        
        return Response({
            'id': dataset.id,
            'message': 'Dataset created successfully'
        }, status=201) 
        
    except ValueError as ve:
        return Response({'error': f'Invalid data format: {ve}'}, status=400)
    except Exception as e:
        print(f"Error creating dataset: {e}")
        import traceback
        traceback.print_exc()
        return Response({'error': f'Internal server error: {str(e)}'}, status=500)

@api_view(['DELETE'])
def dataset_delete(request, dataset_id):
    serializer_class = SQLDatasetSerializer
    permission_classes = [IsAuthenticated]
    
    """Delete dataset entry"""
    try:
        dataset = SQLDataset.objects.get(id=dataset_id)
        dataset.delete()
        return Response({'message': 'Dataset deleted successfully'})
    except SQLDataset.DoesNotExist:
        return Response({'error': 'Dataset not found'}, status=404)
    except Exception as e:
        return Response({'error': str(e)}, status=400)

@api_view(['PUT'])
def dataset_update(request, dataset_id):
    """Update dataset entry"""
    try:
        print(f"dataset_update called with ID: {dataset_id}")
        print(f"Request method: {request.method}")
        print(f"Request content type: {request.content_type}")
        print(f"Raw request body: {request.body}") 
        print(f"Request  {request.data}") 
        print(f"Request  {request.POST}") 
        print(f"Request  {getattr(request, 'PUT', {})}")
        
        if not request.data:
            print("Warning: request.data is empty. Trying to parse request.body manually.")
            try:
                import json
                if request.body:
                    manual_data = json.loads(request.body.decode('utf-8'))
                    print(f"Manually parsed data: {manual_data}")

                else:
                    print("Warning: request.body is also empty.")
            except Exception as parse_err:
                print(f"Error parsing request.body manually: {parse_err}")

        
        dataset = get_object_or_404(SQLDataset, id=dataset_id)
        data = request.data 
        
        print(f"Dataset before update: {dataset.query_text}, {dataset.query_type}, {dataset.confidence_score}")

        dataset.query_text = data.get('query_text', dataset.query_text)
        dataset.query_type = data.get('query_type', dataset.query_type)
        dataset.source = data.get('source', dataset.source)
        
        confidence_input = data.get('confidence_score')
        if confidence_input is not None:
            try:
                dataset.confidence_score = float(confidence_input)
            except (ValueError, TypeError) as e:
                print(f"Warning: Could not convert confidence_score '{confidence_input}': {e}")

        is_active_input = data.get('is_active')
        if is_active_input is not None:
            if isinstance(is_active_input, bool):
                dataset.is_active = is_active_input
            elif isinstance(is_active_input, str):
                dataset.is_active = is_active_input.lower() in ('true', '1', 'yes')
            elif isinstance(is_active_input, (int, float)):
                dataset.is_active = bool(is_active_input)

        dataset.tags = data.get('tags', dataset.tags)
        dataset.notes = data.get('notes', dataset.notes)    
        
        dataset.save()
        print(f"Dataset after update: {dataset.query_text}, {dataset.query_type}, {dataset.confidence_score}")

        return Response({
            'id': dataset.id,
            'message': 'Dataset updated successfully'
        })
        
    except SQLDataset.DoesNotExist:
        print(f"Dataset with ID {dataset_id} not found.")
        return Response({'error': 'Dataset not found.'}, status=404)
    except Exception as e:
        print(f"Error updating dataset: {e}")
        import traceback
        traceback.print_exc()
        return Response({'error': f'Internal server error: {str(e)}'}, status=500)

@api_view(['GET'])
def dataset_stats(request):
    serializer_class = SQLDatasetSerializer
    permission_classes = [IsAuthenticated]
    
    """Get dataset statistics"""
    stats = {
        'total_samples': SQLDataset.objects.count(),
        'malicious_count': SQLDataset.objects.filter(query_type='malicious').count(),
        'normal_count': SQLDataset.objects.filter(query_type='normal').count(),
        'by_source': dict(
            SQLDataset.objects.values('source')
            .annotate(count=Count('source'))
            .values_list('source', 'count')
        ),
        'active_samples': SQLDataset.objects.filter(is_active=True).count(),
    }
    
    return Response(stats)

@api_view(['GET'])
def evaluation_metrics_api(request):
    """
    API endpoint untuk mendapatkan metrik evaluasi sistem.
    """
    try:

        min_logs = int(request.GET.get('min_logs', 10))
        
        results = metrics.calculate_sqli_metrics(min_logs=min_logs)
        
        if 'error' in results:
            return Response(results, status=400 if 'Insufficient' in results['error'] else 500)
            
        return Response(results)
        
    except ValueError:
        return Response({'error': 'Invalid min_logs parameter.'}, status=400)
    except Exception as e:
        print(f"Unexpected error in evaluation_metrics_api: {e}")
        return Response({'error': 'Internal server error.'}, status=500)

@api_view(['GET'])
def detection_logs_list(request):
    """
    Mengambil daftar log deteksi dengan pagination, filtering, dan searching.
    """
    try:
        page = int(request.GET.get('page', 1))
        per_page = min(int(request.GET.get('per_page', 20)), 100)
        
        search_query = request.GET.get('search', '').strip()
        is_malicious_filter = request.GET.get('is_malicious', None)
        status_filter = request.GET.get('status', None)

        queryset = DetectionLog.objects.all().order_by('-detected_at')

        if search_query:
            queryset = queryset.filter(
                Q(query_text__icontains=search_query) |
                Q(ip_address__icontains=search_query) |
                Q(user_agent__icontains=search_query)
            )
        
        if is_malicious_filter is not None:
            # Konversi string ke boolean
            if is_malicious_filter.lower() in ('true', '1', 'yes'):
                queryset = queryset.filter(is_malicious=True)
            elif is_malicious_filter.lower() in ('false', '0', 'no'):
                queryset = queryset.filter(is_malicious=False)
        
        if status_filter:
            queryset = queryset.filter(status=status_filter)

        paginator = Paginator(queryset, per_page)
        page_obj = paginator.get_page(page)

        logs_data = []
        for log in page_obj:
            logs_data.append({
                'id': log.id,
                'query_text': log.query_text,
                'is_malicious': log.is_malicious,
                'confidence_score': round(log.confidence_score, 4) if log.confidence_score is not None else None,
                'log_likelihood': round(log.log_likelihood, 4) if log.log_likelihood is not None else None,
                'threshold': round(log.threshold, 4) if log.threshold is not None else None,
                'ip_address': log.ip_address,
                'user_agent': log.user_agent,
                'detected_at': log.detected_at.isoformat() if log.detected_at else None,
                'status': log.status,

                'ground_truth_is_malicious': log.ground_truth_is_malicious,
                'labeled_at': log.labeled_at.isoformat() if log.labeled_at else None,
                'labeled_by': log.labeled_by,
                'labeling_notes': log.labeling_notes,

            })

        return Response({
            'logs': logs_data,
            'pagination': {
                'total': paginator.count,
                'pages': paginator.num_pages,
                'current_page': page,
                'has_next': page_obj.has_next(),
                'has_previous': page_obj.has_previous(),
                'per_page': per_page,
            }
        })

    except ValueError as e:
        return Response({'error': 'Invalid query parameters.'}, status=400)
    except Exception as e:
        print(f"Error fetching detection logs: {e}")
        import traceback
        traceback.print_exc()
        return Response({'error': 'Internal server error while fetching logs.'}, status=500)

@api_view(['PATCH'])
def log_label_update(request, log_id):
    """
    Update ground truth dan informasi pelabelan untuk sebuah log deteksi.
    """
    try:
        log = get_object_or_404(DetectionLog, id=log_id)
        
        data = request.data
        
        gt_input = data.get('ground_truth_is_malicious')
        if gt_input is not None:
            if isinstance(gt_input, bool):
                log.ground_truth_is_malicious = gt_input
            elif isinstance(gt_input, str):
                log.ground_truth_is_malicious = gt_input.lower() in ('true', '1', 'yes')
            else:
                log.ground_truth_is_malicious = bool(gt_input)
        
        # Update labeling_notes
        notes_input = data.get('labeling_notes')
        if notes_input is not None:
            log.labeling_notes = notes_input
            
        # Update labeled_by
        labeled_by_input = data.get('labeled_by')
        if labeled_by_input is not None:
            log.labeled_by = labeled_by_input
            
        # Update labeled_at
        if log.ground_truth_is_malicious is not None and log.labeled_at is None:
            log.labeled_at = timezone.now()
        elif data.get('labeled_at') is not None:
            try:
                from django.utils.dateparse import parse_datetime
                parsed_dt = parse_datetime(data['labeled_at'])
                if parsed_dt:
                    log.labeled_at = parsed_dt
            except (ValueError, TypeError):
                if log.ground_truth_is_malicious is not None:
                     log.labeled_at = timezone.now()
        
        log.save()
        
        return Response({
            'id': log.id,
            'message': 'Log label updated successfully',
            'ground_truth_is_malicious': log.ground_truth_is_malicious,
            'labeled_at': log.labeled_at.isoformat() if log.labeled_at else None,
            'labeled_by': log.labeled_by,
            'labeling_notes': log.labeling_notes,
        })
        
    except DetectionLog.DoesNotExist:
        return Response({'error': 'Log not found.'}, status=404)
    except Exception as e:
        print(f"Error updating log label: {e}")
        import traceback
        traceback.print_exc()
        return Response({'error': f'Internal server error: {str(e)}'}, status=500)

@api_view(['GET'])
def dashboard_stats(request):
    """Get dashboard statistics"""
    try:
        # --- STATISTIK DATASET ---
        total_samples = SQLDataset.objects.count()
        malicious_count = SQLDataset.objects.filter(query_type='malicious').count()
        normal_count = SQLDataset.objects.filter(query_type='normal').count()
        active_samples = SQLDataset.objects.filter(is_active=True).count()
        
        # --- STATISTIK DETEKSI ---
        total_detections = DetectionLog.objects.count()
        malicious_detections = DetectionLog.objects.filter(is_malicious=True).count()
        normal_detections = DetectionLog.objects.filter(is_malicious=False).count()
        
        # --- STATISTIK DETEKSI MINGGU INI ---
        one_week_ago = timezone.now() - timedelta(days=7)
        detections_this_week = DetectionLog.objects.filter(detected_at__gte=one_week_ago)
        malicious_this_week = detections_this_week.filter(is_malicious=True).count()
        normal_this_week = detections_this_week.filter(is_malicious=False).count()
        
        # --- DATA UNTUK LINE CHART ---
        line_chart_data = []
        for i in range(6, -1, -1): # 7 hari
            date = timezone.now() - timedelta(days=i)
            date_str = date.strftime('%Y-%m-%d')
            
            daily_detections = DetectionLog.objects.filter(
                detected_at__date=date.date()
            ).aggregate(
                total=Count('id'),
                malicious=Count('id', filter=Q(is_malicious=True)),
                normal=Count('id', filter=Q(is_malicious=False))
            )
            
            line_chart_data.append({
                'date': date_str,
                'total': daily_detections['total'] or 0,
                'malicious': daily_detections['malicious'] or 0,
                'normal': daily_detections['normal'] or 0
            })
        
        # --- DATA PIE CHART ---
        pie_chart_data = [
            {'name': 'Malicious', 'value': malicious_detections},
            {'name': 'Normal', 'value': normal_detections},
        ]
        
        # --- DATA TAMBAHAN ---
        # Misalnya, distribusi berdasarkan source
        source_distribution = SQLDataset.objects.values('source').annotate(
            count=Count('source')
        ).order_by('-count')

        tag_counts = {}
        datasets_with_tags = SQLDataset.objects.exclude(tags__exact='')
        for ds in datasets_with_tags:
            tags = ds.get_tags_list()
            for tag in tags:
                tag_counts[tag] = tag_counts.get(tag, 0) + 1
        
        # Ambil 5 tag teratas
        top_tags = sorted(tag_counts.items(), key=lambda x: x[1], reverse=True)[:5]
        
        return Response({
            'dataset_stats': {
                'total_samples': total_samples,
                'malicious_count': malicious_count,
                'normal_count': normal_count,
                'active_samples': active_samples,
            },
            'detection_stats': {
                'total_detections': total_detections,
                'malicious_detections': malicious_detections,
                'normal_detections': normal_detections,
                'malicious_this_week': malicious_this_week,
                'normal_this_week': normal_this_week,
            },
            'line_chart_data': line_chart_data,
            'pie_chart_data': pie_chart_data,
            'source_distribution': list(source_distribution),
            'top_tags': [{'name': tag, 'value': count} for tag, count in top_tags],
        })
        
    except Exception as e:
        print(f"Error fetching dashboard stats: {e}")
        import traceback
        traceback.print_exc()
        return Response({'error': str(e)}, status=500)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_list(request):
    """Ambil list user dengan pagination & search"""
    try:
        page = int(request.GET.get('page', 1))
        per_page = min(int(request.GET.get('per_page', 10)), 100)
        search = request.GET.get('search', '')
        
        queryset = User.objects.all().order_by('-date_joined')
        
        if search:
            queryset = queryset.filter(
                Q(username__icontains=search) |
                Q(email__icontains=search) |
                Q(first_name__icontains=search) |
                Q(last_name__icontains=search)
            )
        
        paginator = Paginator(queryset, per_page)
        page_obj = paginator.get_page(page)
        
        serializer = UserSerializer(page_obj, many=True)
        return Response({
            'users': serializer.data,
            'pagination': {
                'total': paginator.count,
                'pages': paginator.num_pages,
                'current_page': page,
                'has_next': page_obj.has_next(),
                'has_previous': page_obj.has_previous(),
                'per_page': per_page
            }
        })
    except Exception as e:
        return Response({'error': str(e)}, status=400)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_detail(request, user_id):
    """Get specific user details"""
    try:
        user = User.objects.get(id=user_id)
        serializer = UserSerializer(user)
        return Response(serializer.data)
    except User.DoesNotExist:
        return Response({'error': 'User not found'}, status=404)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def user_create(request):
    """Membuat user baru"""
    try:
        serializer = UserSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            return Response({
                'id': user.id,
                'message': 'User created successfully'
            }, status=201)
        return Response(serializer.errors, status=400)
    except Exception as e:
        return Response({'error': str(e)}, status=400)

@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def user_update(request, user_id):
    """Update user"""
    try:
        user = User.objects.get(id=user_id)
        serializer = UserSerializer(user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response({
                'id': user.id,
                'message': 'User updated successfully'
            })
        return Response(serializer.errors, status=400)
    except User.DoesNotExist:
        return Response({'error': 'User not found'}, status=404)
    except Exception as e:
        return Response({'error': str(e)}, status=400)

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def user_delete(request, user_id):
    """Delete user"""
    try:
        user = User.objects.get(id=user_id)
        user.delete()
        return Response({'message': 'User deleted successfully'})
    except User.DoesNotExist:
        return Response({'error': 'User not found'}, status=404)
    except Exception as e:
        return Response({'error': str(e)}, status=400)