<?php
/**
 * robots.php — /robots.txt olarak sunulur (router.php ve .htaccess yönlendirir).
 * Site haritası satırı tam adres olmalı; adres Ayarlar > Site adresi'nden ya da istekten alınır.
 */
require_once __DIR__ . '/includes/helpers.php';
header('Content-Type: text/plain; charset=utf-8');
echo "User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /php/\nDisallow: /data/\nDisallow: /includes/\n\nSitemap: " . siteUrl('sitemap.php') . "\n";
