import UserModel from '../app/Models/UserModel.js'
import AddressModel from '../app/Models/AddressModel.js'
import CourseModel from '../app/Models/CourseModel.js'
import CourseUserModel from '../app/Models/CourseUserModel.js'
import MessageModel from '../app/Models/MessageModel.js'

export default function initRelations() {
    // 1×N: um usuário tem vários endereços
    UserModel.hasMany(AddressModel, { foreignKey: 'user_id', as: 'addresses' })
    AddressModel.belongsTo(UserModel, { foreignKey: 'user_id', as: 'user' })

    // N×N: usuário ↔ curso, pela pivô course_user (a matrícula)
    UserModel.belongsToMany(CourseModel, {
        through: CourseUserModel,
        foreignKey: 'user_id',
        otherKey: 'course_id',
        as: 'courses'
    })
    CourseModel.belongsToMany(UserModel, {
        through: CourseUserModel,
        foreignKey: 'course_id',
        otherKey: 'user_id',
        as: 'students'
    })

    // Chat: a mensagem pertence a um usuário (autor) e a um curso (sala)
    MessageModel.belongsTo(UserModel, { foreignKey: 'user_id', as: 'author' })
    MessageModel.belongsTo(CourseModel, { foreignKey: 'course_id', as: 'course' })
    CourseModel.hasMany(MessageModel, { foreignKey: 'course_id', as: 'messages' })
}
