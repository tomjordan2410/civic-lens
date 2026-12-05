import app from "./app.js";
import { db } from "./src/db.js";

const HOST = process.env.HOST!;
const PORT = Number(process.env.PORT);

async function startServer() {
    try {
        await db.authenticate();
        await db.sync();
        console.log("[database] running");

        app.listen(PORT, HOST, () => {
            console.log(`[server] running on ${HOST}:${PORT}`);
        });
    } catch (err) {
        console.error(err);
        await db.close();
        process.exitCode = 1;
    }
}

startServer();
