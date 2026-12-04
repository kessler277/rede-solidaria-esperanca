import "./style.css";

const login = document.querySelector("#login");
const painel = document.querySelector("#painel");
const mensagem = document.querySelector("#mensagem");

function mostrarLogin() {
    sessionStorage.removeItem("token");
    painel.hidden = true;
    login.hidden = false;
}

async function mostrarPainel(usuario) {
    login.hidden = true;
    painel.hidden = false;
    abrirVisaoGeral();
    document.querySelector("#boasVindas").textContent =
        `Bem-vindo, ${usuario.nome}!`;

    try {
        const resposta = await fetch("/api/health");
        const dados = await resposta.json();

        document.querySelector("#statusApi").textContent =
            dados.database === "connected"
            ? "API online - Banco de dados conectado."
            : "Banco de dados indisponível.";
    } catch {
        document.querySelector("#statusApi").textContent =
            "API indisponível.";
    }
}

document.querySelector("#loginForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    mensagem.textContent = "";

    try {
        const resposta = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                email: document.querySelector("#email").value,
                senha: document.querySelector("#senha").value
            })
        });

        const dados = await resposta.json();

        if (!resposta.ok) {
            throw new Error(dados.mensagem || "Erro no login.");
        }

        sessionStorage.setItem("token", dados.token);
        event.target.reset();
        mostrarPainel(dados.usuario);
    } catch (error) {
        mensagem.textContent = error.message;
    }
});

document.querySelector("#sair").addEventListener("click", mostrarLogin);

async function verificarSessao() {
    const token = sessionStorage.getItem("token");
    if (!token) return;

    try {
        const resposta = await fetch("/api/auth/me", {
            headers: { Authorization: `Bearer ${token}` }
        });

        if (!resposta.ok) throw new Error();

        mostrarPainel(await resposta.json());
    } catch {
        mostrarLogin();
    }
}

verificarSessao();


async function api(rota, metodo = "GET", corpo) {
    const resposta = await fetch(`/api/${rota}`, {
        method: metodo,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionStorage.getItem("token")}`
        },
        body: corpo ? JSON.stringify(corpo) : undefined
    });

    if (resposta.status === 401) {
        mostrarLogin();
        mensagem.textContent = "Sessão expirada. Entre novamente.";
        throw new Error("Sessão expirada.");
    }

    const dados = await resposta.json();

    if (!resposta.ok) {
        throw new Error(dados.mensagem || "Erro na operação.");
    }

    return dados;
}

const menu = document.querySelectorAll("nav button");
const cards = document.querySelector(".cards");
const statusSistema = document.querySelector(".status");

const areaDoadores = document.createElement("section");
areaDoadores.hidden = true;

areaDoadores.innerHTML = `
    <article>
        <h2>Gerenciamento de doadores</h2>
        <form id="formDoador">
            <input type="hidden" id="idDoador">

            <label>Nome completo</label>
            <input id="nomeDoador" maxlength="150" required>

            <label>CPF</label>
            <input id="cpfDoador" maxlength="14" placeholder="000.000.000-00" required>

            <label>E-mail</label>
            <input id="emailDoador" type="email" maxlength="100" required>

            <label>Telefone</label>
            <input id="telefoneDoador" maxlength="20">

            <button type="submit">Salvar doador</button>
            <button type="button" id="cancelarEdicao">Cancelar</button>
        </form>
        <p id="mensagemDoador" role="status"></p>
    </article>

    <article class="lista">
        <h2>Doadores cadastrados</h2>
        <div class="tabela">
            <table>
                <thead>
                    <tr>
                        <th>Nome</th>
                        <th>CPF</th><th>E-mail</th>
                        <th>Telefone</th>
                        <th>Ações</th>
                    </tr>
                </thead>
                <tbody id="listaDoadores"></tbody>
            </table>
        </div>
    </article>
`;

document.querySelector("main").append(areaDoadores);

const campo = id => document.getElementById(id);

async function atualizarDashboard() {
    const valores = cards.querySelectorAll("strong");

    try {
        const dados = await api("dashboard");

        [dados.doadores, dados.beneficiarios,
         dados.doacoes, dados.entregas].forEach((valor, i) => {
            valores[i].textContent = valor;
        });
    } catch {
        valores.forEach(el => el.textContent = "--");
    }
}

function abrirVisaoGeral() {
    const entregas = document.querySelector("#areaEntregas");
    if (entregas) entregas.hidden = true;
    const doacoes = document.querySelector("#areaDoacoes");
    if (doacoes) doacoes.hidden = true;
    const estoque = document.querySelector("#areaEstoque");
    if (estoque) estoque.hidden = true;
    const area = document.querySelector("#areaBeneficiarios");
    if (area) area.hidden = true;
    areaDoadores.hidden = true;
    cards.hidden = false;
    statusSistema.hidden = false;
    atualizarDashboard();
}

menu[0].addEventListener("click", abrirVisaoGeral);

menu[1].disabled = false;

menu[1].addEventListener("click", () => {
    cards.hidden = true;
    statusSistema.hidden = true;
    areaDoadores.hidden = false;
    carregarDoadores();
});

async function carregarDoadores() {
    try {
        const doadores = await api("doadores");
        const lista = campo("listaDoadores");

        lista.replaceChildren();

        for (const doador of doadores) {
            const linha = document.createElement("tr");

            for (const valor of [doador.nome, doador.cpf, doador.email, doador.telefone]) {
                const td = document.createElement("td");
                td.textContent = valor || "-";
                linha.append(td);
            }

            const acoes = document.createElement("td");

            const editar = document.createElement("button");
            editar.textContent = "Editar";
            editar.onclick = () => editarDoador(doador);

            const excluir = document.createElement("button");
            excluir.textContent = "Excluir";
            excluir.className = "excluir";
            excluir.onclick = () => excluirDoador(doador.id_doador);

            acoes.append(editar, excluir);
            linha.append(acoes);
            lista.append(linha);
        }
    } catch (erro) {
        campo("mensagemDoador").textContent = erro.message;
    }
}

function editarDoador(doador) {
    campo("idDoador").value = doador.id_doador;
    campo("nomeDoador").value = doador.nome;
    campo("cpfDoador").value = doador.cpf;
    campo("emailDoador").value = doador.email;
    campo("telefoneDoador").value = doador.telefone || "";
    campo("nomeDoador").focus();
}

campo("cancelarEdicao").onclick = () => {
    campo("formDoador").reset();
    campo("idDoador").value = "";
};

campo("formDoador").addEventListener("submit", async event => {
    event.preventDefault();

    const id = campo("idDoador").value;

    const dados = {
        nome: campo("nomeDoador").value,
        cpf: campo("cpfDoador").value,
        email: campo("emailDoador").value,
        telefone: campo("telefoneDoador").value
    };

    try {
        await api(
            id ? `doadores/${id}` : "doadores",
            id ? "PUT" : "POST",
            dados
        );

        event.target.reset();
        campo("idDoador").value = "";
        campo("mensagemDoador").textContent = "Doador salvo com sucesso!";

        await carregarDoadores();
        atualizarDashboard();
    } catch (erro) {
        campo("mensagemDoador").textContent = erro.message;
    }
});

async function excluirDoador(id) {
    if (!confirm("Deseja realmente excluir este doador?")) return;

    try {
        await api(`doadores/${id}`, "DELETE");
        campo("mensagemDoador").textContent = "Doador excluído com sucesso!";
        await carregarDoadores();
        atualizarDashboard();
    } catch (erro) {
        campo("mensagemDoador").textContent = erro.message;
    }
}


const areaBeneficiarios = document.createElement("section");
areaBeneficiarios.id = "areaBeneficiarios";
areaBeneficiarios.hidden = true;

areaBeneficiarios.innerHTML = `
    <article>
        <h2>Gerenciamento de beneficiários</h2>

        <form id="formBeneficiario">
            <input type="hidden" id="idBeneficiario">

            <label>Nome completo</label>
            <input id="nomeBeneficiario" maxlength="150" required>

            <label>CPF</label>
            <input id="cpfBeneficiario" maxlength="14" required>

            <label>Telefone</label>
            <input id="telefoneBeneficiario" maxlength="20">

            <label>Endereço</label>
            <input id="enderecoBeneficiario" maxlength="200" required>

            <label>Quantidade de familiares</label>
            <input id="familiaresBeneficiario" type="number" min="1" value="1" required>

            <button type="submit">Salvar beneficiário</button>
            <button type="button" id="cancelarBeneficiario">Cancelar</button>
        </form>

        <p id="mensagemBeneficiario" role="status"></p>
    </article>

    <article class="lista">
        <h2>Beneficiários cadastrados</h2>

        <div class="tabela">
            <table>
                <thead>
                    <tr>
                        <th>Nome</th>
                        <th>CPF</th>
                        <th>Telefone</th>
                        <th>Endereço</th>
                        <th>Familiares</th>
                        <th>Ações</th>
                    </tr>
                </thead>
                <tbody id="listaBeneficiarios"></tbody>
            </table>
        </div>
    </article>
`;

document.querySelector("main").append(areaBeneficiarios);

menu[0].addEventListener("click", () => {
    areaBeneficiarios.hidden = true;
});

menu[1].addEventListener("click", () => {
    areaBeneficiarios.hidden = true;
});

menu[2].disabled = false;

menu[2].addEventListener("click", () => {
    cards.hidden = true;
    statusSistema.hidden = true;
    areaDoadores.hidden = true;
    areaBeneficiarios.hidden = false;
    carregarBeneficiarios();
});

function limparBeneficiario() {
    campo("formBeneficiario").reset();
    campo("idBeneficiario").value = "";
}

campo("cancelarBeneficiario").onclick = limparBeneficiario;

async function carregarBeneficiarios() {
    try {
        const dados = await api("beneficiarios");
        const lista = campo("listaBeneficiarios");
        lista.replaceChildren();

        for (const b of dados) {
            const linha = document.createElement("tr");

            for (const valor of [
                b.nome, b.cpf, b.telefone,
                b.endereco, b.quantidade_familiares
            ]) {
                const td = document.createElement("td");
                td.textContent = valor || "-";
                linha.append(td);
            }

            const acoes = document.createElement("td");

            const editar = document.createElement("button");
            editar.textContent = "Editar";

            editar.onclick = () => {
                campo("idBeneficiario").value = b.id_beneficiario;
                campo("nomeBeneficiario").value = b.nome;
                campo("cpfBeneficiario").value = b.cpf;
                campo("telefoneBeneficiario").value = b.telefone || "";
                campo("enderecoBeneficiario").value = b.endereco;
                campo("familiaresBeneficiario").value = b.quantidade_familiares;
                campo("nomeBeneficiario").focus();
            };

            const excluir = document.createElement("button");
            excluir.textContent = "Excluir";
            excluir.className = "excluir";

            excluir.onclick = async () => {
                if (!confirm("Deseja excluir este beneficiário?")) return;

                try {
                    await api(`beneficiarios/${b.id_beneficiario}`, "DELETE");
                    campo("mensagemBeneficiario").textContent =
                        "Beneficiário excluído com sucesso!";
                    limparBeneficiario();
                    await carregarBeneficiarios();
                    atualizarDashboard();
                } catch (erro) {
                    campo("mensagemBeneficiario").textContent = erro.message;
                }
            };

            acoes.append(editar, excluir);
            linha.append(acoes);
            lista.append(linha);
        }
    } catch (erro) {
        campo("mensagemBeneficiario").textContent = erro.message;
    }
}

campo("formBeneficiario").addEventListener("submit", async event => {
    event.preventDefault();

    const id = campo("idBeneficiario").value;

    const dados = {
        nome: campo("nomeBeneficiario").value,
        cpf: campo("cpfBeneficiario").value,
        telefone: campo("telefoneBeneficiario").value,
        endereco: campo("enderecoBeneficiario").value,
        quantidade_familiares: Number(campo("familiaresBeneficiario").value)
    };

    try {
        await api(
            id ? `beneficiarios/${id}` : "beneficiarios",
            id ? "PUT" : "POST",
            dados
        );

        limparBeneficiario();

        campo("mensagemBeneficiario").textContent =
            "Beneficiário salvo com sucesso!";

        await carregarBeneficiarios();
        atualizarDashboard();

    } catch (erro) {
        campo("mensagemBeneficiario").textContent = erro.message;
    }
});



const areaEstoque = document.createElement("section");
areaEstoque.id = "areaEstoque";
areaEstoque.hidden = true;

areaEstoque.innerHTML = `
    <article>
        <h2>Cadastrar categoria</h2>

        <form id="formCategoria">
            <label>Nome da categoria</label>
            <input id="nomeCategoria" maxlength="100" required>

            <label>Descrição</label>
            <input id="descricaoCategoria" maxlength="255">

            <button type="submit">Salvar categoria</button>
        </form>
    </article>

    <article class="lista">
        <h2>Cadastrar produto</h2>

        <form id="formItem">
            <label>Nome do produto</label>
            <input id="nomeItem" maxlength="150" required>

            <label>Categoria</label>
            <select id="categoriaItem" required></select>

            <label>Prioridade</label>
            <select id="prioridadeItem">
                <option value="baixa">Baixa</option>
                <option value="media" selected>Média</option>
                <option value="alta">Alta</option>
            </select>

            <button type="submit">Salvar produto</button>
        </form>

        <p id="mensagemEstoque" role="status"></p>
    </article>

    <article class="lista">
        <h2>Produtos em estoque</h2>

        <div class="tabela">
            <table>
                <thead>
                    <tr>
                        <th>Produto</th>
                        <th>Categoria</th>
                        <th>Quantidade</th>
                        <th>Prioridade</th>
                    </tr>
                </thead>
                <tbody id="listaEstoque"></tbody>
            </table>
        </div>
    </article>
`;

document.querySelector("main").append(areaEstoque);

[0, 1, 2].forEach(i => {
    menu[i].addEventListener("click", () => {
        areaEstoque.hidden = true;
    });
});

menu[4].disabled = false;

menu[4].addEventListener("click", () => {
    cards.hidden = true;
    statusSistema.hidden = true;
    areaDoadores.hidden = true;
    areaBeneficiarios.hidden = true;
    areaEstoque.hidden = false;
    carregarEstoque();
});

async function carregarEstoque() {
    try {
        const categorias = await api("categorias");
        const itens = await api("itens");

        campo("categoriaItem").replaceChildren();

        for (const c of categorias) {
            campo("categoriaItem").append(
                new Option(c.nome, c.id_categoria)
            );
        }

        const lista = campo("listaEstoque");
        lista.replaceChildren();

        for (const item of itens) {
            const linha = document.createElement("tr");

            for (const valor of [
                item.nome,
                item.categoria,
                item.quantidade,
                item.prioridade
            ]) {
                const td = document.createElement("td");
                td.textContent = valor;
                linha.append(td);
            }

            lista.append(linha);
        }
    } catch (erro) {
        campo("mensagemEstoque").textContent = erro.message;
    }
}

campo("formCategoria").addEventListener("submit", async event => {
    event.preventDefault();

    try {
        await api("categorias", "POST", {
            nome: campo("nomeCategoria").value,
            descricao: campo("descricaoCategoria").value
        });

        event.target.reset();
        campo("mensagemEstoque").textContent =
            "Categoria cadastrada com sucesso!";

        await carregarEstoque();
    } catch (erro) {
        campo("mensagemEstoque").textContent = erro.message;
    }
});

campo("formItem").addEventListener("submit", async event => {
    event.preventDefault();

    try {
        await api("itens", "POST", {
            nome: campo("nomeItem").value,
            id_categoria: Number(campo("categoriaItem").value),
            prioridade: campo("prioridadeItem").value
        });

        event.target.reset();
        campo("mensagemEstoque").textContent =
            "Produto cadastrado com sucesso!";

        await carregarEstoque();
    } catch (erro) {
        campo("mensagemEstoque").textContent = erro.message;
    }
});



const areaDoacoes = document.createElement("section");
areaDoacoes.id = "areaDoacoes";
areaDoacoes.hidden = true;

areaDoacoes.innerHTML = `
    <article>
        <h2>Registrar nova doação</h2>

        <form id="formDoacao">
            <label>Doador</label>
            <select id="doadorDoacao" required></select>

            <label>Descrição da doação</label>
            <input id="descricaoDoacao" required>

            <h3>Produtos recebidos</h3>
            <div id="itensDoacao"></div>

            <button type="button" id="adicionarItemDoacao">
                + Adicionar outro produto
            </button>

            <button type="submit">Registrar doação</button>
        </form>

        <p id="mensagemDoacao" role="status"></p>
    </article>

    <article class="lista">
        <h2>Histórico de doações</h2>

        <div class="tabela">
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Doador</th>
                        <th>Data</th>
                        <th>Descrição</th>
                        <th>Produtos</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody id="listaDoacoes"></tbody>
            </table>
        </div>
    </article>
`;

document.querySelector("main").append(areaDoacoes);

let produtosDoacao = [];

[0, 1, 2, 4].forEach(i => {
    menu[i].addEventListener("click", () => {
        areaDoacoes.hidden = true;
    });
});

menu[3].disabled = false;

menu[3].addEventListener("click", () => {
    cards.hidden = true;
    statusSistema.hidden = true;
    areaDoadores.hidden = true;
    areaBeneficiarios.hidden = true;
    areaEstoque.hidden = true;
    areaDoacoes.hidden = false;

    carregarDoacoes();
});

function adicionarProdutoDoacao() {
    const linha = document.createElement("div");
    linha.className = "linhaProduto";

    const select = document.createElement("select");
    select.className = "produtoDoacao";
    select.required = true;
    select.setAttribute("aria-label", "Produto");

    select.append(new Option("Selecione um produto", ""));

    for (const p of produtosDoacao) {
        select.append(new Option(p.nome, p.id_item));
    }

    const quantidade = document.createElement("input");
    quantidade.type = "number";
    quantidade.min = 1;
    quantidade.value = 1;
    quantidade.required = true;
    quantidade.className = "quantidadeDoacao";
    quantidade.setAttribute("aria-label", "Quantidade");

    const remover = document.createElement("button");
    remover.type = "button";
    remover.textContent = "Remover";
    remover.className = "excluir";

    remover.onclick = () => {
        if (campo("itensDoacao").children.length > 1) {
            linha.remove();
        }
    };

    linha.append(select, quantidade, remover);
    campo("itensDoacao").append(linha);
}

campo("adicionarItemDoacao").onclick = adicionarProdutoDoacao;

async function carregarDoacoes() {
    try {
        const [doadores, produtos, doacoes] = await Promise.all([
            api("doadores"),
            api("itens"),
            api("doacoes")
        ]);

        produtosDoacao = produtos.filter(p => Number(p.ativo) === 1);

        campo("doadorDoacao").replaceChildren(
            new Option("Selecione um doador", "")
        );

        for (const d of doadores.filter(d => Number(d.ativo) === 1)) {
            campo("doadorDoacao").append(
                new Option(d.nome, d.id_doador)
            );
        }

        campo("itensDoacao").replaceChildren();
        adicionarProdutoDoacao();

        const lista = campo("listaDoacoes");
        lista.replaceChildren();

        for (const d of doacoes) {
            const linha = document.createElement("tr");

            for (const valor of [
                d.id, d.doador, d.data,
                d.descricao, d.itens.join(", "), d.status
            ]) {
                const td = document.createElement("td");
                td.textContent = valor;
                linha.append(td);
            }

            lista.append(linha);
        }
    } catch (erro) {
        campo("mensagemDoacao").textContent = erro.message;
    }
}

campo("formDoacao").addEventListener("submit", async event => {
    event.preventDefault();

    const itens = [...campo("itensDoacao").children].map(linha => ({
        id_item: Number(linha.querySelector(".produtoDoacao").value),
        quantidade: Number(linha.querySelector(".quantidadeDoacao").value)
    }));

    const botao = event.target.querySelector('[type="submit"]');
    botao.disabled = true;

    try {
        await api("doacoes", "POST", {
            id_doador: Number(campo("doadorDoacao").value),
            descricao: campo("descricaoDoacao").value,
            itens
        });

        event.target.reset();

        campo("mensagemDoacao").textContent =
            "Doação registrada e estoque atualizado com sucesso!";

        await carregarDoacoes();
        atualizarDashboard();

    } catch (erro) {
        campo("mensagemDoacao").textContent = erro.message;
    } finally {
        botao.disabled = false;
    }
});



const areaEntregas = document.createElement("section");
areaEntregas.id = "areaEntregas";
areaEntregas.hidden = true;

areaEntregas.innerHTML = `
    <article>
        <h2>Registrar nova entrega</h2>

        <form id="formEntrega">
            <label>Beneficiário</label>
            <select id="beneficiarioEntrega" required></select>

            <label>Observação</label>
            <input id="observacaoEntrega" maxlength="255">

            <h3>Produtos entregues</h3>
            <div id="itensEntrega"></div>

            <button type="button" id="adicionarItemEntrega">
                + Adicionar outro produto
            </button>

            <button type="submit">Registrar entrega</button>
        </form>

        <p id="mensagemEntrega" role="status"></p>
    </article>

    <article class="lista">
        <h2>Histórico de entregas</h2>

        <div class="tabela">
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Beneficiário</th>
                        <th>Data</th>
                        <th>Observação</th>
                        <th>Produtos</th>
                    </tr>
                </thead>
                <tbody id="listaEntregas"></tbody>
            </table>
        </div>
    </article>
`;

document.querySelector("main").append(areaEntregas);

let produtosEntrega = [];

[0, 1, 2, 3, 4].forEach(i => {
    menu[i].addEventListener("click", () => {
        areaEntregas.hidden = true;
    });
});

menu[5].disabled = false;

menu[5].addEventListener("click", () => {
    cards.hidden = true;
    statusSistema.hidden = true;
    areaDoadores.hidden = true;
    areaBeneficiarios.hidden = true;
    areaDoacoes.hidden = true;
    areaEstoque.hidden = true;
    areaEntregas.hidden = false;

    carregarEntregas();
});

function adicionarProdutoEntrega() {
    const linha = document.createElement("div");
    linha.className = "linhaProduto";

    const select = document.createElement("select");
    select.className = "produtoEntrega";
    select.required = true;
    select.setAttribute("aria-label", "Produto");

    select.append(new Option("Selecione um produto", ""));

    for (const p of produtosEntrega) {
        select.append(
            new Option(
                `${p.nome} - Disponível: ${p.quantidade}`,
                p.id_item
            )
        );
    }

    const quantidade = document.createElement("input");
    quantidade.type = "number";
    quantidade.min = 1;
    quantidade.value = 1;
    quantidade.required = true;
    quantidade.className = "quantidadeEntrega";
    quantidade.setAttribute("aria-label", "Quantidade");

    const remover = document.createElement("button");
    remover.type = "button";
    remover.textContent = "Remover";
    remover.className = "excluir";

    remover.onclick = () => {
        if (campo("itensEntrega").children.length > 1) {
            linha.remove();
        }
    };

    linha.append(select, quantidade, remover);
    campo("itensEntrega").append(linha);
}

campo("adicionarItemEntrega").onclick = adicionarProdutoEntrega;

async function carregarEntregas() {
    try {
        const [beneficiarios, produtos, entregas] =
            await Promise.all([
                api("beneficiarios"),
                api("itens"),
                api("entregas")
            ]);

        produtosEntrega = produtos.filter(
            p => Number(p.ativo) === 1 && p.quantidade > 0
        );

        campo("beneficiarioEntrega").replaceChildren(
            new Option("Selecione um beneficiário", "")
        );

        for (const b of beneficiarios.filter(b => Number(b.ativo) === 1)) {
            campo("beneficiarioEntrega").append(
                new Option(b.nome, b.id_beneficiario)
            );
        }

        campo("itensEntrega").replaceChildren();
        adicionarProdutoEntrega();

        const lista = campo("listaEntregas");
        lista.replaceChildren();

        for (const e of entregas) {
            const linha = document.createElement("tr");

            for (const valor of [
                e.id, e.beneficiario, e.data,
                e.observacao || "-", e.itens.join(", ")
            ]) {
                const td = document.createElement("td");
                td.textContent = valor;
                linha.append(td);
            }

            lista.append(linha);
        }
    } catch (erro) {
        campo("mensagemEntrega").textContent = erro.message;
    }
}

campo("formEntrega").addEventListener("submit", async event => {
    event.preventDefault();

    const itens = [...campo("itensEntrega").children].map(linha => ({
        id_item: Number(linha.querySelector(".produtoEntrega").value),
        quantidade: Number(linha.querySelector(".quantidadeEntrega").value)
    }));

    const botao = event.target.querySelector('[type="submit"]');
    botao.disabled = true;

    try {
        await api("entregas", "POST", {
            id_beneficiario: Number(campo("beneficiarioEntrega").value),
            observacao: campo("observacaoEntrega").value,
            itens
        });

        event.target.reset();

        campo("mensagemEntrega").textContent =
            "Entrega registrada e estoque atualizado com sucesso!";

        await carregarEntregas();
        atualizarDashboard();

    } catch (erro) {
        campo("mensagemEntrega").textContent = erro.message;
    } finally {
        botao.disabled = false;
    }
});


