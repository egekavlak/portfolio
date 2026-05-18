<?php ob_start(); ?><!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Admin Panel | Portfolyo</title>
  <link href="https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@400;500;600&display=swap" rel="stylesheet" />
  <style>
    :root { --bg:#0a0a0f; --bg2:#111118; --surface:#16161f; --border:#1e1e2e; --accent:#e8ff47; --accent2:#47ffd4; --accent3:#ff6b6b; --text:#f0f0f5; --muted:#6b6b80; --radius:12px; }
    *, *::before, *::after { box-sizing:border-box; margin:0; padding:0; }
    body { background:var(--bg); color:var(--text); font-family:'DM Sans',sans-serif; }
    a { color:inherit; text-decoration:none; }

    /* Layout */
    .layout { display:flex; min-height:100vh; }
    .sidebar { width:240px; background:var(--surface); border-right:1px solid var(--border); padding:1.5rem 0; position:sticky; top:0; height:100vh; overflow-y:auto; flex-shrink:0; }
    .main    { flex:1; padding:2rem 2.5rem; overflow-y:auto; }

    /* Sidebar */
    .sidebar-logo { font-family:'Syne',sans-serif; font-size:1.1rem; font-weight:800; padding:0 1.5rem 1.5rem; border-bottom:1px solid var(--border); margin-bottom:1rem; }
    .sidebar-logo span { color:var(--accent); }
    .nav-item { display:flex; align-items:center; gap:.75rem; padding:.7rem 1.5rem; color:var(--muted); font-size:.88rem; font-weight:500; cursor:pointer; transition:background .2s, color .2s; border-left:3px solid transparent; }
    .nav-item:hover, .nav-item.active { background:rgba(232,255,71,.05); color:var(--text); border-left-color:var(--accent); }
    .nav-item .icon { font-size:1.1rem; }
    .sidebar-foot { padding:1.5rem; border-top:1px solid var(--border); margin-top:auto; font-size:.8rem; color:var(--muted); }

    /* Top bar */
    .topbar { display:flex; align-items:center; justify-content:space-between; margin-bottom:2rem; }
    .topbar h1 { font-family:'Syne',sans-serif; font-size:1.6rem; font-weight:800; }
    .btn { display:inline-flex; align-items:center; gap:.5rem; padding:.65rem 1.4rem; border-radius:var(--radius); font-family:'DM Sans',sans-serif; font-weight:600; font-size:.88rem; cursor:pointer; border:none; transition:transform .2s, box-shadow .2s; }
    .btn:hover { transform:translateY(-2px); }
    .btn-primary { background:var(--accent); color:#0a0a0f; }
    .btn-danger  { background:rgba(255,107,107,.15); color:var(--accent3); border:1px solid rgba(255,107,107,.3); }

    /* Stats */
    .stats { display:grid; grid-template-columns:repeat(auto-fill,minmax(180px,1fr)); gap:1rem; margin-bottom:2rem; }
    .stat { background:var(--surface); border:1px solid var(--border); border-radius:var(--radius); padding:1.3rem; }
    .stat-num  { font-family:'Syne',sans-serif; font-size:2rem; font-weight:800; color:var(--accent); }
    .stat-desc { font-size:.8rem; color:var(--muted); margin-top:.2rem; }

    /* Table */
    .card { background:var(--surface); border:1px solid var(--border); border-radius:var(--radius); overflow:hidden; margin-bottom:2rem; }
    .card-head { display:flex; align-items:center; justify-content:space-between; padding:1.2rem 1.5rem; border-bottom:1px solid var(--border); }
    .card-head h2 { font-family:'Syne',sans-serif; font-size:1.05rem; font-weight:800; }
    table { width:100%; border-collapse:collapse; font-size:.88rem; }
    th { padding:.8rem 1rem; text-align:left; color:var(--muted); font-size:.75rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase; border-bottom:1px solid var(--border); }
    td { padding:.9rem 1rem; border-bottom:1px solid rgba(30,30,46,.5); vertical-align:middle; }
    tr:last-child td { border-bottom:none; }
    tr:hover td { background:rgba(255,255,255,.02); }
    .badge { display:inline-block; padding:.2rem .65rem; border-radius:100px; font-size:.72rem; font-weight:700; }
    .badge-new    { background:rgba(71,255,212,.1); color:var(--accent2); border:1px solid rgba(71,255,212,.25); }
    .badge-read   { background:rgba(107,107,128,.15); color:var(--muted); border:1px solid var(--border); }
    .badge-active { background:rgba(232,255,71,.1); color:var(--accent); border:1px solid rgba(232,255,71,.25); }

    /* Modal */
    .modal-overlay { position:fixed; inset:0; background:rgba(0,0,0,.7); backdrop-filter:blur(6px); z-index:1000; display:none; align-items:center; justify-content:center; }
    .modal-overlay.open { display:flex; }
    .modal { background:var(--surface); border:1px solid var(--border); border-radius:16px; padding:2rem; width:100%; max-width:540px; max-height:90vh; overflow-y:auto; animation:fadeUp .3s ease; }
    @keyframes fadeUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
    .modal h3 { font-family:'Syne',sans-serif; font-size:1.2rem; font-weight:800; margin-bottom:1.5rem; }
    .form-group { margin-bottom:1rem; }
    .form-group label { display:block; font-size:.78rem; font-weight:700; color:var(--muted); margin-bottom:.35rem; }
    .form-group input, .form-group textarea, .form-group select { width:100%; background:var(--bg); border:1px solid var(--border); border-radius:10px; padding:.75rem 1rem; color:var(--text); font-family:'DM Sans',sans-serif; font-size:.9rem; outline:none; transition:border-color .2s; }
    .form-group input:focus, .form-group textarea:focus, .form-group select:focus { border-color:var(--accent); }
    .form-group textarea { min-height:90px; resize:vertical; }
    .modal-actions { display:flex; gap:.8rem; justify-content:flex-end; margin-top:1.5rem; }
    .btn-ghost { background:transparent; color:var(--text); border:1px solid var(--border); }

    /* Alert */
    .alert { padding:.75rem 1.2rem; border-radius:10px; font-size:.85rem; font-weight:600; margin-bottom:1.5rem; display:none; }
    .alert-success { background:rgba(71,255,212,.1); color:var(--accent2); border:1px solid rgba(71,255,212,.3); display:block; }
    .alert-error   { background:rgba(255,107,107,.1); color:var(--accent3); border:1px solid rgba(255,107,107,.3); display:block; }
  </style>
</head>
<body>
<?php
session_start();
require_once '../includes/db.php';

// Giriş kontrolü
if (!isset($_SESSION['admin_id'])) {
    header('Location: login.php');
    exit;
}

// Oturum süresi (30 dk)
if (isset($_SESSION['login_time']) && time() - $_SESSION['login_time'] > 1800) {
    session_destroy();
    header('Location: login.php?timeout=1');
    exit;
}
$_SESSION['login_time'] = time();

$db = getDB();

// ── İstatistikler ──
$stats = [
    'projects' => $db->query('SELECT COUNT(*) FROM projects')->fetchColumn(),
    'messages' => $db->query('SELECT COUNT(*) FROM messages')->fetchColumn(),
    'unread'   => $db->query("SELECT COUNT(*) FROM messages WHERE status='new'")->fetchColumn(),
];

// ── Mesajlar ──
$messages  = $db->query('SELECT * FROM messages ORDER BY created_at DESC LIMIT 20')->fetchAll();
// ── Projeler ──
$projects  = $db->query('SELECT * FROM projects ORDER BY created_at DESC')->fetchAll();

$adminUser = htmlspecialchars($_SESSION['admin_user']);
?>

<div class="layout">
  <!-- Sidebar -->
  <aside class="sidebar">
    <div class="sidebar-logo">admin<span>.</span></div>
    <nav>
      <div class="nav-item active"><span class="icon">📊</span> Dashboard</div>
      <div class="nav-item" onclick="showTab('projects')"><span class="icon">🗂️</span> Projeler</div>
      <div class="nav-item" onclick="showTab('messages')"><span class="icon">📬</span> Mesajlar</div>
    </nav>
    <div class="sidebar-foot">
      Giriş: <strong><?= $adminUser ?></strong><br>
      <a href="logout.php" style="color:var(--accent3);margin-top:.5rem;display:inline-block">Çıkış Yap</a>
    </div>
  </aside>

  <!-- Main -->
  <main class="main">
    <div class="topbar">
      <h1>Dashboard</h1>
      <button class="btn btn-primary" onclick="openModal('project-modal')">+ Yeni Proje</button>
    </div>

    <div id="page-alert" class="alert" style="display:none"></div>

    <!-- İstatistikler -->
    <div class="stats">
      <div class="stat">
        <div class="stat-num"><?= $stats['projects'] ?></div>
        <div class="stat-desc">Toplam Proje</div>
      </div>
      <div class="stat">
        <div class="stat-num"><?= $stats['messages'] ?></div>
        <div class="stat-desc">Toplam Mesaj</div>
      </div>
      <div class="stat">
        <div class="stat-num" style="color:var(--accent2)"><?= $stats['unread'] ?></div>
        <div class="stat-desc">Okunmamış</div>
      </div>
    </div>

    <!-- Projeler Tablosu -->
    <div id="tab-projects" class="card">
      <div class="card-head">
        <h2>🗂️ Projeler</h2>
        <button class="btn btn-primary" onclick="openModal('project-modal')">+ Ekle</button>
      </div>
      <table>
        <thead>
          <tr><th>Başlık</th><th>Kategori</th><th>Durum</th><th>Tarih</th><th>İşlem</th></tr>
        </thead>
        <tbody>
          <?php foreach ($projects as $p): ?>
          <tr>
            <td><?= htmlspecialchars($p['title']) ?></td>
            <td><?= htmlspecialchars($p['category']) ?></td>
            <td><span class="badge badge-active"><?= $p['is_active'] ? 'Aktif' : 'Pasif' ?></span></td>
            <td><?= date('d.m.Y', strtotime($p['created_at'])) ?></td>
            <td>
              <button class="btn btn-danger" onclick="deleteProject(<?= $p['id'] ?>)" style="padding:.35rem .8rem;font-size:.78rem">Sil</button>
            </td>
          </tr>
          <?php endforeach; ?>
          <?php if (empty($projects)): ?>
            <tr><td colspan="5" style="text-align:center;color:var(--muted);padding:2rem">Henüz proje yok.</td></tr>
          <?php endif; ?>
        </tbody>
      </table>
    </div>

    <!-- Mesajlar Tablosu -->
    <div id="tab-messages" class="card" style="display:none">
      <div class="card-head"><h2>📬 Gelen Mesajlar</h2></div>
      <table>
        <thead>
          <tr><th>Ad</th><th>E-posta</th><th>Konu</th><th>Durum</th><th>Tarih</th><th>İşlem</th></tr>
        </thead>
        <tbody>
          <?php foreach ($messages as $m): ?>
          <tr>
            <td><?= htmlspecialchars($m['name']) ?></td>
            <td><?= htmlspecialchars($m['email']) ?></td>
            <td><?= htmlspecialchars(substr($m['subject'],0,40)) ?></td>
            <td><span class="badge <?= $m['status']==='new' ? 'badge-new' : 'badge-read' ?>"><?= $m['status']==='new'?'Yeni':'Okundu' ?></span></td>
            <td><?= date('d.m.Y H:i', strtotime($m['created_at'])) ?></td>
            <td>
              <button class="btn btn-ghost" onclick="readMessage(<?= $m['id'] ?>, this)" style="padding:.35rem .8rem;font-size:.78rem">Görüntüle</button>
            </td>
          </tr>
          <?php endforeach; ?>
          <?php if (empty($messages)): ?>
            <tr><td colspan="6" style="text-align:center;color:var(--muted);padding:2rem">Henüz mesaj yok.</td></tr>
          <?php endif; ?>
        </tbody>
      </table>
    </div>
  </main>
</div>

<!-- Proje Ekle Modal -->
<div class="modal-overlay" id="project-modal">
  <div class="modal">
    <h3>Yeni Proje Ekle</h3>
    <form id="add-project-form">
      <div class="form-group">
        <label>Başlık *</label>
        <input type="text" name="title" placeholder="Proje adı" required />
      </div>
      <div class="form-group">
        <label>Açıklama *</label>
        <textarea name="description" placeholder="Kısa açıklama..." required></textarea>
      </div>
      <div class="form-group">
        <label>Kategori</label>
        <select name="category">
          <option value="frontend">Frontend</option>
          <option value="fullstack">Full-Stack</option>
          <option value="php">PHP/MySQL</option>
        </select>
      </div>
      <div class="form-group">
        <label>Etiketler (virgülle ayır)</label>
        <input type="text" name="tags" placeholder="HTML, CSS, PHP" />
      </div>
      <div class="form-group">
        <label>Emoji (opsiyonel)</label>
        <input type="text" name="emoji" placeholder="🖥️" maxlength="4" />
      </div>
      <div class="form-group">
        <label>Demo URL</label>
        <input type="url" name="demo_url" placeholder="https://..." />
      </div>
      <div class="form-group">
        <label>GitHub URL</label>
        <input type="url" name="github_url" placeholder="https://github.com/..." />
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" onclick="closeModal('project-modal')">İptal</button>
        <button type="submit" class="btn btn-primary">Kaydet →</button>
      </div>
    </form>
  </div>
</div>

<script>
/* Tab değiştirme */
function showTab(tab) {
  document.getElementById('tab-projects').style.display = tab === 'projects' ? 'block' : 'none';
  document.getElementById('tab-messages').style.display = tab === 'messages' ? 'block' : 'none';
}

/* Modal */
function openModal(id)  { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }
document.querySelectorAll('.modal-overlay').forEach(m => {
  m.addEventListener('click', e => { if (e.target === m) m.classList.remove('open'); });
});

/* Uyarı */
function showAlert(msg, type = 'success') {
  const el = document.getElementById('page-alert');
  el.textContent = msg;
  el.className = `alert alert-${type}`;
  setTimeout(() => { el.style.display = 'none'; }, 4000);
}

/* Proje Ekle (AJAX) */
document.getElementById('add-project-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const body = Object.fromEntries(fd.entries());
  try {
    const res  = await fetch('../php/save_project.php', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) });
    const data = await res.json();
    if (data.success) {
      showAlert('✅ Proje başarıyla eklendi!');
      closeModal('project-modal');
      setTimeout(() => location.reload(), 1200);
    } else { showAlert('❌ ' + data.message, 'error'); }
  } catch { showAlert('❌ Bağlantı hatası.', 'error'); }
});

/* Proje Sil */
async function deleteProject(id) {
  if (!confirm('Bu projeyi silmek istediğine emin misin?')) return;
  const res  = await fetch('../php/delete_project.php', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({id}) });
  const data = await res.json();
  if (data.success) { showAlert('🗑️ Proje silindi.'); setTimeout(() => location.reload(), 1000); }
  else showAlert('❌ ' + data.message, 'error');
}

/* Mesaj Görüntüle */
function readMessage(id, btn) {
  alert('Mesaj detayı gösterilecek. (Genişletilebilir)');
  fetch('../php/mark_read.php', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({id}) });
  btn.closest('tr').querySelector('.badge')?.classList.replace('badge-new','badge-read');
  btn.closest('tr').querySelector('.badge')?.textContent === 'Yeni' && (btn.closest('tr').querySelector('.badge').textContent = 'Okundu');
}
</script>
</body>
</html>
