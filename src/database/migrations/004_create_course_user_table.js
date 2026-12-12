// Pivô da relação N×N usuário ↔ curso (a matrícula). Um par (usuário, curso) só existe uma vez.
export async function up(db) {
  await db.query(`
    CREATE TABLE course_user (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (user_id, course_id)
    )
  `)
}

export async function down(db) {
  await db.query(`DROP TABLE course_user`)
}
