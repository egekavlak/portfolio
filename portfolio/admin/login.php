<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Admin Girişi | Portfolyo</title>
  <link href="https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@400;500;600&display=swap" rel="stylesheet" />
  <style>
    :root { --bg:#0a0a0f; --surface:#16161f; --border:#1e1e2e; --accent:#e8ff47; --text:#f0f0f5; --muted:#6b6b80; --error:#ff6b6b; }
    *, *::before, *::after { box-sizing:border-box; margin:0; padding:0; }
    body { background:var(--bg); color:var(--text); font-family:'DM Sans',sans-serif; min-height:100vh; display:flex; align-items:center; justify-content:center; }
    .card { background:var(--surface); border:1px solid var(--border); border-radius:18px; padding:2.5rem; width:100%; max-width:420px; }
    .card h1 { font-family:'Syne',sans-serif; font-size:1.8rem; font-weight:800; margin-bottom:.4rem; }
    .card h1 span { color:var(--accent); }
    .subtitle { color:var(--muted); font-size:.88rem; margin-bottom:2rem; }
    .form-group { margin-bottom:1.2rem; }
    label { display:block; font-size:.8rem; font-weight:700; color:var(--muted); margin-bottom:.4rem; }
    input { width:100%; background:var(--bg); border:1px solid var(--border); border-radius:10px; padding:.8rem 1rem; color:var(--text); font-family:'DM Sans',sans-serif; font-size:.93rem; outline:none; transition:border-color .25s; }
    input:focus { border-color:var(--accent); }
    .btn { width:100%; padding:.85rem; background:var(--accent); color:#0a0a0f; font-family:'DM Sans',sans-serif; font-weight:700; font-size:.95rem; border:none; border-radius:12px; cursor:pointer; transition:box-shadow .25s,transform .2s; margin-top:.5rem; }
    .btn:hover { box-shadow:0 0 28px rgba(232,255,71,.4); transform:translateY(-2px); }
    .alert { padding:.75rem 1rem; border-radius:10px; font-size:.85rem; font-weight:600; margin-bottom:1.2rem; }
    .alert-error { background:rgba(255,107,107,.1); color:var(--error); border:1px solid rgba(255,107,107,.3); }
    .back { display:block; text-align:center; margin-top:1.2rem; color:var(--muted); font-size:.85rem; }
    .back a { color:var(--accent); text-decoration:underline; }
  </style>
</head>
<body>
<?php
session_start();
require_once '../includes/db.php';

// Zaten giriş yapmışsa panele yönlendir
if (isset($_SESSION['admin_id'])) {
    header('Location: dashboard.php');
    exit;
}

$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $username = trim($_POST['username'] ?? '');
    $password = trim($_POST['password'] ?? '');

    if (empty($username) || empty($password)) {
        $error = 'Kullanıcı adı ve şifre boş bırakılamaz.';
    } else {
        try {
            $db   = getDB();
            $stmt = $db->prepare('SELECT id, username, password_hash FROM admins WHERE username = ? LIMIT 1');
            $stmt->execute([$username]);
            $admin = $stmt->fetch();

            if ($admin && password_verify($password, $admin['password_hash'])) {
                // Oturum yenile (session fixation koruması)
                session_regenerate_id(true);
                $_SESSION['admin_id']   = $admin['id'];
                $_SESSION['admin_user'] = $admin['username'];
                $_SESSION['login_time'] = time();

                // "Beni hatırla" cookie
                if (!empty($_POST['remember'])) {
                    $token   = bin2hex(random_bytes(32));
                    $expires = time() + 30 * 86400;
                    setcookie('remember_token', $token, $expires, '/', '', false, true);
                    // Token'ı DB'ye kaydedebilirsin (şimdilik session yeterli)
                }

                header('Location: dashboard.php');
                exit;
            } else {
                $error = 'Kullanıcı adı veya şifre hatalı.';
            }
        } catch (Exception $e) {
            $error = 'Sistem hatası. Lütfen tekrar dene.';
        }
    }
}
?>
  <div class="card">
    <h1>Admin<span>.</span></h1>
    <p class="subtitle">Portfolyo yönetim paneline giriş yap</p>
    <?php if ($error): ?>
      <div class="alert alert-error">⚠️ <?= htmlspecialchars($error) ?></div>
    <?php endif; ?>
    <form method="POST" action="">
      <div class="form-group">
        <label for="username">Kullanıcı Adı</label>
        <input type="text" id="username" name="username" placeholder="admin" autocomplete="username" required />
      </div>
      <div class="form-group">
        <label for="password">Şifre</label>
        <input type="password" id="password" name="password" placeholder="••••••••" autocomplete="current-password" required />
      </div>
      <div style="display:flex;align-items:center;gap:.6rem;margin-bottom:.5rem">
        <input type="checkbox" id="remember" name="remember" style="width:auto" />
        <label for="remember" style="margin:0;font-size:.85rem">Beni Hatırla</label>
      </div>
      <button type="submit" class="btn">Giriş Yap →</button>
    </form>
    <span class="back">← <a href="../index.html">Portfolyoya Dön</a></span>
  </div>
</body>
</html>
