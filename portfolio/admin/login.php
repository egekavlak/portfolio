<?php
/**
 * admin/login.php — Admin girişi
 * 5 hatalı denemeden sonra 60 sn bekletir (oturum bazlı).
 */
require_once '../includes/auth.php';
require_once '../includes/cv_data.php';   // db.php + cvDb() (bağlantı hatasında die etmez)
require_once '../includes/helpers.php';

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
            if (!$db) throw new RuntimeException('Veritabanına bağlanılamadı. Biraz sonra tekrar dene.');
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
                $lockedFor = LOCK_SECONDS;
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
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="robots" content="noindex" />
  <meta name="theme-color" content="#ff4a00" />
  <title>Panele giriş · Ege Kavlak</title>
  <?php fontLinks(); ?>
  <link rel="icon" href="../img/favicon.svg" type="image/svg+xml" />
  <link rel="apple-touch-icon" href="../img/apple-touch-icon.png" />
  <link rel="stylesheet" href="../<?= asset('admin/admin.css') ?>" />
</head>
<body>
<main class="login">
  <div class="login-art"><a class="brand" href="../index.php"><img src="../img/logo.svg" alt="">Ege Kavlak</a></div>
  <section class="login-side">
    <form method="POST" action="">
      <h1>Panele gir</h1>
      <?php if ($error): ?><p class="alert error" role="alert"><?= htmlspecialchars($error) ?></p><?php elseif ($info): ?><p class="alert info"><?= htmlspecialchars($info) ?></p><?php endif; ?>
      <div class="field"><label for="username">Kullanıcı adı</label><input type="text" id="username" name="username" value="<?= htmlspecialchars($username) ?>" autocomplete="username" autocapitalize="none" spellcheck="false" required autofocus /></div>
      <div class="field"><label for="password">Şifre</label><div class="pw"><input type="password" id="password" name="password" autocomplete="current-password" required /><button type="button" id="pw-show" aria-controls="password">Göster</button></div></div>
      <button type="submit" class="btn" id="go" data-lock="<?= $lockedFor ?>" <?= $lockedFor > 0 ? 'disabled' : '' ?>>Giriş yap</button>
      <p><a class="link" href="../index.php">Siteye dön</a></p>
    </form>
  </section>
</main>
<script>
  const go = document.getElementById('go');
  if (+go.dataset.lock) setTimeout(() => { go.disabled = false; }, go.dataset.lock * 1000);
  document.getElementById('pw-show').onclick = e => {
    const i = document.getElementById('password'), show = i.type === 'password';
    i.type = show ? 'text' : 'password'; e.target.textContent = show ? 'Gizle' : 'Göster'; i.focus();
  };
</script>
</body>
</html>
