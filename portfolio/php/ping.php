<?php
/**
 * php/ping.php — panel açık ve kullanılıyorken oturumu canlı tutar (Admin)
 * Uzun bir yazı yazarken kaydetmeden önce oturumun düşmesini önler.
 */
require_once '../includes/auth.php';
requireAdminApi();
apiOut(true);
