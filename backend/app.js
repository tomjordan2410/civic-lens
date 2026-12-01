const path = require("node:path")
require("dotenv").config({
	path: [path.join(__dirname, ".env"), path.join(__dirname, "../.env")]
})
const express = require("express")
const cors = require("cors")
const app = express()
const authRoutes = require("./src/routes/auth.routes.js")
const routes = require("./src/routes/api.routes.js")
const HOST = process.env.HOST
const PORT = process.env.PORT
const { db } = require("./src/db.js")
const headers = require("./src/middlewares/headers.js")
const authValidator = require("./src/middlewares/authValidator.js")
const validateRoutes = require("./src/middlewares/validate.js")
const errorHandler = require("./src/middlewares/errorHandler.js")
const { User } = require("./src/models/auth.model.js")
const { Issues } = require("./src/models/api.model.js")
const rateLimiter = require("./src/middlewares/rateLimiter.js")
const { Vote } = require("./src/models/vote.model.js")

User.hasMany(Issues, {
    foreignKey: {
        name: "userId",
        allowNull: false
    },
    onDelete: "CASCADE"
})

Issues.belongsTo(User, {
    foreignKey: {
        name: "userId",
        allowNull: false
    },
    onDelete: "CASCADE"
})

User.hasMany(Vote, { foreignKey: "userId" });
Vote.belongsTo(User, { foreignKey: "userId" });

Issues.hasMany(Vote, {
    as: "voteRecords",
    foreignKey: "issueId",
    onDelete: "CASCADE"
});
Vote.belongsTo(Issues, { foreignKey: "issueId" });

app.use(headers)
app.use(rateLimiter)
app.use(express.json())
app.use(cors())
app.use(authValidator, authRoutes)
app.use(validateRoutes, routes)
app.use(errorHandler)

async function startServer() {
	try {
		await db.authenticate()
		await db.sync()
		console.log(`[database] running`)
		app.listen(PORT, HOST, () => {
			console.log(`[server] running on ${HOST}:${PORT}`)
		})
	} catch(err) {
		console.error(err)
		await db.close()
		process.exitCode = 1
	}
}

startServer()
