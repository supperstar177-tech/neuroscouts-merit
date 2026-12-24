<?php
// Checks an unlock code. Codes and deck keys live outside the public folder.
header('Content-Type: application/json'); header('Cache-Control: no-store'); header('X-Content-Type-Options: nosniff');
function out($a) { echo json_encode($a); exit; }
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') { http_response_code(405); out(['err' => 'post']); }
$dir = preg_replace('#/public_html(/.*)?$#', '', __DIR__); // one level above the public folder
$db = json_decode((string) @file_get_contents("$dir/df-codes.json"), true);
define('DF', 1); $decks = require __DIR__ . '/decks.php';
if (!$db || empty($db['master']) || !$decks) { http_response_code(503); out(['err' => 'down']); }
$in = json_decode((string) file_get_contents('php://input', false, null, 0, 2000), true);
$code = is_array($in) && is_string($in['code'] ?? null) ? substr(preg_replace('/[^a-z0-9]/', '', strtolower($in['code'])), 0, 80) : '';
if ($code === '') out(['err' => 'none']);
if ((isset($decks[$code]) && $code !== 'deckclub') || preg_match('/^deckclub\d{4}$/', $code)) out(['err' => 'old']);
$base = substr($code, 0, -6); $num = substr($code, -6);
if (!preg_match('/\d{6}$/', $code) || !isset($decks[$base], $db['codes'][$base])) { usleep(300000); out(['err' => 'none']); }
// Wrong numbers are counted per deck per day, so guessing would take years
$f = @fopen("$dir/df-tries.json", 'c+'); if (!$f || !flock($f, LOCK_EX)) { http_response_code(503); out(['err' => 'down']); }
$t = json_decode((string) stream_get_contents($f), true); $day = gmdate('Y-m-d');
if (!is_array($t) || ($t['day'] ?? '') !== $day) $t = ['day' => $day, 'n' => []];
if (($t['n'][$base] ?? 0) >= 300) out(['err' => 'busy']);
$hit = hash_equals($db['codes'][$base], $num) ? $decks[$base] : null;
if (!$hit) { $t['n'][$base] = ($t['n'][$base] ?? 0) + 1; rewind($f); ftruncate($f, 0); fwrite($f, json_encode($t)); fflush($f); flock($f, LOCK_UN); usleep(300000); out(['err' => 'none']); }
flock($f, LOCK_UN);
// Deck Club: only hand over decks that have arrived (up to 14 hours early, so it's midnight where they are)
$max = gmdate('Y-m-d', time() + 50400); $today = is_string($in['day'] ?? null) && preg_match('/^\d{4}-\d\d-\d\d$/', $in['day']) ? min($in['day'], $max) : gmdate('Y-m-d');
$due = []; $next = null;
foreach ($hit['items'] as $x) { $x['key'] = hash_hmac('sha256', $x['id'], hex2bin($db['master'])); if (empty($x['from']) || $x['from'] <= $today) $due[] = $x; elseif (!$next) $next = $x['from']; }
out(['ok' => true, 'club' => $hit['club'], 'items' => $due, 'next' => $next]);
