<?php
/**
 * php/save_cv.php — CV bilgilerini kaydet (Admin)
 */

require_once '../includes/auth.php';
requireAdminApi();
require_once '../includes/cv_data.php';

$body = jsonBody();
if (trim($body['name'] ?? '') === '') apiOut(false, 'Ad Soyad zorunludur.');

try {
    cvSave($body);
    apiOut(true, 'CV güncellendi.');
} catch (Throwable $e) {
    apiOut(false, 'Veritabanı hatası.');
}
