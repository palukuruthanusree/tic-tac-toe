<?php
/**
 * POST api/upload.php
 * multipart/form-data fields: name, photo (file)
 * Registers or refreshes the player, stores the photo,
 * returns { ok, player: { id, name, photo } }.
 */
declare(strict_types=1);
require __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['ok' => false, 'error' => 'POST only'], 405);
}

$name = trim((string)($_POST['name'] ?? ''));
if ($name === '' || mb_strlen($name) > 50) {
    json_out(['ok' => false, 'error' => 'Player name must be 1-50 characters.'], 422);
}

$photoPath = null;

if (!empty($_FILES['photo']) && $_FILES['photo']['error'] === UPLOAD_ERR_OK) {
    $tmp  = $_FILES['photo']['tmp_name'];
    $size = (int)$_FILES['photo']['size'];

    if ($size > 2 * 1024 * 1024) {
        json_out(['ok' => false, 'error' => 'Photo must be 2 MB or smaller.'], 422);
    }

    $allowed = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif'];
    $info = @getimagesize($tmp);
    if (!$info || !isset($allowed[$info['mime']])) {
        json_out(['ok' => false, 'error' => 'Only JPG, PNG, WEBP or GIF images are allowed.'], 422);
    }

    if (!is_dir(UPLOAD_DIR)) {
        mkdir(UPLOAD_DIR, 0775, true);
    }

    $filename = bin2hex(random_bytes(8)) . '.' . $allowed[$info['mime']];
    if (!move_uploaded_file($tmp, UPLOAD_DIR . DIRECTORY_SEPARATOR . $filename)) {
        json_out(['ok' => false, 'error' => 'Could not save the uploaded photo.'], 500);
    }
    $photoPath = 'uploads/' . $filename;
}

try {
    $db = db();

    $stmt = $db->prepare('SELECT id, photo FROM players WHERE name = ?');
    $stmt->execute([$name]);
    $row = $stmt->fetch();

    if ($row) {
        if ($photoPath !== null) {
            // Remove the old photo file, then point to the new one.
            if ($row['photo']) {
                $old = dirname(__DIR__) . DIRECTORY_SEPARATOR . $row['photo'];
                if (is_file($old)) { @unlink($old); }
            }
            $upd = $db->prepare('UPDATE players SET photo = ? WHERE id = ?');
            $upd->execute([$photoPath, $row['id']]);
        } else {
            $photoPath = $row['photo'];
        }
        $playerId = (int)$row['id'];
    } else {
        $ins = $db->prepare('INSERT INTO players (name, photo) VALUES (?, ?)');
        $ins->execute([$name, $photoPath]);
        $playerId = (int)$db->lastInsertId();
    }

    json_out(['ok' => true, 'player' => [
        'id'    => $playerId,
        'name'  => $name,
        'photo' => $photoPath,
    ]]);
} catch (Throwable $e) {
    json_out(['ok' => false, 'error' => 'Server error, please try again.'], 500);
}
