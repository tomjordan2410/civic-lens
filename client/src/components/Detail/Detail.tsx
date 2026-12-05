import type { Issue, User } from "../../types";
import { useState, useEffect } from "react";
import { useParams } from "react-router-dom"
import { useAPIRequest } from "../../hooks/useAPIRequest";
import { deleteIssue, getIssue, upvoteIssue } from "../../services/api";
import "./Detail.css";

export default function Detail({ token, currentUser, onEdit, onDeleted }: { token: string; currentUser: User | null; onEdit: (issue: Issue) => void; onDeleted: () => void }) {
    const { issueId } = useParams()
    const [issue, setIssue] = useState<Issue | null>(null);
    const [error, setError] = useState("");
    const {
        run: runDelete,
        loading: deleting,
        error: deleteError
    } = useAPIRequest();
    const isOwner = Boolean(currentUser && issue?.userId === currentUser.id);

    const {
    run,
    loading: voting,
    error: voteError
} = useAPIRequest();


    useEffect(() => {
    if (!token) return;

    const loadIssue = async () => {
        try {
            const result = await getIssue(issueId, token);
            setIssue(result.issue);
        } catch (err) {
            setError((err as Error).message);
        }
    };

    loadIssue();
}, [issueId, token]);


    const handleUpvote = async () => {
        try {
            const result = await run(() => upvoteIssue(issueId, token))
            ;

            setIssue((currentIssue) => ({
                ...currentIssue!,
                votes: result.votes,
                hasVoted: result.hasVoted
            }));
        } catch (error) {
            console.error("Could not vote:", error);
        }
    };

    const handleDelete = async () => {
        if (!isOwner || deleting || voting) return;
        if (!window.confirm("Are you sure you want to delete this issue?")) return;

        try {
            await runDelete(() => deleteIssue(issueId, token));
        } catch {
            return;
        }

        onDeleted();
    };

    if (error) return <p className="container my-4 alert alert-danger" role="alert">{error}</p>;
    if (!issue) return <p className="container my-4" role="status">Loading issue...</p>;
    return (
    <main className="container py-4">
        <article className="issue-detail card text-center border-primary bg-white" aria-labelledby="issue-title">
            <div className="card-body p-4">
                <h1 id="issue-title" className="card-title h4">{issue.title}</h1>
                <p className="card-text issue-detail-description">{issue.description}</p>
                <p className="card-text">Category: {issue.category}</p>
                <p className="card-text">
                    <span className={`badge ${issue.status === "Resolved"
                        ? "bg-success-subtle text-success-emphasis"
                        : "bg-warning-subtle text-warning-emphasis"}`}>
                        {issue.status}
                    </span>
                </p>
                <p className="card-text" aria-live="polite">Votes: {issue.votes}</p>
                <p className="card-text text-body-secondary">Posted: {new Date(issue.createdAt).toLocaleDateString()}</p>
                <div className="d-flex flex-wrap justify-content-center gap-2">
                    <button
                        className="btn btn-primary"
                        type="button"
                        onClick={handleUpvote}
                        disabled={voting || deleting || issue.hasVoted}
                    >
                        {issue.hasVoted ? "Upvoted" : voting ? "Voting..." : "Upvote"}
                    </button>
                    {isOwner && (
                        <>
                            <button className="btn btn-primary" type="button" onClick={() => onEdit(issue)} disabled={deleting}>
                                Edit Post
                            </button>
                            <button className="btn btn-danger" type="button" onClick={handleDelete} disabled={deleting || voting}>
                                {deleting ? "Deleting..." : "Delete Issue"}
                            </button>
                        </>
                    )}
                </div>
                {voteError && <p className="alert alert-danger mt-3 mb-0" role="alert">{voteError}</p>}
                {deleteError && <p className="alert alert-danger mt-3 mb-0" role="alert">{deleteError}</p>}
            </div>
        </article>
    </main>
    );
}
