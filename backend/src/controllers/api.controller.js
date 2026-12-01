const sendNotFound = require("../middlewares/sendNotFound")
const { Vote } = require("../models/vote.model.js")
const { Issues } = require("../models/api.model")

let getAllIssues = async (req, res) => {
    const foundIssues = await Issues.findAll()
    res.status(200).json({
        message: foundIssues
    })
}

let getIssue = async (req, res) => {

    
const { id } = req.params
    const issue = await Issues.findByPk(id)

    if (!issue) {
        res.status(404).json({
            message: "Issue not found. Please try again."
        })

        return
    }
    const vote = await Vote.findOne({
        where: {
            userId: req.user.id,
            issueId: issue.id
        }
    });

    res.status(200).json({
        message: "Issue found",
        issue: {
            ...issue.toJSON(),
            hasVoted: Boolean(vote)
        }
    })
}

let createNewIssue = async (req, res) => {
    let newIssue = await Issues.create({
        userId: req.user.id,
        title: req.body.title,
        description: req.body.description,
        category: req.body.category,
        status: "Open",
        votes: 0
    })
    res.status(201).json({
        message: "Issue created",
        newIssue
    })
}

let updateIssue = async (req, res) => {

    console.log(req.params, req.body)

    let { id } = req.params
    
    let foundIssue = await Issues.findByPk(id)

    if (!foundIssue) {
        res.status(404).json({
            message: "Issue not found. Please try again."
        })

        return
    }

    if (foundIssue.userId !== req.user.id) {
    return res.status(403).json({
        message: "You can only modify your own issues."
    })
}

    let updatedIssue = await foundIssue.update({
        title: req.body.title ?? foundIssue.title,
        description: req.body.description ?? foundIssue.description,
        category: req.body.category ?? foundIssue.category,
        status: req.body.status ?? foundIssue.status

    })
    res.status(200).json({
        message: "Issue updated",
        updatedIssue
    })
}

let deleteIssue = async (req, res) => {

    const { id } = req.params
    const foundIssue = await Issues.findByPk(id)

    if (!foundIssue) {
        res.status(404).json({
            message: "Issue not found. Please try again."
        })

        return
    }

    if (foundIssue.userId !== req.user.id) {
    return res.status(403).json({
        message: "You can only modify your own issues."
    })
}

    const deleted = await foundIssue.destroy()
    
    res.status(200).json({
        message: "Issue deleted",
        issue: deleted
    })
}

module.exports = { getAllIssues, getIssue, createNewIssue, updateIssue, deleteIssue }
