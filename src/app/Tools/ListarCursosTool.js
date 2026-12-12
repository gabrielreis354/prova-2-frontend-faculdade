import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import CourseService from '../Services/CourseService.js'

export default createTool({
    name: 'listar_cursos',
    description:
        'Lista os cursos da faculdade com o professor de cada um, em páginas. ' +
        'Use para saber quais cursos existem, quem dá aula de quê ou para descobrir o id de um curso pelo nome. ' +
        'NÃO use para achar alunos (use buscar_usuarios) nem para ler o chat (use ultimas_mensagens_da_sala). ' +
        'Devolve o total, a próxima página (null quando acabou) e, de cada curso, id, nome e professor.',
    input: {
        pagina: z.number().int().min(1).default(1).describe('Número da página, a partir de 1. Padrão: 1.'),
        limite: z.number().int().min(1).max(50).default(20).describe('Cursos por página (1 a 50). Padrão: 20.')
    },
    handle: async ({ pagina, limite }) => {
        const { total, next, data } = await CourseService.paginate({ page: pagina, limit: limite })

        return { total, proxima: next, cursos: data.map(({ id, name, professor }) => ({ id, nome: name, professor })) }
    }
})
