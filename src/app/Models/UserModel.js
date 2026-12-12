import { DataTypes } from 'sequelize'
import sequelize from '../../database/connections/sequelize.js'

const UserModel = sequelize.define(
    'UserModel',
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },

        name: {
            type: DataTypes.TEXT,
            allowNull: false
        },

        email: {
            type: DataTypes.TEXT,
            allowNull: false,
            unique: true
        },

        // Hash bcrypt. Nunca sai nas respostas: o defaultScope abaixo omite o campo
        password: {
            type: DataTypes.TEXT,
            allowNull: false
        },

        picture: {
            type: DataTypes.TEXT,
            allowNull: true
        }
    },
    {
        tableName: 'users',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        defaultScope: {
            attributes: { exclude: ['password'] }
        },
        scopes: {
            // Só o login usa: UserModel.scope('withPassword').findOne(...)
            withPassword: {
                attributes: { include: ['password'] }
            }
        }
    }
)

export default UserModel
