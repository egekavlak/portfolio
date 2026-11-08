<?php
/**
 * php/track.php — ziyaret istatistiği (herkese açık, çerezsiz)
 * Gövde: { type: "pageview"|"tool_use"|"cv_download"|"cvmaker_pdf"|"cv_share", ref: "…" }
 * IP adresi saklanmaz; ayrıntı için includes/helpers.php → trackEvent().
 */
header('Content-Type: application/json; charset=utf-8');
require_once '../includes/helpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); exit('{}'); }

$b    = json_decode(file_get_contents('php://input'), true) ?: [];
$type = (string)($b['type'] ?? '');
$ref  = preg_replace('/[^a-z0-9_\-]/i', '', (string)($b['ref'] ?? ''));

// Proje/yazı görüntülenmesi sunucuda sayılır; buradan yalnızca istemci olayları kabul edilir
if (in_array($type, ['pageview', 'tool_use', 'cv_download', 'cvmaker_pdf', 'cv_share'], true)) {
    trackEvent($type, $ref);
}
echo '{"success":true}';
