process.env.NODE_ENV = "test";
process.env.JWT_KEY = "registration-test-secret";
process.env.SALT = "4";

const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../dist/app.js").default;
const { User } = require("../dist/src/models/auth.model.js");
const { Issues } = require("../dist/src/models/api.model.js");
const { Vote } = require("../dist/src/models/vote.model.js");

jest.mock("../dist/src/environment.js", () => ({}));

jest.mock("../dist/src/db.js", () => ({
    db: {},
    }));

jest.mock("../dist/src/models/auth.model.js", () => ({
    User: {
    create: jest.fn(),
    findOne: jest.fn(),
    hasMany: jest.fn(),
    findByPk: jest.fn(),
    },
    }));

jest.mock("../dist/src/models/api.model.js", () => ({
    Issues: {
    hasMany: jest.fn(),
    belongsTo: jest.fn(),
    findAll: jest.fn(),
    findByPk: jest.fn(),
    create: jest.fn(),
    },
    }));

jest.mock("../dist/src/models/vote.model.js", () => ({
    Vote: {
    belongsTo: jest.fn(),
    findOne: jest.fn(),
    },
    }));

describe("GET /issues", () => {
    beforeEach(() => {
        User.findByPk.mockReset();
        Issues.findAll.mockReset();
    })

    test("returns issues for authenticated user", async () => {
        const token = jwt.sign(
            { id: 1 },
            process.env.JWT_KEY,
            { expiresIn: "1h" }
        );

        User.findByPk.mockResolvedValue({
            id: 1,
            fullName: "Test User",
            email: "test@example.com",
        });

        const mockIssues = [
            { id: 1, title: "Issue 1", description: "Description 1" },
            { id: 2, title: "Issue 2", description: "Description 2" },
        ];
        
        Issues.findAll.mockResolvedValue(mockIssues);

        const response = await request(app)
            .get("/issues")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            message: mockIssues,
        });
        expect(Issues.findAll).toHaveBeenCalledTimes(1);   
        });

        test("returns empy list when there are no issues", async () => {
            const token = jwt.sign(
                { id: 1 },
                process.env.JWT_KEY,
                { expiresIn: "1h" }
            );

            User.findByPk.mockResolvedValue({ id: 1});
            Issues.findAll.mockResolvedValue([]);

            const response = await request(app)
                .get("/issues")
                .set("Authorization", `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body).toEqual({
                message: [],
            });
            expect(Issues.findAll).toHaveBeenCalledTimes(1);
        });



    });

describe ("GET /issues/:id", () => {
    beforeEach(() => {
        User.findByPk.mockReset();
        Issues.findByPk.mockReset();
        Vote.findOne.mockReset();
    });

    test("returns an existing issue", async () => {
        const token = jwt.sign(
            { id: 1 },
            process.env.JWT_KEY,
            { expiresIn: "1h" }
        );

        User.findByPk.mockResolvedValue({ id: 1 });

        const mockIssue = {
            id: 10,
            userId: 1,
            title: "Test Issue",
            description: "This is a test issue.",
        };
        Issues.findByPk.mockResolvedValue({
            ...mockIssue,
            toJSON: () => mockIssue,
        });

        Vote.findOne.mockResolvedValue(null);

        const response = await request(app)
            .get("/issues/10")
            .set("Authorization", `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body).toEqual({
                message: "Issue found",
                issue: {
                ...mockIssue,
                hasVoted: false,
            },
    });

    expect(Issues.findByPk).toHaveBeenCalledWith("10");
    expect(Vote.findOne).toHaveBeenCalledWith({
        where: {
            userId: 1,
            issueId: 10,
        },
    });
    });

    test("returns 404 for a non-existing issue", async () => {
        const token = jwt.sign(
            { id: 1 },
            process.env.JWT_KEY,
            { expiresIn: "1h" }
        );

        User.findByPk.mockResolvedValue({ id: 1 });
        Issues.findByPk.mockResolvedValue(null);

        const response = await request(app)
            .get("/issues/999")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(404);
        expect(response.body.message).toBe("Issue not found. Please try again.");
        expect(Issues.findByPk).toHaveBeenCalledWith("999");
        expect(Vote.findOne).not.toHaveBeenCalled();
    });
});

describe("POST /new", () => {
    beforeEach(() => {
        User.findByPk.mockReset();
        Issues.create.mockReset();
    });

    test("creates a new issue for the authenticated user", async () => {
        const token = jwt.sign(
            { id: 1 },
            process.env.JWT_KEY,
            { expiresIn: "1h" }
        );

        User.findByPk.mockResolvedValue({ id: 1 });

        const issueDetails = {
            title: "New Issue",
            description: "This is a new issue.",
        };

        const createdIssue = {
            id: 10,
            userId: 1,
            ...issueDetails,
            status: "Open",
            votes: 0,
        };

        Issues.create.mockResolvedValue(createdIssue);

        const response = await request(app)
            .post("/new")
            .set("Authorization", `Bearer ${token}`)
            .send({
                ...issueDetails,
                userId: 999, // This will be overridden by the authenticated user's ID
            });

        expect(response.status).toBe(201);
        expect(response.body).toEqual({
            message: "Issue created",
            newIssue: createdIssue,
        });
        expect(Issues.create).toHaveBeenCalledTimes(1);
        expect(Issues.create).toHaveBeenCalledWith({
            ...issueDetails,
            userId: 1,
            status: "Open",
            votes: 0,
        });
    });

    test.each([
        ["missing title", { description: "This is a new issue." }],
        ["missing description", { title: "New Issue" }],
        ["blank title", { title: "  ", description: "This is a new issue." }],
        ["blank description", { title: "New Issue", description: "   " }],
    ])
    ("rejects an issues with %s", async (_label, issueDetails) => {
        const token = jwt.sign(
            { id: 1 },
            process.env.JWT_KEY,
            { expiresIn: "1h" }
        );

        User.findByPk.mockResolvedValue({ id: 1 });

        const response = await request(app)
            .post("/new")
            .set("Authorization", `Bearer ${token}`)
            .send({
                ...issueDetails,
                category: "Other",
            });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe("All posts require a title and description. Please try again.");
        expect(Issues.create).not.toHaveBeenCalled();
    });
});

describe("PUT /issues/:id", () => {
    beforeEach(() => {
        User.findByPk.mockReset();
        Issues.findByPk.mockReset();
    });

    test("allows owner to update their issue", async () => {
        const token = jwt.sign(
            { id: 1 },
            process.env.JWT_KEY,
            { expiresIn: "1h" }
        );

        User.findByPk.mockResolvedValue({ id: 1 });

        const originalIssue = {
            id: 10,
            userId: 1,
            title: "Original Title",
            description: "Original Description",
            category: "Other",
            status: "Open",
        };

        const updatedIssue = {
            ...originalIssue,
            title: "Updated Title",
        };

        const update = jest.fn().mockResolvedValue(updatedIssue);

        Issues.findByPk.mockResolvedValue({
            ...originalIssue,
            update,
        });

        const response = await request(app)
            .put("/issues/10")
            .set("Authorization", `Bearer ${token}`)
            .send({
                title: "Updated Title",
            });

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            message: "Issue updated",
            updatedIssue,
        });
        expect(Issues.findByPk).toHaveBeenCalledWith("10");
        expect(update).toHaveBeenCalledTimes(1);
        expect(update).toHaveBeenCalledWith({
            title: "Updated Title",
            description: originalIssue.description,
            category: originalIssue.category,
            status: originalIssue.status,
        });
    });

    test("rejects updating another user's issue", async () => {
        const token = jwt.sign(
            { id: 1 },
            process.env.JWT_KEY,
            { expiresIn: "1h" }
        );

        User.findByPk.mockResolvedValue({ id: 1 });

        const update = jest.fn();
        
        Issues.findByPk.mockResolvedValue({
            id: 10,
            userId: 2, // Different user
            title: "Original Title",
            description: "Original Description",
            category: "Other",
            status: "Open",
            update,
        });

        const response = await request(app)
        .put("/issues/10")
        .set("Authorization", `Bearer ${token}`)
        .send({
            title: "Changed by another user",
        });
        expect(response.status).toBe(403);
        expect(response.body.message).toBe("You can only modify your own issues.");
        expect(Issues.findByPk).toHaveBeenCalledWith("10");
        expect(update).not.toHaveBeenCalled();
    });

    test("returns 404 when issues doesn't exist", async () => {
        const token = jwt.sign(
            { id: 1 },
            process.env.JWT_KEY,
            { expiresIn: "1h" }
        );

        User.findByPk.mockResolvedValue({ id: 1 });
        Issues.findByPk.mockResolvedValue(null);

        const response = await request(app)
        .put("/issues/999")
        .set("Authorization", `Bearer ${token}`)
        .send({
            title: "Trying to update a non-existing issue",
        });

        expect(response.status).toBe(404);
        expect(response.body.message).toBe("Issue not found. Please try again.");
        expect(Issues.findByPk).toHaveBeenCalledWith("999");
    });
});

describe("DELETE /issues/:id", () => {
    beforeEach(() => {
        User.findByPk.mockReset();
        Issues.findByPk.mockReset();
    });

    test("allows owner to delete their issue", async () => {
        const token = jwt.sign(
            { id: 1 },
            process.env.JWT_KEY,
            { expiresIn: "1h" }
        );

        User.findByPk.mockResolvedValue({ id: 1 });

        const destroy = jest.fn().mockResolvedValue(undefined);

        Issues.findByPk.mockResolvedValue({
            id: 10,
            userId: 1,
            title: "Issue to be deleted",
            destroy,
        });

        const response = await request(app)
            .delete("/issues/10")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body.message).toBe("Issue deleted");
        expect(Issues.findByPk).toHaveBeenCalledWith("10");
        expect(destroy).toHaveBeenCalledTimes(1);
    });

    test("rejects deleting another user's issue", async () => {
        const token = jwt.sign(
            { id: 1 },
            process.env.JWT_KEY,
            { expiresIn: "1h" }
        );

        User.findByPk.mockResolvedValue({ id: 1 });

        const destroy = jest.fn();
        
        Issues.findByPk.mockResolvedValue({
            id: 10,
            userId: 2, // Different user
            title: "Issue owned by another user",
            destroy,
        });

        const response = await request(app)
        .delete("/issues/10")
        .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(403);
        expect(response.body.message).toBe("You can only modify your own issues.");
        expect(Issues.findByPk).toHaveBeenCalledWith("10");
        expect(destroy).not.toHaveBeenCalled();
    });

    test("returns 404 when issues doesn't exist", async () => {
        const token = jwt.sign(
            { id: 1 },
            process.env.JWT_KEY,
            { expiresIn: "1h" }
        );

        User.findByPk.mockResolvedValue({ id: 1 });
        Issues.findByPk.mockResolvedValue(null);

        const response = await request(app)
        .delete("/issues/999")
        .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(404);
        expect(response.body.message).toBe("Issue not found. Please try again.");
        expect(Issues.findByPk).toHaveBeenCalledWith("999");
    });
});

describe("Unauthenticated issue changes", () => {
    beforeEach(() => {
        User.findByPk.mockReset();
        Issues.create.mockReset();
        Issues.findByPk.mockReset();
    });

    test.each([
        ["post", "/new"],
        ["put", "/issues/10"],
        ["delete", "/issues/10"],
    ])("rejects %s %s without a token", async (method, path) => {
        const response = await request(app)[method](path)
        .send({
            title: "Unauthenticated Issue",
            description: "This is an unauthenticated issue.",
            category: "Other",
        });

        expect(response.status).toBe(401);
        expect(response.headers["www-authenticate"]).toBe("Bearer");

        expect(User.findByPk).not.toHaveBeenCalled();
        expect(Issues.create).not.toHaveBeenCalled();
        expect(Issues.findByPk).not.toHaveBeenCalled();
    });
});