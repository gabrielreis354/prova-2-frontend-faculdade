import AddressService from '../../../Services/AddressService.js'
import { idSchema, updateAddressSchema } from '../../Schemas.js'

export default async function UpdateMyAddressController(request, response) {
    const id = idSchema.parse(request.params.id)
    const address = await AddressService.update(request.userId, id, updateAddressSchema.parse(request.body))

    return response.json(address)
}
