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

const authenticateUser = (userId = 1) => {
    User.findByPk.mockResolvedValue({ id: userId });

    return jwt.sign({ id: userId }, process.env.JWT_KEY, { expiresIn: "1h" });
};

beforeEach(() => {
    jest.resetAllMocks();
});

describe("GET /api/issues", () => {
    test("returns issues for authenticated user", async () => {
        const token = authenticateUser();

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

        const response = await request(app).get("/api/issues").set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            message: mockIssues,
        });
        expect(Issues.findAll).toHaveBeenCalledTimes(1);
    });

    test("returns empty list when there are no issues", async () => {
        const token = authenticateUser();

        Issues.findAll.mockResolvedValue([]);

        const response = await request(app).get("/api/issues").set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            message: [],
        });
        expect(Issues.findAll).toHaveBeenCalledTimes(1);
    });

    test("returns 500 when retrieving issues fails", async () => {
        const token = authenticateUser();

        Issues.findAll.mockRejectedValue(new Error("Database connection failed"));

        const response = await request(app).get("/api/issues").set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(500);
        expect(Issues.findAll).toHaveBeenCalledTimes(1);
        expect(response.text).not.toContain("Database connection failed");
    });
});

describe("GET /api/issues/:id", () => {
    test("returns an existing issue", async () => {
        const token = authenticateUser();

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

        const response = await request(app).get("/api/issues/10").set("Authorization", `Bearer ${token}`);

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

    test("returns hasVoted as true when the user has voted", async () => {
        const token = authenticateUser();

        const mockIssue = {
            id: 10,
            userId: 2,
            title: "Test Issue",
            description: "Test description",
        };

        Issues.findByPk.mockResolvedValue({
            ...mockIssue,
            toJSON: () => mockIssue,
        });

        Vote.findOne.mockResolvedValue({
            userId: 1,
            issueId: 10,
        });

        const response = await request(app).get("/api/issues/10").set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body.issue.hasVoted).toBe(true);

        expect(Vote.findOne).toHaveBeenCalledWith({
            where: {
                userId: 1,
                issueId: 10,
            },
        });
    });

    test("returns 404 for a non-existing issue", async () => {
        const token = authenticateUser();

        Issues.findByPk.mockResolvedValue(null);

        const response = await request(app).get("/api/issues/999").set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(404);
        expect(response.body.message).toBe("Issue not found. Please try again.");
        expect(Issues.findByPk).toHaveBeenCalledWith("999");
        expect(Vote.findOne).not.toHaveBeenCalled();
    });

    test("returns 500 when retrieving an individual issue fails", async () => {
        const token = authenticateUser();

        Issues.findByPk.mockRejectedValue(new Error("Database connection failed"));

        const response = await request(app).get("/api/issues/10").set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(500);
        expect(Issues.findByPk).toHaveBeenCalledTimes(1);
        expect(Issues.findByPk).toHaveBeenCalledWith("10");
        expect(Vote.findOne).not.toHaveBeenCalled();
        expect(response.text).not.toContain("Database connection failed");
    });
});

describe("POST /api/new", () => {
    test("creates a new issue for the authenticated user", async () => {
        const token = authenticateUser();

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
            .post("/api/new")
            .set("Authorization", `Bearer ${token}`)
            .send({
                ...issueDetails,
                userId: 999,
                status: "Resolved",
                votes: 1000,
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
        ["null title", { title: null, description: "This is a new issue." }],
        ["numeric title", { title: 123, description: "This is a new issue." }],
        ["array title", { title: [], description: "This is a new issue." }],
        ["object description", { title: "New Issue", description: {} }],
    ])("rejects an issue with %s", async (_label, issueDetails) => {
        const token = authenticateUser();

        const response = await request(app)
            .post("/api/new")
            .set("Authorization", `Bearer ${token}`)
            .send({
                ...issueDetails,
                category: "Other",
            });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe("All posts require a title and description. Please try again.");
        expect(Issues.create).not.toHaveBeenCalled();
    });

    test("returns 500 when creating an issue fails", async () => {
        const token = authenticateUser();

        Issues.create.mockRejectedValue(new Error("Database connection failed"));

        const response = await request(app).post("/api/new").set("Authorization", `Bearer ${token}`).send({
            title: "New Issue",
            description: "Test description",
        });

        expect(response.status).toBe(500);
        expect(Issues.create).toHaveBeenCalledTimes(1);
        expect(response.text).not.toContain("Database connection failed");
    });
});

describe("PUT /api/issues/:id", () => {
    test("allows owner to update their issue", async () => {
        const token = authenticateUser();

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

        const response = await request(app).put("/api/issues/10").set("Authorization", `Bearer ${token}`).send({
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
        const token = authenticateUser();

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

        const response = await request(app).put("/api/issues/10").set("Authorization", `Bearer ${token}`).send({
            title: "Changed by another user",
        });
        expect(response.status).toBe(403);
        expect(response.body.message).toBe("You can only modify your own issues.");
        expect(Issues.findByPk).toHaveBeenCalledWith("10");
        expect(update).not.toHaveBeenCalled();
    });

    test("returns 404 when issues doesn't exist", async () => {
        const token = authenticateUser();

        Issues.findByPk.mockResolvedValue(null);

        const response = await request(app).put("/api/issues/999").set("Authorization", `Bearer ${token}`).send({
            title: "Trying to update a non-existing issue",
        });

        expect(response.status).toBe(404);
        expect(response.body.message).toBe("Issue not found. Please try again.");
        expect(Issues.findByPk).toHaveBeenCalledWith("999");
    });

    test.each([
        ["blank title", { title: "   " }],
        ["numeric title", { title: 123 }],
        ["blank description", { description: "   " }],
        ["invalid status", { status: "Invalid" }],
    ])("rejects an update with %s", async (_label, issueDetails) => {
        const token = authenticateUser();

        const update = jest.fn();

        Issues.findByPk.mockResolvedValue({
            id: 10,
            userId: 1,
            title: "Original Title",
            description: "Original Description",
            category: "Other",
            status: "Open",
            update,
        });

        const response = await request(app)
            .put("/api/issues/10")
            .set("Authorization", `Bearer ${token}`)
            .send(issueDetails);

        expect(response.status).toBe(400);
        expect(update).not.toHaveBeenCalled();
    });

    test("prevents manipulation of server-controlled issue properties", async () => {
        const token = authenticateUser();

        const originalIssue = {
            id: 10,
            userId: 1,
            title: "Original Title",
            description: "Original Description",
            category: "Other",
            status: "Open",
            votes: 5,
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

        const response = await request(app).put("/api/issues/10").set("Authorization", `Bearer ${token}`).send({
            title: "Updated Title",
            userId: 999,
            votes: 1000,
            id: 999,
        });

        expect(response.status).toBe(200);
        expect(update).toHaveBeenCalledTimes(1);

        expect(update).toHaveBeenCalledWith({
            title: "Updated Title",
            description: originalIssue.description,
            category: originalIssue.category,
            status: originalIssue.status,
        });

        expect(response.body.updatedIssue.userId).toBe(1);
        expect(response.body.updatedIssue.votes).toBe(5);
        expect(response.body.updatedIssue.id).toBe(10);
    });

    test("returns 500 when updating an issue fails", async () => {
        const token = authenticateUser();

        const update = jest.fn().mockRejectedValue(new Error("Database connection failed"));

        Issues.findByPk.mockResolvedValue({
            id: 10,
            userId: 1,
            title: "Original Title",
            description: "Original Description",
            category: "Other",
            status: "Open",
            update,
        });

        const response = await request(app).put("/api/issues/10").set("Authorization", `Bearer ${token}`).send({
            title: "Updated Title",
        });

        expect(response.status).toBe(500);
        expect(Issues.findByPk).toHaveBeenCalledWith("10");
        expect(update).toHaveBeenCalledTimes(1);
        expect(response.text).not.toContain("Database connection failed");
    });
});

describe("DELETE /api/issues/:id", () => {
    test("allows owner to delete their issue", async () => {
        const token = authenticateUser();

        const destroy = jest.fn().mockResolvedValue(undefined);

        Issues.findByPk.mockResolvedValue({
            id: 10,
            userId: 1,
            title: "Issue to be deleted",
            destroy,
        });

        const response = await request(app).delete("/api/issues/10").set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body.message).toBe("Issue deleted");
        expect(Issues.findByPk).toHaveBeenCalledWith("10");
        expect(destroy).toHaveBeenCalledTimes(1);
    });

    test("rejects deleting another user's issue", async () => {
        const token = authenticateUser();

        const destroy = jest.fn();

        Issues.findByPk.mockResolvedValue({
            id: 10,
            userId: 2, // Different user
            title: "Issue owned by another user",
            destroy,
        });

        const response = await request(app).delete("/api/issues/10").set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(403);
        expect(response.body.message).toBe("You can only modify your own issues.");
        expect(Issues.findByPk).toHaveBeenCalledWith("10");
        expect(destroy).not.toHaveBeenCalled();
    });

    test("returns 404 when issues doesn't exist", async () => {
        const token = authenticateUser();

        Issues.findByPk.mockResolvedValue(null);

        const response = await request(app).delete("/api/issues/999").set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(404);
        expect(response.body.message).toBe("Issue not found. Please try again.");
        expect(Issues.findByPk).toHaveBeenCalledWith("999");
    });

    test("returns 500 when deleting an issue fails", async () => {
        const token = authenticateUser();

        const destroy = jest.fn().mockRejectedValue(new Error("Database connection failed"));

        Issues.findByPk.mockResolvedValue({
            id: 10,
            userId: 1,
            title: "Issue to be deleted",
            destroy,
        });

        const response = await request(app).delete("/api/issues/10").set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(500);
        expect(Issues.findByPk).toHaveBeenCalledWith("10");
        expect(destroy).toHaveBeenCalledTimes(1);
        expect(response.text).not.toContain("Database connection failed");
    });
});

describe("Unauthenticated issue changes", () => {
    test.each([
        ["post", "/api/new"],
        ["put", "/api/issues/10"],
        ["delete", "/api/issues/10"],
    ])("rejects %s %s without a token", async (method, path) => {
        const response = await request(app)[method](path).send({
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

    test.each([
        ["expired token", () => jwt.sign({ id: 1 }, process.env.JWT_KEY, { expiresIn: -1 })],
        ["invalid token", () => "invalid-token"],
        ["incorrect secret", () => jwt.sign({ id: 1 }, "wrong-secret", { expiresIn: "1h" })],
    ])("rejects requests using: %s", async (_label, createToken) => {
        const token = createToken();

        const response = await request(app).post("/api/new").set("Authorization", `Bearer ${token}`).send({
            title: "New Issue",
            description: "Test description",
        });

        expect(response.status).toBe(401);
        expect(User.findByPk).not.toHaveBeenCalled();
        expect(Issues.create).not.toHaveBeenCalled();
    });

    test("rejects a valid token belonging to a non-existent user", async () => {
        const token = authenticateUser();

        User.findByPk.mockResolvedValue(null);

        const response = await request(app).post("/api/new").set("Authorization", `Bearer ${token}`).send({
            title: "New Issue",
            description: "Test description",
        });

        expect(response.status).toBe(401);
        expect(User.findByPk).toHaveBeenCalledTimes(1);
        expect(User.findByPk).toHaveBeenCalledWith(1);
        expect(Issues.create).not.toHaveBeenCalled();
    });
});
