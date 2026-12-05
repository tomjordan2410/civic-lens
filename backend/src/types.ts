import type { Model, Optional } from "sequelize";

export type Role = "viewer" | "editor" | "admin";

export interface UserAttributes {
    id: number;
    fullName: string;
    email: string;
    password: string;
    role: Role;
    createdAt: Date;
    updatedAt: Date;
}
export interface UserModel extends Model<UserAttributes, Optional<UserAttributes, "id" | "role" | "createdAt" | "updatedAt">>, UserAttributes {}

export interface IssueAttributes {
    id: number;
    userId: number;
    title: string;
    description: string;
    category: string;
    status: string;
    votes: number;
    createdAt: Date;
    updatedAt: Date;
}
export interface IssueModel extends Model<IssueAttributes, Optional<IssueAttributes, "id" | "category" | "status" | "votes" | "createdAt" | "updatedAt">>, IssueAttributes {}

export interface VoteAttributes {
    id: number;
    userId: number;
    issueId: number;
    createdAt: Date;
    updatedAt: Date;
}
export interface VoteModel extends Model<VoteAttributes, Optional<VoteAttributes, "id" | "createdAt" | "updatedAt">>, VoteAttributes {}

declare global {
    namespace Express {
        interface Request {
            // Issue routes run after the existing session middleware.
            user: UserModel;
        }
    }
}
