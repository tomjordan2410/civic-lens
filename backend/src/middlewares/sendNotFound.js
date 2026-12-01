function sendNotFound(res) {
    return res.status(404).json({ message: "Issue not found" })
}

module.exports = sendNotFound