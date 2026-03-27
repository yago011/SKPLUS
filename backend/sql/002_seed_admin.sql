-- Cria o admin padrao (senha: admin123 — trocar em producao)
INSERT OR IGNORE INTO users (id, nome, email, senha_hash, role, ativo)
VALUES ('admin-001', 'Yago', 'admin@skplus.com.br', '$2a$10$TdGNFmdhv60qwmu4JT6TxuHbOM/Ij1VyScF.VIfCnebP61XHlkmIa', 'admin', 1);
