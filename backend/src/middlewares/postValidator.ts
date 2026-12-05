import type { RequestHandler } from "express";
const postValidator: RequestHandler = (req, res, next) => {
    const { title, description } = req.body || {}
    const isUpdate = req.method === "PUT"
    const isValidField = (value: unknown) => {
        if (isUpdate && value === undefined) return true
        return typeof value === "string" && value.trim().length > 0
    }

    if (!isValidField(title) || !isValidField(description)) {
        return res.status(400).json({
            message: "All posts require a title and description. Please try again."
        })
    }
    next()
}

export default postValidator
