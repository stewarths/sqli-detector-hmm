import numpy as np
from hmmlearn import hmm
import pickle
import os
import re
import django
from django.conf import settings

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from api.models import SQLDataset, DetectionLog

class DatabaseSQLHMM:
    def __init__(self):
        self.model = None
        self.char_to_idx = {}
        self.is_trained = False
        self.load_or_train_model()
    
    def load_training_data_from_db(self):
        """Load dataset dari database"""
        print("Loading training data from database...")
        
        # Ambil data aktif dari database
        malicious_queries = list(SQLDataset.objects.filter(
            query_type='malicious',
            is_active=True
        ).values_list('query_text', flat=True))
        
        normal_queries = list(SQLDataset.objects.filter(
            query_type='normal',
            is_active=True
        ).values_list('query_text', flat=True))
        
        print(f"Loaded {len(malicious_queries)} malicious queries")
        print(f"Loaded {len(normal_queries)} normal queries")
        
        return list(malicious_queries), list(normal_queries)
    
    def preprocess_query(self, query):
        """Preprocessing query"""
        if not isinstance(query, str):
            query = str(query)
        query = query.lower().strip()
        query = re.sub(r'\s+', ' ', query)
        return list(query)
    
    def create_vocabulary(self, all_queries):
        """Buat vocabulary dari semua queries"""
        chars = set()
        for query in all_queries:
            chars.update(self.preprocess_query(query))
        
        # Tambahkan karakter khusus
        special_chars = ['<START>', '<END>']
        chars.update(special_chars)
        
        self.char_to_idx = {char: idx for idx, char in enumerate(sorted(chars))}
        print(f"Created vocabulary with {len(self.char_to_idx)} characters")
        return len(chars)
    
    def query_to_sequence(self, query):
        """Konversi query ke sequence observasi"""
        chars = self.preprocess_query(query)
        sequence = ['<START>'] + chars + ['<END>']
        
        indices = []
        for char in sequence:
            if char in self.char_to_idx:
                indices.append(self.char_to_idx[char])
            else:
                indices.append(0)  # Unknown character
        
        return np.array(indices).reshape(-1, 1)
    
    def train_model(self):
        """Training model dengan data dari database"""
        try:
            # Load data dari database
            malicious_queries, normal_queries = self.load_training_data_from_db()
            
            if not malicious_queries and not normal_queries:
                print("No training data found. Using sample data...")
                # Gunakan sample data jika database kosong
                malicious_queries = [
                    "SELECT * FROM users WHERE id = 1 OR 1=1",
                    "UNION SELECT username, password FROM admin",
                    "' OR '1'='1",
                    "DROP TABLE users",
                    "'; EXEC xp_cmdshell('dir');"
                ]
                normal_queries = [
                    "SELECT * FROM users WHERE id = 1",
                    "SELECT name, email FROM customers",
                    "UPDATE users SET last_login = NOW() WHERE id = 5",
                    "INSERT INTO logs (action, timestamp) VALUES ('login', '2024-01-01')",
                    "SELECT COUNT(*) FROM orders WHERE status = 'completed'"
                ]
            
            # Gabung semua queries
            all_queries = malicious_queries + normal_queries
            
            # Buat vocabulary
            vocab_size = self.create_vocabulary(all_queries)
            
            # Prepare training sequences
            sequences = []
            lengths = []
            
            for query in all_queries:
                seq = self.query_to_sequence(query)
                sequences.append(seq.flatten())
                lengths.append(len(seq))
            
            if not sequences:
                raise ValueError("No valid sequences for training")
            
            X = np.concatenate(sequences).reshape(-1, 1)
            
            # Train HMM
            print("Training HMM model...")
            self.model = hmm.GaussianHMM(
                n_components=6,  # Kurangi components untuk sensitif
                covariance_type="diag",
                n_iter=100,
                random_state=42
            )
            
            self.model.fit(X, lengths)
            self.is_trained = True
            print("Model training completed successfully!")
            
            return True
            
        except Exception as e:
            print(f"Error training model: {e}")
            import traceback
            traceback.print_exc()
            # Fallback: buat model sederhana
            self.create_dummy_model()
            return False
    
    def create_dummy_model(self):
        """Buat model dummy untuk testing"""
        print("Creating dummy model for testing...")
        self.model = hmm.GaussianHMM(n_components=4, covariance_type="diag")
        # Buat vocabulary dengan sample data
        sample_queries = [
            "SELECT * FROM users WHERE id = 1 OR 1=1",  # Malicious
            "UNION SELECT username, password FROM admin",  # Malicious
            "DROP TABLE users",  # Malicious
            "SELECT * FROM users WHERE id = 1",  # Normal
            "SELECT name, email FROM customers"  # Normal
        ]
        self.create_vocabulary(sample_queries)

        X = np.random.rand(100, 1) * 10  # Scale untuk variasi
        lengths = [20] * 5
        self.model.fit(X, lengths)
        self.is_trained = True
    
    def load_or_train_model(self):
        """Load atau train model"""
        try:
            success = self.train_model()
            if not success:
                print("Using fallback model")
        except Exception as e:
            print(f"Failed to train model: {e}")
            import traceback
            traceback.print_exc()
            self.create_dummy_model()
    
    def detect_sqli(self, query, ip_address=None, user_agent=None):
        """Deteksi SQLI dengan logging ke database - DIPERBAIKI"""
        print(f"🔍 Detecting SQLI for query: {repr(query)}")
        
        # Validasi input
        if not query or not isinstance(query, str):
            result = {
                'is_malicious': True,
                'confidence': 1.0,
                'error': 'Invalid input'
            }
        elif not self.is_trained or not self.model:
            result = {
                'is_malicious': False,
                'confidence': 0.0,
                'error': 'Model not ready'
            }
        else:
            try:
                # Konversi query ke sequence
                sequence = self.query_to_sequence(query)
                print(f"📊 Sequence length: {len(sequence)}")
                
                # Hitung log likelihood
                log_likelihood = self.model.score(sequence)
                print(f"📈 Log likelihood: {log_likelihood}")
                
                # Threshold 
                threshold = -86
                
                is_malicious = log_likelihood < threshold 
                
                # Confidence
                if is_malicious:
                    # Semakin kecil (lebih negatif) dari threshold, semakin yakin malicious
                    confidence = min(abs(log_likelihood - threshold) / 30, 1.0)
                else:
                    # Semakin besar (mendekati 0) dari threshold, semakin yakin normal
                    confidence = min(abs(log_likelihood - threshold) / 30, 1.0)
                
                result = {
                    'is_malicious': bool(is_malicious),
                    'confidence': float(confidence),
                    'log_likelihood': float(log_likelihood),
                    'threshold': float(threshold)
                }
                
                print(f"🎯 Detection result: {result}")
                
            except Exception as e:
                print(f"❌ Error in detection: {e}")
                import traceback
                traceback.print_exc()
                result = {
                    'is_malicious': False,
                    'confidence': 0.0,
                    'error': str(e)
                }
        
        # Log ke database
        try:
            DetectionLog.objects.create(
                query_text=query,
                is_malicious=result.get('is_malicious', False),
                confidence_score=result.get('confidence', 0),
                log_likelihood=result.get('log_likelihood'),
                threshold=result.get('threshold'),
                ip_address=ip_address,
                user_agent=user_agent if user_agent else '',
                status='detected'
            )
        except Exception as e:
            print(f"Error logging detection: {e}")
        
        return result

# Singleton instance
detector = DatabaseSQLHMM()