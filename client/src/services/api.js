const API_URL = "http://127.0.0.1:4000";

async function request(endpoint, { method = "GET", body, token } = {}) {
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
    const error = new Error(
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

export const login = (credentials) =>
    request("login", {
        method: "POST",
        body: credentials
    });

export const register = (details) =>
    request("register", {
        method: "POST",
        body: details
    });

export const getIssues = (token) =>
    request("issues", { token });

export const getIssue = (issueId, token) =>
    request(`issues/${issueId}`, { token });

export const createIssue = (body, token) =>
    request("new", {
        method: "POST",
        body,
        token
    });

export const updateIssue = (issueId, body, token) =>
    request(`issues/${issueId}`, {
        method: "PUT",
        body,
        token
    });

export const upvoteIssue = (issueId, token) =>
    request(`issues/${issueId}/vote`, {
        method: "POST",
        body: {},
        token
    });

export const deleteIssue = (issueId, token) =>
    request(`issues/${issueId}`, {
        method: "DELETE",
        token
    });
