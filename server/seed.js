import bcrypt from "bcryptjs";
import db from "./db.js";

try {
    const senha = await bcrypt.hash("Esperanca123!", 12);

    await db.execute(
        `INSERT INTO usuario (nome, email, senha_hash, perfil)
         SELECT ?, ?, ?, ?
         WHERE NOT EXISTS (
             SELECT 1 FROM usuario WHERE email = ?
         )`,
        [
            "Administrador",
            "admin@esperanca.com",
            senha,
            "coordenador",
            "admin@esperanca.com"
        ]
    );

    console.log("Usuario de demonstracao preparado!");
} finally {
    await db.end();
}
