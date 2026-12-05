import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

// Keep Sequelize CLI's filename and template conventions, with typed source output.
const temporaryDirectory = mkdtempSync(path.join(tmpdir(), "civic-lens-migration-"));
try {
    execFileSync(process.execPath, [
        require.resolve("sequelize-cli/lib/sequelize"),
        "migration:generate", "--name", ...process.argv.slice(2),
        "--migrations-path", temporaryDirectory
    ], { stdio: "pipe" });
    const filename = readdirSync(temporaryDirectory).find(file => file.endsWith(".js"))!;
    const source = readFileSync(path.join(temporaryDirectory, filename), "utf8")
        .replace("/** @type {import('sequelize-cli').Migration} */", "")
        .replace("module.exports =", "export =")
        .replaceAll("(queryInterface, Sequelize)", "(queryInterface: QueryInterface, Sequelize: typeof SequelizeTypes)");
    mkdirSync("migrations", { recursive: true });
    const destination = path.join("migrations", filename.replace(/\.js$/, ".ts"));
    writeFileSync(destination,
        'import type { QueryInterface } from "sequelize";\n' +
        'import type * as SequelizeTypes from "sequelize";\n' + source,
        { flag: "wx" });
    console.log(`New migration was created at ${destination}`);
} finally {
    rmSync(temporaryDirectory, { recursive: true, force: true });
}
