import type { ErrorRequestHandler } from "express";
const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
		console.error(error)
		res.status(500).json({
			message: "Internal Error Occured"
		})
}

export default errorHandler