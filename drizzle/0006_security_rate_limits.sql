CREATE TABLE `security_rate_limits` (
  `key_hash` text PRIMARY KEY NOT NULL,
  `window_start` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `attempts` integer DEFAULT 1 NOT NULL
);
