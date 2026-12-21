-- =====================================================
-- Tic-Tac-Toe Online — MySQL schema
-- Import via phpMyAdmin or:  mysql -u root -p < database.sql
-- =====================================================

CREATE DATABASE IF NOT EXISTS tictactoe_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE tictactoe_db;

CREATE TABLE IF NOT EXISTS players (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(50)  NOT NULL,
  photo      VARCHAR(255) DEFAULT NULL,      -- relative path, e.g. uploads/abc123.png
  wins       INT UNSIGNED NOT NULL DEFAULT 0,
  losses     INT UNSIGNED NOT NULL DEFAULT 0,
  draws      INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
                                ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_player_name (name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS matches (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  player1_id  INT UNSIGNED NOT NULL,
  player2_id  INT UNSIGNED NOT NULL,
  winner_id   INT UNSIGNED DEFAULT NULL,     -- NULL = draw
  moves       INT UNSIGNED NOT NULL DEFAULT 0,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_m_p1 FOREIGN KEY (player1_id) REFERENCES players(id) ON DELETE CASCADE,
  CONSTRAINT fk_m_p2 FOREIGN KEY (player2_id) REFERENCES players(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Optional sample leaderboard view
CREATE OR REPLACE VIEW leaderboard AS
SELECT id, name, photo, wins, losses, draws,
       (wins + losses + draws) AS played
FROM players
ORDER BY wins DESC, draws DESC, losses ASC;
