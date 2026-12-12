import AddressService from '../../../Services/AddressService.js'
import { addressSchema } from '../../Schemas.js'

export default async function CreateMyAddressController(request, response) {
    const address = await AddressService.create(request.userId, addressSchema.parse(request.body))

    return response.status(201).json(address)
}
