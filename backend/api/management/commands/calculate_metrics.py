from django.core.management.base import BaseCommand
from api import metrics

class Command(BaseCommand):
    help = 'Calculate evaluation metrics for the SQLI detection system using ground truth labels.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--min_logs',
            type=int,
            default=10,
            help='Minimum number of labeled logs required for evaluation (default: 10)'
        )

    def handle(self, *args, **options):
        min_logs = options['min_logs']
        self.stdout.write(f"Calculating evaluation metrics (min logs: {min_logs})...")

        results = metrics.calculate_sqli_metrics(min_logs=min_logs)

        if 'error' in results:
            if 'Insufficient' in results['error']:
                self.stdout.write(self.style.WARNING(results['error']))
            else:
                self.stdout.write(self.style.ERROR(results['error']))
            return

        m = results['metrics']
        cm = results['confusion_matrix']
        gt = results['ground_truth_breakdown']
        
        self.stdout.write(self.style.SUCCESS('--- SQLI Detection System Evaluation Metrics ---'))
        self.stdout.write(f"Total Labeled Logs Used : {results['total_labeled_logs']}")
        self.stdout.write(f"Total Evaluated        : {results['total_evaluated']}")
        self.stdout.write("----------------------------------------")
        self.stdout.write(f"True Positives (TP)    : {cm['true_positives']}")
        self.stdout.write(f"False Positives (FP)   : {cm['false_positives']}")
        self.stdout.write(f"True Negatives (TN)    : {cm['true_negatives']}")
        self.stdout.write(f"False Negatives (FN)   : {cm['false_negatives']}")
        self.stdout.write("----------------------------------------")
        self.stdout.write(f"Accuracy               : {m['accuracy']:.4f}")
        self.stdout.write(f"Precision              : {m['precision']:.4f}")
        self.stdout.write(f"Recall (Sensitivity)   : {m['recall']:.4f}")
        self.stdout.write(f"F1-Score               : {m['f1_score']:.4f}")
        self.stdout.write("----------------------------------------")
        self.stdout.write(f"Actually Malicious     : {gt['actually_malicious']}")
        self.stdout.write(f"Actually Normal        : {gt['actually_normal']}")
        self.stdout.write("----------------------------------------")
