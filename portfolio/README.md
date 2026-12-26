# 🗂️ Full-Stack Portfolio Projesi

Web Programlama dersi kapsamında geliştirilmiş kişisel portfolyo web sitesi.

## 📁 Dosya Yapısı

```
portfolio/
├── index.html              ← Ana portfolyo sayfası
├── baslat.command          ← Çift tıkla: yerel sunucuyu başlatır (MAMP gerekmez)
├── router.php              ← Yerel sunucu yönlendiricisi (data/, includes/ vb. engeller)
├── data/portfolio.sqlite   ← SQLite veritabanı (otomatik oluşur)
├── create_admin.php        ← Admin şifre hash oluşturucu (kurulum sonrası sil!)
├── css/
│   └── style.css           ← Tüm stiller (CSS Değişkenleri, Flexbox/Grid, Responsive)
├── js/
│   └── main.js             ← Tüm JS (DOM, AJAX, Validasyon, Slider, Typed Effect)
├── css/home.css            ← Ana sayfa stili (bento tasarım, açık/koyu tema)
├── css/world.css           ← Sitenin genel görünümü + "Gezegen" tasarımı (home.css sonrasında yüklenir)
├── css/cesur.css           ← "Cesur" tasarım (yalnızca o seçiliyken world.css'in üstüne yüklenir)
├── includes/home/          ← Ana sayfa parçaları: gezegen.php, cesur.php (üst kısım) · bolumler.php (ortak)
├── js/planet.js            ← "Gezegen" 3D sahnesi
├── js/cesur.js             ← "Cesur" 3D sahnesi (dev E-G-E harfleri)
├── js/3d/                  ← İki sahnenin ortak modelleri, arazisi ve çizim döngüsü (Three.js: js/vendor/)
├── js/visuals.js           ← Öne çıkan projelerin görselleri
├── js/world.js             ← Terminal, pasaport, kalkış panosu ve yaka kartları
├── includes/world_data.php ← Gezi / etkinlik türleri ve başlangıç kayıtları
├── php/
│   ├── get_projects.php    ← AJAX: Yayındaki projeleri sıralı çeker
│   ├── send_message.php    ← AJAX: İletişim formunu DB'ye kaydeder
│   ├── save_project.php    ← Admin: Proje ekler / günceller
│   ├── toggle_project.php  ← Admin: Projeyi sitede gösterir / gizler
│   ├── reorder_projects.php← Admin: Proje sırasını kaydeder (sürükleyerek)
│   ├── preview_md.php      ← Admin: Markdown önizleme
│   ├── ping.php            ← Admin: Yazarken oturumu canlı tutar
│   ├── delete_project.php  ← Admin: Proje siler
│   ├── mark_read.php       ← Admin: Mesajı okundu / okunmadı işaretler
│   ├── delete_message.php  ← Admin: Mesaj siler
│   ├── save_cv.php         ← Admin: CV bilgilerini kaydeder
│   └── change_password.php ← Admin: Şifre değiştirir
├── includes/
│   ├── db.php              ← PDO bağlantısı + yardımcı fonksiyonlar
│   ├── auth.php            ← Admin oturumu, zaman aşımı, API koruması
│   └── schema.php          ← Eksik sütunları (bullets, sort_order) otomatik ekler
├── admin/
│   ├── login.php           ← Admin girişi (5 hatalı denemede 60 sn bekleme)
│   ├── dashboard.php       ← Panel: genel bakış, gelenler, içerik, istatistik, ayarlar (⌘K ile arama)
│   ├── admin.css / admin.js← Panelin stili ve etkileşimleri (çerçeve rengi: admin.js › TABS)
│   ├── img/                ← Giriş ekranı ve tasarım seçici görselleri
│   └── logout.php          ← Güvenli çıkış
└── sql/
    └── portfolio_db.sql    ← Veritabanı şeması + örnek veriler
```

## ⚙️ Kurulum

### Kolay yol — MAMP gerekmez (SQLite)
1. `portfolio/baslat.command` dosyasına **çift tıkla** (ya da terminalde `./baslat.command`).
2. Tarayıcı kendiliğinden açılır: `http://localhost:8000`
3. Admin paneli: `http://localhost:8000/admin/login.php` — varsayılan `admin` / `password`
   → ilk girişte **Ayarlar** sekmesinden şifreni değiştir.

Veritabanı `data/portfolio.sqlite` dosyasıdır; ilk açılışta tablolar, admin hesabı ve
örnek projelerle otomatik oluşur. Sıfırlamak için bu dosyayı silmen yeterli.
Gereken tek şey PHP (`php -v`); yoksa `brew install php`.

### MySQL ile (MAMP / XAMPP)
1. `includes/db.php` içinde `DB_DRIVER` değerini `'mysql'` yap, bağlantı bilgilerini doldur.
2. phpMyAdmin'den `sql/portfolio_db.sql` dosyasını içe aktar.
3. `http://localhost:8888/portfolio/` (MAMP) adresinden aç.

## ✨ Özellikler

| Özellik | Nerede |
|---|---|
| İki 3D ana sayfa tasarımı: Gezegen ve Cesur (`?tasarim=gezegen`, `?tasarim=cesur`) | `index.php` |
| Varsayılan tasarım ve sağ alttaki değiştirme düğmesi | panel › Ayarlar › Site tasarımı |
| Türkçe / İngilizce (`?lang=en`, tarayıcı dili algılanır) | `includes/i18n.php` |
| Proje detay sayfaları + ekran görüntüsü galerisi | `proje.php?slug=…` |
| Blog (Markdown, taslak/yayında) | `blog.php`, `yazi.php` |
| Sertifikalar ve referanslar (boşken gizli) | ana sayfa, panel |
| GitHub repoları (1 saat önbellek) | `php/github.php` |
| 57 online araç: aranabilir liste, bölüme göre renk değiştiren görünüm (liste: `js/tools.js` › `GROUPS`) | `araclar.html`, `css/tools.css` |
| Araçların çoğu çevrimdışı çalışır; css/js değişince `araclar.html` ve `sw.js` içindeki `?v=` birlikte artırılır | `sw.js` |
| CV Maker: 3 şablon, PDF, paylaşım bağlantısı | ana sayfa, `php/cv_share.php` |
| Çerezsiz ziyaretçi istatistikleri | panel › İstatistikler |
| Spam koruması (tuzak alan, süre, hız sınırı) + e-posta bildirimi | `php/send_message.php` |
| Bekleyen mesaj, görüşme ve defter notlarını tek listeden yanıtlama | panel › Genel bakış |
| Projeleri sürükleyerek sıralama (klavyede ok tuşları) | panel › Projeler |
| Panelde her şeyi arama (⌘K) ve kaydetme (⌘S) | panel |
| Veritabanı yedeği indirme | panel › Ayarlar |
| SEO: paylaşım kartı, site haritası, yapılandırılmış veri | `sitemap.php`, `img/og.png` |

## 🚀 Yayına alma (hosting)

PHP 8+ destekleyen herhangi bir paylaşımlı hosting yeterli (cPanel/Plesk). MySQL gerekmez.

1. **Önce yedek al:** Panel › Ayarlar › *Veritabanı yedeğini indir*.
2. `portfolio/` klasörünün **içindekileri** hostingdeki `public_html/` klasörüne yükle. `_yedek_eski_tasarim/` ve `baslat.command` gerekmez.
3. Yerel verilerini taşımak için `data/portfolio.sqlite` dosyasını da yükle (yüklemezsen ilk açılışta varsayılan verilerle oluşur).
4. `data/` ve `uploads/` klasörlerine yazma izni ver (genelde 755; olmazsa 775).
5. `/admin/login.php` ile gir ve **şifreni değiştir** (Ayarlar).
6. Panel › Ayarlar › *Site adresi* alanına alan adını yaz (ör. `https://egekavlak.online`).
7. `robots.txt` içindeki satırı tam adresle güncelle: `Sitemap: https://egekavlak.online/sitemap.php`
8. Hosting panelinden **SSL (Let's Encrypt)** aç.
9. Google Search Console'a siteyi ekleyip site haritasını gönder.

`.htaccess` dosyaları `data/`, `includes/`, `sql/` klasörlerini tarayıcıya kapatır ve `uploads/` içinde PHP çalışmasını engeller (Apache). Nginx kullanan hostingte bu kuralların sunucu ayarına eklenmesi gerekir.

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
