import type { Response } from "express";
function sendNotFound(res: Response) {
    return res.status(404).json({ message: "Issue not found" })
}

export default sendNotFound