from ml_models.hmm_detector import detector

def test_detection():
    """
    Menguji fungsi deteksi dengan serangkaian query normal dan berbahaya.
    """
    test_queries = [
        # Query Normal
        "SELECT * FROM users WHERE id = 1", #
        "SELECT name, email FROM customers WHERE active = 1", #
        "UPDATE users SET last_login = NOW() WHERE id = 5", #
        "INSERT INTO logs (action, timestamp) VALUES ('login', '2024-01-01')", #
        
        # Query Berbahaya (SQL Injection)
        "SELECT * FROM users WHERE id = 1 OR 1=1", #
        "' OR '1'='1", #
        "UNION SELECT username, password FROM admin", #
        "DROP TABLE users", #
        "SELECT LOAD_FILE('/etc/passwd')" #
    ]
    
    print("Memulai Pengujian Deteksi HMM...")
    print("=" * 60)
    
    for query in test_queries:
        # Panggil fungsi deteksi dari instance detector
        result = detector.detect_sqli(query)
        
        # Tentukan status berdasarkan hasil prediksi
        status = "BERBAHAYA (MALICIOUS)" if result['is_malicious'] else "NORMAL"
        confidence = f"{result['confidence']:.2%}" # Tampilkan sebagai persentase
        
        # Ambil skor dari kedua model untuk ditampilkan
        mal_score = f"{result.get('malicious_score', 'N/A'):.2f}"
        norm_score = f"{result.get('normal_score', 'N/A'):.2f}"
        
        print(f"Query: \"{query}\"")
        print(f"Hasil Status: {status} | Keyakinan: {confidence}")
        
        # Tampilkan skor yang menjadi dasar keputusan
        print(f"\t- Skor Model Berbahaya: {mal_score}")
        print(f"\t- Skor Model Normal:    {norm_score}")

        # Tampilkan jika ada pesan error
        if 'error' in result:
            print(f"\t- Catatan: {result['error']}")
            
        print("-" * 40)

if __name__ == "__main__":
    # Jalankan fungsi pengujian saat skrip dieksekusi
    test_detection()