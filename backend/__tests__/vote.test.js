process.env.NODE_ENV = "test";
process.env.JWT_KEY = "registration-test-secret";
process.env.SALT = "4";

const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../dist/app.js").default;
const { db } = require("../dist/src/db.js");
const { User } = require("../dist/src/models/auth.model.js");
const { Issues } = require("../dist/src/models/api.model.js");
const { Vote } = require("../dist/src/models/vote.model.js");
jest.mock("../dist/src/environment.js", () => ({}));

jest.mock("../dist/src/db.js", () => ({
    db: {
        transaction: jest.fn(),
    },
}));

jest.mock("../dist/src/models/auth.model.js", () => ({
    User: {
        findByPk: jest.fn(),
        hasMany: jest.fn(),
    },
}));

jest.mock("../dist/src/models/api.model.js", () => ({
    Issues: {
        findByPk: jest.fn(),
        hasMany: jest.fn(),
        belongsTo: jest.fn(),
    },
}));

jest.mock("../dist/src/models/vote.model.js", () => ({
    Vote: {
        findOne: jest.fn(),
        create: jest.fn(),
        belongsTo: jest.fn(),
    },
}));

const authenticateUser = (userId = 1) => {
    User.findByPk.mockResolvedValue({
        id: userId,
        fullName: "Test User",
    });

    return jwt.sign({ id: userId }, process.env.JWT_KEY, { expiresIn: "1h" });
};

const createMockIssue = (id = 1, votes = 0) => {
    const issue = {
        id,
        title: "Test Issue",
        votes,
        increment: jest.fn(),
        reload: jest.fn(),
    };

    issue.increment.mockImplementation(async (_field, options) => {
        issue.votes += options.by;
        return issue;
    });

    issue.reload.mockResolvedValue(issue);

    return issue;
};

const transaction = {
    LOCK: {
        UPDATE: "UPDATE",
    },
};

beforeEach(() => {
    jest.resetAllMocks();

    db.transaction.mockImplementation(async (callback) => {
        return callback(transaction);
    });
});

describe("POST /api/issues/:id/vote", () => {
    test("Successfully votes on an issue", async () => {
        const userId = 1;
        const token = authenticateUser(userId);
        const issue = createMockIssue();

        Issues.findByPk.mockResolvedValue(issue);
        Vote.findOne.mockResolvedValue(null);
        Vote.create.mockResolvedValue({ id: 1, userId, issueId: issue.id });

        const response = await request(app).post(`/api/issues/${issue.id}/vote`).set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            votes: 1,
            hasVoted: true,
        });
        expect(User.findByPk).toHaveBeenCalledWith(userId);
        expect(db.transaction).toHaveBeenCalledTimes(1);
        expect(Issues.findByPk).toHaveBeenCalledWith(
            String(issue.id),
            expect.objectContaining({
                transaction,
                lock: transaction.LOCK.UPDATE,
            })
        );
        expect(Vote.findOne).toHaveBeenCalledTimes(1);
        expect(Vote.findOne).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { userId, issueId: issue.id },
                transaction,
            })
        );
        expect(Vote.create).toHaveBeenCalledTimes(1);
        expect(Vote.create).toHaveBeenCalledWith(
            { userId, issueId: issue.id },
            expect.objectContaining({ transaction })
        );
        expect(issue.increment).toHaveBeenCalledTimes(1);
        expect(issue.increment).toHaveBeenCalledWith("votes", {
            by: 1,
            transaction,
        });
        expect(issue.reload).toHaveBeenCalledTimes(1);
    });

    test("Does not create another vote when the user has already voted", async () => {
        const userId = 1;
        const token = authenticateUser(userId);
        const issue = createMockIssue(1, 1);

        Issues.findByPk.mockResolvedValue(issue);
        Vote.findOne.mockResolvedValue({
            id: 20,
            userId,
            issueId: issue.id,
        });

        const response = await request(app).post(`/api/issues/${issue.id}/vote`).set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            votes: 1,
            hasVoted: true,
        });
        expect(Vote.findOne).toHaveBeenCalledTimes(1);
        expect(Vote.create).not.toHaveBeenCalled();
        expect(issue.increment).not.toHaveBeenCalled();
        expect(issue.reload).not.toHaveBeenCalled();
    });

    test("Rejects voting without a token", async () => {
        const response = await request(app).post("/api/issues/1/vote");

        expect(response.status).toBe(401);
        expect(response.headers["www-authenticate"]).toBe("Bearer");
        expect(response.body.message).toBe("Invalid or expired session. Please log in again.");

        expect(User.findByPk).not.toHaveBeenCalled();
        expect(db.transaction).not.toHaveBeenCalled();
        expect(Issues.findByPk).not.toHaveBeenCalled();
        expect(Vote.findOne).not.toHaveBeenCalled();
        expect(Vote.create).not.toHaveBeenCalled();
    });

    test("Non-existing issue returns 404", async () => {
        const token = authenticateUser();

        Issues.findByPk.mockResolvedValue(null);

        const response = await request(app).post("/api/issues/999/vote").set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(404);
        expect(response.body.message).toBe("Issue not found.");
        expect(db.transaction).toHaveBeenCalledTimes(1);
        expect(Issues.findByPk).toHaveBeenCalledWith(
            "999",
            expect.objectContaining({
                transaction,
                lock: transaction.LOCK.UPDATE,
            })
        );
        expect(Vote.findOne).not.toHaveBeenCalled();
        expect(Vote.create).not.toHaveBeenCalled();
    });
});
