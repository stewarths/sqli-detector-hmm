from .models import DetectionLog
from django.db.models import Q, Count

def calculate_sqli_metrics(min_logs=10):
    """
    Menghitung metrik evaluasi berdasarkan data dari DetectionLog
    yang memiliki ground truth.
    
    Args:
        min_logs (int): Jumlah minimum log dengan ground truth untuk evaluasi.
        
    Returns:
        dict: Dictionary berisi metrik dan informasi terkait.
              Mengembalikan error jika data tidak mencukupi.
    """
    
    labeled_logs = DetectionLog.objects.filter(
        ground_truth_is_malicious__isnull=False
    )
    
    total_labeled = labeled_logs.count()
    
    if total_labeled < min_logs:
        return {
            'error': f'Insufficient labeled data for evaluation. Required: {min_logs}, Available: {total_labeled}.',
            'total_labeled': total_labeled,
            'min_required': min_logs,
        }
    
    confusion_counts = labeled_logs.aggregate(
        tp=Count('pk', filter=Q(ground_truth_is_malicious=True, is_malicious=True)),
        fp=Count('pk', filter=Q(ground_truth_is_malicious=False, is_malicious=True)),
        tn=Count('pk', filter=Q(ground_truth_is_malicious=False, is_malicious=False)),
        fn=Count('pk', filter=Q(ground_truth_is_malicious=True, is_malicious=False))
    )
    
    tp = confusion_counts['tp']
    fp = confusion_counts['fp']
    tn = confusion_counts['tn']
    fn = confusion_counts['fn']
    
    total = tp + fp + tn + fn
    
    accuracy = (tp + tn) / total if total > 0 else 0
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0
    f1_score = 2 * (precision * recall) / (precision + recall) if (precision + recall) > 0 else 0
    
    total_malicious_gt = tp + fn
    total_normal_gt = fp + tn
    
    metrics = {
        'total_evaluated': total,
        'total_labeled_logs': total_labeled, # Info tambahan
        'metrics': {
            'accuracy': round(accuracy, 4),
            'precision': round(precision, 4),
            'recall': round(recall, 4),
            'f1_score': round(f1_score, 4),
        },
        'confusion_matrix': {
            'true_positives': tp,
            'false_positives': fp,
            'true_negatives': tn,
            'false_negatives': fn,
        },
        'ground_truth_breakdown': {
            'actually_malicious': total_malicious_gt,
            'actually_normal': total_normal_gt,
        },
        'status': 'success'
    }
    
    return metrics

def label_detection_log(log_id, is_malicious, labeled_by="", notes=""):
    """
    Fungsi untuk melabeli satu log deteksi dengan ground truth.
    """
    try:
        from django.utils import timezone
        log = DetectionLog.objects.get(id=log_id)
        log.ground_truth_is_malicious = is_malicious
        log.labeling_notes = notes
        log.labeled_by = labeled_by
        log.labeled_at = timezone.now()
        log.save()
        return True, "Log labeled successfully."
    except DetectionLog.DoesNotExist:
        return False, "Detection log not found."
    except Exception as e:
        return False, f"Error labeling log: {str(e)}"
