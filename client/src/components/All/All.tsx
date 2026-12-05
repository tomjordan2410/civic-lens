import type { Issue } from "../../types";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import "./All.css";
import { getIssues } from "../../services/api"

export default function All({ token }: { token: string }) {
    
    const [data, setData] = useState<Issue[] | null>(null);
    const [error, setError] = useState("");

    useEffect(() => {
    if (!token) return;
    const loadIssues = async () => {
        try {
        const result = await getIssues(token)
        setData(Array.isArray(result.message) ? result.message : [])
        } catch (err) {
        setError((err as Error).message || "Could not load issues.");
        }
    };
    loadIssues();
    }, [token]);

    return (
    <section className="allIssues container py-4" aria-labelledby="issues-heading">
        <header className="issuesHeader d-flex flex-wrap align-items-center gap-3 mb-4">
        <h1 id="issues-heading">All Issues</h1>
        {data && <span className="issuesCount">{data.length} {data.length === 1 ? "issue" : "issues"}</span>}
        </header>

        {error && (
        <p className="issuesError alert alert-danger" role="alert">
            {error}
        </p>
        )}

        {!error && data === null && (
        <p className="issuesMessage" role="status">
            Loading issues...
        </p>
        )}
        {!error && data?.length === 0 && (
        <p className="issuesMessage">No issues available.</p>
        )}

        {data && data.length > 0 && (
        <div className="issuesWrapper d-grid gap-3">
            {data.map((issue) => (
            <article className="issueCard card border-primary bg-white" key={issue.id}>
                <div className="card-body">
                    <div className="d-flex flex-wrap align-items-start justify-content-between gap-2 mb-2">
                        <h2 className="card-title h4 mb-0">
                            <Link className="link-primary" to={`/issues/${issue.id}`}>
                                {issue.title}
                            </Link>
                        </h2>
                        <span className={`badge ${issue.status === "Resolved"
                            ? "bg-success-subtle text-success-emphasis"
                            : "bg-warning-subtle text-warning-emphasis"}`}>
                            {issue.status}
                        </span>
                    </div>
                    <p className="card-text">
                        {issue.description.length > 50
                            ? `${issue.description.slice(0, 50)}...`
                            : issue.description}
                    </p>
                    <p className="card-text mb-0">{issue.votes} votes</p>
                </div>
            </article>
            ))}
        </div>
        )}
        
    </section>
    );
}
