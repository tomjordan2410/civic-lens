process.env.NODE_ENV = "test";
process.env.JWT_KEY = "registration-test-secret";
process.env.SALT = "4";

const request = require("supertest");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const app = require("../dist/app.js").default;
const { User } = require("../dist/src/models/auth.model.js");
const { Issues } = require("../dist/src/models/api.model.js");
const { UniqueConstraintError } = require("sequelize");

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
    },
}));

jest.mock("../dist/src/models/vote.model.js", () => ({
    Vote: {
        belongsTo: jest.fn(),
    },
}));

beforeEach(() => {
    jest.resetAllMocks();
});

describe("POST /api/register", () => {
    const validRegistration = {
        fullName: "Test User",
        email: "test@example.com",
        password: "TestPassword123",
    };

    test("Registers a user with valid details", async () => {
        User.create.mockImplementation(async (userData) => {
            const storedUser = {
                ...userData,
                id: 1,
            };

            return {
                ...storedUser,
                dataValues: storedUser,
            };
        });

        const response = await request(app).post("/api/register").send(validRegistration);

        expect(response.status).toBe(201);
        expect(response.body.user).toEqual({
            id: 1,
            fullName: "Test User",
            email: "test@example.com",
        });
        expect(response.body.user).not.toHaveProperty("password");

        const payload = jwt.verify(response.body.token, process.env.JWT_KEY);
        expect(payload.id).toBe(1);
        expect(payload.exp).toEqual(expect.any(Number));
        expect(payload.iat).toEqual(expect.any(Number));
        expect(payload.exp - payload.iat).toBe(86400);
        expect(payload).not.toHaveProperty("password");
        expect(User.create).toHaveBeenCalledTimes(1);
        const savedDetails = User.create.mock.calls[0][0];

        expect(savedDetails.fullName).toBe(validRegistration.fullName);
        expect(savedDetails.email).toBe(validRegistration.email);
        expect(savedDetails.password).not.toBe(validRegistration.password);
        expect(await bcrypt.compare(validRegistration.password, savedDetails.password)).toBe(true);
        expect(response.text).not.toContain(savedDetails.password);
        expect(response.text).not.toContain(validRegistration.password);
    });

    test.each([
        ["missing name", { fullName: undefined }],
        ["missing email", { email: undefined }],
        ["missing password", { password: undefined }],
        ["blank name", { fullName: " " }],
        ["blank email", { email: " " }],
        ["blank password", { password: " " }],
        ["invalid email", { email: "not-an-email" }],
        ["short password", { password: "short" }],
        ["null name", { fullName: null }],
        ["null email", { email: null }],
        ["null password", { password: null }],
        ["numeric name", { fullName: 123 }],
        ["numeric email", { email: 123 }],
        ["numeric password", { password: 123 }],
        ["array name", { fullName: [] }],
        ["object password", { password: {} }],
    ])("rejects registration with %s", async (_label, invalidFields) => {
        const response = await request(app)
            .post("/api/register")
            .send({
                ...validRegistration,
                ...invalidFields,
            });

        expect(response.status).toBe(400);
        expect(User.create).not.toHaveBeenCalled();
        expect(response.body).not.toHaveProperty("token");
    });

    test("trims the name and normalises the email before saving", async () => {
        User.create.mockResolvedValue({
            id: 1,
            dataValues: { id: 1 },
            fullName: "Test User",
            email: "test@example.com",
        });

        const response = await request(app)
            .post("/api/register")
            .send({
                ...validRegistration,
                fullName: "   Test User  ",
                email: "    TEST@Example.COM ",
            });

        expect(response.status).toBe(201);
        expect(User.create).toHaveBeenCalledTimes(1);

        const savedDetails = User.create.mock.calls[0][0];
        expect(savedDetails.fullName).toBe("Test User");
        expect(savedDetails.email).toBe("test@example.com");
    });

    test("returns 500 when creating a user fails", async () => {
        User.create.mockRejectedValue(new Error("Database connection failed"));

        const response = await request(app).post("/api/register").send(validRegistration);

        expect(response.status).toBe(500);
        expect(User.create).toHaveBeenCalledTimes(1);
        expect(response.body).not.toHaveProperty("token");
        expect(response.text).not.toContain("Database connection failed");
    });

    test("rejects registration with an existing email", async () => {
        User.create.mockRejectedValue(
            new UniqueConstraintError({
                message: "Email already exists",
                errors: [],
            })
        );

        const response = await request(app).post("/api/register").send(validRegistration);

        expect(response.status).toBe(409);
        expect(response.body.message).toBe("An account with this email already exists.");
        expect(User.create).toHaveBeenCalledTimes(1);
        expect(response.body).not.toHaveProperty("token");
        expect(response.body).not.toHaveProperty("user");
    });
});

describe("POST /api/login", () => {
    const validLogin = {
        email: "test@example.com",
        password: "TestPassword123",
    };

    test("Logs in a user with valid credentials", async () => {
        const storedUser = {
            id: 1,
            fullName: "Test User",
            email: validLogin.email,
            password: await bcrypt.hash(validLogin.password, 4),
        };
        User.findOne.mockResolvedValue({
            dataValues: storedUser,
        });

        const response = await request(app).post("/api/login").send(validLogin);

        expect(response.status).toBe(200);
        expect(User.findOne).toHaveBeenCalledTimes(1);
        expect(User.findOne).toHaveBeenCalledWith({
            where: { email: validLogin.email },
        });

        expect(response.body.user).toEqual({
            id: storedUser.id,
            fullName: storedUser.fullName,
            email: storedUser.email,
        });
        expect(response.body.user).not.toHaveProperty("password");

        const payload = jwt.verify(response.body.token, process.env.JWT_KEY);
        
        expect(payload.exp).toEqual(expect.any(Number));
        expect(payload.iat).toEqual(expect.any(Number));
        expect(payload.exp - payload.iat).toBe(86400);
        expect(payload).not.toHaveProperty("password");

        expect(payload.id).toBe(storedUser.id);
    });

    test("rejects an unknown email", async () => {
        User.findOne.mockResolvedValue(null);

        const response = await request(app).post("/api/login").send(validLogin);

        expect(response.status).toBe(401);
        expect(response.body.message).toBe("Invalid email or password.");
        expect(response.body).not.toHaveProperty("token");
    });

    test("rejects an incorrect password", async () => {
        User.findOne.mockResolvedValue({
            dataValues: {
                id: 1,
                fullName: "Test User",
                email: validLogin.email,
                password: await bcrypt.hash("DifferentPassword", 4),
            },
        });

        const response = await request(app).post("/api/login").send(validLogin);

        expect(response.status).toBe(401);
        expect(response.body.message).toBe("Invalid email or password.");
        expect(response.body).not.toHaveProperty("token");
    });

    test("login normalises email and still works", async () => {
        const storedUser = {
            id: 1,
            fullName: "Test User",
            email: "test@example.com",
            password: await bcrypt.hash(validLogin.password, 4),
        };

        User.findOne.mockResolvedValue({
            dataValues: storedUser,
        });

        const response = await request(app)
            .post("/api/login")
            .send({
                ...validLogin,
                email: "    TEST@Example.COM  ",
            });

        expect(response.status).toBe(200);
        expect(User.findOne).toHaveBeenCalledTimes(1);
        expect(User.findOne).toHaveBeenCalledWith({
            where: { email: "test@example.com" },
        });
    });

    test.each([
        ["missing email", { email: undefined }],
        ["missing password", { password: undefined }],
        ["blank email", { email: " " }],
        ["empty password", { password: "" }],
        ["null email", { email: null }],
        ["null password", { password: null }],
        ["numeric email", { email: 123 }],
        ["numeric password", { password: 123 }],
        ["array email", { email: [] }],
        ["object password", { password: {} }],
    ])("rejects login with %s", async (_label, invalidFields) => {
        const response = await request(app)
            .post("/api/login")
            .send({
                ...validLogin,
                ...invalidFields,
            });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe("Email and password are required.");
        expect(response.body).not.toHaveProperty("token");
        expect(User.findOne).not.toHaveBeenCalled();
    });

    test("returns 500 when retrieving a user fails", async () => {
        User.findOne.mockRejectedValue(new Error("Database connection failed"));

        const response = await request(app).post("/api/login").send(validLogin);

        expect(response.status).toBe(500);
        expect(User.findOne).toHaveBeenCalledTimes(1);
        expect(response.body).not.toHaveProperty("token");
        expect(response.text).not.toContain("Database connection failed");
    });
});

describe("GET /api/issues authentication", () => {
    test.each([
        ["missing token", () => undefined],
        ["invalid token", () => "Bearer invalidtoken"],
        ["expired token", () => `Bearer ${jwt.sign({ id: 1 }, process.env.JWT_KEY, { expiresIn: -1 })}`],
        ["incorrect secret", () => `Bearer ${jwt.sign({ id: 1 }, "wrong-secret", { expiresIn: "1h" })}`],
        [
            "incorrect authentication scheme",
            () => `Basic ${jwt.sign({ id: 1 }, process.env.JWT_KEY, { expiresIn: "1h" })}`,
        ],
        ["empty bearer token", () => "Bearer"],
        ["missing user ID", () => `Bearer ${jwt.sign({}, process.env.JWT_KEY, { expiresIn: "1h" })}`],
    ])("rejects requests with %s", async (_label, createHeader) => {
        const authorization = createHeader();

        const req = request(app).get("/api/issues");

        if (authorization !== undefined) {
            req.set("Authorization", authorization);
        }

        const response = await req;

        expect(response.status).toBe(401);
        expect(response.body.message).toBe("Invalid or expired session. Please log in again.");
        expect(response.headers["www-authenticate"]).toBe("Bearer");
        expect(User.findByPk).not.toHaveBeenCalled();
        expect(Issues.findAll).not.toHaveBeenCalled();
    });

    test("accepts requests with a valid token for existing user", async () => {
        const token = jwt.sign({ id: 1 }, process.env.JWT_KEY, { expiresIn: "1h" });

        User.findByPk.mockResolvedValue({
            id: 1,
            fullName: "Test User",
            email: "test@example.com",
        });

        Issues.findAll.mockResolvedValue([]);

        const response = await request(app).get("/api/issues").set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(User.findByPk).toHaveBeenCalledWith(1);
        expect(Issues.findAll).toHaveBeenCalledTimes(1);
        expect(response.body).toEqual({ message: [] });
    });

    test("rejects valid token when user does not exist", async () => {
        const token = jwt.sign({ id: 999 }, process.env.JWT_KEY, { expiresIn: "1h" });

        User.findByPk.mockResolvedValue(null);

        const response = await request(app).get("/api/issues").set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(401);
        expect(response.body.message).toBe("Invalid or expired session. Please log in again.");
        expect(User.findByPk).toHaveBeenCalledWith(999);
        expect(Issues.findAll).not.toHaveBeenCalled();
    });

    test("handles database failure when authenticating a user", async () => {
        const token = jwt.sign({ id: 1 }, process.env.JWT_KEY, { expiresIn: "1h" });

        User.findByPk.mockRejectedValue(new Error("Database connection failed"));

        const response = await request(app).get("/api/issues").set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(500);
        expect(User.findByPk).toHaveBeenCalledTimes(1);
        expect(Issues.findAll).not.toHaveBeenCalled();
        expect(response.text).not.toContain("Database connection failed");
    });
});


describe("GET /api/health", () => {
    test("is available without a session", async () => {
        const response = await request(app).get("/api/health");
        expect(response.status).toBe(200);
        expect(response.body).toEqual({ status: "ok" });
        expect(User.findByPk).not.toHaveBeenCalled();
    });
});
