# SK+ PRO SaaS — PRD

## Problema Original
Transformar o projeto SK+ PRO em uma aplicação web 100% funcional comunicando o Backend e Painel com a Extensão Chrome.

## Arquitetura Implementada

### Stack
- **Backend**: Python FastAPI + Motor (async MongoDB) + python-jose (JWT) + passlib (bcrypt) — porta 8001
- **Frontend**: React 18 + TailwindCSS + Phosphor Icons + Axios — porta 3000
- **Banco de dados**: MongoDB (migrado de SQLite, estrutura mantida)
- **Extensão**: Chrome Extension MV3 (pré-existente, comunica com o mesmo backend)

### Estrutura do Banco (MongoDB)
- `users` — id, nome, email, senha_hash, role (admin|lider), chave_extensao, ativo, created_at, updated_at
- `contas_skokka` — id, label, lider_id, ativa, created_at
- `modelos_cache` — modelo, conta_id, quantidade_anuncios, numero_atual, numero_antigo, links_edicao, ultima_atualizacao
- `tarefas` — id, tipo, modelo, conta_id, lider_id, status, numero_novo, numero_antigo, resultado, created_at, updated_at, completed_at
- `logs_atividade` — lider_id, conta_id, acao, detalhes, created_at

### Admin Padrão (seedado automaticamente)
- Email: `admin@skplus.com.br`
- Senha: `admin123`

## Rotas da API (Backend)

### Auth
- `POST /api/auth/login` — login email/senha → JWT
- `POST /api/auth/extensao` — login via chave → JWT + contas (para extensão)
- `GET /api/auth/me` — dados do usuário logado

### Usuários (admin)
- `GET /api/users` — listar todos
- `POST /api/users` — criar líder
- `PUT /api/users/{id}` — editar
- `POST /api/users/{id}/activate` — ativar
- `POST /api/users/{id}/deactivate` — desativar
- `POST /api/users/{id}/reset-key` — resetar chave de extensão

### Contas Skokka (admin)
- `GET /api/contas` — listar (admin: todas | líder: as suas)
- `POST /api/contas` — criar
- `PUT /api/contas/{id}` — editar
- `POST /api/contas/{id}/deactivate` — desativar

### Modelos Cache
- `GET /api/modelos?conta_id=...` — listar por conta
- `GET /api/modelos/{modelo}?conta_id=...` — buscar modelo
- `POST /api/modelos` — criar/atualizar (upsert)

### Tarefas
- `GET /api/tarefas` — listar (filtros: conta_id, status, lider_id)
- `POST /api/tarefas` — criar tarefa (mapeamento | trocar)
- `GET /api/tarefas/pending?conta_id=...` — buscar próxima pendente (extensão)
- `PATCH /api/tarefas/{id}/status` — atualizar status + resultado

### Logs
- `GET /api/logs` — listar (filtros: conta_id, acao)
- `POST /api/logs` — registrar atividade

### Dashboard
- `GET /api/dashboard` — métricas (trocas_hoje, mapeamentos_hoje, pendentes, erros, total_contas, total_modelos)

## Páginas do Painel Web

| Página | Rota | Roles |
|--------|------|-------|
| Login | /login | Público |
| Dashboard | / | Admin + Líder |
| Tarefas | /tarefas | Admin + Líder |
| Contas | /contas | Admin + Líder |
| Logs | /logs | Admin + Líder |
| Configurações | /settings | Admin + Líder |
| Usuários | /users | Admin apenas |

## O que foi implementado (2026-03-27)
- [x] Backend Python/FastAPI completo com todas as rotas migradas do Node.js
- [x] MongoDB substituindo SQLite (mesma estrutura de dados)
- [x] JWT authentication (email/senha + chave de extensão)
- [x] Painel React com todas as 7 páginas funcionais
- [x] Sidebar com controle de role (admin vs líder)
- [x] CRUD de usuários com chave de extensão
- [x] CRUD de contas Skokka
- [x] Criação e monitoramento de tarefas em tempo real (auto-refresh 6s)
- [x] Histórico de logs com filtros
- [x] Página de configurações com URL da API e chave de extensão
- [x] Seed automático do admin no startup
- [x] Testes: 100% frontend, 92% backend

## Backlog / Próximas Features

### P0 (Crítico)
- [ ] Atualizar URL da extensão Chrome para apontar para o backend deployado

### P1 (Alta prioridade)
- [ ] Trocar senha pelo próprio usuário
- [ ] Paginação nas tabelas (tarefas, logs)
- [ ] Filtros avançados em tarefas (por data, tipo, conta)

### P2 (Melhorias)
- [ ] Notificações em tempo real (WebSocket/SSE) para status de tarefas
- [ ] Dashboard com gráficos históricos (Chart.js)
- [ ] Export de logs em CSV
- [ ] Dark/light mode toggle
- [ ] Configuração de URL da API dentro do painel (para a extensão)

## Credenciais de Acesso
- **Admin**: admin@skplus.com.br / admin123
- **URL Backend**: https://4582c9c0-f6df-43eb-8982-3277f27f7637.preview.emergentagent.com
