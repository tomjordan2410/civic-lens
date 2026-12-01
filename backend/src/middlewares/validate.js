const jwt = require("jsonwebtoken")
const JWT_KEY = process.env.JWT_KEY
const { User } = require("../models/auth.model")

let validateSession = (req, res, next) => {
	if (req.method === "OPTIONS") {
		return next()
	}

	if (!req.headers.authorization) {
		return res
		.set("WWW-Authenticate", "Bearer")
		.status(401).json({
			message: "Invalid or expired session. Please log in again."
		})
	}

	let authToken = req.headers.authorization.includes("Bearer")
		? req.headers.authorization.split(" ")[1]
		: req.headers.authorization

	jwt.verify(authToken, JWT_KEY, async (err, payload) => {
		if (err) {
			console.error(err)
			return res
			.set("WWW-Authenticate", "Bearer")
			.status(401).json({
				message: "Invalid or expired session. Please log in again."
			})
		}

		try {
    const user = await User.findByPk(payload.id)

    if (!user) {
        return res
		.set("WWW-Authenticate", "Bearer")
		.status(401).json({
            message: "Invalid or expired session. Please log in again."
        })
    }

    req.user = user
    return next()
	} catch (error) {
		return next(error)
	}
	})
}

module.exports = validateSession
