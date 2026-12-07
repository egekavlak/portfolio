<?php
/**
 * includes/projects_data.php
 * Proje kategorileri ve sitenin başlangıç projeleri (tek kaynak).
 *
 * - Yeni kurulumda db.php bu listeyi veritabanına yazar.
 * - Var olan kurulumda schema.php bir kez çalışan "content_v2" göçüyle
 *   eski örnek projeleri gizler ve bu listeyi ekler (hiçbir satır silinmez).
 * Sonrasında projeler admin panelinden yönetilir; bu dosya tekrar okunmaz.
 */

/** Kategori anahtarı => etiket. Eski anahtarlar (frontend/fullstack/php) geriye dönük uyumluluk için duruyor. */
const PROJECT_CATEGORIES = [
    'mobile'    => 'Mobil',
    'web'       => 'Web',
    'ai'        => 'Yapay Zekâ & Veri',
    'game'      => 'Oyun',
    'security'  => 'Güvenlik',
    'frontend'  => 'Frontend',
    'fullstack' => 'Full-Stack',
    'php'       => 'PHP / MySQL',
];

/** v1'deki örnek projelerin başlıkları: göçte gizlenir. */
const LEGACY_SAMPLE_PROJECTS = [
    'Portfolyo Web Sitesi', 'Bookify', 'Online Araçlar', 'Java GUI & JavaFX', 'Yönetim Paneli', 'Hava Durumu Widget\'ı',
    'E-Ticaret Arayüzü', 'Kullanıcı Yönetim Paneli', 'Hava Durumu Uygulaması', 'Blog Sistemi', 'Not Defteri Uygulaması',
];

/** [title, description, bullets, category, tags, emoji, demo_url, github_url] */
function realProjects(): array {
    return [
        ['eventAS', 'Etkinliklerde part-time çalışan personel ile organizasyon firmalarını buluşturan platform. iOS ve Android uygulaması, web paneli ve tanıtım sitesiyle yayında.',
         "Çalışan, yönetici ve müşteri rolleri; vardiya atama, QR ile yoklama, kazanç takibi\nBirebir ve grup mesajlaşma; Agora ile sesli arama, uygulama kapalıyken CallKit / VoIP push\n30'a yakın Cloud Function: vardiya takası, bekleme listesi, misafir listeleri, hatırlatmalar\nTanıtım sitesi, yönetim paneli ve 81 il için SEO açılış sayfaları",
         'mobile', 'React Native, Expo, TypeScript, Firebase, Cloud Functions', '🎪', 'https://eventastr.com', ''],
        ['Berberim', 'Harita üzerinden berber bulup randevu alınan, çok dükkanlı randevu uygulaması. Müşteri, berber ve dükkan sahibi için ayrı arayüzler.',
         "Müşteri: dükkan ve berber seç, hizmet ve fiyatı gör, uygun saate randevu iste\nBerber: talepleri onayla, günlük takvim, kazanç ve raporlar\nÇifte rezervasyon ve fiyat oynama Firestore güvenlik kurallarıyla sunucuda engelleniyor",
         'mobile', 'React Native, Expo, TypeScript, Firebase', '💈', '', ''],
        ['Bitirme Projesi: Şifreli Haberleşmeye MITM Saldırısı', 'Zayıf paroladan türetilmiş AES anahtarıyla haberleşen iki cihaz arasına girip mesajları çözen, değiştiren ve tekrar şifreleyen saldırı senaryosu; ardından savunma tarafı.',
         "İki cihaz arasında soket tabanlı, AES ile şifreli konum mesajlaşması ve rota simülasyonu\nScapy ile ARP spoofing, iptables + NetfilterQueue ile paketleri yolda yakalama\nSözlük saldırısıyla anahtarı bulma, hedef bilgisini değiştirip yeniden şifreleme\nSıradaki adım: paket zamanlamasına dayalı anomali tespiti",
         'security', 'Python, Scapy, PyCryptodome, NetfilterQueue, Kali Linux', '🛡️', '', ''],
        ['IMDB Yorumlarında Spoiler Tespiti', 'Film yorumunun spoiler içerip içermediğini ve verilen 1–10 puanı aynı anda tahmin eden çok görevli derin öğrenme çalışması. İki kişilik ders projesi.',
         "Dört kodlayıcı: MLP, BiLSTM, BiLSTM + Attention ve sıfırdan yazılmış Transformer\nOrtak iki başlıklı çıktı: L = L_spoiler + λ · L_rating\nWord2Vec ve GloVe karşılaştırması, attention ve yorum uzunluğu analizleri\nDeneyler 3 farklı seed ile tekrarlandı; rapor ve sunum Springer formatında",
         'ai', 'Python, PyTorch, Gensim, scikit-learn', '🎬', '', 'https://github.com/egekavlak/nlp_project'],
        ['Türkçe Yorumlarda Duygu Analizi', 'Türkçe ürün yorumlarını olumlu, olumsuz ve nötr olarak sınıflandıran NLP projesi.',
         "Türkçeye özel ön işleme: İ/ı dönüşümü, tekrar eden harfler, olumsuzluk işaretleme\nTF-IDF ile Naive Bayes, Logistic Regression ve Linear SVM karşılaştırması\n~25 bin yorumda %92 doğruluk, macro-F1 0,909 (Linear SVM)\nİkinci aşama: BERTurk ince ayarı",
         'ai', 'Python, scikit-learn, Pandas, NLP', '💬', '', ''],
        ['Kripto Trade Botu', 'Binance spot piyasasında 7/24 çalışan, kuralları backtest ile seçilmiş dip alımı botu.',
         "RSI, Bollinger bantları ve ATR'ye dayalı giriş, kâr al ve zarar durdur kuralları\nRisk yönetimi: işlem başına %1 risk, en fazla 5 pozisyon, günlük zarar limiti\nBacktest (30 coin, 1 yıl): +%12,5, aynı dönemde coin ortalaması −%27,5, maks. düşüş −%3,3\nDocker ile sunucuda kesintisiz çalışıyor",
         'ai', 'Python, ccxt, Pandas, Docker', '📈', '', ''],
        ['Kapıcı', 'İstanbul\'da eski bir apartmanın kapıcısı olarak sakinlerin sırlarını ipuçlarından çözdüğün dedektif oyunu. Geliştirme aşamasında.',
         "3D üçüncü şahıs; çöp, posta, zil sesleri ve aidat defterinden ipucu toplama\nSakinlerle diyalog: bulduğun ipucunu göstermek yeni cevaplar açıyor\nHedef: 12 vaka, Türkçe ve İngilizce, önce Steam ardından mobil",
         'game', 'Unity 6, C#', '🗝️', '', ''],
        ['10 Saniye', 'Her denemenin 10 saniye sürdüğü, önceki denemelerinin hayalet olarak tekrar oynadığı bulmaca-platform oyunu.',
         "Hayaletler basınç plakalarına basıp sana kapı açıyor: kendinle iş birliği\nKarakter tabanlı harita formatıyla kolayca bölüm tasarımı\nSaf JavaScript ve Canvas, kütüphane yok",
         'game', 'JavaScript, Canvas', '⏱️', '', ''],
        ['Hava Durumu Harmanlayıcı', 'Üç ücretsiz kaynaktan tahmin çekip ortak bir saatlik ızgarada birleştiren ve ağırlıklı ortalamasını gösteren hava durumu servisi.',
         "Open-Meteo, MET Norway ve wttr.in verisini aynı birimlere ve durumlara normalize etme\nEnterpolasyon, ağırlıklı ortalama, rüzgâr için vektör ortalaması\nKaynaklar arası uyum göstergesi, önbellek; bağımlılıksız Node.js sunucusu ve Expo mobil istemci",
         'web', 'Node.js, JavaScript, Expo', '🌦️', '', ''],
        ['İndirim', 'Pazaryerlerindeki indirimleri toplayıp ortak kategorilere ayıran iOS ve Android uygulaması.',
         "Toplayıcı her 30 dakikada GitHub Actions ile çalışıp fırsatları çekiyor\nMağaza kategorilerini ortak listeye eşleme, fiyat geçmişi ve bildirimler\nSupabase veritabanı; anahtar yoksa demo veriyle açılıyor",
         'mobile', 'React Native, Expo, TypeScript, Supabase, GitHub Actions', '🏷️', '', ''],
        ['Personel Kataloğu', 'Çalışan fotoğraf ve bilgilerini iOS, Android ve Windows\'ta katalog olarak gösteren, yalnızca yetkili kullanıcılara açık uygulama.',
         "Bilgisayardaki klasörü tarayıp fotoğrafları kayıtlarla eşleştiren aktarım aracı\nSupabase Row Level Security ile erişim yalnızca izinli hesaplara\nAynı uygulama Electron ile Windows programı olarak paketlendi",
         'mobile', 'React Native, Expo, Supabase, Electron', '🗂️', '', ''],
        ['Haber Arşivi Göç Aracı', 'Bir kurumun eski web sitesindeki haber, etkinlik ve dosya arşivini yeni WordPress sitesine otomatik taşıyan araç.',
         "Eski siteyi tarayıp yüzlerce haberi, görseli ve PDF'i indirme\nSelenium ile WordPress'e içerik, kategori ve etkinlik olarak yükleme\nKaldığı yerden devam: taşınan kayıtlar durum dosyasında tutuluyor",
         'web', 'C#, .NET, Selenium, WordPress', '🗞️', '', ''],
        ['MyOrder', 'Restoranlar için masa, menü ve sipariş takip uygulaması.',
         "Masalar, menü, personel ve yönetim ekranları\nÖzellik bazlı klasör yapısı (data / presentation)\nSupabase ile kimlik doğrulama ve veritabanı",
         'mobile', 'Flutter, Dart, Supabase', '🍽️', '', ''],
        ['Öğrenci Not Analizi', 'Ders notlarını içe aktarıp istatistik ve grafiklerle analiz eden masaüstü uygulaması (Görsel Programlama dersi).',
         "CSV ve Excel'den not verisi okuma\nOrtalama, dağılım ve ders bazlı analizler, Matplotlib grafikleri\nTkinter arayüzü, açık/koyu tema, birim testleri",
         'ai', 'Python, Tkinter, Pandas, Matplotlib', '📊', '', ''],
        ['Portfolyo Web Sitesi', 'Şu an baktığın site: admin paneli, blog, CV maker ve 57 ücretsiz online araç. Kendi sunucumda yayında.',
         "İçerik veritabanından AJAX ile geliyor, admin panelinden yönetiliyor\n57 tarayıcı içi araç: PDF, görsel, QR, döviz, dönüştürücüler\nTürkçe / İngilizce, PWA, Oracle Cloud üzerinde Caddy + PHP-FPM + SQLite",
         'web', 'PHP, SQLite, JavaScript, CSS', '💼', '', 'https://github.com/egekavlak/portfolio'],
    ];
}

/** Projeleri ekler; aynı başlıkta proje varsa atlar. Eklenen sayı döner. */
function insertRealProjects(PDO $db): int {
    $exists = $db->prepare('SELECT COUNT(*) FROM projects WHERE title = ? AND is_active = 1');
    $stmt = $db->prepare('INSERT INTO projects (title, description, bullets, category, tags, emoji, demo_url, github_url, is_active, sort_order, created_at)
                          VALUES (?,?,?,?,?,?,?,?,1,?,?)');
    $n = 0;
    foreach (realProjects() as $i => $p) {
        $exists->execute([$p[0]]);
        if ((int)$exists->fetchColumn()) continue;
        $stmt->execute([...$p, $i + 1, dbNow()]);
        $n++;
    }
    return $n;
}
