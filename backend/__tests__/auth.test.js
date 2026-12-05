process.env.NODE_ENV = "test";
process.env.JWT_KEY = "registration-test-secret";
process.env.SALT = "4";

const request = require("supertest");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const app = require("../dist/app.js").default;
const { User } = require("../dist/src/models/auth.model.js");
const { Issues } = require("../dist/src/models/api.model.js");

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


describe("POST /register", () => {
    const validRegistration = {
    fullName: "Test User",
    email: "test@example.com",
    password: "TestPassword123",
    };

    beforeEach(() => {
    User.create.mockReset();
    });

    test("Registers a user with valid details", async () => {
    User.create.mockResolvedValue({
        id: 1,
        dataValues: { id: 1 },
        fullName: "Test User",
        email: "test@example.com",
    });

    const response = await request(app)
        .post("/register")
        .send(validRegistration);

    expect(response.status).toBe(201);
    expect(response.body.user).toEqual({
        id: 1,
        fullName: "Test User",
        email: "test@example.com",
    });
    expect(response.body.user).not.toHaveProperty("password");

    const payload = jwt.verify(response.body.token, process.env.JWT_KEY);
    expect(payload.id).toBe(1);

    expect(User.create).toHaveBeenCalledTimes(1);
    const savedDetails = User.create.mock.calls[0][0];

    expect(savedDetails.fullName).toBe(validRegistration.fullName);
    expect(savedDetails.email).toBe(validRegistration.email);
    expect(savedDetails.password).not.toBe(validRegistration.password);
    expect(
        await bcrypt.compare(validRegistration.password, savedDetails.password),
    ).toBe(true);
    });

    test.each([
    ["blank name", { fullName: " " }],
    ["invalid email", { email: "not-an-email" }],
    ["short password", { password: "short" }],
    ])("rejects registration with %s", async (_label, invalidFields) => {
    const response = await request(app)
        .post("/register")
        .send({
        ...validRegistration,
        ...invalidFields,
        });

    expect(response.status).toBe(400);
    expect(User.create).not.toHaveBeenCalled();
    });

    test("trims the name and normalises the email before saving", async () => {
    User.create.mockResolvedValue({
        id: 1,
        dataValues: { id: 1 },
        fullName: "Test User",
        email: "test@example.com",
    });

    const response = await request(app)
        .post("/register")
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
    });

    describe("POST /login", () => {
    const validLogin = {
    email: "test@example.com",
    password: "TestPassword123",
    };

    beforeEach(() => {
    User.findOne.mockReset();
    });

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

    const response = await request(app).post("/login").send(validLogin);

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
    expect(payload.id).toBe(storedUser.id);
    });

    test("rejects an unknown email", async () => {
    User.findOne.mockResolvedValue(null);

    const response = await request(app).post("/login").send(validLogin);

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

    const response = await request(app).post("/login").send(validLogin);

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
        }

        User.findOne.mockResolvedValue({
            dataValues: storedUser,
        });
        
        const response = await request(app)
        .post("/login")
        .send({
        ...validLogin,
        email: "    TEST@Example.COM  ",
        });

        expect(response.status).toBe(200);
        expect(User.findOne).toHaveBeenCalledTimes(1);
        expect(User.findOne).toHaveBeenCalledWith({
            where: { email: "test@example.com" },
        });
    })

    test("rejects login when email is missing", async () => {
        const response = await request(app)
        .post("/login")
        .send({
            password: validLogin.password,
        });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe("Email and password are required.");
        expect(response.body).not.toHaveProperty("token");
        expect(User.findOne).not.toHaveBeenCalled();
    });

    test("rejects login when password is missing", async () => {
        const response = await request(app)
        .post("/login")
        .send({
            email: validLogin.email,
        });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe("Email and password are required.");
        expect(response.body).not.toHaveProperty("token");
        expect(User.findOne).not.toHaveBeenCalled();
    });
});

describe("GET /issues authentication", () => {

    beforeEach(() => {
        User.findByPk.mockReset();
        Issues.findAll.mockReset();
    });

    test("rejects requests without a token", async () => {
        const response = await request(app)
        .get("/issues");

        expect(response.status).toBe(401);
        expect(response.body.message).toBe("Invalid or expired session. Please log in again.");
        expect(response.headers["www-authenticate"]).toBe("Bearer");
    });

    test("rejects requests with an invalid token", async () => {
        const response = await request(app)
        .get("/issues")
        .set("Authorization", "Bearer invalidtoken");

        expect(response.status).toBe(401);
        expect(response.body.message).toBe("Invalid or expired session. Please log in again.");
        expect(response.headers["www-authenticate"]).toBe("Bearer");
    });

    test("rejects requests with an expired token", async () => {
        const token = jwt.sign(
            { id: 1 },
            process.env.JWT_KEY,
            { expiresIn: -1 }
        );

        const response = await request(app)
        .get("/issues")
        .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(401);
        expect(response.body.message).toBe("Invalid or expired session. Please log in again.");
        expect(User.findByPk).not.toHaveBeenCalled();
        expect(Issues.findAll).not.toHaveBeenCalled();
    });

    test("accepts requests with a valid token for existing user", async () => {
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

        Issues.findAll.mockResolvedValue([]);

        const response = await request(app)
        .get("/issues")
        .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(User.findByPk).toHaveBeenCalledWith(1);
        expect(Issues.findAll).toHaveBeenCalledTimes(1);
        expect(response.body).toEqual({ message: [] });
    });

    test("rejects valid token when user does not exist", async () => {
        const token = jwt.sign(
            { id: 999 },
            process.env.JWT_KEY,
            { expiresIn: "1h" }
        );

        User.findByPk.mockResolvedValue(null);

        const response = await request(app)
        .get("/issues")
        .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(401);
        expect(response.body.message).toBe("Invalid or expired session. Please log in again.");
        expect(User.findByPk).toHaveBeenCalledWith(999);
        expect(Issues.findAll).not.toHaveBeenCalled();
    });
});
