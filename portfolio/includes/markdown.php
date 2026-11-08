<?php
/**
 * includes/markdown.php — güvenli, küçük Markdown çevirici
 * Önce tüm HTML kaçışlanır, sonra Markdown işaretleri etikete çevrilir;
 * yani yazıya gömülen <script> vb. asla çalışmaz.
 *
 * Desteklenenler: # başlıklar, **kalın**, *italik*, `kod`, ```kod bloğu```,
 * [bağlantı](https://…), ![görsel](uploads/…), - liste, 1. liste, > alıntı, --- çizgi
 */

function md(string $text): string {
    $text = str_replace("\r", '', trim($text));
    if ($text === '') return '';

    // Kod bloklarını ayır (içleri işlenmesin)
    $blocks = [];
    $text = preg_replace_callback('/```[a-z0-9]*\n(.*?)```/s', function ($m) use (&$blocks) {
        $blocks[] = '<pre><code>' . htmlspecialchars(rtrim($m[1]), ENT_QUOTES, 'UTF-8') . '</code></pre>';
        return "\x00" . (count($blocks) - 1) . "\x00";
    }, $text);

    $out = [];
    foreach (preg_split('/\n{2,}/', $text) as $chunk) {
        $chunk = trim($chunk, " \t\n");   // varsayılan trim() kod bloğu işaretini (\x00) da siler
        if ($chunk === '') continue;
        if (preg_match("/^\x00(\d+)\x00$/", $chunk, $m)) { $out[] = $blocks[(int)$m[1]]; continue; }
        if (preg_match('/^(-{3,}|\*{3,})$/', $chunk)) { $out[] = '<hr>'; continue; }
        if (preg_match('/^(#{1,4})\s+(.+)$/', $chunk, $m) && !str_contains($chunk, "\n")) {
            $lvl = strlen($m[1]) + 1;   // # → h2 (sayfada h1 zaten başlık)
            $out[] = "<h$lvl>" . mdInline($m[2]) . "</h$lvl>";
            continue;
        }
        $lines = explode("\n", $chunk);
        if (preg_match('/^[-*]\s+/', $lines[0])) {
            $out[] = '<ul>' . implode('', array_map(fn($l) => '<li>' . mdInline(preg_replace('/^[-*]\s+/', '', $l)) . '</li>', $lines)) . '</ul>';
            continue;
        }
        if (preg_match('/^\d+[.)]\s+/', $lines[0])) {
            $out[] = '<ol>' . implode('', array_map(fn($l) => '<li>' . mdInline(preg_replace('/^\d+[.)]\s+/', '', $l)) . '</li>', $lines)) . '</ol>';
            continue;
        }
        if (str_starts_with($lines[0], '>')) {
            $out[] = '<blockquote>' . implode('<br>', array_map(fn($l) => mdInline(ltrim(substr($l, 1))), $lines)) . '</blockquote>';
            continue;
        }
        $out[] = '<p>' . implode('<br>', array_map('mdInline', $lines)) . '</p>';
    }
    return implode("\n", $out);
}

function mdInline(string $s): string {
    $s = htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
    $code = [];
    $s = preg_replace_callback('/`([^`]+)`/', function ($m) use (&$code) {
        $code[] = '<code>' . $m[1] . '</code>';
        return "\x01" . (count($code) - 1) . "\x01";
    }, $s);
    // Görsel ve bağlantı: yalnızca http(s) ya da site içi göreli yollar
    $safe = fn($u) => preg_match('~^(https?://|/|[a-z0-9_.\-/]+$|#)~i', html_entity_decode($u)) && !preg_match('~^\s*(javascript|data|vbscript):~i', html_entity_decode($u));
    $s = preg_replace_callback('/!\[([^\]]*)\]\(([^)\s]+)\)/', fn($m) => $safe($m[2]) ? '<img src="' . $m[2] . '" alt="' . $m[1] . '" loading="lazy">' : $m[0], $s);
    $s = preg_replace_callback('/\[([^\]]+)\]\(([^)\s]+)\)/', function ($m) use ($safe) {
        if (!$safe($m[2])) return $m[1];
        $ext = preg_match('~^https?://~i', $m[2]) ? ' target="_blank" rel="noopener"' : '';
        return '<a href="' . $m[2] . '"' . $ext . '>' . $m[1] . '</a>';
    }, $s);
    $s = preg_replace('/\*\*(.+?)\*\*/', '<strong>$1</strong>', $s);
    $s = preg_replace('/(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])/', '<em>$1</em>', $s);
    return preg_replace_callback("/\x01(\d+)\x01/", fn($m) => $code[(int)$m[1]], $s);
}

/** Markdown'dan düz metin özet (meta description, kartlar için) */
function mdExcerpt(string $text, int $len = 160): string {
    $plain = preg_replace(['/```.*?```/s', '/!\[[^\]]*\]\([^)]*\)/', '/\[([^\]]+)\]\([^)]*\)/', '/[#>*`_-]+/', '/\s+/'], ['', '', '$1', '', ' '], $text);
    $plain = trim($plain);
    return mb_strlen($plain) > $len ? rtrim(mb_substr($plain, 0, $len - 1)) . '…' : $plain;
}
