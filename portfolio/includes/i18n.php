<?php
/**
 * includes/i18n.php — Türkçe / İngilizce
 * Dil: ?lang=en|tr (cookie'ye kaydedilir) → cookie → tarayıcı dili → Türkçe.
 * Metinler Türkçe yazılır; t('…') İngilizcede sözlükteki karşılığı döndürür,
 * karşılık yoksa Türkçesi görünür. Veritabanından gelen içerik çevrilmez.
 */

function lang(): string {
    static $lang = null;
    if ($lang !== null) return $lang;
    $q = $_GET['lang'] ?? '';
    if (in_array($q, ['tr', 'en'], true)) {
        setcookie('lang', $q, ['expires' => time() + 365 * 86400, 'path' => '/', 'samesite' => 'Lax']);
        return $lang = $q;
    }
    $c = $_COOKIE['lang'] ?? '';
    if (in_array($c, ['tr', 'en'], true)) return $lang = $c;
    $accept = strtolower($_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? '');
    return $lang = (str_starts_with($accept, 'tr') || $accept === '') ? 'tr' : 'en';
}

function t(string $tr): string {
    if (lang() === 'tr') return $tr;
    return EN[$tr] ?? $tr;
}

/** t() + HTML kaçışı */
function te(string $tr): string {
    return htmlspecialchars(t($tr), ENT_QUOTES, 'UTF-8');
}

/** JS tarafındaki metinler için (main.js → T('…')) */
function jsDict(): array {
    return lang() === 'en' ? EN_JS : [];
}

const EN = [
    // İki tasarımlı ana sayfa
    'Tasarım' => 'Design',
    'Gezegen' => 'Planet',
    'Cesur' => 'Bold',
    'İşler' => 'Work',
    'Okul' => 'School',
    'Şu an' => 'Right now',
    'Work and Travel, ABD' => 'Work and Travel, USA',
    'Kulüp' => 'Club',
    'sponsorluk ekibi' => 'sponsorship team',
    'Türkçe, İngilizce (orta–iyi), Almanca (temel)' => 'Turkish, English (upper-intermediate), German (basic)',
    'Merak' => 'Curious about',
    'Mobil ürünler, doğal dil işleme, siber güvenlik, oyun tasarımı' => 'Mobile products, natural language processing, cyber security, game design',
    'CV\'mi gör' => 'See my CV',
    'Neyle yapıyorum' => 'What I build with',
    'Bir proje seç, o projede kullandıklarım kalsın. Bir teknolojiye tıkla, nerede kullandığımı gör.' => 'Pick a project to keep only what it uses. Click a technology to see where I used it.',
    'ücretsiz araç' => 'free tools',
    'Kayıt yok, kurulum yok; ofis belgesi çevirisi dışında dosyaların tarayıcından çıkmaz. İkisini burada deneyebilirsin.' => 'No sign-up, no install. Except when converting Office documents, your files never leave your browser. Try two of them right here.',
    'Hepsini aç' => 'Open all of them',
    'Bilgilerini yaz, şablonunu seç, PDF olarak indir ya da bağlantıyla paylaş. Herkes için ücretsiz.' => 'Fill in your details, pick a template, download a PDF or share a link. Free for everyone.',
    'CV\'ni burada yap' => 'Build your CV here',
    'Son yazılar' => 'Latest posts',
    'Bir proje, bir staj ya da bir etkinlik için yazabilirsin. Genelde 24 saat içinde dönüyorum.' => 'Write to me about a project, an internship or an event. I usually reply within 24 hours.',
    '* zorunlu alan' => '* required',
    'Yaz bana' => 'Write to me',
    'Sırada nereye?' => 'Where to next?',
    'Yazılım mühendisliği son sınıf öğrencisiyim. Adımın üç harfi beni anlatmaya yetiyor: ekran, gezi, etkinlik.' => 'Final-year software engineering student. My first name spells it out: engineering, getaways, events.',
    'İlk harfe gir' => 'Enter the first letter',
    'Yeni yer görmeyi yeni teknoloji öğrenmek kadar seviyorum. Pano doldukça güncelleniyor.' => 'I like seeing a new place as much as learning a new technology. The board updates as it fills up.',
    'Sıradaki durağı sen yaz' => 'You name the next stop',
    'Senin etkinliğin' => 'Your event',
    'Duraklar' => 'Stops',
    'Kalkış' => 'Take-off',
    'Kod' => 'Code',
    'Yazılım mühendisliği son sınıf öğrencisiyim. Kod yazar, gezer, etkinlik kurarım. Burası benim küçük gezegenim.' => 'Final-year software engineering student. I write code, travel and set up events. This is my little planet.',
    'Gezegeni tutup çevirebilirsin.' => 'Grab the planet and spin it.',
    'Sabah: masanın başı' => 'Morning: at the desk',
    'İkindi: bavul yarı toplu' => 'Afternoon: suitcase half packed',
    'Gece: sahnenin iki tarafı' => 'Night: both sides of the stage',
    'Haliç Üniversitesi\'nde Yazılım Mühendisliği son sınıf öğrencisiyim. En büyük projem <strong>eventAS</strong>: etkinlik personeli için vardiya, yoklama ve mesajlaşma sunan, yayında olan bir platform. Bitirme projemde şifreli haberleşmeye <strong>ortadaki adam</strong> saldırısını inceliyorum, boş zamanımda Unity ile bir dedektif oyunu yapıyorum. Ekran başında değilsem ya yoldayım ya da bir <strong>etkinliğin</strong> içindeyim.' => 'I\'m a final-year Software Engineering student at Haliç University. My biggest project is <strong>eventAS</strong>, a live platform with shifts, attendance and messaging for event staff. My graduation project looks at <strong>man-in-the-middle</strong> attacks on encrypted communication, and in my spare time I\'m making a detective game in Unity. When I\'m not at a screen, I\'m on the road or at an <strong>event</strong>.',
    // Gezegen yolculuğu
    'Gezi' => 'Travel',
    'Etkinlikler' => 'Events',
    'Kod masası' => 'Code desk',
    'Amerika' => 'America',
    'Sahne' => 'Stage',
    'ABD' => 'USA',
    'Türkiye' => 'Türkiye',
    'İstanbul' => 'İstanbul',
    'Merhaba, ben Ege. Kod yazar, gezer, etkinlik kurarım.' => 'Hi, I\'m Ege. I write code, travel and run events.',
    'Yazılım mühendisliği son sınıf öğrencisiyim. Burası benim küçük gezegenim: bir yanında çalışma masam, bir yanında yollar, bir yanında sahne.' => 'I\'m a final-year software engineering student. This is my little planet: my desk on one side, the open road on another, a stage on the third.',
    'Tura başla' => 'Start the tour',
    'Gezegeni tutup çevirebilirsin. Uçağa da tıkla.' => 'Grab the planet and spin it. Click the plane, too.',
    'Masanın başında' => 'At the desk',
    'React Native ile mobil, Python ile yapay zekâ ve güvenlik, PHP ve JavaScript ile web. Terminal çalışıyor, bir komut dene.' => 'Mobile with React Native, AI and security with Python, web with PHP and JavaScript. The terminal works, so try a command.',
    'Ege. Haliç Üniversitesi, Yazılım Mühendisliği. Kod yazar, bavul toplar, etkinlik kurar.' => 'Ege. Software Engineering, Haliç University. Writes code, packs bags, runs events.',
    'yardım' => 'help',
    'Hazır komutlar' => 'Ready-made commands',
    'Bavul hep yarı toplu' => 'Bag always half packed',
    'Yeni yer görmeyi yeni teknoloji öğrenmek kadar seviyorum. Damgalar birikiyor.' => 'I like seeing new places as much as learning new tech. The stamps are adding up.',
    'Gezgin defteri' => 'Traveller\'s log',
    'Çıkış noktası: İstanbul' => 'Starting point: İstanbul',
    'Sıradaki durak? Deftere yaz' => 'Next stop? Tell me in the guestbook',
    'Ev' => 'Home',
    'Yaşadım, çalıştım' => 'Lived and worked',
    'Gezdim' => 'Visited',
    'Her yolculuğun başladığı ve bittiği yer.' => 'Where every trip starts and ends.',
    'Work and Travel: başka bir ülkede çalıştım, yaşadım, gezdim.' => 'Work and Travel: I worked, lived and travelled in another country.',
    'Sahnenin iki tarafında' => 'On both sides of the stage',
    'Etkinliklerde hem kalabalığın içindeyim hem de kuran ekipte. Bu merak, etkinlik ekipleri için bir uygulamaya bile dönüştü.' => 'At events I\'m in the crowd and on the team that sets them up. It even turned into an app for event crews.',
    'Organize ettim' => 'Organised it',
    'Ekipteydim' => 'On the team',
    'Konuşmacıydım' => 'Spoke',
    'Katıldım' => 'Attended',
    'Altyapısını kurdum' => 'Built the platform',
    'Etkinlik ekiplerinin vardiya, QR yoklama ve mesajlaşma platformu.' => 'Shifts, QR check-in and messaging for event crews.',
    'Kulüp etkinlikleri için sponsorluk ekibi.' => 'Sponsorship team for the club\'s events.',
    'Bu kart senin etkinliğin' => 'This pass is for your event',
    'Birlikte bir şey kuralım, bana yaz.' => 'Let\'s build something together. Write to me.',
    'Ekran başında değilsem ya yoldayım ya da bir <strong>etkinliğin</strong> içindeyim.' => 'When I\'m not at a screen, I\'m on the road or at an <strong>event</strong>.',

    // Genel / menü
    'Hakkımda' => 'About', 'Projeler' => 'Projects', 'Araç çantası' => 'Toolkit', 'Araçlar' => 'Tools', 'Blog' => 'Blog',
    'İletişim' => 'Contact', 'İletişime geç' => 'Get in touch', 'Tema değiştir' => 'Toggle theme', 'Menü' => 'Menu',
    'Ege Kavlak — Haliç Üniversitesi Yazılım Mühendisliği öğrencisi. PHP, MySQL ve JavaScript ile web uygulamaları.' =>
        'Ege Kavlak — Software Engineering student at Haliç University. Building web apps with PHP, MySQL and JavaScript.',

    // Nav
    'Yazılım Müh.' => 'Software Eng.', 'Ana sayfa' => 'Home', 'Ana menü' => 'Main menu', 'Ana sayfada dene' => 'Try on the homepage', '57 aracın tamamı' => 'All 57 tools',
    'Hızlı ara' => 'Quick search', 'Ara' => 'Search', 'Bölüm, proje, araç ya da işlem ara…' => 'Search sections, projects, tools or actions…',
    'Sonuçlar' => 'Results', 'gezin' => 'navigate', 'aç' => 'open', 'kapat' => 'close',
    'Link, Wi-Fi, WhatsApp' => 'Links, Wi-Fi, WhatsApp', 'Canlı kurla çevir' => 'Live exchange rates', 'Güçlü şifre üret' => 'Generate strong passwords',
    'Dosyaları tek PDF yap' => 'Combine files into one PDF', 'Boyutu küçült' => 'Make files smaller', 'Doğrula ve düzenle' => 'Validate and format',

    // Hero
    'Yeni projelere açığım' => 'Open to new projects',
    'Merhaba, ben Ege.' => 'Hi, I\'m Ege.',
    'Fikirleri' => 'I turn ideas', 'ürüne dönüştürüyorum.' => 'into products.',
    'Haliç Üniversitesi Yazılım Mühendisliği son sınıf öğrencisiyim. React Native ile mobil uygulamalar, Python ile yapay zekâ ve güvenlik projeleri, PHP ve JavaScript ile web geliştiriyorum.' =>
        'I\'m a final-year Software Engineering student at Haliç University. I build mobile apps with React Native, AI and security projects with Python, and the web with PHP and JavaScript.',
    'Ege Kavlak — Haliç Üniversitesi Yazılım Mühendisliği öğrencisi. React Native ile mobil uygulamalar, Python ile yapay zekâ ve güvenlik projeleri, web uygulamaları.' =>
        'Ege Kavlak — Software Engineering student at Haliç University. Mobile apps with React Native, AI and security projects with Python, web apps.',
    'Canlı ürün' => 'Live product',
    'Projelerimi gör' => 'See my work', 'Türkiye · GMT+3' => 'Türkiye · GMT+3', 'Konumumu kullan' => 'Use my location',
    'Yükleniyor…' => 'Loading…', 'Kısaca' => 'At a glance', 'Proje' => 'Projects', 'Teknoloji' => 'Technologies', 'Dil' => 'Languages',
    'Eğitim' => 'Education', 'Yazılım Müh. · 2022–' => 'Software Eng. · 2022–', 'Özgeçmiş' => 'Résumé', 'PDF · 1 sayfa' => 'PDF · 1 page',
    'İndir' => 'Download', 'Görüntüle' => 'View', 'Sosyal' => 'Social', 'Online araçlar' => 'Online tools', 'Tüm araçlar' => 'All tools',
    'QR kod' => 'QR code', 'Döviz' => 'Currency', 'Birim' => 'Units', 'CV Maker' => 'CV Maker',

    // Şeritler
    'Web Tasarım' => 'Web Design', 'Veritabanı' => 'Database', 'Online Araçlar' => 'Online Tools',
    'Mobil Uygulama' => 'Mobile Apps', 'Yapay Zekâ' => 'AI', 'Siber Güvenlik' => 'Cybersecurity', 'Oyun' => 'Games',

    // Hakkımda
    'Biraz' => 'A bit', 'hakkımda' => 'about me',
    'Merhaba! Ben <strong>Ege Kavlak</strong>, Haliç Üniversitesi\'nde Yazılım Mühendisliği son sınıf öğrencisiyim. En büyük projem <strong>eventAS</strong>: etkinlik personeli için vardiya, yoklama ve mesajlaşma sunan; mobil uygulaması, web paneli ve sitesiyle yayında olan bir platform. Bunun yanında <strong>React Native</strong> ile mobil uygulamalar, <strong>Python</strong> ile NLP modelleri ve bir trade botu geliştiriyorum; bitirme projemde şifreli haberleşmeye <em>ortadaki adam</em> saldırısını inceliyorum. Boş zamanlarımda Unity ile bir dedektif oyunu yapıyorum. Hedefim; fikri alıp kullanıcının eline giden <strong>ürüne</strong> kadar götürebilen bir yazılım mühendisi olmak.' =>
        'Hi! I\'m <strong>Ege Kavlak</strong>, a final-year Software Engineering student at Haliç University. My biggest project is <strong>eventAS</strong>: a platform for event staff with shifts, attendance and messaging, live with a mobile app, a web panel and a website. I also build mobile apps with <strong>React Native</strong>, NLP models and a trading bot with <strong>Python</strong>, and my graduation project studies <em>man-in-the-middle</em> attacks on encrypted communication. In my spare time I\'m making a detective game in Unity. My goal is to be a software engineer who can take an idea all the way to a <strong>product</strong> in people\'s hands.',
    'Yol haritası' => 'Journey', 'Yazılım Mühendisliği · 2022–' => 'Software Engineering · 2022–',
    'Work and Travel · ABD' => 'Work and Travel · USA', 'Ekip çalışması, operasyon · 2025' => 'Teamwork, operations · 2025',
    'Sponsorluk ekibi' => 'Sponsorship team', 'Mobil uygulama geliştirme · 2026–' => 'Mobile app development · 2026–', 'Diller' => 'Languages', 'Türkçe' => 'Turkish', 'İngilizce' => 'English', 'Almanca' => 'German',
    'Ana dil' => 'Native', 'Orta–iyi' => 'Upper-intermediate', 'Temel' => 'Basic', 'İlgi alanları' => 'Interests',
    'Yazılım geliştirme, veritabanı sistemleri ve' => 'Software development, database systems and', 'sistem tasarımı' => 'system design',
    'Veri yapıları · Algoritmalar · OOP' => 'Data structures · Algorithms · OOP',
    'Mobil ürünler, doğal dil işleme ve' => 'Mobile products, natural language processing and', 'siber güvenlik' => 'cybersecurity',
    'Oyun tasarımı · Algoritmik trade · Sistem tasarımı' => 'Game design · Algorithmic trading · System design',

    // Projeler
    'Seçilmiş' => 'Selected', 'işler' => 'work',
    'Kaydırdıkça kartlar üst üste biner. Detaylar için bir projeye tıkla.' => 'Cards stack as you scroll. Click a project for the full story.',
    'Kategori' => 'Category', 'Tümü' => 'All', 'Projeler yükleniyor…' => 'Loading projects…',
    'Mobil' => 'Mobile', 'Yapay Zekâ & Veri' => 'AI & Data', 'Güvenlik' => 'Security', 'Web' => 'Web',

    // GitHub
    'GitHub\'da' => 'On', 'neler var' => 'GitHub', 'Herkese açık repolarım; GitHub\'dan otomatik güncellenir.' => 'My public repositories, updated automatically from GitHub.',
    'Profili aç' => 'Open profile', 'Repolar yükleniyor…' => 'Loading repositories…',

    // Araç çantası
    'Araç' => 'Tool', 'çantası' => 'kit',
    'Her teknolojiyi nerede ve nasıl kullandığım. Bir projeye tıkla, o projede kullandıklarım öne çıksın.' => 'Where and how I use each technology. Pick a project to highlight what it uses.',
    'Projeye göre' => 'By project', 'Hepsi' => 'All', 'Portfolyo' => 'Portfolio', 'Java GUI' => 'Java GUI', 'Yönetim Paneli' => 'Admin Panel', 'Hava Widget\'ı' => 'Weather Widget',
    'Bitirme projesi' => 'Graduation project', 'Spoiler tespiti' => 'Spoiler detection', 'Trade botu' => 'Trading bot',
    'Çubuklar kullanım sıklığını gösterir: kaç projede ve ne kadar düzenli kullandığım.' => 'Bars show how often I use it: in how many projects and how regularly.',

    // Araçlar bölümü
    'Online' => 'Online', 'araçlar' => 'tools',
    '57 ücretsiz araç. Kayıt yok, kurulum yok; dosyaların tarayıcından çıkmaz. İkisini burada deneyebilirsin.' => '57 free tools. No sign-up, no install; your files never leave your browser. Try two of them right here.',
    'Canlı döviz' => 'Live currency', 'Tam sürüm' => 'Full version', 'Tutar' => 'Amount', 'Kaynak' => 'From', 'Hedef' => 'To',
    'Para birimlerini değiştir' => 'Swap currencies', 'Kur yükleniyor…' => 'Loading rate…', 'Hızlı QR kod' => 'Quick QR code',
    'Wi-Fi, WhatsApp…' => 'Wi-Fi, WhatsApp…', 'Bağlantı veya metin' => 'Link or text', 'PNG indir' => 'Download PNG',
    'Çeviriciler' => 'Converters', 'araç' => 'tools', 'Uzunluk' => 'Length', 'Ağırlık' => 'Weight', 'Sıcaklık' => 'Temperature', 'Alan' => 'Area',
    'Hacim' => 'Volume', 'Hız' => 'Speed', 'Veri boyutu' => 'Data size', 'Sayı tabanı' => 'Number base', 'Renk kodu' => 'Color code',
    'PDF & görsel' => 'PDF & images', 'PDF birleştir' => 'Merge PDF', 'PDF ayır' => 'Split PDF', 'Görsel dönüştür' => 'Convert images',
    'Görselden PDF' => 'Images to PDF', 'Görsel sıkıştır' => 'Compress images', 'Zaman' => 'Time', 'Pomodoro' => 'Pomodoro', 'Kronometre' => 'Stopwatch',
    'Metin & kod' => 'Text & code', 'Metin dönüştürücü' => 'Text converter', 'Kelime sayacı' => 'Word counter', 'JSON biçimlendirici' => 'JSON formatter',
    'Şifre oluşturucu' => 'Password generator', 'Slug dönüştürücü' => 'Slug generator', 'Base64 / URL' => 'Base64 / URL', 'Hepsi tek sayfada' => 'All on one page',
    '57 aracın tamamını aç' => 'Open all 57 tools', 'bu ay kullanım' => 'uses this month',

    // CV Maker
    'CV' => 'CV', 'maker' => 'maker',
    'Herkes için ücretsiz. Bilgilerini yaz, şablonunu ve rengini seç, PDF olarak indir ya da bağlantıyla paylaş.' => 'Free for everyone. Fill in your details, pick a template and colour, then download a PDF or share a link.',
    'Şablon' => 'Template', 'Modern' => 'Modern', 'Klasik' => 'Classic', 'Minimal' => 'Minimal', 'Vurgu rengi' => 'Accent colour',
    'Ad Soyad' => 'Full name', 'Adın Soyadın' => 'Your name', 'Unvan' => 'Title', 'Örn. Yazılım Geliştirici' => 'e.g. Software Developer',
    'E-posta' => 'Email', 'Telefon' => 'Phone', 'Konum' => 'Location', 'Şehir, Ülke' => 'City, Country', 'Özet' => 'Summary',
    'Kendini 2-3 cümleyle anlat' => 'Describe yourself in 2–3 sentences',
    'Deneyim · her satır: Pozisyon | Şirket | Tarih' => 'Experience · one per line: Role | Company | Dates',
    'Eğitim · her satır: Okul | Bölüm | Tarih' => 'Education · one per line: School | Field | Dates',
    'Beceriler · virgülle' => 'Skills · comma separated', 'Diller · virgülle' => 'Languages · comma separated',
    'Bilgiler yalnızca bu tarayıcıda saklanır.' => 'Your data stays in this browser.', 'Örnekle doldur' => 'Fill with sample', 'Temizle' => 'Clear',
    'Canlı önizleme · A4' => 'Live preview · A4', 'PDF olarak indir' => 'Download PDF', 'Bağlantıyla paylaş' => 'Share link',
    'PDF tarayıcında oluşturulur. Paylaşım bağlantısı istersen sunucuya kaydedilir.' => 'The PDF is created in your browser. If you share a link, the CV is saved on the server.',

    // Blog, sertifika, referans
    'Son' => 'Latest', 'yazılar' => 'posts', 'Öğrendiklerim ve projelerden notlar.' => 'Notes on what I learn and build.',
    'Tüm yazılar' => 'All posts', 'dk okuma' => 'min read', 'Oku →' => 'Read →',
    'Sertifikalar' => 'Certificates', '& başarılar' => '& achievements', 'Doğrula' => 'Verify',
    'Hakkımda' . ' ' . 'söylenenler' => 'What people say', 'Referanslar' => 'Testimonials', 'Birlikte çalıştığım kişilerden.' => 'From people I\'ve worked with.',

    // İletişim
    'Birlikte bir şey' => 'Let\'s build', 'yapalım.' => 'something.', 'E-posta · kopyalamak için tıkla' => 'Email · click to copy',
    'Ad Soyad *' => 'Full name *', 'E-posta *' => 'Email *', 'Konu *' => 'Subject *', 'Mesajın konusu' => 'Subject of your message',
    'Mesaj *' => 'Message *', 'Mesajını buraya yaz…' => 'Write your message…', 'Genelde 24 saat içinde dönüyorum.' => 'I usually reply within 24 hours.',
    'Gönder' => 'Send', 'Gönderiliyor…' => 'Sending…', 'Bu alanı boş bırak' => 'Leave this field empty',

    // Görüşme + ziyaretçi defteri + yeni araç grupları
    'İletişim yöntemi' => 'Contact method', 'Mesaj gönder' => 'Send a message', 'Görüşme ayarla' => 'Book a call',
    'Staj, proje ya da tanışma için kısa bir görüntülü görüşme. Uygun bir gün ve saat seç.' => 'A short video call about an internship, a project or just to meet. Pick a day and time that suits you.',
    'Gün' => 'Day', 'Saat' => 'Time', 'Ne konuşmak istersin? *' => 'What would you like to talk about? *',
    'Örn. yaz stajı, ortak proje, web sitesi ihtiyacı…' => 'e.g. summer internship, a joint project, a website…',
    'Henüz saat seçilmedi.' => 'No time selected yet.', 'Talep gönder' => 'Send request',
    'Ziyaretçi' => 'Guest', 'defteri' => 'book', 'Geçerken bir not bırak: bir fikir, bir öneri ya da sadece bir merhaba.' => 'Leave a note on your way: an idea, a suggestion or just a hello.',
    'Tüm notlar' => 'All notes', 'Adın' => 'Your name', 'Adın ya da takma adın' => 'Your name or nickname', 'Notun' => 'Your note',
    'Siteyi beğendin mi? Aklına gelen bir şey var mı?' => 'Did you like the site? Anything on your mind?', 'Notlar onaylandıktan sonra görünür.' => 'Notes appear after approval.',
    'Not bırak' => 'Leave a note', 'Defter henüz boş. İlk notu sen bırak!' => 'The guestbook is empty. Be the first to leave a note!', 'Defter' => 'Guestbook',
    'Ziyaretçi defteri' => 'Guestbook', 'Siteye uğrayanların bıraktığı notlar. Sen de bir not bırak.' => 'Notes from people who stopped by. Leave yours too.', 'not' => 'notes',
    'Kariyer & öğrenci' => 'Career & student', 'Geliştirici' => 'Developer', 'İlan–CV eşleştirici' => 'Job–CV matcher', 'Ön yazı' => 'Cover letter',
    'Başvuru takibi' => 'Application tracker', 'Not ortalaması' => 'GPA calculator', 'Devamsızlık' => 'Absence tracker', 'Sınav planı' => 'Exam planner',
    'Dosya & PDF' => 'Files & PDF', 'Word / PPT → PDF' => 'Word / PPT → PDF', 'PDF → Word' => 'PDF → Word', 'PDF → PowerPoint' => 'PDF → PowerPoint', 'PDF → JPG' => 'PDF → JPG',
    'Ses → MP3' => 'Audio → MP3', 'Ofis belgelerini çevir' => 'Convert Office files', 'Düzenlenebilir belge' => 'Editable document', 'Videodan ses çıkar' => 'Extract audio from video', 'Excel ↔ CSV' => 'Excel ↔ CSV', 'HEIC → JPG' => 'HEIC → JPG',
    'LinkedIn özeti' => 'LinkedIn summary', 'Mülakat kartları' => 'Interview cards', 'Net–brüt maaş' => 'Salary calculator', 'Ders programı' => 'Timetable',
    'Bilgi kartları' => 'Flashcards', 'SQL oyun alanı' => 'SQL playground', 'README oluşturucu' => 'README generator',
    'Web sitesi' => 'Website', 'Fotoğraf' => 'Photo', 'İsteğe bağlı. Kare kırpılır, yalnızca bu tarayıcıda saklanır.' => 'Optional. Cropped square, stored only in this browser.',
    'Seç' => 'Choose', 'Kaldır' => 'Remove', 'Bölüm ekle' => 'Add section',
    'İpucu: bir satırın altına "-" ile başlayan satırlar yazarsan madde işareti olarak eklenir.' => 'Tip: lines starting with "-" under an entry become bullet points.',
    'Regex test' => 'Regex tester', 'Renk kontrastı' => 'Color contrast', 'Kod görseli' => 'Code image', 'Zaman damgası & cron' => 'Timestamp & cron', 'Bana proje öner' => 'Suggest a project',

    // CV popup
    'Yazdır' => 'Print', 'PDF indir' => 'Download PDF', 'Kapat' => 'Close', 'CV önizleme' => 'CV preview',
];

/** main.js içindeki metinler */
const EN_JS = [
    'Canlı gör' => 'See it live',
    'CV\'ni burada yap' => 'Build your CV here',
    'Kapat' => 'Close',
    'PDF indir' => 'Download PDF',
    'Projeler okunamadı.' => 'Couldn\'t read the projects.',
    // Gezegen + terminal
    'Gezi' => 'Travel',
    'Etkinlikler' => 'Events',
    'Ege. Haliç Üniversitesi, Yazılım Mühendisliği. Kod yazar, bavul toplar, etkinlik kurar.' => 'Ege. Software Engineering, Haliç University. Writes code, packs bags, runs events.',
    'Projelere iniyoruz…' => 'Landing at projects…',
    'Pasaportunu hazırla.' => 'Get your passport ready.',
    'Sahneye geçiyoruz.' => 'Heading to the stage.',
    'Kule, tam tur için izin istiyorum.' => 'Tower, requesting a barrel roll.',
    'Dünya turu: 1,5 saniye.' => 'Around the world in 1.5 seconds.',
    'Işıklar yandı.' => 'Lights on.',
    'Günaydın.' => 'Good morning.',
    'CV açılıyor…' => 'Opening CV…',
    'Güzel deneme. Burada root benim.' => 'Nice try. I\'m root here.',
    'böyle bir komut yok. "yardım" yaz.' => 'no such command. Type "help".',

    // nav.js — hızlı arama
    'Ana sayfa' => 'Home', 'Hakkımda' => 'About', 'Projeler' => 'Projects', 'Araç çantası' => 'Toolkit', 'Online araçlar' => 'Online tools',
    'Online CV' => 'Online CV', 'QR kod' => 'QR code', 'Döviz' => 'Currency', 'Şifre oluşturucu' => 'Password generator',
    'JSON biçimlendirici' => 'JSON formatter', 'Kelime sayacı' => 'Word counter', 'Görsel sıkıştır' => 'Compress images', 'PDF birleştir' => 'Merge PDF',
    'Slug dönüştürücü' => 'Slug generator', 'PDF ayır' => 'Split PDF', 'Görsel dönüştür' => 'Convert images', 'Görselden PDF' => 'Images to PDF', 'Kronometre' => 'Stopwatch',
    'Metin dönüştürücü' => 'Text converter', 'Birim çevirici' => 'Unit converter', 'Sayı tabanı' => 'Number base', 'Renk kodu' => 'Color code',
    'Temayı değiştir' => 'Toggle theme', 'E-posta adresini kopyala' => 'Copy email address', 'CV\'yi indir (PDF)' => 'Download CV (PDF)',
    'Sayfalar' => 'Pages', 'Araçlar' => 'Tools', 'İşlemler' => 'Actions', 'Sonuç yok' => 'No results', 'bana yaz' => 'write to me',
    'Frontend' => 'Frontend', 'Full-Stack' => 'Full-Stack', 'PHP / MySQL' => 'PHP / MySQL', 'Proje' => 'Project',
    'Mobil' => 'Mobile', 'Web' => 'Web', 'Yapay Zekâ & Veri' => 'AI & Data', 'Oyun' => 'Game', 'Güvenlik' => 'Security',
    'Bitirme projesi' => 'Graduation project', 'Spoiler tespiti' => 'Spoiler detection', 'Duygu analizi' => 'Sentiment analysis', 'Trade botu' => 'Trading bot',
    '10 Saniye' => '10 Seconds', 'Hava harmanlayıcı' => 'Weather blender', 'İndirim' => 'Deals app', 'Personel kataloğu' => 'Staff catalog',
    'Haber göç aracı' => 'News migration tool', 'Not analizi' => 'Grade analyzer', 'Portfolyo' => 'Portfolio',
    'Detaylar' => 'Details', 'Demo' => 'Demo', 'Bu kategoride henüz proje yok.' => 'No projects in this category yet.',
    'projede' => 'projects', 'Kullandığım yerler' => 'Where I used it', 'Kullanım sıklığı' => 'Usage',
    'Aynı para birimi' => 'Same currency', 'kuru' => 'rate', 'Kur alınamadı. İnternet bağlantını kontrol et.' => 'Couldn\'t load the rate. Check your connection.',
    'QR yüklenemedi' => 'QR failed to load', 'Hazırlanıyor…' => 'Preparing…', 'PDF indirildi.' => 'PDF downloaded.',
    'PDF oluşturulamadı. İnternet bağlantını kontrol edip tekrar dene.' => 'Couldn\'t create the PDF. Check your connection and try again.',
    'Hakkımda' => 'About', 'Deneyim' => 'Experience', 'Eğitim' => 'Education', 'Beceriler' => 'Skills', 'Diller' => 'Languages', 'İletişim' => 'Contact',
    'Adın Soyadın' => 'Your Name', 'Bağlantı oluşturuluyor…' => 'Creating link…', 'Bağlantı kopyalandı:' => 'Link copied:',
    'Bağlantı hazır:' => 'Link ready:', 'Bağlantı oluşturulamadı.' => 'Couldn\'t create the link.',
    'Paylaşılan CV yüklendi. Değiştirip yeniden paylaşabilirsin.' => 'Shared CV loaded. You can edit and share it again.',
    'Ad en az 2 karakter olmalıdır.' => 'Name must be at least 2 characters.', 'Geçerli bir e-posta adresi girin.' => 'Enter a valid email address.',
    'Konu en az 3 karakter olmalıdır.' => 'Subject must be at least 3 characters.', 'Mesaj en az 10 karakter olmalıdır.' => 'Message must be at least 10 characters.',
    'Mesajın alındı. En kısa sürede dönüş yapacağım.' => 'Message received. I\'ll get back to you soon.',
    'Gönderilemedi:' => 'Couldn\'t send:', 'İstersen doğrudan egekav@hotmail.com adresine yazabilirsin.' => 'You can also email egekav@hotmail.com directly.',
    'Hava durumu alınamadı' => 'Weather unavailable', 'Kopyalandı' => 'Copied', 'E-posta · kopyalamak için tıkla' => 'Email · click to copy',
    'Konumum' => 'My location', 'güncellendi' => 'updated', 'yıldız' => 'stars', 'GitHub\'a ulaşılamadı.' => 'Couldn\'t reach GitHub.',
    'Henüz herkese açık repo yok.' => 'No public repositories yet.',
    // CV maker: ek bölümler
    'Projeler' => 'Projects', 'Sertifikalar' => 'Certificates', 'Kurslar & eğitimler' => 'Courses & training', 'Gönüllülük' => 'Volunteering',
    'Ödüller & başarılar' => 'Awards & achievements', 'Yayınlar' => 'Publications', 'Referanslar' => 'References', 'Kulüpler & topluluklar' => 'Clubs & communities',
    'İlgi alanları' => 'Interests', 'Araçlar & yazılımlar' => 'Tools & software', 'Özel bölüm' => 'Custom section',
    'her satır: Proje | Kısa açıklama | Tarih ya da bağlantı' => 'each line: Project | Short description | Date or link',
    'her satır: Sertifika | Veren kurum | Tarih' => 'each line: Certificate | Issuer | Date', 'her satır: Kurs | Kurum | Tarih' => 'each line: Course | Provider | Date',
    'her satır: Rol | Kurum | Tarih' => 'each line: Role | Organisation | Date', 'her satır: Başlık | Kurum | Tarih' => 'each line: Title | Organisation | Date',
    'her satır: Başlık | Yayın yeri | Tarih' => 'each line: Title | Venue | Date', 'her satır: Ad Soyad | Unvan, Kurum | E-posta / telefon' => 'each line: Name | Title, Company | Email / phone',
    'her satır: Kulüp | Rol | Tarih' => 'each line: Club | Role | Date', 'virgülle ayır: Satranç, Fotoğrafçılık…' => 'comma separated: Chess, Photography…',
    'virgülle ayır: VS Code, Git, Figma…' => 'comma separated: VS Code, Git, Figma…',
    'Başlığı kendin yaz. "A | B | C" satırı kayıt, "-" ile başlayan satır madde, diğerleri paragraf olur.' => 'Write your own heading. "A | B | C" lines become entries, lines starting with "-" become bullets, the rest are paragraphs.',
    'Bölüm başlığı' => 'Section title', 'Yukarı taşı' => 'Move up', 'Aşağı taşı' => 'Move down', 'Bölümü kaldır' => 'Remove section', 'bölümü silinsin mi?' => 'section — delete it?',
    'Fotoğraf okunamadı.' => 'Couldn\'t read the photo.', 'Taslak kaydedilemedi (tarayıcı depolama alanı dolu olabilir).' => 'Couldn\'t save the draft (browser storage may be full).',
    'Tüm CV bilgileri silinsin mi?' => 'Delete all CV details?', 'Yaklaşık' => 'About', 'sayfa' => 'pages', 'tek sayfa için metni kısaltabilirsin' => 'shorten the text to fit one page',
    // Görüşme + defter
    'dk' => 'min', 'Takvim yüklenemedi. Mesaj sekmesinden yazabilirsin.' => 'Couldn\'t load the calendar. You can write from the message tab.',
    'Önümüzdeki günlerde boş saat kalmadı. Mesaj sekmesinden yazarsan birlikte bir saat buluruz.' => 'No free slots in the coming days. Send a message and we\'ll find a time together.',
    'Henüz saat seçilmedi.' => 'No time selected yet.', 'Ne konuşmak istediğini kısaca yaz.' => 'Briefly describe what you\'d like to talk about.',
    'Talebin alındı:' => 'Request received:', 'Onaylayınca e-postayla görüşme bağlantısını göndereceğim.' => 'Once I confirm, I\'ll email you the meeting link.',
    'Adını yaz (en az 2 karakter).' => 'Enter your name (at least 2 characters).', 'Notun biraz kısa kaldı.' => 'Your note is a bit short.',
    'Teşekkürler! Notun onaylandıktan sonra defterde görünecek.' => 'Thanks! Your note will appear once it\'s approved.',
    'Staj, proje ya da tanışma için kısa bir görüntülü görüşme. Uygun bir gün ve saat seç.' => 'A short video call about an internship, a project or just to meet. Pick a day and time that suits you.',
];
