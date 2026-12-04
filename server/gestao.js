import express from "express";
import db from "./db.js";
import { autenticar } from "./auth.js";

const router = express.Router();

router.use(autenticar);

router.get("/dashboard", async (req, res) => {
    const [dados] = await db.query(`
        SELECT
        (SELECT COUNT(*) FROM doador) AS doadores,
        (SELECT COUNT(*) FROM beneficiario) AS beneficiarios,
        (SELECT COUNT(*) FROM doacao) AS doacoes,
        (SELECT COUNT(*) FROM entrega) AS entregas
    `);

    res.json(dados[0]);
});

router.get("/doadores", async (req, res) => {
    const [dados] = await db.query(
        "SELECT * FROM doador ORDER BY nome"
    );

    res.json(dados);
});

router.post("/doadores", async (req, res) => {
    const { nome, email, telefone } = req.body;
    const cpf = String(req.body.cpf || "").replace(/\D/g, "");

    if (cpf.length !== 11) {
        return res.status(400).json({
            mensagem: "Informe um CPF com 11 digitos."
        });
    }

    if (typeof nome !== "string" || !nome.trim() ||
        typeof email !== "string" || !email.trim()) {
        return res.status(400).json({
            mensagem: "Informe nome e email."
        });
    }

    const [resultado] = await db.execute(
        `INSERT INTO doador
        (nome, cpf, email, telefone, data_cadastro)
        VALUES (?, ?, ?, ?, CURDATE())`,
        [nome.trim(), cpf, email.trim(), telefone || null]
    );

    res.status(201).json({ id: resultado.insertId });
});

router.put("/doadores/:id", async (req, res) => {
    const { nome, email, telefone } = req.body;
    const cpf = String(req.body.cpf || "").replace(/\D/g, "");

    if (cpf.length !== 11) {
        return res.status(400).json({
            mensagem: "Informe um CPF com 11 digitos."
        });
    }

    if (typeof nome !== "string" || !nome.trim() ||
        typeof email !== "string" || !email.trim()) {
        return res.status(400).json({
            mensagem: "Informe nome e email."
        });
    }

    const [resultado] = await db.execute(
        "UPDATE doador SET nome=?, cpf=?, email=?, telefone=? WHERE id_doador=?",
        [nome.trim(), cpf, email.trim(), telefone || null, req.params.id]
    );

    if (!resultado.affectedRows) {
        return res.status(404).json({
            mensagem: "Doador nao encontrado."
        });
    }

    res.json({ mensagem: "Doador atualizado!" });
});

router.delete("/doadores/:id", async (req, res) => {
    const [resultado] = await db.execute(
        "DELETE FROM doador WHERE id_doador=?",
        [req.params.id]
    );

    if (!resultado.affectedRows) {
        return res.status(404).json({
            mensagem: "Doador nao encontrado."
        });
    }

    res.json({ mensagem: "Doador excluido!" });
});

router.get("/beneficiarios", async (req, res) => {
    const [dados] = await db.query(
        "SELECT * FROM beneficiario ORDER BY nome"
    );
    res.json(dados);
});

function validarBeneficiario(dados) {
    const cpf = String(dados.cpf || "").replace(/\D/g, "");
    const nome = String(dados.nome || "").trim();
    const endereco = String(dados.endereco || "").trim();
    const familiares = Number(dados.quantidade_familiares);

    if (!nome || cpf.length !== 11 || !endereco ||
        !Number.isInteger(familiares) || familiares < 1) {
        return null;
    }

    return [
        nome, cpf, dados.telefone || null,
        endereco, familiares
    ];
}

router.post("/beneficiarios", async (req, res) => {
    const dados = validarBeneficiario(req.body);

    if (!dados) {
        return res.status(400).json({
            mensagem: "Confira os campos obrigatorios."
        });
    }

    const [resultado] = await db.execute(
        `INSERT INTO beneficiario
        (nome, cpf, telefone, endereco, quantidade_familiares, data_cadastro)
        VALUES (?, ?, ?, ?, ?, CURDATE())`,
        dados
    );

    res.status(201).json({ id: resultado.insertId });
});

router.put("/beneficiarios/:id", async (req, res) => {
    const dados = validarBeneficiario(req.body);

    if (!dados) {
        return res.status(400).json({
            mensagem: "Confira os campos obrigatorios."
        });
    }

    const [resultado] = await db.execute(
        `UPDATE beneficiario SET nome=?, cpf=?, telefone=?,
        endereco=?, quantidade_familiares=?
        WHERE id_beneficiario=?`,
        [...dados, req.params.id]
    );

    if (!resultado.affectedRows) {
        return res.status(404).json({
            mensagem: "Beneficiario nao encontrado."
        });
    }

    res.json({ mensagem: "Beneficiario atualizado!" });
});

router.delete("/beneficiarios/:id", async (req, res) => {
    const [resultado] = await db.execute(
        "DELETE FROM beneficiario WHERE id_beneficiario=?",
        [req.params.id]
    );

    if (!resultado.affectedRows) {
        return res.status(404).json({
            mensagem: "Beneficiario nao encontrado."
        });
    }

    res.json({ mensagem: "Beneficiario excluido!" });
});

router.get("/categorias", async (req, res) => {
    const [dados] = await db.query(
        "SELECT * FROM categoria ORDER BY nome"
    );
    res.json(dados);
});

router.post("/categorias", async (req, res) => {
    const nome = String(req.body.nome || "").trim();

    if (!nome || nome.length > 100) {
        return res.status(400).json({
            mensagem: "Informe um nome de categoria valido."
        });
    }

    const [r] = await db.execute(
        "INSERT INTO categoria (nome, descricao) VALUES (?, ?)",
        [nome, req.body.descricao || null]
    );

    res.status(201).json({ id: r.insertId });
});

router.get("/itens", async (req, res) => {
    const [dados] = await db.query(`
        SELECT i.*, c.nome AS categoria
        FROM item i
        JOIN categoria c ON c.id_categoria = i.id_categoria
        ORDER BY i.nome
    `);

    res.json(dados);
});

router.post("/itens", async (req, res) => {
    const { id_categoria, nome, prioridade } = req.body;

    if (!String(nome || "").trim() ||
        !Number.isInteger(Number(id_categoria)) ||
        Number(id_categoria) < 1 ||
        !["baixa", "media", "alta"].includes(prioridade)) {
        return res.status(400).json({
            mensagem: "Confira os dados do produto."
        });
    }

    const [r] = await db.execute(
        `INSERT INTO item
         (id_categoria, nome, quantidade, prioridade)
         VALUES (?, ?, 0, ?)`,
        [id_categoria, nome.trim(), prioridade]
    );

    res.status(201).json({ id: r.insertId });
});

router.get("/doacoes", async (req, res) => {
    const [dados] = await db.query(`
        SELECT d.id_doacao, p.nome AS doador,
        DATE_FORMAT(d.data_doacao, '%d/%m/%Y') AS data_doacao,
        d.descricao, d.status,
        i.nome AS produto, di.quantidade
        FROM doacao d
        JOIN doador p ON p.id_doador = d.id_doador
        LEFT JOIN doacao_item di ON di.id_doacao = d.id_doacao
        LEFT JOIN item i ON i.id_item = di.id_item
        ORDER BY d.id_doacao DESC
    `);

    const doacoes = new Map();

    for (const d of dados) {
        if (!doacoes.has(d.id_doacao)) {
            doacoes.set(d.id_doacao, {
                id: d.id_doacao,
                doador: d.doador,
                data: d.data_doacao,
                descricao: d.descricao,
                status: d.status,
                itens: []
            });
        }

        if (d.produto) {
            doacoes.get(d.id_doacao).itens.push(
                `${d.produto} (${d.quantidade})`
            );
        }
    }

    res.json([...doacoes.values()]);
});

router.post("/doacoes", async (req, res) => {
    const { id_doador, descricao, itens } = req.body;

    if (!Number.isInteger(Number(id_doador)) ||
        Number(id_doador) < 1 ||
        !String(descricao || "").trim() ||
        !Array.isArray(itens) || !itens.length) {
        return res.status(400).json({
            mensagem: "Preencha os dados da doacao."
        });
    }

    const produtos = new Set();

    for (const item of itens) {
        const id = Number(item.id_item);
        const qtd = Number(item.quantidade);

        if (!Number.isInteger(id) || id < 1 ||
            !Number.isInteger(qtd) || qtd < 1 ||
            qtd > 2147483647 || produtos.has(id)) {
            return res.status(400).json({
                mensagem: "Confira as quantidades e nao repita produtos."
            });
        }

        produtos.add(id);
    }

    const conn = await db.getConnection();

    try {
        await conn.beginTransaction();

        const [doadores] = await conn.execute(
            "SELECT id_doador FROM doador WHERE id_doador=? AND ativo=1",
            [id_doador]
        );

        if (!doadores.length) {
            await conn.rollback();
            return res.status(400).json({
                mensagem: "Doador invalido."
            });
        }

        const [r] = await conn.execute(`
            INSERT INTO doacao
            (id_doador, id_usuario, data_doacao, descricao,
             status, data_entrega)
            VALUES (?, ?, CURDATE(), ?, 'entregue', CURDATE())
        `, [id_doador, req.usuario.id, descricao]);

        const ordenados = [...itens].sort(
            (a, b) => Number(a.id_item) - Number(b.id_item)
        );

        for (const item of ordenados) {
            const [estoque] = await conn.execute(
                `UPDATE item SET quantidade = quantidade + ?
                 WHERE id_item=? AND ativo=1`,
                [Number(item.quantidade), Number(item.id_item)]
            );

            if (!estoque.affectedRows) {
                await conn.rollback();
                return res.status(400).json({
                    mensagem: "Produto invalido ou inativo."
                });
            }

            await conn.execute(`
                INSERT INTO doacao_item
                (id_doacao, id_item, quantidade)
                VALUES (?, ?, ?)
            `, [r.insertId, item.id_item, item.quantidade]);
        }

        await conn.commit();

        res.status(201).json({
            mensagem: "Doacao registrada!",
            id: r.insertId
        });

    } catch (erro) {
        await conn.rollback();
        throw erro;
    } finally {
        conn.release();
    }
});

router.get("/entregas", async (req, res) => {
    const [dados] = await db.query(`
        SELECT e.id_entrega, b.nome AS beneficiario,
        DATE_FORMAT(e.data_entrega, '%d/%m/%Y') AS data,
        e.observacao, i.nome AS produto, ei.quantidade
        FROM entrega e
        JOIN beneficiario b
            ON b.id_beneficiario = e.id_beneficiario
        LEFT JOIN entrega_item ei
            ON ei.id_entrega = e.id_entrega
        LEFT JOIN item i ON i.id_item = ei.id_item
        ORDER BY e.id_entrega DESC
    `);

    const entregas = new Map();

    for (const e of dados) {
        if (!entregas.has(e.id_entrega)) {
            entregas.set(e.id_entrega, {
                id: e.id_entrega,
                beneficiario: e.beneficiario,
                data: e.data,
                observacao: e.observacao,
                itens: []
            });
        }

        if (e.produto) {
            entregas.get(e.id_entrega).itens.push(
                `${e.produto} (${e.quantidade})`
            );
        }
    }

    res.json([...entregas.values()]);
});

router.post("/entregas", async (req, res) => {
    const { id_beneficiario, observacao, itens } = req.body;

    if (!Number.isInteger(Number(id_beneficiario)) ||
        Number(id_beneficiario) < 1 ||
        String(observacao || "").length > 255 ||
        !Array.isArray(itens) || !itens.length) {
        return res.status(400).json({
            mensagem: "Confira os dados da entrega."
        });
    }

    const produtos = new Set();

    for (const item of itens) {
        const id = Number(item.id_item);
        const qtd = Number(item.quantidade);

        if (!Number.isInteger(id) || id < 1 ||
            !Number.isInteger(qtd) || qtd < 1 ||
            qtd > 2147483647 || produtos.has(id)) {
            return res.status(400).json({
                mensagem: "Confira as quantidades e nao repita produtos."
            });
        }

        produtos.add(id);
    }

    const conn = await db.getConnection();

    try {
        await conn.beginTransaction();

        const [beneficiarios] = await conn.execute(
            "SELECT id_beneficiario FROM beneficiario WHERE id_beneficiario=? AND ativo=1",
            [id_beneficiario]
        );

        if (!beneficiarios.length) {
            await conn.rollback();
            return res.status(400).json({
                mensagem: "Beneficiario invalido."
            });
        }

        const [r] = await conn.execute(`
            INSERT INTO entrega
            (id_beneficiario, id_usuario, data_entrega, observacao)
            VALUES (?, ?, CURDATE(), ?)
        `, [id_beneficiario, req.usuario.id, observacao || null]);

        const ordenados = [...itens].sort(
            (a, b) => Number(a.id_item) - Number(b.id_item)
        );

        for (const item of ordenados) {
            const qtd = Number(item.quantidade);

            const [estoque] = await conn.execute(`
                UPDATE item
                SET quantidade = quantidade - ?
                WHERE id_item=? AND quantidade >= ? AND ativo=1
            `, [qtd, item.id_item, qtd]);

            if (!estoque.affectedRows) {
                await conn.rollback();

                return res.status(400).json({
                    mensagem: "Estoque insuficiente ou produto indisponivel."
                });
            }

            await conn.execute(`
                INSERT INTO entrega_item
                (id_entrega, id_item, quantidade)
                VALUES (?, ?, ?)
            `, [r.insertId, item.id_item, qtd]);
        }

        await conn.commit();

        res.status(201).json({
            mensagem: "Entrega registrada!",
            id: r.insertId
        });

    } catch (erro) {
        await conn.rollback();
        throw erro;
    } finally {
        conn.release();
    }
});

router.use((erro, req, res, next) => {
    if (erro.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
            mensagem: "Ja existe um cadastro com estes dados."
        });
    }

    if (erro.code === "ER_ROW_IS_REFERENCED_2") {
        return res.status(409).json({
            mensagem: "Este cadastro possui registros vinculados."
        });
    }

    console.error(erro.code || "Erro interno");

    res.status(500).json({
        mensagem: "Erro ao processar a solicitacao."
    });
});

export default router;





