export interface User {
    id: number;
    fullName: string;
    email: string;
}

export interface Issue {
    id: number;
    userId: number;
    title: string;
    description: string;
    category: string;
    status: string;
    votes: number;
    createdAt: string;
    updatedAt: string;
    hasVoted?: boolean;
}

export type IssueInput = Pick<Issue, "title" | "description" | "category">;
export interface Credentials { email: string; password: string }
export interface Registration extends Credentials { fullName: string }
export interface AuthResponse { message: string; token: string; user: User }
export interface APIError extends Error { status?: number }

declare global {
    interface WindowEventMap {
        "session-expired": CustomEvent<{ token: string }>;
    }
}
