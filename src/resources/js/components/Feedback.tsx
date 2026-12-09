type LoadingProps = { label?: string }

export const Loading = ({ label = "Carregando..." }: LoadingProps) => (
    <div className="d-flex align-items-center gap-2 text-secondary my-3" role="status">
        <span className="spinner-border spinner-border-sm" aria-hidden="true" />
        <span>{label}</span>
    </div>
)

type MessageProps = { message: string }

export const ErrorMessage = ({ message }: MessageProps) => {
    if (!message) return null

    return (
        <div className="alert alert-danger py-2" role="alert">
            <i className="fa-solid fa-circle-exclamation me-2" />{message}
        </div>
    )
}

export const SuccessMessage = ({ message }: MessageProps) => {
    if (!message) return null

    return (
        <div className="alert alert-success py-2" role="status">
            <i className="fa-solid fa-circle-check me-2" />{message}
        </div>
    )
}
