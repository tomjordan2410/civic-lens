import { Sequelize, DataTypes } from "sequelize"

const db = new Sequelize(process.env.DB_URL!, {
	logging: false
})

export { db, Sequelize, DataTypes }
