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

describe("POST /issues/:id/vote", () => {
    beforeEach(() => {
        User.findByPk.mockReset();
        Issues.findByPk.mockReset();
        Vote.findOne.mockReset();
        Vote.create.mockReset();
        db.transaction.mockReset();
        db.transaction.mockImplementation((callback) => {
            const transaction = {
                LOCK: { UPDATE: "UPDATE" },
            };
            return callback(transaction);
    });
    });

    test("Successfully votes on an issue", async () => {
        const user = { id: 1, fullName: "Test User" };
        const issue = { 
            id: 1,
            title: "Test Issue",
            votes: 0,
            increment: jest.fn(),
            reload: jest.fn().mockResolvedValue(undefined),  
        };

        issue.increment.mockImplementation(async () => {
            issue.votes += 1;
        });

        User.findByPk.mockResolvedValue(user);
        Issues.findByPk.mockResolvedValue(issue);
        Vote.findOne.mockResolvedValue(null);
        Vote.create.mockResolvedValue({ id: 1, userId: user.id, issueId: issue.id });

        const token = jwt.sign({ id: user.id }, process.env.JWT_KEY);

        const response = await request(app)
            .post(`/issues/${issue.id}/vote`)
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            votes: 1,
            hasVoted: true,
        });
        expect(Vote.create).toHaveBeenCalledTimes(1);
        expect(Vote.create).toHaveBeenCalledWith(
            { userId: user.id, issueId: issue.id },
            expect.objectContaining({ transaction: expect.any(Object) })
        );
        expect(issue.increment).toHaveBeenCalledTimes(1);
        expect(issue.increment).toHaveBeenCalledWith("votes", {
            by: 1,
            transaction: expect.any(Object),
        });
        expect(issue.reload).toHaveBeenCalledTimes(1);
        });

        test("User can vote only once", async () => {
        const user = { id: 1, fullName: "Test User" };
        const issue = { 
            id: 1,
            title: "Test Issue",
            votes: 1,
            increment: jest.fn(),
            reload: jest.fn().mockResolvedValue(undefined),  
        };

        issue.increment.mockImplementation(async () => {
            issue.votes += 1;
        });

        User.findByPk.mockResolvedValue(user);
        Issues.findByPk.mockResolvedValue(issue);
        Vote.findOne.mockResolvedValue({
            id: 20,
            userId: user.id,
            issueId: issue.id
        });

        const token = jwt.sign({ id: user.id }, process.env.JWT_KEY);

        const response = await request(app)
            .post(`/issues/${issue.id}/vote`)
            .set("Authorization", `Bearer ${token}`);

        expect(response.body).toEqual({
            votes: 1,
            hasVoted: true,
        });
        expect(Vote.create).not.toHaveBeenCalled();
        expect(issue.increment).not.toHaveBeenCalled();
        expect(issue.reload).not.toHaveBeenCalled();
        });

    test("Rejects voting without a token", async () => {
        const response = await request(app)
        .post("/issues/1/vote");

        expect(response.status).toBe(401);
        expect(response.headers["www-authenticate"]).toBe("Bearer");

        expect(User.findByPk).not.toHaveBeenCalled();
        expect(db.transaction).not.toHaveBeenCalled();
        expect(Vote.create).not.toHaveBeenCalled();
    });

    test("Non-existing issue returns 404", async () => {
        const token = jwt.sign(
            { id: 1 },
            process.env.JWT_KEY,
            { expiresIn: "1h" }
        );

        User.findByPk.mockResolvedValue({ id: 1 });
        Issues.findByPk.mockResolvedValue(null);

        const response = await request(app)
        .post("/issues/999/vote")
        .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(404);
        expect(response.body.message).toBe("Issue not found.");
        expect(Issues.findByPk).toHaveBeenCalledWith(
            "999",
            expect.objectContaining({
                transaction: expect.any(Object),
                lock: "UPDATE",
            })
        );
        expect(Vote.findOne).not.toHaveBeenCalled();
        expect(Vote.create).not.toHaveBeenCalled();
    });
    });