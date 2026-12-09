import { useEffect, useState } from "react"
import { myAddressApi } from "../api/createCrudApi"
import { CrudManager } from "../components/CrudManager"
import type { FieldConfig } from "../components/EntityForm"
import { Page } from "../components/Page"
import type { Column } from "../components/Table"
import type { Address, AddressCreate } from "../types/models"
import { getErrorMessage } from "../utils/getErrorMessage"
import { mountPage } from "../utils/mountPage"

const EMPTY_ADDRESS: AddressCreate = { name: "", district: "", city: "" }

const FIELDS: FieldConfig<AddressCreate>[] = [
    { name: "name", label: "Rua e número", placeholder: "Rua das Flores, 123" },
    { name: "district", label: "Bairro" },
    { name: "city", label: "Cidade" },
]

const COLUMNS: Column<Address>[] = [
    { header: "Endereço", render: ({ name }) => name },
    { header: "Bairro", render: ({ district }) => district },
    { header: "Cidade", render: ({ city }) => city },
]

const toForm = ({ name, district, city }: Address): AddressCreate => ({ name, district, city })

// V5: meus endereços (1×N). A lista mora AQUI (pai); o form e a tabela são filhos via props tipadas
const AddressesView = () => {
    const [addresses, setAddresses] = useState<Address[]>([])
    const [isLoading, setIsLoading] = useState<boolean>(true)
    const [error, setError] = useState<string>("")

    useEffect(() => {
        const load = async () => {
            try {
                setAddresses(await myAddressApi.listAll())
            } catch (err) {
                setError(getErrorMessage(err, "Não foi possível carregar os endereços."))
            }
            setIsLoading(false)
        }

        load()
    }, [])

    const handleCreate = async (values: AddressCreate) => {
        const created = await myAddressApi.create(values)
        setAddresses((current) => [...current, created])
    }

    const handleUpdate = async (id: number, values: AddressCreate) => {
        const updated = await myAddressApi.update(id, values)
        setAddresses((current) => current.map((address) => (address.id === id ? { ...address, ...updated } : address)))
    }

    const handleRemove = async (id: number) => {
        await myAddressApi.remove(id)
        setAddresses((current) => current.filter((address) => address.id !== id))
    }

    return (
        <CrudManager<Address, AddressCreate>
            rows={addresses}
            isLoading={isLoading}
            loadError={error}
            columns={COLUMNS}
            fields={FIELDS}
            emptyValues={EMPTY_ADDRESS}
            emptyText="Você ainda não cadastrou endereços."
            toForm={toForm}
            onCreate={handleCreate}
            onUpdate={handleUpdate}
            onRemove={handleRemove}
        />
    )
}

mountPage(<Page title="Meus endereços"><AddressesView /></Page>)
