const fs = require("fs");
const path = require("path");

const localEnvPath = path.join(__dirname, "../backend/.env");
if (fs.existsSync(localEnvPath)) {
    try {
        require("../backend/node_modules/dotenv").config({ path: localEnvPath });
    } catch {
        // Ignore if dotenv is not present in deployment environments
    }
}

const { app } = require("../backend/app");

/**
 * Vercel Serverless Function entrypoint for all /api/* routes.
 * Restores the original /api/<path> when routed via vercel.json rewrites.
 */
module.exports = (req, res) => {
    const urlObj = new URL(req.url, "http://localhost");
    const vercelPath = urlObj.searchParams.get("__vercel_path");

    if (vercelPath !== null) {
        urlObj.searchParams.delete("__vercel_path");
        const qs = urlObj.searchParams.toString();
        const cleanPath = vercelPath.replace(/^\/+/, "");
        req.url = `/api${cleanPath ? `/${cleanPath}` : ""}${qs ? `?${qs}` : ""}`;
    }

    return app(req, res);
};
