<?php
/**
 * includes/entities.php — panelden yönetilen basit içerik türleri
 * Hem php/crud.php (doğrulama) hem admin paneli (form üretimi) bu tanımı kullanır.
 *
 * Alan türleri: text, textarea, markdown, url, int, bool, month, datetime, select (options ile)
 */
require_once __DIR__ . '/world_data.php';

const ENTITIES = [
    'posts' => [
        'label' => 'Yazı', 'order' => 'created_at DESC', 'slug' => true, 'timestamps' => true,
        'fields' => [
            'title'        => ['type' => 'text',     'label' => 'Başlık', 'required' => true, 'max' => 255],
            'excerpt'      => ['type' => 'textarea', 'label' => 'Kısa özet', 'hint' => 'Listede ve paylaşım kartında görünür. Boş bırakırsan yazının başından alınır.', 'max' => 400],
            'content'      => ['type' => 'markdown', 'label' => 'İçerik', 'required' => true, 'hint' => '# Başlık, **kalın**, *italik*, `kod`, [bağlantı](https://…), - liste, > alıntı, ``` kod bloğu ```'],
            'is_published' => ['type' => 'bool',     'label' => 'Yayında', 'default' => false],
        ],
    ],
    'certificates' => [
        'label' => 'Sertifika', 'order' => 'sort_order ASC, issued_on DESC',
        'fields' => [
            'title'      => ['type' => 'text',  'label' => 'Sertifika / başarı', 'required' => true, 'max' => 255],
            'issuer'     => ['type' => 'text',  'label' => 'Veren kurum', 'max' => 255],
            'issued_on'  => ['type' => 'month', 'label' => 'Tarih'],
            'url'        => ['type' => 'url',   'label' => 'Doğrulama bağlantısı'],
            'sort_order' => ['type' => 'int',   'label' => 'Sıra', 'default' => 0],
        ],
    ],
    'testimonials' => [
        'label' => 'Referans', 'order' => 'sort_order ASC, id DESC',
        'fields' => [
            'name'       => ['type' => 'text',     'label' => 'Ad Soyad', 'required' => true, 'max' => 150],
            'role'       => ['type' => 'text',     'label' => 'Unvan / ilişki', 'hint' => 'Örn. Vardiya Müdürü, Work and Travel 2025', 'max' => 200],
            'quote'      => ['type' => 'textarea', 'label' => 'Yorum', 'required' => true, 'max' => 600],
            'is_active'  => ['type' => 'bool',     'label' => 'Sitede göster', 'default' => true],
            'sort_order' => ['type' => 'int',      'label' => 'Sıra', 'default' => 0],
        ],
    ],
    'trips' => [
        'label' => 'Gezi', 'order' => 'sort_order ASC, visited_on DESC, id ASC',
        'fields' => [
            'place'      => ['type' => 'text',     'label' => 'Şehir / yer', 'required' => true, 'max' => 150],
            'country'    => ['type' => 'text',     'label' => 'Ülke', 'max' => 100],
            'kind'       => ['type' => 'select',   'label' => 'Tür', 'default' => 'visited', 'options' => TRIP_KINDS],
            'visited_on' => ['type' => 'month',    'label' => 'Tarih'],
            'note'       => ['type' => 'textarea', 'label' => 'Not', 'hint' => 'Tek cümle: oradan aklında kalan şey.', 'max' => 160],
            'is_active'  => ['type' => 'bool',     'label' => 'Sitede göster', 'default' => true],
            'sort_order' => ['type' => 'int',      'label' => 'Sıra', 'default' => 0],
        ],
    ],
    'gigs' => [
        'label' => 'Etkinlik', 'order' => 'sort_order ASC, held_on DESC, id ASC',
        'fields' => [
            'title'      => ['type' => 'text',     'label' => 'Etkinlik adı', 'required' => true, 'max' => 200],
            'role'       => ['type' => 'select',   'label' => 'Rolün', 'default' => 'attendee', 'options' => GIG_ROLES],
            'place'      => ['type' => 'text',     'label' => 'Yer', 'max' => 150],
            'held_on'    => ['type' => 'month',    'label' => 'Tarih'],
            'note'       => ['type' => 'textarea', 'label' => 'Ne yaptın?', 'hint' => 'Tek cümle: kaç kişi, hangi iş, ne sonuç.', 'max' => 180],
            'url'        => ['type' => 'url',      'label' => 'Bağlantı'],
            'is_active'  => ['type' => 'bool',     'label' => 'Sitede göster', 'default' => true],
            'sort_order' => ['type' => 'int',      'label' => 'Sıra', 'default' => 0],
        ],
    ],
    'bookings' => [
        'label' => 'Görüşme', 'order' => "CASE status WHEN 'new' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, slot ASC",
        'fields' => [
            'name'   => ['type' => 'text',     'label' => 'Ad Soyad', 'required' => true, 'max' => 150],
            'email'  => ['type' => 'text',     'label' => 'E-posta', 'required' => true, 'max' => 200],
            'topic'  => ['type' => 'textarea', 'label' => 'Konu', 'max' => 1000],
            'slot'   => ['type' => 'datetime', 'label' => 'Tarih ve saat', 'required' => true],
            'status' => ['type' => 'select',   'label' => 'Durum', 'default' => 'new',
                         'options' => ['new' => 'Bekliyor', 'approved' => 'Onaylandı', 'declined' => 'Reddedildi']],
        ],
    ],
    'guestbook' => [
        'label' => 'Defter notu', 'order' => 'is_approved ASC, created_at DESC',
        'fields' => [
            'name'        => ['type' => 'text',     'label' => 'Ad', 'required' => true, 'max' => 80],
            'message'     => ['type' => 'textarea', 'label' => 'Not', 'required' => true, 'max' => 500],
            'is_approved' => ['type' => 'bool',     'label' => 'Onaylı (sitede görünsün)', 'default' => false],
        ],
    ],
];

/** Gelen veriyi tanıma göre temizler; hata varsa mesaj döner. */
function entityClean(array $def, array $in, ?string &$error): array {
    $out = [];
    foreach ($def['fields'] as $key => $f) {
        $v = $in[$key] ?? ($f['default'] ?? '');
        switch ($f['type']) {
            case 'bool':  $v = !empty($v) ? 1 : 0; break;
            case 'int':   $v = (int)$v; break;
            case 'month':
                $v = trim((string)$v);
                if ($v !== '' && !preg_match('/^\d{4}(-\d{2})?$/', $v)) { $error = "{$f['label']}: YYYY veya YYYY-AA biçiminde olmalı."; return []; }
                break;
            case 'datetime':
                $v = str_replace('T', ' ', trim((string)$v));
                if ($v !== '' && !preg_match('/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/', $v)) { $error = "{$f['label']}: YYYY-AA-GG SS:DD biçiminde olmalı."; return []; }
                break;
            case 'select':
                $v = (string)$v;
                if (!isset($f['options'][$v])) { $error = "{$f['label']}: geçersiz seçim."; return []; }
                break;
            case 'url':
                $v = trim((string)$v);
                if ($v !== '' && !preg_match('~^https?://~i', $v)) { $error = "{$f['label']}: https:// ile başlamalı."; return []; }
                break;
            default:
                $v = trim(str_replace("\r", '', (string)$v));
        }
        if (!empty($f['required']) && ($v === '' || $v === null)) { $error = "{$f['label']} zorunlu."; return []; }
        if (isset($f['max']) && is_string($v) && mb_strlen($v) > $f['max']) { $error = "{$f['label']} en fazla {$f['max']} karakter olabilir."; return []; }
        $out[$key] = $v;
    }
    return $out;
}
