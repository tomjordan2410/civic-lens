import type { FormEvent } from "react";
import type { Issue } from "../../types";
import IssueFields from "../IssueFields/IssueFields";
import { useState, useEffect } from "react";
import { useAPIRequest } from "../../hooks/useAPIRequest";
import { useParams } from "react-router-dom";
import { getIssue, updateIssue } from "../../services/api";

export default function Edit({ token, onUpdated }: { token: string; onUpdated: (issue: Issue) => void }) {
    const { issueId } = useParams();
    const [title, setTitle] = useState("");
    const [fetchError, setFetchError] = useState("");
    const [fetching, setFetching] = useState(true);
    const [description, setDescription] = useState("");
    const [category, setCategory] = useState("");
    const [status, setStatus] = useState("Open");
    const { run, loading, error } = useAPIRequest();

    useEffect(() => {
    if (!token) return;
    const loadIssue = async () => {
        try {
        const result = await getIssue(issueId, token);
        setTitle(result.issue.title);
        setDescription(result.issue.description);
        setCategory(result.issue.category);
        setStatus(result.issue.status);
        } catch (err) {
        setFetchError((err as Error).message || "Failed to load issue.");
        } finally {
        setFetching(false);
        }
    };
    loadIssue();
    }, [issueId, token]);
    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const body = { title, description, category, status };

    try {
        const data = await run(() => updateIssue(issueId, body, token));

        onUpdated(data.updatedIssue);
    } catch (error) {
        console.error("Error:", error);
    }
    };

    if (fetchError) return <p className="container my-4 alert alert-danger" role="alert">{fetchError}</p>;
    if (fetching) return <p className="container my-4" role="status">Loading issue...</p>;

    return (
    <main className="container py-5">
        <section className="issue-form-panel mx-auto" aria-labelledby="issue-form-heading">
        <h1 id="issue-form-heading" className="h3 mb-4">Edit Post</h1>
        <form className="issue-form" onSubmit={handleSubmit} aria-busy={loading}>
        <fieldset disabled={loading}>
            <IssueFields
                title={title}
                setTitle={setTitle}
                description={description}
                setDescription={setDescription}
                category={category}
                setCategory={setCategory}
            />
            <div className="mb-4">
                <label htmlFor="status" className="form-label">Status</label>
                <select
                    className="form-select"
                    id="status"
                    name="status"
                    required
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                >
                    <option value="Open">Open</option>
                    <option value="Resolved">Resolved</option>
                </select>
            </div>
        <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? "Submitting..." : "Save Changes"}
        </button>
        </fieldset>
        {error && <p className="alert alert-danger mt-3" role="alert">{error}</p>}
        </form>
        </section>
    </main>
    );
}
