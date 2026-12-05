import type { FormEvent } from "react";
import type { Issue } from "../../types";
import IssueFields from "../IssueFields/IssueFields";
import { useState } from "react";
import { createIssue } from "../../services/api";
import { useAPIRequest } from "../../hooks/useAPIRequest";

export default function Create({ token, onCreated }: { token: string; onCreated: (issue: Issue) => void }) {
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [category, setCategory] = useState("");
    const [success, setSuccess] = useState("");

    const { run, loading, error } = useAPIRequest();

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSuccess("");

    const body = { title, description, category };

    try {
        const data = await run(() => createIssue(body, token));
        onCreated(data.newIssue);

        setSuccess(data.message);
        setTitle("");
        setDescription("");
        setCategory("");
    } catch (error) {
        console.error("Error:", error);
    }
    };
    return (
    <main className="container py-5">
        <section className="issue-form-panel mx-auto" aria-labelledby="issue-form-heading">
        <h1 id="issue-form-heading" className="h3 mb-4">Post a New Issue</h1>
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
        <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? "Submitting..." : "Create Post"}
        </button>
        </fieldset>
        {error && <p className="alert alert-danger mt-3" role="alert">{error}</p>}
        {success && <p className="alert alert-success mt-3" role="status">{success}</p>}
        </form>
        </section>
    </main>
    );
}
