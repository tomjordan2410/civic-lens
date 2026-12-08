import "./src/environment";
import express from "express"
import cors from "cors"
const app = express()
import authRoutes from "./src/routes/auth.routes.js"
import routes from "./src/routes/api.routes.js"
import headers from "./src/middlewares/headers.js"
import authValidator from "./src/middlewares/authValidator.js"
import validateRoutes from "./src/middlewares/validate.js"
import errorHandler from "./src/middlewares/errorHandler.js"
import { User } from "./src/models/auth.model.js"
import { Issues } from "./src/models/api.model.js"
import rateLimiter from "./src/middlewares/rateLimiter.js"
import { Vote } from "./src/models/vote.model.js"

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
app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
});
app.use("/api", authValidator, authRoutes)
app.use("/api", validateRoutes, routes)
app.use(errorHandler)


export default app
