import { useState } from "react";

export function useAPIRequest() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const run = async <T,>(operation: () => Promise<T>): Promise<T> => {
        setLoading(true);
        setError("");

        try {
            return await operation();
        } catch (err) {
            setError((err as Error).message);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    return { run, loading, error };
}