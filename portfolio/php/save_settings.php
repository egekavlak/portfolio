<?php
/**
 * php/save_settings.php — site ayarları (Admin)
 * group = "notify" (varsayılan): notify_email, notify_enabled, site_url, telegram_enabled, telegram_token, telegram_chat
 * group = "meet": meet_enabled, meet_days[], meet_start, meet_end, meet_len, meet_horizon, meet_where
 * group = "design": home_design (gezegen | cesur), design_switch
 * group = "telegram_test": kayıtlı/verilen bilgilerle deneme mesajı gönderir
 */
require_once '../includes/auth.php';
requireAdminApi();
require_once '../includes/helpers.php';

$b = jsonBody();
$group = (string)($b['group'] ?? 'notify');

try {
    $db = getDB();

    if ($group === 'telegram_test') {
        $token = trim((string)($b['telegram_token'] ?? '')) ?: setting('telegram_token');
        $chat  = trim((string)($b['telegram_chat'] ?? '')) ?: setting('telegram_chat');
        if ($token === '' || $chat === '') apiOut(false, 'Önce bot token ve sohbet kimliğini gir.');
        $ok = telegramSend($token, $chat, "✅ Portfolyo bildirimleri çalışıyor.\n" . siteUrl());
        apiOut($ok, $ok ? 'Test mesajı gönderildi, Telegram\'a bak.' : 'Gönderilemedi. Token ve sohbet kimliğini kontrol et; bota önce /start yazmış olmalısın.');
    }

    if ($group === 'design') {
        $design = (string)($b['home_design'] ?? '');
        if (!isset(HOME_DESIGNS[$design])) apiOut(false, 'Geçersiz tasarım.');
        saveSetting($db, 'home_design', $design);
        saveSetting($db, 'design_switch', !empty($b['design_switch']) ? '1' : '0');
        apiOut(true, 'Tasarım ayarı kaydedildi.');
    }

    if ($group === 'meet') {
        $days  = array_values(array_unique(array_filter(array_map('intval', (array)($b['meet_days'] ?? [])), fn($d) => $d >= 1 && $d <= 7)));
        sort($days);
        $start = (string)($b['meet_start'] ?? '');
        $end   = (string)($b['meet_end'] ?? '');
        $len   = (int)($b['meet_len'] ?? 30);
        $hor   = (int)($b['meet_horizon'] ?? 14);
        $where = trim((string)($b['meet_where'] ?? ''));
        if (!preg_match('/^\d{2}:\d{2}$/', $start) || !preg_match('/^\d{2}:\d{2}$/', $end) || $start >= $end) apiOut(false, 'Başlangıç saati bitişten önce olmalı.');
        if (!in_array($len, [15, 20, 30, 45, 60], true)) apiOut(false, 'Geçersiz görüşme süresi.');
        if ($hor < 3 || $hor > 60) apiOut(false, 'Kaç gün ileriye: 3-60 arası olmalı.');
        if (mb_strlen($where) > 120) apiOut(false, 'Görüşme yeri en fazla 120 karakter olabilir.');
        saveSetting($db, 'meet_enabled', !empty($b['meet_enabled']) ? '1' : '0');
        saveSetting($db, 'meet_days', implode(',', $days));
        saveSetting($db, 'meet_start', $start);
        saveSetting($db, 'meet_end', $end);
        saveSetting($db, 'meet_len', (string)$len);
        saveSetting($db, 'meet_horizon', (string)$hor);
        saveSetting($db, 'meet_where', $where);
        apiOut(true, 'Görüşme saatleri kaydedildi.');
    }

    $email   = trim((string)($b['notify_email'] ?? ''));
    $enabled = !empty($b['notify_enabled']) ? '1' : '0';
    $siteUrl = rtrim(trim((string)($b['site_url'] ?? '')), '/');
    $tgOn    = !empty($b['telegram_enabled']) ? '1' : '0';
    $tgToken = trim((string)($b['telegram_token'] ?? ''));
    $tgChat  = trim((string)($b['telegram_chat'] ?? ''));

    if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) apiOut(false, 'Bildirim e-postası geçersiz.');
    if ($enabled === '1' && $email === '') apiOut(false, 'Bildirim için bir e-posta adresi gir.');
    if ($siteUrl !== '' && !preg_match('~^https?://[^\s/]+~i', $siteUrl)) apiOut(false, 'Site adresi https:// ile başlamalı.');
    if ($tgToken !== '' && !preg_match('/^\d+:[A-Za-z0-9_-]{20,}$/', $tgToken)) apiOut(false, 'Telegram bot token biçimi hatalı (123456:ABC… gibi olmalı).');
    if ($tgChat !== '' && !preg_match('/^-?\d{3,20}$|^@[A-Za-z0-9_]{4,}$/', $tgChat)) apiOut(false, 'Telegram sohbet kimliği sayı (ya da @kanal) olmalı.');
    if ($tgOn === '1' && ($tgToken === '' || $tgChat === '')) apiOut(false, 'Telegram için bot token ve sohbet kimliği gerekli.');

    saveSetting($db, 'notify_email', $email);
    saveSetting($db, 'notify_enabled', $enabled);
    saveSetting($db, 'site_url', $siteUrl);
    saveSetting($db, 'telegram_enabled', $tgOn);
    saveSetting($db, 'telegram_token', $tgToken);
    saveSetting($db, 'telegram_chat', $tgChat);
    apiOut(true, 'Ayarlar kaydedildi.');
} catch (Throwable $e) {
    apiOut(false, 'Veritabanı hatası.');
}
