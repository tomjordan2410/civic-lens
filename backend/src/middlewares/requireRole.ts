import type { RequestHandler } from "express";
import type { Role } from "../types";
let requireRole = (...allowedRoles: Role[]): RequestHandler => {
	return (req, res, next) => {
		if (!allowedRoles.includes(req.user.role)) {
			return res.status(403).json({
				message: "Forbidden"
			})
		}

		next()
	}
}

export default requireRole