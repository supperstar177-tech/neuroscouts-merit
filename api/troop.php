<?php
/* Side Quest Scouts: anonymous Troop counter.
   Stores only numbers (monthly and all-time punch totals). No names, no text, no accounts.
   IP addresses are never stored: rate limiting uses a salted hash that rotates daily. */
header('Content-Type: application/json');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

$dir = __DIR__ . '/../../../sqs-data';           // outside the public web folder
if (!is_dir($dir)) { @mkdir($dir, 0700, true); }
$file = $dir . '/troop.json';
$GOAL = 2000;                                      // monthly Troop goal
$MAX_PER_REQUEST = 5;
$MAX_PER_HOUR = 120;                               // per device, generous for real use

$month = gmdate('Y-m');
$fh = fopen($file, 'c+');
if (!$fh) { http_response_code(500); echo '{"error":"storage"}'; exit; }
flock($fh, LOCK_EX);
$raw = stream_get_contents($fh);
$d = $raw ? json_decode($raw, true) : null;
if (!is_array($d)) $d = ['months' => [], 'allTime' => 0, 'rl' => [], 'salt' => '', 'saltDay' => ''];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $body = json_decode(file_get_contents('php://input'), true);
  $n = isset($body['n']) ? intval($body['n']) : 0;
  if ($n < 1 || $n > $MAX_PER_REQUEST) { flock($fh, LOCK_UN); fclose($fh); http_response_code(400); echo '{"error":"bad"}'; exit; }
  $day = gmdate('Y-m-d');
  if ($d['saltDay'] !== $day) { $d['salt'] = bin2hex(random_bytes(16)); $d['saltDay'] = $day; $d['rl'] = []; }
  $who = substr(hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . $d['salt']), 0, 16);
  $hour = gmdate('H');
  $k = $who . $hour;
  $used = $d['rl'][$k] ?? 0;
  if ($used + $n > $MAX_PER_HOUR) { flock($fh, LOCK_UN); fclose($fh); http_response_code(429); echo '{"error":"slow down"}'; exit; }
  $d['rl'][$k] = $used + $n;
  $d['months'][$month] = ($d['months'][$month] ?? 0) + $n;
  $d['allTime'] += $n;
  ftruncate($fh, 0); rewind($fh); fwrite($fh, json_encode($d)); fflush($fh);
}
flock($fh, LOCK_UN); fclose($fh);
echo json_encode(['month' => $month, 'monthTotal' => $d['months'][$month] ?? 0, 'allTime' => $d['allTime'], 'goal' => $GOAL]);
