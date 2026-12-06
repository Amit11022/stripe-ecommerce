require("dotenv").config();

const { app, connectDB } = require("./app");

const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        await connectDB();
        console.log("MongoDB connected successfully.");

        app.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
}

startServer();
