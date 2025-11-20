"""
Management command untuk melatih ulang model HMM secara terjadwal.
Dapat dipanggil oleh cron job.
"""

from django.core.management.base import BaseCommand
from ml_models.hmm_detector import detector 
import logging
from datetime import datetime

logger = logging.getLogger('hmm_retrain_command')

class Command(BaseCommand):
    """
    Command untuk melatih ulang model HMM.
    """
    help = 'Melatih ulang model HMM untuk deteksi SQLI secara terjadwal.'

    def add_arguments(self, parser):
        pass

    def handle(self, *args, **options):
        """
        Logika utama command.
        """
        start_time = datetime.now()
        self.stdout.write(
            self.style.NOTICE(f"[{start_time.strftime('%Y-%m-%d %H:%M:%S')}] Memulai retraining model HMM...")
        )
        logger.info(f"Automatic HMM retraining initiated via management command 'retrain_hmm'.")

        try:
            success = detector.train_model()

            end_time = datetime.now()
            duration = end_time - start_time

            if success:
                message = f"[{end_time.strftime('%Y-%m-%d %H:%M:%S')}] Retraining model HMM BERHASIL. Durasi: {duration}."
                self.stdout.write(self.style.SUCCESS(message))
                logger.info(message)
            else:
                message = f"[{end_time.strftime('%Y-%m-%d %H:%M:%S')}] Retraining model HMM selesai. Tidak ada perubahan signifikan/data baru. Durasi: {duration}."
                self.stdout.write(self.style.WARNING(message))
                logger.warning(message)

        except Exception as e:
            end_time = datetime.now()
            error_msg = f"[{end_time.strftime('%Y-%m-%d %H:%M:%S')}] GAGAL melakukan retraining model HMM: {e}"
            logger.error(error_msg, exc_info=True) 

            self.stderr.write(self.style.ERROR(error_msg))

            raise SystemExit(1)
