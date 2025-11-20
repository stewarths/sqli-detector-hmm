# Sistem Deteksi Dini Serangan SQL Injection Berbasis Hidden Markov Model (HMM)

## Deskripsi

Proyek ini merupakan implementasi dari skripsi berjudul "Penerapan Hidden Markov Model untuk Deteksi Dini Serangan SQL Injection pada Website Pemerintah Negeri Urimessing". Tujuan utamanya adalah untuk mengembangkan sistem yang dapat mendeteksi dini serangan SQL Injection sebelum query dieksekusi ke database, menggunakan algoritma Hidden Markov Model (HMM) untuk menganalisis pola query SQL.

## Arsitektur Sistem

Sistem ini terdiri dari dua komponen utama yang berkomunikasi melalui API:

1.  **Backend (Django API):**
    *   **Bahasa:** Python
    *   **Framework:** Django + Django REST Framework
    *   **Model ML:** Hidden Markov Model (menggunakan `hmmlearn`)
    *   **Database:** PostgreSQL
    *   **Fungsi:** Menyediakan API untuk deteksi SQLI, melatih model HMM, menyimpan dataset dan log deteksi, menyediakan endpoint untuk evaluasi dan manajemen data.

2.  **Frontend (Dashboard Admin):**
    *   **Framework:** React (dengan Vite)
    *   **Styling:** Tailwind CSS
    *   **Library Grafik:** Recharts
    *   **Fungsi:** Menyediakan antarmuka administrasi untuk memantau deteksi, mengelola dataset pelatihan, melihat metrik evaluasi model, dan memicu retraining manual.

## Fitur Utama

*   **Deteksi Dini SQLI:** Menggunakan model HMM untuk menganalisis query SQL secara real-time.
*   **Dashboard Administrasi:** Antarmuka web untuk monitoring, manajemen dataset, dan evaluasi performa.
*   **Manajemen Dataset:** CRUD dataset untuk pelatihan model (dapat diimpor dari CSV).
*   **Logging Deteksi:** Catatan lengkap setiap deteksi yang dilakukan.
*   **Evaluasi Performa:** Perhitungan metrik akurasi, presisi, recall, dan F1-Score.
*   **Retraining Otomatis & Manual:** Kemampuan untuk melatih ulang model secara berkala atau secara manual melalui dashboard.
*   **Integrasi Transparan:** Mudah diintegrasikan dengan website PHP/HTML yang sudah ada.

## Teknologi yang Digunakan

*   **Backend:** Python, Django, Django REST Framework, hmmlearn, scikit-learn, NumPy, SciPy, PostgreSQL, Gunicorn, Nginx
*   **Frontend:** JavaScript, React, Vite, Tailwind CSS, Recharts, Axios
*   **Development Tools:** Git, npm, pip

## Struktur Repository
project_root/
├── backend/ # Django API
└── frontend/ # Dashboard Admin React


## Setup Lokal (Development)

### **Backend (Django)**

1.  **Install Python (versi 3.8+ direkomendasikan).**
2.  **Buat dan aktifkan virtual environment:**
    ```bash
    python -m venv venv
    source venv/bin/activate # Linux/Mac
    # venv\Scripts\activate # Windows
    ```
3.  **Install dependensi:**
    ```bash
    cd backend
    pip install -r requirements.txt
    ```
4.  **Setup database PostgreSQL:**
    *   Buat database dan user sesuai dengan `settings.py`.
    *   Jalankan migrasi:
        ```bash
        python manage.py migrate
        ```
5.  **(Opsional) Seed dataset awal:**
    ```bash
    python seed_dataset.py # Jika kamu punya file ini
    ```
6.  **Jalankan server development:**
    ```bash
    python manage.py runserver
    ```
    API akan tersedia di `http://localhost:8000`.

### **Frontend (React/Vite)**

1.  **Install Node.js dan npm.**
2.  **Install dependensi:**
    ```bash
    cd frontend
    npm install
    ```
3.  **Pastikan file `.env` di `frontend/` menunjuk ke backend development:**
    ```
    VITE_API_URL=http://127.0.0.1:8000
    ```
4.  **Jalankan server development:**
    ```bash
    npm run dev
    ```
    Aplikasi akan tersedia di `http://localhost:5173`.


## Penulis

[Stewart Harold]