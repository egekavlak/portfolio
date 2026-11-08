<?php
/**
 * admin/login.php — Admin girişi
 * 5 hatalı denemeden sonra 60 sn bekletir (oturum bazlı).
 */
require_once '../includes/auth.php';
require_once '../includes/cv_data.php';   // db.php + cvDb() (bağlantı hatasında die etmez)

if (adminLoggedIn()) {
    header('Location: dashboard.php');
    exit;
}

const MAX_TRIES = 5;
const LOCK_SECONDS = 60;

$error = '';
$info  = isset($_GET['timeout']) ? 'Oturumun sona erdi, tekrar giriş yap.' : (isset($_GET['bye']) ? 'Çıkış yaptın.' : '');
$lockedFor = max(0, ($_SESSION['login_lock'] ?? 0) - time());
$username  = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $username = trim($_POST['username'] ?? '');
    $password = (string)($_POST['password'] ?? '');

    if ($lockedFor > 0) {
        $error = "Çok fazla hatalı deneme. {$lockedFor} saniye sonra tekrar dene.";
    } elseif ($username === '' || $password === '') {
        $error = 'Kullanıcı adı ve şifre boş bırakılamaz.';
    } else {
        try {
            $db = cvDb();
            if (!$db) throw new RuntimeException('Veritabanına bağlanılamadı. MySQL çalışıyor mu?');
            $stmt = $db->prepare('SELECT id, username, password_hash FROM admins WHERE username = ? LIMIT 1');
            $stmt->execute([$username]);
            $admin = $stmt->fetch();

            if ($admin && password_verify($password, $admin['password_hash'])) {
                session_regenerate_id(true);   // session fixation koruması
                $_SESSION['admin_id']   = $admin['id'];
                $_SESSION['admin_user'] = $admin['username'];
                $_SESSION['login_time'] = time();
                unset($_SESSION['login_fail'], $_SESSION['login_lock']);
                header('Location: dashboard.php');
                exit;
            }

            $_SESSION['login_fail'] = ($_SESSION['login_fail'] ?? 0) + 1;
            if ($_SESSION['login_fail'] >= MAX_TRIES) {
                $_SESSION['login_lock'] = time() + LOCK_SECONDS;
                $_SESSION['login_fail'] = 0;
                $error = 'Çok fazla hatalı deneme. ' . LOCK_SECONDS . ' saniye sonra tekrar dene.';
            } else {
                $left  = MAX_TRIES - $_SESSION['login_fail'];
                $error = "Kullanıcı adı veya şifre hatalı. {$left} deneme hakkın kaldı.";
            }
        } catch (RuntimeException $e) {
            $error = $e->getMessage();
        } catch (Exception $e) {
            $error = 'Sistem hatası. Lütfen tekrar dene.';
        }
    }
}
$theme = ($_COOKIE['theme'] ?? 'light') === 'dark' ? 'dark' : 'light';
?><!DOCTYPE html>
<html lang="tr" data-theme="<?= $theme ?>">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex" />
  <title>Admin girişi · Ege Kavlak</title>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap" />
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" />
  <link rel="icon" href="../img/favicon.svg" type="image/svg+xml" />
  <link rel="apple-touch-icon" href="../img/apple-touch-icon.png" />
  <link rel="stylesheet" href="admin.css" />
</head>
<body>
<div class="login-body">
  <section class="login-art">
    <a class="login-brand" href="../index.php"><img class="brand-logo" src="../img/logo.svg" alt="" width="34" height="34">Ege Kavlak</a>
    <h1>Yönetim<br><span class="serif">paneli.</span></h1>
    <p>Projeleri, gelen mesajları ve CV'yi buradan yönetirsin. Değişiklikler sitede anında görünür.</p>
  </section>

  <section class="login-side">
    <form class="login-card" method="POST" action="" autocomplete="on">
      <div>
        <span class="lab">Admin</span>
        <h2>Giriş yap</h2>
      </div>
      <?php if ($error): ?><div class="alert error" role="alert"><?= htmlspecialchars($error) ?></div><?php endif; ?>
      <?php if (!$error && $info): ?><div class="alert info"><?= htmlspecialchars($info) ?></div><?php endif; ?>
      <div class="field">
        <label for="username">Kullanıcı adı</label>
        <input type="text" id="username" name="username" value="<?= htmlspecialchars($username) ?>" autocomplete="username" required autofocus />
      </div>
      <div class="field">
        <label for="password">Şifre</label>
        <input type="password" id="password" name="password" autocomplete="current-password" required />
      </div>
      <button type="submit" class="btn" <?= $lockedFor > 0 ? 'disabled' : '' ?>>Giriş yap <i class="fa-solid fa-arrow-right"></i></button>
      <a class="mu" href="../index.php" style="font-size:14px"><i class="fa-solid fa-arrow-left"></i> Siteye dön</a>
    </form>
  </section>
</div>
</body>
</html>
