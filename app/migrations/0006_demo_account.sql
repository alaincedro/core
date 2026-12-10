-- Isolated demo identity; it has no Pro privileges or shared customer workspace.
INSERT OR IGNORE INTO users (id, email, password_hash, email_verified, plan)
VALUES ('demo-account-alain', 'alain@demo.invalid', 'pbkdf2-sha256$120000$bfSNk96Kl1eJorKcDMPrSg$oB9IW-8UdgqGTXxyagdBjyXG_Nxz11Q1OUMgZTqwTqs', 1, 'demo');
