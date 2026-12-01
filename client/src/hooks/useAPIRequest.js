import { useState } from "react";

export function useAPIRequest() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const run = async (operation) => {
        setLoading(true);
        setError("");

        try {
            return await operation();
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    return { run, loading, error };
}