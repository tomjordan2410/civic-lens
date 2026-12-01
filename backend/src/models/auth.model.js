const { db, DataTypes } = require("../db")

const User = db.define("user", {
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

module.exports = { User }
