import AddressService from '../../../Services/AddressService.js'
import { idSchema } from '../../Schemas.js'

export default async function DeleteMyAddressController(request, response) {
    await AddressService.remove(request.userId, idSchema.parse(request.params.id))

    return response.status(204).end()
}
