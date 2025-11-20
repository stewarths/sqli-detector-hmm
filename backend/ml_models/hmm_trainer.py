import numpy as np
from hmmlearn import hmm
import pickle
import re
import os
import logging

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class SQLHMMTrainer:
    def __init__(self, n_components=5, covariance_type="diag"):
        self.n_components = n_components
        self.covariance_type = covariance_type
        self.malicious_model = None
        self.normal_model = None
        self.char_to_idx = {}
        self.idx_to_char = {}
        self.feature_vocabulary = set()

    def extract_sql_features(self, query):
        query = query.lower().strip()
        features = set()

        malicious_patterns = {
            'union_select': r'union\s+select', 'tautology_or': r"(\s|'|\")or\s*(\d+|'[^']+')\s*=\s*\2",
            'comment_inline': r'--|\#', 'comment_block': r'/\*.*?\*/',
            'sys_info': r'information_schema|xp_cmdshell|sysobjects', 'file_access': r'load_file|into\s+(dump|out)file',
            'blind_sqli': r'sleep\(|benchmark\(', 'exec_command': r'exec\s*\(|xp_cmdshell'
        }
        for f_name, pattern in malicious_patterns.items():
            if re.search(pattern, query): features.add(f"MAL_{f_name}")

        normal_patterns = {
            'select_from_where': r'select\s+.*\s+from\s+.*\s+where\s+', 'insert_into_values': r'insert\s+into\s+.*\s+values\s*\(',
            'update_set_where': r'update\s+.*\s+set\s+.*\s+where\s+', 'delete_from_where': r'delete\s+from\s+.*\s+where\s+',
            'join_on': r'join\s+.*\s+on\s+', 'simple_select': r'^select\s+[\w\s\*,]+\s+from\s+[\w]+$',
            'simple_where': r'where\s+\w+\s*=\s*(\?|\d+|"[^"]+"|\'[^\']+\')$'
        }
        for f_name, pattern in normal_patterns.items():
            if re.search(pattern, query): features.add(f"NORM_{f_name}")

        if query.count("'") > 3: features.add("MAL_many_quotes")

        if not features:
            if len(query) > 80: features.add("MAL_long_query")
            else: features.add("NORM_generic_short_query")
        
        return list(features)

    def preprocess_query(self, query):
        return self.extract_sql_features(query)

    def create_feature_mapping(self, all_sequences):
        all_features = set(item for sublist in all_sequences for item in sublist)
        special_tokens = ['<START>', '<END>', '<UNK>']
        all_features.update(special_tokens)
        self.char_to_idx = {feat: idx for idx, feat in enumerate(sorted(all_features))}
        self.idx_to_char = {idx: feat for feat, idx in self.char_to_idx.items()}
        logger.info(f"Total fitur unik: {len(self.char_to_idx)}")

    def load_datasets(self):
        base_path = os.path.dirname(__file__)
        malicious_file = os.path.join(base_path, 'datasets', 'sql_injection_samples.txt')
        normal_file = os.path.join(base_path, 'datasets', 'normal_queries.txt')

        malicious_queries = [
            "SELECT * FROM users WHERE id = '1' or '1'='1'", "1' or '1' = '1", "SELECT * FROM users WHERE name = 'admin'--'",
            "SELECT * FROM admin; --", "UNION SELECT username, password FROM admin", "1'; EXEC xp_cmdshell('dir'); --",
            "SELECT * FROM information_schema.tables", "SELECT * FROM users WHERE id = 1 AND SLEEP(5)",
            "SELECT BENCHMARK(1000000,MD5('a'))", "SELECT LOAD_FILE('/etc/passwd')", "'; DROP TABLE users; --",
            "' UNION SELECT 1,2,3,4 /*"
        ]
        
        normal_queries = [
            "SELECT * FROM users WHERE id = 1", "SELECT id, name, email FROM customers WHERE active = 1 ORDER BY name",
            "SELECT u.name, p.product_name FROM users u JOIN purchases p ON u.id = p.user_id",
            "UPDATE users SET last_login = NOW() WHERE id = 5", "INSERT INTO logs (action, timestamp, user_id) VALUES ('login', '2025-08-15', 101)",
            "DELETE FROM sessions WHERE expired_at < NOW()", "SELECT COUNT(*) FROM orders WHERE status = 'completed'",
            "SELECT category, AVG(price) FROM products GROUP BY category", "SELECT * FROM articles WHERE title LIKE '%python%'",
            "SELECT id FROM users WHERE email = 'test@example.com'", "UPDATE products SET stock = stock - 1 WHERE id = 10 AND stock > 0"
        ]
        
        os.makedirs(os.path.dirname(malicious_file), exist_ok=True)
        with open(malicious_file, 'w', encoding='utf-8') as f:
            for q in malicious_queries: f.write(q + '\n')
        with open(normal_file, 'w', encoding='utf-8') as f:
            for q in normal_queries: f.write(q + '\n')

        logger.info(f"Loaded {len(malicious_queries)} malicious queries.")
        logger.info(f"Loaded {len(normal_queries)} normal queries.")
        return malicious_queries, normal_queries

    def prepare_training_data(self):
        malicious_queries, normal_queries = self.load_datasets()
        self.malicious_sequences = [self.preprocess_query(q) for q in malicious_queries]
        self.normal_sequences = [self.preprocess_query(q) for q in normal_queries]
        all_sequences = self.malicious_sequences + self.normal_sequences
        self.create_feature_mapping(all_sequences)
        malicious_obs = [self.convert_to_observation_sequence(seq) for seq in self.malicious_sequences]
        normal_obs = [self.convert_to_observation_sequence(seq) for seq in self.normal_sequences]
        return malicious_obs, normal_obs

    def convert_to_observation_sequence(self, feature_sequence):
        sequence_with_tokens = ['<START>'] + feature_sequence + ['<END>']
        observations = [self.char_to_idx.get(feature, self.char_to_idx['<UNK>']) for feature in sequence_with_tokens]
        return np.array(observations).reshape(-1, 1)

    # --- PERBAIKAN: Menambahkan try-except block dengan fallback ---
    def train_models(self):
        logger.info("Mempersiapkan data latih...")
        malicious_obs, normal_obs = self.prepare_training_data()

        if not malicious_obs or not normal_obs:
            logger.error("Data latih kosong. Proses dihentikan.")
            return None, None

        # --- Training model berbahaya dengan fallback ---
        try:
            logger.info(f"Melatih model berbahaya dengan n_components={self.n_components}...")
            self.malicious_model = hmm.GaussianHMM(n_components=self.n_components, covariance_type=self.covariance_type, n_iter=100, random_state=42)
            self.malicious_model.fit(np.concatenate(malicious_obs), [len(seq) for seq in malicious_obs])
        except ValueError as e:
            logger.warning(f"Gagal melatih model berbahaya dengan {self.n_components} komponen. Error: {e}")
            logger.warning("Mencoba lagi dengan model yang lebih sederhana (n_components=3)...")
            self.malicious_model = hmm.GaussianHMM(n_components=3, covariance_type=self.covariance_type, n_iter=100, random_state=42)
            self.malicious_model.fit(np.concatenate(malicious_obs), [len(seq) for seq in malicious_obs])
        
        # --- Training model normal dengan fallback ---
        try:
            logger.info(f"Melatih model normal dengan n_components={self.n_components}...")
            self.normal_model = hmm.GaussianHMM(n_components=self.n_components, covariance_type=self.covariance_type, n_iter=100, random_state=42)
            self.normal_model.fit(np.concatenate(normal_obs), [len(seq) for seq in normal_obs])
        except ValueError as e:
            logger.warning(f"Gagal melatih model normal dengan {self.n_components} komponen. Error: {e}")
            logger.warning("Mencoba lagi dengan model yang lebih sederhana (n_components=3)...")
            self.normal_model = hmm.GaussianHMM(n_components=3, covariance_type=self.covariance_type, n_iter=100, random_state=42)
            self.normal_model.fit(np.concatenate(normal_obs), [len(seq) for seq in normal_obs])

        self.save_models()
        return self.malicious_model, self.normal_model

    def save_models(self):
        if not self.malicious_model or not self.normal_model:
            logger.error("Model tidak berhasil dilatih. Penyimpanan dibatalkan.")
            return

        models_dir = os.path.join(os.path.dirname(__file__), 'models')
        os.makedirs(models_dir, exist_ok=True)
        model_data = {
            'malicious_model': self.malicious_model, 'normal_model': self.normal_model,
            'char_to_idx': self.char_to_idx, 'idx_to_char': self.idx_to_char
        }
        model_path = os.path.join(models_dir, 'hmm_model.pkl')
        with open(model_path, 'wb') as f: pickle.dump(model_data, f)
        logger.info(f"Model berhasil disimpan di: {model_path}")

if __name__ == "__main__":
    logger.info("Memulai Training HMM...")
    trainer = SQLHMMTrainer(n_components=5)
    trainer.train_models()
    logger.info("Training selesai!")