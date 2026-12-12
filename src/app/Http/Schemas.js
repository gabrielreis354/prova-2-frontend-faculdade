import { z } from 'zod'

/** Validação da entrada HTTP. Campo que não está no schema (id, picture, user_id...) é descartado. */
export const idSchema = z.coerce.number({ error: 'Id inválido' }).int('Id inválido').positive('Id inválido')

export const loginSchema = z.object({
    email: z.string().min(1, 'Informe o e-mail'),
    password: z.string().min(1, 'Informe a senha')
})

export const searchSchema = z.object({
    q: z.string({ error: 'Informe o termo da busca em "q"' }).trim().min(1, 'Informe o termo da busca em "q"').max(100, 'Termo de busca longo demais')
})

export const createUserSchema = z.object({
    name: z.string().trim().min(1, 'Informe o nome'),
    email: z.string().trim().pipe(z.email('E-mail inválido')),
    password: z.string().min(6, 'A senha precisa de ao menos 6 caracteres')
})

export const updateUserSchema = createUserSchema.partial()

export const addressSchema = z.object({
    name: z.string().trim().min(1, 'Informe o nome do endereço'),
    district: z.string().trim().min(1, 'Informe o bairro'),
    city: z.string().trim().min(1, 'Informe a cidade')
})

export const updateAddressSchema = addressSchema.partial()

export const courseSchema = z.object({
    name: z.string().trim().min(1, 'Informe o nome do curso'),
    professor: z.string().trim().min(1, 'Informe o professor')
})

export const updateCourseSchema = courseSchema.partial()

export const enrollSchema = z.object({
    courseIds: z.array(idSchema)
})
