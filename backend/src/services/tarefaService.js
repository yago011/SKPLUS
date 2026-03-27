const { v4: uuidv4 } = require('uuid');
const db = require('../db');

async function create({ tipo, modelo, conta_id, numero_novo, numero_antigo }, user) {
  // Verify lider has access to conta
  if (user.role !== 'admin') {
    const conta = await db.get('SELECT * FROM contas_skokka WHERE id = ? AND lider_id = ?', [conta_id, user.id]);
    if (!conta) throw Object.assign(new Error('Acesso negado a esta conta'), { status: 403 });
  }

  const id = uuidv4();
  await db.run(
    `INSERT INTO tarefas (id, tipo, modelo, conta_id, lider_id, numero_novo, numero_antigo) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, tipo, modelo, conta_id, user.id, numero_novo || null, numero_antigo || null]
  );

  return db.get('SELECT * FROM tarefas WHERE id = ?', [id]);
}

async function getPending(conta_id, user) {
  // Verify access
  if (user.role !== 'admin') {
    const conta = await db.get('SELECT * FROM contas_skokka WHERE id = ? AND lider_id = ?', [conta_id, user.id]);
    if (!conta) throw Object.assign(new Error('Acesso negado a esta conta'), { status: 403 });
  }

  // Atomically get and mark as processing
  const tarefa = await db.get(
    `SELECT * FROM tarefas WHERE conta_id = ? AND status = 'pendente' ORDER BY created_at ASC LIMIT 1`,
    [conta_id]
  );

  if (tarefa) {
    await db.run(
      `UPDATE tarefas SET status = 'processando', updated_at = datetime('now') WHERE id = ?`,
      [tarefa.id]
    );
    tarefa.status = 'processando';
  }

  return tarefa || null;
}

async function updateStatus(id, { status, resultado }) {
  const tarefa = await db.get('SELECT * FROM tarefas WHERE id = ?', [id]);
  if (!tarefa) throw Object.assign(new Error('Tarefa não encontrada'), { status: 404 });

  const completed_at = (status === 'concluida' || status === 'erro') ? "datetime('now')" : null;

  if (completed_at) {
    await db.run(
      `UPDATE tarefas SET status = ?, resultado = ?, updated_at = datetime('now'), completed_at = datetime('now') WHERE id = ?`,
      [status, resultado ? JSON.stringify(resultado) : null, id]
    );
  } else {
    await db.run(
      `UPDATE tarefas SET status = ?, resultado = ?, updated_at = datetime('now') WHERE id = ?`,
      [status, resultado ? JSON.stringify(resultado) : null, id]
    );
  }

  return db.get('SELECT * FROM tarefas WHERE id = ?', [id]);
}

async function list({ conta_id, status, lider_id, limit = 50, offset = 0 }, user) {
  let sql = 'SELECT t.*, u.nome as lider_nome FROM tarefas t LEFT JOIN users u ON t.lider_id = u.id WHERE 1=1';
  const params = [];

  if (user.role !== 'admin') {
    sql += ' AND t.lider_id = ?';
    params.push(user.id);
  } else if (lider_id) {
    sql += ' AND t.lider_id = ?';
    params.push(lider_id);
  }

  if (conta_id) { sql += ' AND t.conta_id = ?'; params.push(conta_id); }
  if (status) { sql += ' AND t.status = ?'; params.push(status); }

  sql += ' ORDER BY t.created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), parseInt(offset));

  return db.all(sql, params);
}

module.exports = { create, getPending, updateStatus, list };
