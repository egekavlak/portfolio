# 🗂️ Full-Stack Portfolio Projesi

Web Programlama dersi kapsamında geliştirilmiş kişisel portfolyo web sitesi.

## 📁 Dosya Yapısı

```
portfolio/
├── index.html              ← Ana portfolyo sayfası
├── create_admin.php        ← Admin şifre hash oluşturucu (kurulum sonrası sil!)
├── css/
│   └── style.css           ← Tüm stiller (CSS Değişkenleri, Flexbox/Grid, Responsive)
├── js/
│   └── main.js             ← Tüm JS (DOM, AJAX, Validasyon, Slider, Typed Effect)
├── php/
│   ├── get_projects.php    ← AJAX: Projeleri DB'den çeker
│   ├── send_message.php    ← AJAX: İletişim formunu DB'ye kaydeder
│   ├── save_project.php    ← Admin: Yeni proje ekler
│   ├── delete_project.php  ← Admin: Proje siler
│   └── mark_read.php       ← Admin: Mesajı okundu işaretler
├── includes/
│   └── db.php              ← PDO bağlantısı + yardımcı fonksiyonlar
├── admin/
│   ├── login.php           ← Admin giriş sayfası (Session)
│   ├── dashboard.php       ← Admin yönetim paneli
│   └── logout.php          ← Güvenli çıkış
└── sql/
    └── portfolio_db.sql    ← Veritabanı şeması + örnek veriler
```

## ⚙️ Kurulum (XAMPP/WAMP)

1. **Klasörü kopyala:** `portfolio/` klasörünü `htdocs/` (XAMPP) içine taşı
2. **Veritabanını içe aktar:**
   - phpMyAdmin'i aç → Yeni veritabanı oluştur (gerekmiyor, SQL zaten oluşturuyor)
   - `sql/portfolio_db.sql` dosyasını **Import** ile içe aktar
3. **DB bağlantısını ayarla:** `includes/db.php` içinde kullanıcı adı/şifreyi güncelle
4. **Tarayıcıda aç:** `http://localhost/portfolio/`
5. **Admin paneli:** `http://localhost/portfolio/admin/login.php`
   - Varsayılan: `admin` / `password` ← değiştirmeyi unutma!
6. **Kendi şifreni oluştur:** `http://localhost/portfolio/create_admin.php` → kullandıktan sonra sil

## ✅ Gereksinimleri Karşılama Listesi

| Gereksinim                        | Durum |
|-----------------------------------|-------|
| Semantic HTML5 + Tablolar + Form  | ✅    |
| CSS Box Model + Flexbox + Grid    | ✅    |
| External Stylesheet               | ✅    |
| Responsive Tasarım                | ✅    |
| Dark/Light Mode Toggle            | ✅    |
| Image Slider                      | ✅    |
| JS Form Validasyonu               | ✅    |
| DOM Manipülasyonu                 | ✅    |
| AJAX (Fetch API)                  | ✅    |
| İletişim → MySQL Kaydı            | ✅    |
| Projeler DB'den Dinamik Çekme     | ✅    |
| PHP Session + Cookie              | ✅    |
| Admin Dashboard                   | ✅    |
| Güvenli Giriş (password_hash)     | ✅    |
| SQL Export Dosyası                | ✅    |

## 🛠️ Kullanılan Teknolojiler

- **HTML5** — Semantic etiketler, form elemanları
- **CSS3** — Değişkenler, Flexbox, Grid, Animasyonlar
- **JavaScript** — DOM, AJAX (Fetch API), Form Validasyonu, Typed Effect
- **PHP 8+** — PDO, Session, Cookie, password_hash
- **MySQL** — İlişkisel tablo yapısı, prepared statements
- **Git** — Versiyon kontrolü

## 🔐 Güvenlik Notları

- SQL Injection'a karşı **PDO Prepared Statements**
- XSS'e karşı **htmlspecialchars()**
- Session Fixation'a karşı **session_regenerate_id()**
- Şifreler **password_hash(BCRYPT)** ile saklanır
- Admin sayfaları session kontrolü ile korunur
