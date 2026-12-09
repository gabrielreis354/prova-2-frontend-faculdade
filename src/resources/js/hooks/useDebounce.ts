import { useEffect, useState } from "react"

/** Devolve o valor só depois de `delay` ms sem mudanças (a limpeza cancela o timer anterior). */
export const useDebounce = <T>(value: T, delay = 300): T => {
    const [debouncedValue, setDebouncedValue] = useState<T>(value)

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedValue(value), delay)
        return () => clearTimeout(timer)
    }, [value, delay])

    return debouncedValue
}
