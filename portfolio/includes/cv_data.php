<?php
/**
 * includes/cv_data.php
 * CV verisini veritabanından okur / yazar ve ham metni bölümlere ayırır.
 *
 * Veri, cv_profile tablosunda tek satırlık JSON olarak saklanır.
 * Tablo yoksa ilk kayıtta otomatik oluşturulur; o zamana kadar
 * aşağıdaki varsayılan (mevcut PDF CV'deki) bilgiler kullanılır.
 *
 * Liste bölümlerinin yazım biçimi (admin panelinde):
 *   Kayıtlar boş satırla ayrılır.
 *   İlk satır : Başlık | Alt başlık | Yer | Tarih   (sağdakiler opsiyonel)
 *   Sonraki satırlar : madde işaretli açıklamalar
 */

require_once __DIR__ . '/db.php';

function cvDefaults(): array {
    return [
        'name'     => 'Erdoğan Ege Kavlak',
        'title'    => 'Yazılım Mühendisliği Öğrencisi',
        'location' => 'İstanbul, Türkiye',
        'phone'    => '+90 530 307 84 40',
        'email'    => 'egekav@hotmail.com',
        'linkedin' => 'https://linkedin.com/in/ege-kavlak-105b27252',
        'github'   => 'https://github.com/egekavlak',
        'website'  => '',
        'summary'  => "Haliç Üniversitesi Yazılım Mühendisliği son sınıf öğrencisi. React Native (Expo) ve Firebase ile uçtan uca mobil ürünler geliştiriyor; eventAS etkinlik personeli platformunu iOS, Android ve web paneliyle yayına aldı. Python ile NLP modelleri, algoritmik trade ve ağ güvenliği projeleri yürütüyor. Fikri ürüne dönüştürmeye odaklı, hızlı öğrenen ve sorumluluk alan bir geliştirici.",
        'education' => "Haliç Üniversitesi | Yazılım Mühendisliği | İstanbul, Türkiye | 2022 – Devam Ediyor",
        'experience' => "eventAS | Mobil Uygulama Geliştirici | İstanbul | 2026 – Devam Ediyor\n"
                      . "Etkinlik personeli için vardiya, QR ile yoklama, kazanç takibi ve mesajlaşma sunan platformu geliştirdi.\n"
                      . "React Native, TypeScript, Firebase ve Cloud Functions; Agora ile sesli arama, VoIP push.\n"
                      . "Tanıtım sitesi, yönetim paneli ve SEO açılış sayfalarını hazırladı.\n\n"
                      . "Work and Travel Katılımcısı |  | Amerika Birleşik Devletleri | 2025\n"
                      . "Uluslararası çalışma ortamında ekip çalışması deneyimi kazandı.\n"
                      . "İngilizce iletişim becerilerini aktif olarak geliştirdi.\n"
                      . "Yoğun tempoda müşteri ve operasyon süreçlerinde görev aldı.",
        'projects' => "Bitirme Projesi – Şifreli Haberleşmeye MITM Saldırısı\n"
                    . "AES ile şifreli haberleşen iki cihaz arasına ARP spoofing ve NetfilterQueue ile girildi.\n"
                    . "Sözlük saldırısıyla zayıf anahtar bulunup mesaj içeriği değiştirildi ve yeniden şifrelendi.\n\n"
                    . "IMDB Yorumlarında Spoiler Tespiti ve Puan Tahmini\n"
                    . "MLP, BiLSTM, BiLSTM + Attention ve sıfırdan Transformer ile çok görevli model (PyTorch).\n"
                    . "Word2Vec ve GloVe karşılaştırması, attention ve uzunluk analizleri.\n\n"
                    . "Türkçe Yorumlarda Duygu Analizi\n"
                    . "TF-IDF + Linear SVM ile ~25 bin yorumda %92 doğruluk, macro-F1 0,909.\n\n"
                    . "Berberim – Berber Randevu Uygulaması\n"
                    . "Harita tabanlı, çok dükkanlı randevu; çifte rezervasyon Firestore kurallarıyla engellendi.\n\n"
                    . "Kripto Trade Botu\n"
                    . "RSI, Bollinger ve ATR tabanlı strateji; 1 yıllık backtestte +%12,5, maks. düşüş −%3,3.",
        'include_site_projects' => false,
        'skills' => "Diller: TypeScript, JavaScript, Python, C#, PHP, SQL, Dart, Java\n"
                  . "Mobil: React Native, Expo, Flutter\n"
                  . "Backend & Veritabanı: Firebase (Firestore, Cloud Functions), Supabase, PostgreSQL, Node.js, MySQL, SQLite\n"
                  . "Yapay Zekâ & Veri: PyTorch, scikit-learn, Pandas, NLP\n"
                  . "Güvenlik: Scapy, NetfilterQueue, AES / kriptografi, Kali Linux\n"
                  . "Oyun: Unity, C#\n"
                  . "Araçlar: Git, GitHub Actions, Docker, Selenium",
        'activities' => "Club of Developer\n"
                      . "Sponsorluk alanında görev almak üzere kulüp çalışmalarına katılım sağladı.",
        'languages' => "Türkçe: Ana dil\nİngilizce: Orta – İyi Seviye\nAlmanca: Temel Seviye",
        'extra' => "Work and Travel programı kapsamında Amerika’da yaşama ve çalışma deneyimi.\n"
                 . "Mobil ürünler, doğal dil işleme, siber güvenlik ve oyun geliştirmeye ilgi duyuyor.",
    ];
}

/** getDB() bağlantı hatasında die() eder; CV sayfası DB kapalıyken de açılabilsin diye null dönen sürüm. */
function cvDb(): ?PDO {
    return tryDB();
}

function cvEnsureTable(PDO $db): void {
    if (dbIsSqlite()) return;   // SQLite'ta tablo db.php'de kurulur
    $db->exec(
        'CREATE TABLE IF NOT EXISTS cv_profile (
           id         INT PRIMARY KEY,
           data       MEDIUMTEXT NOT NULL,
           updated_at DATETIME NULL
         ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'
    );
}

/** Kayıtlı CV verisi + varsayılanlar. ['data'=>[], 'updated_at'=>?string] */
function cvLoad(): array {
    $data = cvDefaults();
    $updated = null;
    try {
        $db = cvDb();
        if (!$db) throw new RuntimeException('DB yok');
        $row = $db->query('SELECT data, updated_at FROM cv_profile WHERE id = 1')->fetch();
        if ($row) {
            $saved = json_decode($row['data'], true);
            if (is_array($saved)) $data = array_merge($data, $saved);
            $updated = $row['updated_at'];
        }
    } catch (Throwable $e) {
        // Tablo henüz yok → varsayılanlar
    }
    return ['data' => $data, 'updated_at' => $updated];
}

function cvSave(array $input): void {
    $clean = [];
    foreach (cvDefaults() as $key => $default) {
        if (is_bool($default)) {
            $clean[$key] = !empty($input[$key]);
        } else {
            $clean[$key] = trim((string)($input[$key] ?? ''));
        }
    }
    $db = getDB();
    cvEnsureTable($db);
    // İki veritabanında da çalışan "varsa güncelle, yoksa ekle"
    $json   = json_encode($clean, JSON_UNESCAPED_UNICODE);
    $exists = (int)$db->query('SELECT COUNT(*) FROM cv_profile WHERE id = 1')->fetchColumn() > 0;
    $sql    = $exists
        ? 'UPDATE cv_profile SET data = ?, updated_at = ? WHERE id = 1'
        : 'INSERT INTO cv_profile (data, updated_at, id) VALUES (?, ?, 1)';
    $db->prepare($sql)->execute([$json, dbNow()]);
}

/** Boş satırla ayrılmış kayıtları [title, subtitle, place, date, bullets[]] dizisine çevirir. */
function cvParseEntries(string $raw): array {
    $raw = str_replace("\r", '', trim($raw));
    if ($raw === '') return [];
    $entries = [];
    foreach (preg_split("/\n\s*\n/", $raw) as $block) {
        $lines = array_values(array_filter(array_map('trim', explode("\n", $block)), 'strlen'));
        if (!$lines) continue;
        $head = array_map('trim', explode('|', array_shift($lines)));
        $entries[] = [
            'title'    => $head[0] ?? '',
            'subtitle' => $head[1] ?? '',
            'place'    => $head[2] ?? '',
            'date'     => $head[3] ?? '',
            'bullets'  => array_map(fn($l) => ltrim($l, "•-* \t"), $lines),
        ];
    }
    return $entries;
}

/** "Etiket: değer" satırlarını [label, value] dizisine çevirir. */
function cvParsePairs(string $raw): array {
    $out = [];
    foreach (explode("\n", str_replace("\r", '', $raw)) as $line) {
        $line = trim($line);
        if ($line === '') continue;
        $parts = explode(':', $line, 2);
        $out[] = count($parts) === 2
            ? ['label' => trim($parts[0]), 'value' => trim($parts[1])]
            : ['label' => '', 'value' => $line];
    }
    return $out;
}

function cvParseLines(string $raw): array {
    return array_values(array_filter(array_map(
        fn($l) => ltrim(trim($l), "•-* \t"),
        explode("\n", str_replace("\r", '', $raw))
    ), 'strlen'));
}

/** Sitedeki aktif projeler (admin panelinden eklenenler). */
function cvSiteProjects(): array {
    try {
        $db = cvDb();
        if (!$db) return [];
        return $db->query(
            'SELECT title, description, tags, demo_url, github_url
             FROM projects WHERE is_active = 1 ORDER BY created_at DESC'
        )->fetchAll();
    } catch (Throwable $e) {
        return [];
    }
}
