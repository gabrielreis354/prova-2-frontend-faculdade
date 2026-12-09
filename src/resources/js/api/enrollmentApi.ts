import clientApi from "./_clientApi"
import type { Course, EnrollBody } from "../types/models"

// GET /me/courses: os cursos em que o usuário do token está matriculado
export const listMyCourses = async (): Promise<Course[]> => {
    const { data } = await clientApi.get<Course[]>("/me/courses")
    return data
}

// POST /me/courses: substitui as matrículas pelo array enviado
export const enroll = async (body: EnrollBody): Promise<Course[]> => {
    const { data } = await clientApi.post<Course[]>("/me/courses", body)
    return data
}

// DELETE /me/courses/:id: sai de um curso
export const unenroll = async (courseId: number): Promise<void> => {
    await clientApi.delete(`/me/courses/${courseId}`)
}
