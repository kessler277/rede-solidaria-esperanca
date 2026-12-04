import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import db from "./db.js";

const router = express.Router();

router.post("/login", async (req, res) => {
    try {
        const { email, senha } = req.body;

        if (!email || !senha) {
            return res.status(400).json({
                mensagem: "Preencha todos os campos."
            });
        }

        const [usuarios] = await db.execute(
            "SELECT * FROM usuario WHERE email = ? AND ativo = 1",
            [email]
        );

        const usuario = usuarios[0];

        if (!usuario || !(await bcrypt.compare(senha, usuario.senha_hash))) {
            return res.status(401).json({
                mensagem: "Email ou senha incorretos."
            });
        }

        const dados = {
            id: usuario.id_usuario,
            nome: usuario.nome,
            perfil: usuario.perfil
        };

        const token = jwt.sign(dados, process.env.JWT_SECRET, {
            expiresIn: "8h",
            algorithm: "HS256"
        });

        res.json({ token, usuario: dados });
    } catch {
        res.status(500).json({
            mensagem: "Erro interno no servidor."
        });
    }
});

export function autenticar(req, res, next) {
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
        return res.status(401).json({
            mensagem: "Acesso nao autorizado."
        });
    }

    try {
        req.usuario = jwt.verify(
            header.slice(7),
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );
        next();
    } catch {
        res.status(401).json({
            mensagem: "Token invalido ou expirado."
        });
    }
}

router.get("/me", autenticar, (req, res) => {
    res.json(req.usuario);
});

export default router;
