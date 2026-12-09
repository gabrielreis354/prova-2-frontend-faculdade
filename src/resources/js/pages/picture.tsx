import { useEffect, useRef, useState } from "react"
import type { ChangeEvent, FormEvent } from "react"
import { AxiosError, isCancel } from "axios"
import { getMe, getPictureBlob, uploadPicture } from "../api/meApi"
import { ErrorMessage, Loading, SuccessMessage } from "../components/Feedback"
import { Page } from "../components/Page"
import type { User } from "../types/models"
import { getErrorMessage } from "../utils/getErrorMessage"
import { mountPage } from "../utils/mountPage"

const ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "gif", "webp"]
const MAX_SIZE_MB = 5

const getExtension = (fileName: string): string => fileName.split(".").pop()?.toLowerCase() ?? ""

// Rejeita ANTES de enviar: extensão inválida ou arquivo grande demais
const validateFile = (file: File): string => {
    const extension = getExtension(file.name)
    if (!ALLOWED_EXTENSIONS.includes(extension)) return `Extensão ".${extension}" inválida. Use: ${ALLOWED_EXTENSIONS.join(", ")}.`
    if (file.size > MAX_SIZE_MB * 1024 * 1024) return `A imagem passa de ${MAX_SIZE_MB} MB.`
    return ""
}

const isNotFound = (error: unknown): boolean => error instanceof AxiosError && error.response?.status === 404

// Cria uma URL local para um blob e a revoga na limpeza (sem vazar memória)
const useObjectUrl = (blob: Blob | null): string | null => {
    const [url, setUrl] = useState<string | null>(null)

    useEffect(() => {
        if (!blob) {
            setUrl(null)
            return
        }
        const objectUrl = URL.createObjectURL(blob)
        setUrl(objectUrl)
        return () => URL.revokeObjectURL(objectUrl)
    }, [blob])

    return url
}

// V4: minha foto (preview antes de enviar, FormData no envio, foto atual via blob)
const PictureView = () => {
    const [user, setUser] = useState<User | null>(null)
    const [currentBlob, setCurrentBlob] = useState<Blob | null>(null)
    const [selectedFile, setSelectedFile] = useState<File | null>(null)
    const [reloadKey, setReloadKey] = useState<number>(0)
    const [isLoading, setIsLoading] = useState<boolean>(true)
    const [isUploading, setIsUploading] = useState<boolean>(false)
    const [error, setError] = useState<string>("")
    const [success, setSuccess] = useState<string>("")
    const fileInputRef = useRef<HTMLInputElement>(null)

    const currentUrl = useObjectUrl(currentBlob)
    const previewUrl = useObjectUrl(selectedFile)

    // Carrega o usuário e a foto atual juntos; sem foto (404) não é erro
    useEffect(() => {
        const controller = new AbortController()

        const loadPicture = async (): Promise<Blob | null> => {
            try {
                return await getPictureBlob(controller.signal)
            } catch (err) {
                if (isNotFound(err)) return null
                throw err
            }
        }

        const load = async () => {
            setIsLoading(true)
            try {
                const [me, blob] = await Promise.all([getMe(), loadPicture()])
                setUser(me)
                setCurrentBlob(me.picture ? blob : null)
            } catch (err) {
                if (isCancel(err)) return
                setError(getErrorMessage(err, "Não foi possível carregar a sua foto."))
            }
            setIsLoading(false)
        }

        load()
        return () => controller.abort()
    }, [reloadKey])

    const handleChooseFile = () => fileInputRef.current?.click()

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0] ?? null
        setError("")
        setSuccess("")

        if (!file) {
            setSelectedFile(null)
            return
        }

        const validationError = validateFile(file)
        if (validationError) {
            setError(validationError)
            setSelectedFile(null)
            event.target.value = ""
            return
        }

        setSelectedFile(file)
    }

    const handleCancel = () => {
        setSelectedFile(null)
        const input = fileInputRef.current
        if (input) input.value = ""
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (!selectedFile) {
            setError("Escolha uma imagem primeiro.")
            return
        }

        setIsUploading(true)
        setError("")
        try {
            await uploadPicture(selectedFile)
            setSuccess("Foto enviada com sucesso!")
            handleCancel()
            setReloadKey((key) => key + 1)
        } catch (err) {
            setError(getErrorMessage(err, "Não foi possível enviar a foto."))
        }
        setIsUploading(false)
    }

    return (
        <div className="row g-4">
            <section className="col-md-5">
                <h2 className="h6">Foto atual</h2>
                {isLoading && <Loading label="Carregando foto..." />}
                {!isLoading && currentUrl && <img src={currentUrl} alt={`Foto de ${user?.name ?? "usuário"}`} className="img-thumbnail" style={{ maxWidth: 240 }} />}
                {!isLoading && !currentUrl && <p className="text-secondary">{user?.picture ?? "sem foto"}</p>}
            </section>

            <form className="col-md-7 d-flex flex-column gap-3" onSubmit={handleSubmit}>
                <ErrorMessage message={error} />
                <SuccessMessage message={success} />

                <input ref={fileInputRef} type="file" accept={ALLOWED_EXTENSIONS.map((ext) => `.${ext}`).join(",")} className="d-none" onChange={handleFileChange} />

                <div className="d-flex gap-2">
                    <button type="button" className="btn btn-outline-primary" onClick={handleChooseFile} disabled={isUploading}>
                        <i className="fa-solid fa-image me-1" />Escolher imagem
                    </button>
                    {selectedFile && <button type="button" className="btn btn-outline-secondary" onClick={handleCancel} disabled={isUploading}>Cancelar</button>}
                </div>

                {previewUrl && (
                    <div>
                        <p className="small text-secondary mb-1">Preview: {selectedFile?.name}</p>
                        <img src={previewUrl} alt="Preview da nova foto" className="img-thumbnail" style={{ maxWidth: 240 }} />
                    </div>
                )}

                <div>
                    <button type="submit" className="btn btn-primary" disabled={!selectedFile || isUploading}>
                        {isUploading ? "Enviando..." : "Enviar foto"}
                    </button>
                </div>
            </form>
        </div>
    )
}

mountPage(<Page title="Minha foto"><PictureView /></Page>)
