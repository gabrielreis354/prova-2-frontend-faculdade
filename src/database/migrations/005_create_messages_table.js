// Mensagens do chat: a sala é um curso. Quem grava é o SaveMessageJob (fila save-message), não o websocket.
export async function up(db) {
  await db.query(`
    CREATE TABLE messages (
      id SERIAL PRIMARY KEY,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      text TEXT NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `)
}

export async function down(db) {
  await db.query(`DROP TABLE messages`)
}
