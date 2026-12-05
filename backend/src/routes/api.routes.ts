import { Router } from "express";
const router = Router()
import { upvoteIssue } from "../controllers/vote.controller";
import postValidator from "../middlewares/postValidator"
import {
    getAllIssues,
    getIssue,
    createNewIssue, 
    updateIssue,
    deleteIssue
} from "../controllers/api.controller"

router.get("/issues", getAllIssues)

router.get("/issues/:id", getIssue)

router.post("/new", postValidator, createNewIssue)

router.post("/issues/:id/vote", upvoteIssue)

router.put("/issues/:id", postValidator, updateIssue)

router.delete("/issues/:id", deleteIssue)

export default router
