import type { RequestHandler } from "express";
import { db } from "../db";
import { Issues } from "../models/api.model";
import { Vote } from "../models/vote.model";

const upvoteIssue: RequestHandler = async (req, res, next) => {
    try {
        const result = await db.transaction(async (transaction) => {
            const issue = await Issues.findByPk(req.params.id as string, {
                transaction,
                lock: transaction.LOCK.UPDATE
            });

            if (!issue) return null;

            const existingVote = await Vote.findOne({
                where: {
                    userId: req.user.id,
                    issueId: issue.id
                },
                transaction
            });

            if (!existingVote) {
                await Vote.create({
                    userId: req.user.id,
                    issueId: issue.id
                }, { transaction });

                await issue.increment("votes", {
                    by: 1,
                    transaction
                });

                await issue.reload({ transaction });
            }

            return {
                votes: issue.votes,
                hasVoted: true
            };
        });

        if (!result) {
            return res.status(404).json({
                message: "Issue not found."
            });
        }

        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

export { upvoteIssue };