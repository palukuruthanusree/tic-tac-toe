<?php
/**
 * GET api/leaderboard.php
 * Returns the top players by wins: { ok, players: [...] }
 */
declare(strict_types=1);
require __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    json_out(['ok' => false, 'error' => 'GET only'], 405);
}

try {
    $rows = db()->query(
        'SELECT id, name, photo, wins, losses, draws,
                (wins + losses + draws) AS played
         FROM players
         ORDER BY wins DESC, draws DESC, losses ASC
         LIMIT 10'
    )->fetchAll();

    json_out(['ok' => true, 'players' => $rows]);
} catch (Throwable $e) {
    json_out(['ok' => false, 'error' => 'Could not load the leaderboard.'], 500);
}
