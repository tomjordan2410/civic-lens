import type { Optional } from "sequelize";
import type { UserModel, UserAttributes } from "../types";
import { db, DataTypes } from "../db"

const User = db.define<UserModel, Optional<UserAttributes, "createdAt" | "updatedAt">>("user", {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    fullName: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: {
            notEmpty: true,
            len: [1, 100]
        }
    },
    email: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true,
        validate: {
            is: /^[a-zA-z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
        }
    },
    password: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: {
            min: 8,
        }
    },
    role: {
        type: DataTypes.ENUM("viewer", "editor", "admin"),
        allowNull: false,
        defaultValue: "viewer"
    }
},
{
    timestamps: true
}
)

export { User }
