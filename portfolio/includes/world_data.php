<?php
/**
 * includes/world_data.php — gezegendeki "Gezi" ve "Etkinlik" duraklarının içeriği
 *
 * İlk kurulumda bu başlangıç kayıtları veritabanına bir kez yazılır; sonrası
 * panelden yönetilir (Geziler / Etkinlikler). Veritabanı yoksa site bunları gösterir.
 */

const TRIP_KINDS = ['home' => 'Ev', 'lived' => 'Yaşadım, çalıştım', 'visited' => 'Gezdim'];
const GIG_ROLES  = ['organizer' => 'Organize ettim', 'crew' => 'Ekipteydim', 'speaker' => 'Konuşmacıydım', 'attendee' => 'Katıldım', 'builder' => 'Altyapısını kurdum'];

/** [place, country, kind, visited_on, note] */
const SEED_TRIPS = [
    ['İstanbul', 'Türkiye', 'home', '', 'Her yolculuğun başladığı ve bittiği yer.'],
    ['Amerika', 'ABD', 'lived', '2025', 'Work and Travel: başka bir ülkede çalıştım, yaşadım, gezdim.'],
];

/** [title, role, place, held_on, note, url] */
const SEED_GIGS = [
    ['eventAS', 'builder', 'İstanbul', '2026', 'Etkinlik ekiplerinin vardiya, QR yoklama ve mesajlaşma platformu.', 'https://eventastr.com'],
    ['Club of Developer', 'crew', '', '', 'Kulüp etkinlikleri için sponsorluk ekibi.', ''],
];

function seedWorld(PDO $db): void {
    $t = $db->prepare('INSERT INTO trips (place, country, kind, visited_on, note, is_active, sort_order, created_at) VALUES (?,?,?,?,?,1,?,?)');
    foreach (SEED_TRIPS as $i => $r) $t->execute([...$r, $i + 1, dbNow()]);
    $g = $db->prepare('INSERT INTO gigs (title, role, place, held_on, note, url, is_active, sort_order, created_at) VALUES (?,?,?,?,?,?,1,?,?)');
    foreach (SEED_GIGS as $i => $r) $g->execute([...$r, $i + 1, dbNow()]);
}

function worldTrips(?PDO $db): array {
    if ($db) {
        try { return $db->query('SELECT place, country, kind, visited_on, note FROM trips WHERE is_active = 1 ORDER BY sort_order ASC, visited_on DESC, id ASC')->fetchAll(); } catch (Throwable $e) {}
    }
    return array_map(fn($r) => array_combine(['place', 'country', 'kind', 'visited_on', 'note'], $r), SEED_TRIPS);
}

function worldGigs(?PDO $db): array {
    if ($db) {
        try { return $db->query('SELECT title, role, place, held_on, note, url FROM gigs WHERE is_active = 1 ORDER BY sort_order ASC, held_on DESC, id ASC')->fetchAll(); } catch (Throwable $e) {}
    }
    return array_map(fn($r) => array_combine(['title', 'role', 'place', 'held_on', 'note', 'url'], $r), SEED_GIGS);
}

/** "2025-06" → "Haziran 2025" / "June 2025"; "2025" → "2025" */
function worldDate(string $d): string {
    if (!preg_match('/^(\d{4})-(\d{2})$/', $d, $m)) return $d;
    $tr = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
    $en = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return ((lang() === 'en' ? $en : $tr)[(int)$m[2] - 1] ?? '') . ' ' . $m[1];
}
