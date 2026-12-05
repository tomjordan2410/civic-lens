import path from "node:path";
import dotenv from "dotenv";

const backendDirectory = path.resolve(__dirname, __dirname.endsWith(`${path.sep}dist${path.sep}src`) ? "../.." : "..");
dotenv.config({
    path: [path.join(backendDirectory, ".env"), path.join(backendDirectory, "../.env")]
});
