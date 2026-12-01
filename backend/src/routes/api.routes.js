const router = require("express").Router()
const { upvoteIssue } = require("../controllers/vote.controller");
const postValidator = require("../middlewares/postValidator")
const {
    getAllIssues,
    getIssue,
    createNewIssue, 
    updateIssue,
    deleteIssue
} = require("../controllers/api.controller")

router.get("/issues", getAllIssues)

router.get("/issues/:id", getIssue)

router.post("/new", postValidator, createNewIssue)

router.post("/issues/:id/vote", upvoteIssue)

router.put("/issues/:id", postValidator, updateIssue)

router.delete("/issues/:id", deleteIssue)

module.exports = router
