import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

/**
 * Lê app/Jobs e devolve um mapa: nome do Job → handle.
 * O entrypoint não conhece nenhum Job; Job novo = arquivo novo na pasta.
 */
export default async function loadJobs(jobsPath) {
    const files = await fs.readdir(jobsPath)
    const jobs = {}

    for (const file of files) {
        if (!file.endsWith('.js')) {
            continue
        }

        const jobModule = await import(pathToFileURL(path.join(jobsPath, file)).href)
        const job = jobModule.default

        if (!job || typeof job.handle !== 'function') {
            continue
        }

        if (jobs[job.name]) {
            throw new Error(`Job duplicado: ${job.name} (${file})`)
        }

        jobs[job.name] = job.handle
    }

    return jobs
}
