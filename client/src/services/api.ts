import type { AuthResponse, Credentials, Registration, Issue, IssueInput, APIError } from "../types";

interface RequestOptions { method?: string; body?: unknown; token?: string }

const API_URL = import.meta.env.PROD
    ? "/api"
    : "http://127.0.0.1:4000/api";

async function request<T>(endpoint: string, { method = "GET", body, token }: RequestOptions = {}): Promise<T> {
    const response = await fetch(`${API_URL}/${endpoint}`, {
        method,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {})
    });

    const data = await response.json();

    if (!response.ok) {
    const error: APIError = new Error(
        data.message || `Request failed (${response.status})`
    );

    error.status = response.status;

    if (response.status === 401 && token) {
        window.dispatchEvent(
            new CustomEvent("session-expired", {
                detail: { token }
            })
        );
    }

    throw error;
}

    return data;
}

export const login = (credentials: Credentials) =>
    request<AuthResponse>("login", {
        method: "POST",
        body: credentials
    });

export const register = (details: Registration) =>
    request<AuthResponse>("register", {
        method: "POST",
        body: details
    });

export const getIssues = (token: string) =>
    request<{ message: Issue[] }>("issues", { token });

export const getIssue = (issueId: string | undefined, token: string) =>
    request<{ message: string; issue: Issue }>(`issues/${issueId}`, { token });

export const createIssue = (body: IssueInput, token: string) =>
    request<{ message: string; newIssue: Issue }>("new", {
        method: "POST",
        body,
        token
    });

export const updateIssue = (issueId: string | undefined, body: Partial<IssueInput> & { status?: string }, token: string) =>
    request<{ message: string; updatedIssue: Issue }>(`issues/${issueId}`, {
        method: "PUT",
        body,
        token
    });

export const upvoteIssue = (issueId: string | undefined, token: string) =>
    request<{ votes: number; hasVoted: boolean }>(`issues/${issueId}/vote`, {
        method: "POST",
        body: {},
        token
    });

export const deleteIssue = (issueId: string | undefined, token: string) =>
    request<{ message: string }>(`issues/${issueId}`, {
        method: "DELETE",
        token
    });
