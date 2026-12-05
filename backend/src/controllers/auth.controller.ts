import type { RequestHandler } from "express";
import { User } from "../models/auth.model";
import bcrypt from "bcrypt";
const SALT = Number(process.env.SALT);
import jwt from "jsonwebtoken";
const JWT_KEY = process.env.JWT_KEY!;

let registerUser: RequestHandler = async (req, res) => {
    const { fullName, email, password } = req.body;
    let normalizedEmail = email.trim().toLowerCase();
    let newUser = await User.create({
    fullName: fullName.trim(),
    email: normalizedEmail,
    password: bcrypt.hashSync(password, SALT),
    });

    const token = jwt.sign({ id: newUser.dataValues.id }, JWT_KEY, {
    expiresIn: "24h",
    });

    res.status(201).json({
    message: "User created.",
    token,
    user: {
        id: newUser.id,
        fullName: newUser.fullName,
        email: newUser.email,
    },
    });
    };

    let loginUser: RequestHandler = async (req, res) => {

    const { email, password } = req.body || {};

if (
    typeof email !== "string" ||
    !email.trim() ||
    typeof password !== "string" ||
    !password.trim()
) {
    return res.status(400).json({
    message: "Email and password are required.",
    });
}
    let normalizedEmail = email.trim().toLowerCase();

    let foundUser = await User.findOne({
    where: {
        email: normalizedEmail,
    },
    });

    if (!foundUser) {
    res.status(401).json({
        message: "Invalid email or password.",
    });
    return;
    }

    let { dataValues: user } = foundUser;

    let verifyPwd = await bcrypt.compare(password, user.password);

    if (!verifyPwd) {
    res.status(401).json({
        message: "Invalid email or password.",
    });
    return;
    }

    const token = jwt.sign({ id: user.id }, JWT_KEY, { expiresIn: "24h" });

    res.status(200).json({
    message: `${user.email} logged in.`,
    token,
    user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
    },
    });
    };

export { registerUser, loginUser };
