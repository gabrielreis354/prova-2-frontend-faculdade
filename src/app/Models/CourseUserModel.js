import { DataTypes } from 'sequelize'
import sequelize from '../../database/connections/sequelize.js'

// Pivô da N×N usuário ↔ curso (a matrícula)
const CourseUserModel = sequelize.define(
    'CourseUserModel',
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },

        user_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },

        course_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        }
    },
    {
        tableName: 'course_user',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false
    }
)

export default CourseUserModel
