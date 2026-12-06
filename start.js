const { spawn } = require("child_process");
const path = require("path");

console.log("==================================================");
console.log("⚡ Starting ShopEase Fullstack with Stripe");
console.log("==================================================");

const backend = spawn(process.execPath, ["server.js"], {
    cwd: path.join(__dirname, "backend"),
    env: process.env
});

backend.stdout.on("data", (data) => process.stdout.write(`[BACKEND] ${data}`));
backend.stderr.on("data", (data) => process.stderr.write(`[BACKEND ERR] ${data}`));

const frontend = spawn(
    process.execPath,
    [path.join(__dirname, "frontend", "node_modules", "vite", "bin", "vite.js")],
    {
        cwd: path.join(__dirname, "frontend"),
        env: process.env
    }
);

frontend.stdout.on("data", (data) => process.stdout.write(`[FRONTEND] ${data}`));
frontend.stderr.on("data", (data) => process.stderr.write(`[FRONTEND ERR] ${data}`));

const cleanup = () => {
    console.log("\nShutting down backend and frontend services...");
    backend.kill();
    frontend.kill();
    process.exit(0);
};

process.on("SIGINT", cleanup);
process.on("SIGTERM", cleanup);
