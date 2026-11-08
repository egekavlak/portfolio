/**
 * guestbook.js — ziyaretçi defteri formu (ana sayfa ve defter.php)
 * Not, onaylanana kadar yalnızca panelde görünür (php/guestbook.php).
 */
(() => {
  const form = document.getElementById('gb-form');
  if (!form) return;
  const T = s => (window.I18N && window.I18N[s]) || s;
  const opened = Date.now();
  const msg = form.elements.message, left = document.getElementById('gb-left'), status = document.getElementById('gb-status');
  const sync = () => { left.textContent = 500 - msg.value.length; };
  msg.addEventListener('input', sync); sync();

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const name = form.elements.name.value.trim(), text = msg.value.trim();
    status.className = 'gb-status';
    if (name.length < 2) return show('error', T('Adını yaz (en az 2 karakter).'));
    if (text.length < 3) return show('error', T('Notun biraz kısa kaldı.'));
    const btn = document.getElementById('gb-send');
    btn.disabled = true;
    try {
      const res = await fetch('php/guestbook.php', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, message: text, website: form.elements.website.value, elapsed: Date.now() - opened }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message);
      form.reset(); sync();
      show('success', T('Teşekkürler! Notun onaylandıktan sonra defterde görünecek.'));
    } catch (err) {
      show('error', `${T('Gönderilemedi:')} ${err.message || ''}`);
    } finally { btn.disabled = false; }
  });
  function show(type, text) { status.className = `gb-status ${type}`; status.textContent = text; }
})();
