import "./style.css";

async function consultarAPI() {
  const status = document.querySelector("#status");
  const data = document.querySelector("#data");

  try {
    const resposta = await fetch("/api/health");
    if (!resposta.ok) throw new Error("Erro na API");
    const resultado = await resposta.json();
    status.textContent = `Status da API: ${resultado.status}`;
    data.textContent = `Data e hora: ${new Date(resultado.timestamp).toLocaleString("pt-BR")}`;
  } catch {
    status.textContent = "Status da API: indisponível";
  }
}

consultarAPI();
