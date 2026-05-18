<?php
/**
 * admin/logout.php — Güvenli Çıkış
 */
session_start();
session_unset();
session_destroy();
setcookie('remember_token', '', time() - 3600, '/');
header('Location: login.php');
exit;
