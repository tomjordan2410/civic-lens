import type { RequestHandler } from "express";
let customHeaders: RequestHandler = (req, res, next) => {
	res.setHeader("X-Powered-By", ".NET")
	res.setHeader("Access-Control-Allow-Origin", "http://localhost:5173")

	next()
}

export default customHeaders