import type { RequestHandler } from "express";
const authValidator: RequestHandler = (req, res, next) => {

	if (req.url === "/register") {
		let { fullName, email, password } = req.body || {};

		if (typeof fullName !== "string" || !fullName.trim() || fullName.trim().length > 100) {
			return res.status(400).json({
				message: "Full name is required and must be 100 characters or fewer",
			});
		}
	
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		if (typeof email !== "string" || !emailRegex.test(email.trim())) {
			return res.status(400).json({
				message: "Valid email is required",
			});
		}
	
		if (typeof password !== "string" || password.length < 8) {
			return res.status(400).json({
				message:
					"Valid password is required. It must be 8 or more characters",
			});
		}
	}

	next()
}

export default authValidator
