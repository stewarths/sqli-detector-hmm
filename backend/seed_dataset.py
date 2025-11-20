import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from api.models import SQLDataset

def seed_initial_dataset():
    """Seed dataset awal ke database"""
    
    print("Starting dataset seeding...")
    
    # Dataset berbahaya - SQL Injection umum
    malicious_queries = [
        # Classic SQL Injection
        ("SELECT * FROM users WHERE id = 1 OR 1=1", "or_1=1,classic"),
        ("UNION SELECT username, password FROM admin", "union_select,admin"),
        ("' OR '1'='1", "quote_or,classic"),
        ("'; DROP TABLE users; --", "drop_table,semicolon"),
        
        # Advanced SQL Injection
        ("'; EXEC xp_cmdshell('dir');", "xp_cmdshell,exec"),
        ("SELECT * FROM information_schema.tables", "information_schema"),
        ("' AND 1=CONVERT(int, (SELECT @@version)) AND '1'='1", "convert_int,version"),
        ("1'; DECLARE @q VARCHAR(99); SET @q = 'xp_cmdshell'; EXEC @q 'dir'; --", "declare_exec"),
        ("SELECT LOAD_FILE('/etc/passwd')", "load_file,file_access"),
        
        # Union-based attacks
        ("' UNION ALL SELECT NULL, NULL, NULL, NULL--", "union_null"),
        ("' UNION SELECT database(), user(), version(), @@hostname--", "union_info"),
        
        # Boolean-based
        ("' AND (SELECT COUNT(*) FROM information_schema.tables) > 0 AND '1'='1", "boolean_count"),
        ("' OR EXISTS(SELECT * FROM users WHERE username = 'admin') AND '1'='1", "exists_subquery"),
        
        # Time-based
        ("'; WAITFOR DELAY '00:00:05'--", "time_delay,waitfor"),
        ("' AND (SELECT * FROM (SELECT(SLEEP(5)))a)--", "time_delay,sleep"),
        
        # Update/Delete attacks
        ("UPDATE users SET password = 'hacked' WHERE id = 1", "update_password"),
        ("DELETE FROM logs WHERE id > 0", "delete_all"),
    ]
    
    # Dataset normal - query SQL yang aman
    normal_queries = [
        # Basic SELECT
        ("SELECT * FROM users WHERE id = 1", "select_by_id"),
        ("SELECT name, email FROM customers WHERE active = 1", "select_with_condition"),
        ("SELECT COUNT(*) FROM orders WHERE status = 'completed'", "count_query"),
        ("SELECT DISTINCT city FROM customers", "select_distinct"),
        ("SELECT AVG(price) FROM products WHERE category = 'books'", "select_avg"),
        
        # JOIN queries
        ("SELECT u.name, o.total FROM users u JOIN orders o ON u.id = o.user_id", "join_query"),
        ("SELECT p.name, c.name as category FROM products p LEFT JOIN categories c ON p.category_id = c.id", "left_join"),
        
        # INSERT queries
        ("INSERT INTO logs (action, timestamp) VALUES ('login', '2024-01-01')", "insert_log"),
        ("INSERT INTO audit_log (user_id, action) VALUES (123, 'view_profile')", "insert_audit"),
        ("INSERT INTO user_sessions (user_id, session_id) VALUES (456, 'abc123')", "insert_session"),
        
        # UPDATE queries
        ("UPDATE users SET last_login = NOW() WHERE id = 5", "update_timestamp"),
        ("UPDATE products SET stock = stock - 1 WHERE id = 10", "update_stock"),
        ("UPDATE users SET email = 'new@email.com' WHERE id = 15", "update_email"),
        
        # DELETE queries
        ("DELETE FROM sessions WHERE expired < NOW()", "delete_expired"),
        ("DELETE FROM cart_items WHERE user_id = 123 AND created_at < '2024-01-01'", "delete_cart"),
        
        # Complex queries
        ("SELECT * FROM orders ORDER BY created_at DESC LIMIT 10", "select_with_order"),
        ("SELECT * FROM products WHERE price BETWEEN 100 AND 500", "select_between"),
        ("SELECT * FROM users WHERE name LIKE '%john%' AND active = 1", "select_like"),
        ("SELECT category, COUNT(*) as count FROM products GROUP BY category HAVING COUNT(*) > 5", "group_by_having"),
    ]
    
    # Simpan dataset malicious ke database
    malicious_created = 0
    for query, tags in malicious_queries:
        obj, created = SQLDataset.objects.get_or_create(
            query_text=query,
            defaults={
                'query_type': 'malicious',
                'source': 'simulation',
                'confidence_score': 0.95,
                'tags': tags,
                'notes': 'Simulated SQL Injection pattern for training'
            }
        )
        if created:
            malicious_created += 1
    
    # Simpan dataset normal ke database
    normal_created = 0
    for query, tags in normal_queries:
        obj, created = SQLDataset.objects.get_or_create(
            query_text=query,
            defaults={
                'query_type': 'normal',
                'source': 'simulation',
                'confidence_score': 0.95,
                'tags': tags,
                'notes': 'Normal legitimate SQL query for training'
            }
        )
        if created:
            normal_created += 1
    
    print(f"Seeding completed!")
    print(f"Malicious queries added: {malicious_created}")
    print(f"Normal queries added: {normal_created}")
    print(f"Total malicious in DB: {SQLDataset.objects.filter(query_type='malicious').count()}")
    print(f"Total normal in DB: {SQLDataset.objects.filter(query_type='normal').count()}")

if __name__ == "__main__":
    seed_initial_dataset()