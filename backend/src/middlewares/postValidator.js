function postValidator(req, res, next) {
    const { title, description } = req.body || {}
    const isUpdate = req.method === "PUT"
    const isValidField = (value) => {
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

module.exports = postValidator
