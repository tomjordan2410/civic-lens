import type { FormEvent } from "react";
import type { User } from "../../types";
import { useState } from "react";
import "./Auth.css";
import { useAPIRequest } from "../../hooks/useAPIRequest";
import { useNavigate } from "react-router-dom";
import {
    login as loginUser,
    register as registerUser
} from "../../services/api"

export default function Auth({ mode, setToken, setCurrentUser }: { mode: "login" | "register"; setToken: (token: string) => void; setCurrentUser: (user: User) => void }) {
    const navigate = useNavigate();
    const login = mode === "login";
    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const { run, loading, error } = useAPIRequest();

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    try {
        const data = await run(() =>
        login ? loginUser({ email, password }) : registerUser({ fullName, email, password }))
        if (data.token) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        setToken(data.token);
        setCurrentUser(data.user);
        navigate("/issues", { replace: true });
        }
    } catch (error) {
        console.error("Error:", error);
    }
    };

    return (
    <main className="auth-page container py-5">
        <section className="auth-panel mx-auto" aria-labelledby="auth-heading">
            <h1 className="display-5 fw-bold mb-3">Civic Lens</h1>
            <p className="h3 mb-4">Welcome! Log in or register to see and post issues around town.</p>
            <h2 id="auth-heading" className="h3 mb-4">
                {login ? "Login" : "Register"}
            </h2>
            <form onSubmit={handleSubmit} aria-busy={loading}>
                <fieldset disabled={loading}>
                    {!login && (
                        <div className="mb-3">
                            <label htmlFor="fullName" className="form-label">Full name</label>
                            <input
                                type="text"
                                className="form-control"
                                name="fullName"
                                id="fullName"
                                autoComplete="name"
                                required
                                maxLength={100}
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                            />
                        </div>
                    )}
                    <div className="mb-3">
                        <label htmlFor="email" className="form-label">Email address</label>
                        <input
                            type="email"
                            className="form-control"
                            name="email"
                            id="email"
                            autoComplete="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </div>
                    <div className="mb-4">
                        <label htmlFor="password" className="form-label">Password</label>
                        <input
                            type="password"
                            className="form-control"
                            name="password"
                            id="password"
                            autoComplete={login ? "current-password" : "new-password"}
                            aria-describedby={login ? undefined : "password-help"}
                            required
                            minLength={login ? undefined : 8}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                        {!login && (
                            <div id="password-help" className="form-text">
                                Use at least 8 characters.
                            </div>
                        )}
                    </div>
                    {error && <div className="alert alert-danger" role="alert">{error}</div>}
                    <div className="d-flex flex-wrap gap-2">
                        <button type="submit" className="btn btn-primary">
                            {loading ? "Submitting..." : login ? "Login" : "Register"}
                        </button>
                        <button
                            type="button"
                            className="btn btn-outline-secondary"
                            onClick={() => navigate(login ? "/register" : "/login")}
                        >
                            {login ? "Switch to Register" : "Switch to Login"}
                        </button>
                    </div>
                </fieldset>
            </form>
        </section>
    </main>
    );
}
