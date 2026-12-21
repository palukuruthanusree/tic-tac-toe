<?php
/**
 * POST api/game_result.php
 * JSON: { player1_id, player2_id, winner_id (int|null), moves (int) }
 * Stores the match and updates win/loss/draw counters.
 */
declare(strict_types=1);
require __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['ok' => false, 'error' => 'POST only'], 405);
}

$in       = json_in();
$p1       = (int)($in['player1_id'] ?? 0);
$p2       = (int)($in['player2_id'] ?? 0);
$winner   = isset($in['winner_id']) && $in['winner_id'] !== null ? (int)$in['winner_id'] : null;
$moves    = max(0, min(9, (int)($in['moves'] ?? 0)));

if ($p1 <= 0 || $p2 <= 0 || $p1 === $p2) {
    json_out(['ok' => false, 'error' => 'Two distinct players are required.'], 422);
}
if ($winner !== null && !in_array($winner, [$p1, $p2], true)) {
    json_out(['ok' => false, 'error' => 'Invalid winner for this match.'], 422);
}

try {
    $db = db();
    $db->beginTransaction();

    $stmt = $db->prepare('INSERT INTO matches (player1_id, player2_id, winner_id, moves)
                          VALUES (?, ?, ?, ?)');
    $stmt->execute([$p1, $p2, $winner, $moves]);

    if ($winner === null) {
        $sql = 'UPDATE players SET draws = draws + 1 WHERE id IN (?, ?)';
        $db->prepare($sql)->execute([$p1, $p2]);
    } else {
        $loser = $winner === $p1 ? $p2 : $p1;
        $db->prepare('UPDATE players SET wins = wins + 1 WHERE id = ?')
           ->execute([$winner]);
        $db->prepare('UPDATE players SET losses = losses + 1 WHERE id = ?')
           ->execute([$loser]);
    }

    $db->commit();
    json_out(['ok' => true]);
} catch (Throwable $e) {
    if ($db->inTransaction()) { $db->rollBack(); }
    json_out(['ok' => false, 'error' => 'Could not save the result.'], 500);
}
