import express from "express";
import db from "./db.js";
import auth from "./auth.js";
import gestao from "./gestao.js";

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

app.get("/api/health", async (req, res) => {
    try {
        await db.query("SELECT 1");

        res.json({
            status: "ok",
            database: "connected",
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(503).json({
            status: "error",
            database: "disconnected"
        });
    }
});

app.use("/api/auth", auth);
app.use("/api", gestao);

app.listen(port, () => {
    console.log(`API rodando na porta ${port}`);
});

