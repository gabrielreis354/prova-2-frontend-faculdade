import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import UserElasticService from '../Services/UserElasticService.js'

export default createTool({
    name: 'buscar_usuarios',
    description:
        'Busca alunos da faculdade por nome ou e-mail, tolerando erro de digitação e nome incompleto. ' +
        'Use quando a pergunta citar uma pessoa: "existe algum aluno chamado...", "qual é o e-mail de...", "quem se chama parecido com...". ' +
        'NÃO use para cursos ou professores (use listar_cursos) nem para o que foi dito no chat (use ultimas_mensagens_da_sala). ' +
        'Devolve o total encontrado e, de cada aluno, id, nome e e-mail, do mais parecido para o menos parecido.',
    input: {
        termo: z.string().trim().min(1).max(100).describe('Nome, parte do nome ou e-mail do aluno. Ex.: "alice", "souza".'),
        limite: z.number().int().min(1).max(50).default(10).describe('Quantos alunos devolver (1 a 50). Padrão: 10.')
    },
    handle: async ({ termo, limite }) => {
        const { total, data } = await UserElasticService.search(termo, { page: 1, limit: limite })

        return { total, alunos: data.map(({ id, name, email }) => ({ id, nome: name, email })) }
    }
})
