<?php
/**
 * includes/meet.php — görüşme saati seçici
 * Uygun saatler panelden (Ayarlar > Görüşme saatleri) belirlenir:
 * hangi günler, saat aralığı, görüşme süresi, kaç gün ileriye kadar.
 * Dolu (bekleyen ya da onaylanan) saatler ve çok yakın saatler listeden çıkarılır.
 */
require_once __DIR__ . '/helpers.php';

const MEET_NOTICE_HOURS = 12;   // en erken bu kadar saat sonrası seçilebilir

function meetConfig(): array {
    $days = array_values(array_filter(array_map('intval', explode(',', (string)setting('meet_days', '1,2,3,4,5'))), fn($d) => $d >= 1 && $d <= 7));
    $len  = (int)setting('meet_len', '30');
    return [
        'enabled' => setting('meet_enabled', '1') === '1',
        'days'    => $days,                                        // 1 = Pazartesi … 7 = Pazar (ISO)
        'start'   => setting('meet_start', '10:00'),
        'end'     => setting('meet_end', '18:00'),
        'len'     => in_array($len, [15, 20, 30, 45, 60], true) ? $len : 30,
        'horizon' => max(3, min(60, (int)setting('meet_horizon', '14'))),
        'where'   => setting('meet_where', 'Google Meet (bağlantı e-postayla gelir)'),
    ];
}

/** Önümüzdeki günlerin boş saatleri: ['2026-11-10' => ['10:00', '10:30', …], …] */
function meetSlots(PDO $db, ?array $cfg = null): array {
    $cfg = $cfg ?? meetConfig();
    if (!$cfg['enabled'] || !$cfg['days']) return [];

    $taken = [];
    $q = $db->prepare("SELECT slot FROM bookings WHERE status IN ('new','approved') AND slot >= ?");
    $q->execute([date('Y-m-d 00:00')]);
    foreach ($q->fetchAll(PDO::FETCH_COLUMN) as $s) $taken[$s] = true;

    $earliest = time() + MEET_NOTICE_HOURS * 3600;
    [$sh, $sm] = array_map('intval', explode(':', $cfg['start']) + [0, 0]);
    [$eh, $em] = array_map('intval', explode(':', $cfg['end']) + [0, 0]);
    $out = [];
    for ($i = 0; $i <= $cfg['horizon']; $i++) {
        $day = strtotime("today +$i day");
        if (!in_array((int)date('N', $day), $cfg['days'], true)) continue;
        $from = $day + $sh * 3600 + $sm * 60;
        $to   = $day + $eh * 3600 + $em * 60;
        $list = [];
        for ($t = $from; $t + $cfg['len'] * 60 <= $to; $t += $cfg['len'] * 60) {
            $key = date('Y-m-d H:i', $t);
            if ($t >= $earliest && empty($taken[$key])) $list[] = date('H:i', $t);
        }
        if ($list) $out[date('Y-m-d', $day)] = $list;
    }
    return $out;
}
