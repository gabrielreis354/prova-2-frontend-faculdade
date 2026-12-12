export async function up(db) {
  await db.query(`
    CREATE TABLE courses (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      professor VARCHAR(255) NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `)
}

export async function down(db) {
  await db.query(`DROP TABLE courses`)
}
