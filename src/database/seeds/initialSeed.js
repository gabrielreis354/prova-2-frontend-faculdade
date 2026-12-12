import bcrypt from 'bcrypt'

// Usuário de teste do README (login conhecido)
const TEST_USER = { name: 'Usuário de Teste', email: 'teste@exemplo.com', password: '123456' }

const students = [
    ['Alice Souza', 'alice.souza@example.com'],
    ['Bruno Lima', 'bruno.lima@example.com'],
    ['Carla Mendes', 'carla.mendes@example.com'],
    ['Daniel Alves', 'daniel.alves@example.com'],
    ['Elisa Rocha', 'elisa.rocha@example.com'],
    ['Fabio Cardoso', 'fabio.cardoso@example.com'],
    ['Gabriela Nunes', 'gabriela.nunes@example.com'],
    ['Henrique Barbosa', 'henrique.barbosa@example.com'],
    ['Isabela Farias', 'isabela.farias@example.com'],
    ['Joao Pereira', 'joao.pereira@example.com']
]

const courses = [
    ['Frontend', 'Luan Lourenço'],
    ['Desenvolvimento Web', 'Marina Prado'],
    ['Banco de Dados', 'Ricardo Alves'],
    ['Implantação de Servidores', 'Paula Nogueira'],
    ['Engenharia de Software', 'Carlos Menezes']
]

const addresses = [
    ['Casa', 'Centro', 'Atibaia'],
    ['Trabalho', 'Vila Mariana', 'São Paulo'],
    ['Faculdade', 'Cambuí', 'Campinas']
]

// Cada usuário entra em 2 cursos, por regra fixa: o usuário de teste (índice 0) fica em Frontend e Banco de Dados,
// e todo curso termina com mais de um aluno matriculado
const coursesOfUser = (userIndex) => [
    (userIndex % courses.length),
    ((userIndex + 2) % courses.length)
]

export default async function initialSeed(db) {
    const people = [[TEST_USER.name, TEST_USER.email, TEST_USER.password], ...students.map(([name, email]) => [name, email, 'senha123'])]
    const userIds = []

    for (const [name, email, password] of people) {
        const hash = await bcrypt.hash(password, 10)
        const { rows } = await db.query(
            `INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING id`,
            [name, email, hash]
        )
        userIds.push(rows[0].id)
    }

    const courseIds = []

    for (const [name, professor] of courses) {
        const { rows } = await db.query(
            `INSERT INTO courses (name, professor) VALUES ($1, $2) RETURNING id`,
            [name, professor]
        )
        courseIds.push(rows[0].id)
    }

    for (const [index, userId] of userIds.entries()) {
        const [name, district, city] = addresses[index % addresses.length]
        await db.query(
            `INSERT INTO addresses (user_id, name, district, city) VALUES ($1, $2, $3, $4)`,
            [userId, name, district, city]
        )
    }

    for (const [userIndex, userId] of userIds.entries()) {
        for (const courseIndex of coursesOfUser(userIndex)) {
            await db.query(
                `INSERT INTO course_user (user_id, course_id) VALUES ($1, $2)`,
                [userId, courseIds[courseIndex]]
            )
        }
    }
}
