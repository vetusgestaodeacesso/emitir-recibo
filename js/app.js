// ==================================================
// EMITIR RECIBO — geração local de PDF e compartilhamento assistido
// ==================================================

document.addEventListener("DOMContentLoaded", function () {
  console.log("✅ Página carregada — tudo pronto!");

  // ------------------------------
  // MÁSCARAS com Regex
  // ------------------------------
  function aplicarMascaraCPF(valor) {
    valor = valor.replace(/\D/g, "");
    valor = valor.replace(/(\d{3})(\d)/, "$1.$2");
    valor = valor.replace(/(\d{3})\.(\d{3})(\d)/, "$1.$2.$3");
    valor = valor.replace(/(\d{3})\.(\d{3})\.(\d{3})(\d{1,2})$/, "$1.$2.$3-$4");
    return valor;
  }

  function aplicarMascaraWhats(valor) {
    valor = valor.replace(/\D/g, "");
    valor = valor.replace(/^(\d{2})(\d)/g, "($1) $2");
    valor = valor.replace(/(\d{5})(\d{4})/, "$1-$2");
    return valor;
  }

  // ------------------------------
  // MOSTRAR/ESCONDER SERVIÇO AVULSO
  // ------------------------------
  function verificarPacote() {
    const valor = document.getElementById("rec-pacote")?.value || "";
    const campoExtra = document.getElementById("campo-servico-avulso");
    if (campoExtra) {
      if (valor.startsWith("Serviço Avulso")) {
        campoExtra.classList.remove("oculto");
      } else {
        campoExtra.classList.add("oculto");
      }
    }
  }

  // ------------------------------
  // VALIDAÇÕES
  // ------------------------------
  function validarNome(nome) {
    return nome.trim().length >= 5;
  }

  function validarFormatoCPF(cpf) {
    return /^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(cpf);
  }

  function validarCPFCompleto(cpf) {
    const numeros = cpf.replace(/\D/g, "");
    if (numeros.length !== 11) return false;
    if (/^(\d)\1+$/.test(numeros)) return false;
    const digitos = numeros.split("").map(Number);

    let soma1 = 0;
    for (let i = 0; i < 9; i++) soma1 += digitos[i] * (10 - i);
    let resto1 = (soma1 * 10) % 11;
    if (resto1 === 10) resto1 = 0;
    if (resto1 !== digitos[9]) return false;

    let soma2 = 0;
    for (let i = 0; i < 10; i++) soma2 += digitos[i] * (11 - i);
    let resto2 = (soma2 * 10) % 11;
    if (resto2 === 10) resto2 = 0;
    if (resto2 !== digitos[10]) return false;

    return true;
  }

  function validarEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function validarWhats(whats) {
    if (!whats) return true;
    return /^\(\d{2}\) \d{5}-\d{4}$/.test(whats);
  }

  function dataISOHoje() {
    const agora = new Date();
    const ano = agora.getFullYear();
    const mes = String(agora.getMonth() + 1).padStart(2, "0");
    const dia = String(agora.getDate()).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
  }

  function formatarData(dataISO) {
    const partes = (dataISO || "").split("-");
    if (partes.length !== 3) return new Date().toLocaleDateString("pt-BR");
    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  }

  function gerarNumeroRecibo() {
    const ano = new Date().getFullYear();
    const chave = `vetus-recibo-sequencia-${ano}`;
    try {
      const atual = Number(window.localStorage.getItem(chave) || "0");
      const proximo = atual + 1;
      if (!Number.isSafeInteger(proximo) || proximo < 1) {
        throw new Error("Sequência de recibos inválida");
      }
      window.localStorage.setItem(chave, String(proximo));
      return `VT-${ano}-${String(proximo).padStart(5, "0")}`;
    } catch {
      const agora = new Date();
      const dataHora = [
        agora.getFullYear(),
        String(agora.getMonth() + 1).padStart(2, "0"),
        String(agora.getDate()).padStart(2, "0"),
        String(agora.getHours()).padStart(2, "0"),
        String(agora.getMinutes()).padStart(2, "0"),
        String(agora.getSeconds()).padStart(2, "0"),
        String(agora.getMilliseconds()).padStart(3, "0"),
      ].join("");
      return `VT-${ano}-${dataHora}`;
    }
  }

  function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, (caractere) => {
      const entidades = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };
      return entidades[caractere];
    });
  }

  function atribuirNumeroRecibo(dados) {
    const numeroInput = document.getElementById("rec-numero");
    const numero = numeroInput?.value.trim() || gerarNumeroRecibo();
    if (numeroInput) numeroInput.value = numero;
    dados.numero = numero;
  }

  function mostrarErro(idCampo, idErro, mensagem) {
    const campo = document.getElementById(idCampo);
    const erro = document.getElementById(idErro);
    if (campo) {
      if (mensagem) {
        campo.classList.add("invalido");
        if (erro) erro.textContent = mensagem;
      } else {
        campo.classList.remove("invalido");
        if (erro) erro.textContent = "";
      }
    }
  }

  // ------------------------------
  // CARD DE AJUDA DO CPF
  // ------------------------------
  const iconeAjudaCpf = document.getElementById("icone-ajuda-cpf");
  const cardAjudaCpf = document.getElementById("card-ajuda-cpf");
  if (iconeAjudaCpf && cardAjudaCpf) {
    iconeAjudaCpf.addEventListener("click", (e) => {
      e.stopPropagation();
      cardAjudaCpf.classList.toggle("oculto");
    });
    document.addEventListener("click", (e) => {
      if (
        !iconeAjudaCpf.contains(e.target) &&
        !cardAjudaCpf.contains(e.target)
      ) {
        cardAjudaCpf.classList.add("oculto");
      }
    });
  }

  // ------------------------------
  // EVENTOS EM TEMPO REAL
  // ------------------------------
  const selectPacote = document.getElementById("rec-pacote");
  if (selectPacote) selectPacote.addEventListener("change", verificarPacote);

  const inputCpf = document.getElementById("rec-cpf");
  if (inputCpf) {
    inputCpf.addEventListener("input", function () {
      this.value = aplicarMascaraCPF(this.value);
      if (!this.value) mostrarErro("rec-cpf", "rec-cpf-erro", "");
      else if (!validarFormatoCPF(this.value))
        mostrarErro("rec-cpf", "rec-cpf-erro", "Formato: 000.000.000-00");
      else if (!validarCPFCompleto(this.value))
        mostrarErro(
          "rec-cpf",
          "rec-cpf-erro",
          "CPF inválido — confira os números",
        );
      else mostrarErro("rec-cpf", "rec-cpf-erro", "");
    });
  }

  const inputEmail = document.getElementById("rec-email");
  if (inputEmail) {
    inputEmail.addEventListener("blur", function () {
      if (!this.value) mostrarErro("rec-email", "rec-email-erro", "");
      else if (!validarEmail(this.value))
        mostrarErro("rec-email", "rec-email-erro", "E-mail inválido");
      else mostrarErro("rec-email", "rec-email-erro", "");
    });
  }

  const inputWhats = document.getElementById("rec-whats");
  if (inputWhats) {
    inputWhats.addEventListener("input", function () {
      this.value = aplicarMascaraWhats(this.value);
      if (!this.value) mostrarErro("rec-whats", "rec-whats-erro", "");
      else if (!validarWhats(this.value))
        mostrarErro("rec-whats", "rec-whats-erro", "Formato: (XX) XXXXX-XXXX");
      else mostrarErro("rec-whats", "rec-whats-erro", "");
    });
  }

  // ------------------------------
  // COLETAR DADOS DO FORMULÁRIO
  // ------------------------------
  function coletarDados() {
    const nome = (document.getElementById("rec-nome")?.value || "").trim();
    const cpf = document.getElementById("rec-cpf")?.value || "";
    const email = (document.getElementById("rec-email")?.value || "").trim();
    const whats = (document.getElementById("rec-whats")?.value || "").trim();
    const numero = document.getElementById("rec-numero")?.value.trim() || "";
    const pacoteValor = (
      document.getElementById("rec-pacote")?.value || ""
    ).split("|");
    let pacote = pacoteValor[0] || "";
    const valor = pacoteValor[1] || "0";
    const pagamento = document.getElementById("rec-forma")?.value || "";
    const comprovanteRef =
      (document.getElementById("rec-comprovante")?.value || "").trim() ||
      "";
    const obs = (document.getElementById("rec-obs")?.value || "").trim();
    const dataRecebimentoISO =
      document.getElementById("rec-data")?.value || dataISOHoje();
    const dataRecebimento = formatarData(dataRecebimentoISO);
    const dataHoje = new Date().toLocaleDateString("pt-BR");
    const valorFormatado =
      "R$ " + parseFloat(valor).toFixed(2).replace(".", ",");

    if (pacote === "Serviço Avulso") {
      const descricao = (
        document.getElementById("rec-servico-desc")?.value || ""
      ).trim();
      pacote = "Serviço Avulso: " + descricao;
    }

    return {
      numero,
      nome,
      cpf,
      email,
      whats,
      pacote,
      valorFormatado,
      pagamento,
      comprovanteRef,
      obs,
      dataRecebimento,
      dataHoje,
    };
  }

  function validarDados(dados) {
    if (!validarNome(dados.nome)) {
      mostrarErro("rec-nome", "rec-nome-erro", "Digite o nome completo");
      return false;
    }
    mostrarErro("rec-nome", "rec-nome-erro", "");

    if (!validarFormatoCPF(dados.cpf) || !validarCPFCompleto(dados.cpf)) {
      mostrarErro(
        "rec-cpf",
        "rec-cpf-erro",
        "CPF inválido — confira os números",
      );
      return false;
    }

    if (dados.email && !validarEmail(dados.email)) {
      mostrarErro("rec-email", "rec-email-erro", "E-mail inválido");
      return false;
    }
    mostrarErro("rec-email", "rec-email-erro", "");

    if (dados.whats && !validarWhats(dados.whats)) {
      mostrarErro("rec-whats", "rec-whats-erro", "Formato: (XX) XXXXX-XXXX");
      return false;
    }

    const pacoteOriginal = document.getElementById("rec-pacote")?.value || "";
    if (!pacoteOriginal) {
      mostrarErro("rec-pacote", "rec-pacote-erro", "Escolha um pacote/serviço");
      return false;
    }
    mostrarErro("rec-pacote", "rec-pacote-erro", "");

    if (pacoteOriginal.startsWith("Serviço Avulso")) {
      const desc = (
        document.getElementById("rec-servico-desc")?.value || ""
      ).trim();
      if (!desc) {
        alert("⚠️ Descreva qual é o serviço avulso!");
        return false;
      }
    }

    if (!document.getElementById("rec-forma")?.value) {
      mostrarErro(
        "rec-forma",
        "rec-forma-erro",
        "Escolha a forma de pagamento",
      );
      return false;
    }
    mostrarErro("rec-forma", "rec-forma-erro", "");

    return true;
  }

  // ------------------------------
  // GERAR TEXTO DO RECIBO
  // ------------------------------
  function gerarReciboTexto(dados) {
    const comprovante = dados.comprovanteRef
      ? `\nReferência do comprovante: ${dados.comprovanteRef}`
      : "";
    const observacoes = dados.obs ? `\nObservações: ${dados.obs}` : "";
    return `RECIBO DE PAGAMENTO Nº ${dados.numero}

VÉTUS GESTÃO DE ACESSO
Recebi de ${dados.nome}, CPF ${dados.cpf}, o valor de ${dados.valorFormatado}, referente a ${dados.pacote}.

Data do recebimento: ${dados.dataRecebimento}
Forma de pagamento: ${dados.pagamento}${comprovante}${observacoes}

Emitido em ${dados.dataHoje}
Wender Messias José da Silva
Vétus Gestão de Acesso — @vetusacessodigital`;
  }

  // ------------------------------
  // GERAR HTML PARA IMPRIMIR/PDF
  // ------------------------------
  function gerarReciboHTML(dados) {
    const numero = escaparHTML(dados.numero);
    const nome = escaparHTML(dados.nome);
    const cpf = escaparHTML(dados.cpf);
    const pacote = escaparHTML(dados.pacote);
    const valor = escaparHTML(dados.valorFormatado);
    const pagamento = escaparHTML(dados.pagamento);
    const dataRecebimento = escaparHTML(dados.dataRecebimento);
    const dataHoje = escaparHTML(dados.dataHoje);
    const logoUrl = new URL("image/logo-vetus.webp", document.baseURI).href;
    const comprovante = dados.comprovanteRef
      ? `<div class="campo"><span>Referência do comprovante</span><strong>${escaparHTML(dados.comprovanteRef)}</strong></div>`
      : "";
    const observacoes = dados.obs
      ? `<section class="observacoes"><span>Observações</span><p>${escaparHTML(dados.obs)}</p></section>`
      : "";
    return `
<html>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Recibo de Pagamento</title>
<style>
@page { size: A4; margin: 18mm; }
* { box-sizing: border-box; }
body { margin: 0; background: #f2f4f8; color: #1f2937; font-family: Arial, Helvetica, sans-serif; font-size: 14px; line-height: 1.55; }
.recibo { max-width: 780px; min-height: 900px; margin: 28px auto; padding: 46px 52px; background: #fff; border: 1px solid #e3e7ed; box-shadow: 0 10px 34px rgba(10, 35, 87, .12); }
.cabecalho { display: flex; justify-content: space-between; align-items: center; gap: 24px; padding-bottom: 22px; }
.marca { display: flex; align-items: center; gap: 14px; color: #0A2357; }
.marca img { width: 96px; height: 96px; flex: 0 0 auto; object-fit: contain; }
.marca-nome { font-family: Georgia, 'Times New Roman', serif; font-size: 25px; font-weight: 700; letter-spacing: 2px; }
.marca-nome span { display: block; margin-top: 3px; font-family: Arial, sans-serif; font-size: 10px; font-weight: 600; letter-spacing: 1.6px; }
.identificacao { text-align: right; }
.identificacao h1 { margin: 0 0 6px; color: #0A2357; font-size: 17px; letter-spacing: 1.2px; }
.identificacao p { margin: 0; color: #6b7280; font-size: 12px; }
.identificacao strong { color: #0A2357; }
.linha-dourada { height: 3px; background: #D4AF37; margin-bottom: 30px; }
.declaracao { margin: 0 0 26px; font-size: 15px; line-height: 1.8; }
.declaracao strong { color: #0A2357; }
.valor { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin: 24px 0; padding: 18px 20px; border: 1px solid #e6dfc5; border-left: 4px solid #D4AF37; background: #fbfaf6; }
.valor span, .campo span, .observacoes span { display: block; color: #687080; font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; }
.valor strong { color: #0A2357; font-size: 25px; }
.grade { display: grid; grid-template-columns: 1fr 1fr; gap: 0 28px; border-top: 1px solid #e5e7eb; }
.campo { min-width: 0; padding: 17px 0; border-bottom: 1px solid #e5e7eb; overflow-wrap: anywhere; }
.campo strong { display: block; margin-top: 5px; color: #202938; font-size: 14px; font-weight: 600; white-space: pre-wrap; }
.observacoes { margin-top: 22px; padding: 14px 16px; background: #f7f8fa; border-radius: 4px; }
.observacoes p { margin: 5px 0 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.rodape { margin-top: 42px; display: flex; justify-content: space-between; align-items: end; gap: 25px; }
.assinatura { width: 270px; padding-top: 10px; border-top: 1px solid #647084; text-align: center; font-size: 12px; }
.assinatura strong { display: block; color: #0A2357; }
.contato { color: #687080; font-size: 11px; text-align: right; }
.contato strong { display: block; margin-bottom: 4px; color: #0A2357; font-size: 12px; }
.nota { margin-top: 28px; padding-top: 12px; border-top: 1px solid #e5e7eb; color: #7b8290; font-size: 10px; text-align: center; }
@media print {
  body { background: #fff; }
  .recibo { width: 100%; max-width: none; min-height: 0; margin: 0; padding: 0; border: 0; box-shadow: none; }
  .valor { background: #fff; }
  .observacoes { background: #fff; border: 1px solid #e5e7eb; }
}
@media screen and (max-width: 640px) {
  .recibo { min-height: 0; margin: 10px; padding: 28px 22px; }
  .cabecalho, .rodape { align-items: flex-start; flex-direction: column; }
  .identificacao, .contato { text-align: left; }
  .grade { grid-template-columns: 1fr; }
}
</style>
</head>
<body>
<main class="recibo">
  <header class="cabecalho">
    <div class="marca">
      <img src="${logoUrl}" alt="Vétus Gestão de Acesso">
    </div>
    <div class="identificacao">
      <h1>RECIBO DE PAGAMENTO</h1>
      <p>Nº <strong>${numero}</strong></p>
    </div>
  </header>
  <div class="linha-dourada"></div>
  <p class="declaracao">Recebi de <strong>${nome}</strong>, inscrito(a) no CPF <strong>${cpf}</strong>, o valor de <strong>${valor}</strong>, referente a <strong>${pacote}</strong>.</p>
  <div class="valor"><span>Valor recebido</span><strong>${valor}</strong></div>
  <section class="grade">
    <div class="campo"><span>Cliente</span><strong>${nome}</strong></div>
    <div class="campo"><span>CPF</span><strong>${cpf}</strong></div>
    <div class="campo"><span>Serviço / pacote</span><strong>${pacote}</strong></div>
    <div class="campo"><span>Forma de pagamento</span><strong>${pagamento}</strong></div>
    <div class="campo"><span>Data do recebimento</span><strong>${dataRecebimento}</strong></div>
    ${comprovante}
  </section>
  ${observacoes}
  <footer class="rodape">
    <div class="assinatura"><strong>Wender Messias José da Silva</strong>Vétus Gestão de Acesso</div>
    <div class="contato"><strong>VÉTUS GESTÃO DE ACESSO</strong>@vetusacessodigital<br>Emitido em ${dataHoje}</div>
  </footer>
  <div class="nota">Recibo emitido após confirmação do recebimento do pagamento.</div>
</main>
</body>
</html>`;
  }

  function criarPDF(conteudo) {
    const janela = window.open(
      "",
      "_blank",
      "width=800,height=1000,scrollbars=yes",
    );
    if (!janela) {
      alert("⚠️ Permita pop-ups para este site!");
      return;
    }
    janela.document.open();
    janela.document.write(conteudo);
    janela.document.close();
    janela.focus();
    setTimeout(() => janela.print(), 350);
  }

  // ==================================================
  // PDF E COMPARTILHAMENTO
  // ==================================================

  function quebrarTextoPDF(texto, fonte, tamanho, larguraMaxima) {
    const linhas = [];
    String(texto ?? "").split(/\r?\n/).forEach((paragrafo) => {
      const palavras = paragrafo.trim().split(/\s+/).filter(Boolean);
      if (!palavras.length) {
        linhas.push("");
        return;
      }

      let linha = "";
      palavras.forEach((palavra) => {
        const candidata = linha ? `${linha} ${palavra}` : palavra;
        if (fonte.widthOfTextAtSize(candidata, tamanho) <= larguraMaxima) {
          linha = candidata;
          return;
        }

        if (linha) linhas.push(linha);
        linha = "";
        for (const caractere of palavra) {
          const pedaco = linha + caractere;
          if (fonte.widthOfTextAtSize(pedaco, tamanho) > larguraMaxima && linha) {
            linhas.push(linha);
            linha = caractere;
          } else {
            linha = pedaco;
          }
        }
      });
      if (linha) linhas.push(linha);
    });
    return linhas.length ? linhas : [""];
  }

  async function carregarLogoParaPDF(pdfDoc) {
    const imagem = new Image();
    imagem.src = new URL("image/logo-vetus.webp", document.baseURI).href;
    await imagem.decode();

    // PDF-Lib não incorpora WebP diretamente; converte a logo local para JPEG.
    const canvas = document.createElement("canvas");
    const escala = Math.min(1, 700 / Math.max(imagem.naturalWidth, imagem.naturalHeight));
    canvas.width = Math.round(imagem.naturalWidth * escala);
    canvas.height = Math.round(imagem.naturalHeight * escala);
    const contexto = canvas.getContext("2d");
    if (!contexto) throw new Error("Não foi possível preparar a logo para o PDF.");
    contexto.fillStyle = "#ffffff";
    contexto.fillRect(0, 0, canvas.width, canvas.height);
    contexto.drawImage(imagem, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (resultado) => resultado ? resolve(resultado) : reject(new Error("Falha ao converter a logo.")),
        "image/jpeg",
        0.9,
      );
    });
    return pdfDoc.embedJpg(new Uint8Array(await blob.arrayBuffer()));
  }

  async function gerarPDFRecibo(dados) {
    if (!window.PDFLib?.PDFDocument) {
      throw new Error("A biblioteca de PDF não carregou. Recarregue a página e tente novamente.");
    }

    const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
    const pdfDoc = await PDFDocument.create();
    pdfDoc.setTitle(`Recibo Vétus ${dados.numero}`);
    pdfDoc.setAuthor("Vétus Gestão de Acesso");
    pdfDoc.setSubject("Recibo de pagamento");

    const fonte = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fonteNegrito = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const largura = 595.28;
    const altura = 841.89;
    const margem = 48;
    const azul = rgb(10 / 255, 35 / 255, 87 / 255);
    const dourado = rgb(212 / 255, 175 / 255, 55 / 255);
    const tinta = rgb(31 / 255, 41 / 255, 55 / 255);
    const suave = rgb(103 / 255, 112 / 255, 128 / 255);
    const fundoValor = rgb(251 / 255, 250 / 255, 246 / 255);
    const larguraConteudo = largura - margem * 2;
    let pagina = pdfDoc.addPage([largura, altura]);
    let y = altura - 178;

    let logo;
    try {
      logo = await carregarLogoParaPDF(pdfDoc);
    } catch (erro) {
      console.warn("A logo não foi incluída no PDF:", erro);
    }

    if (logo) {
      pagina.drawImage(logo, {
        x: margem,
        y: altura - 150,
        width: 96,
        height: 96,
      });
    }
    const inicioMarca = logo ? margem + 112 : margem;
    pagina.drawText("VÉTUS GESTÃO DE ACESSO", {
      x: inicioMarca,
      y: altura - 72,
      size: 14,
      font: fonteNegrito,
      color: azul,
    });
    pagina.drawText("RECIBO DE PAGAMENTO", {
      x: inicioMarca,
      y: altura - 100,
      size: 18,
      font: fonteNegrito,
      color: azul,
    });
    pagina.drawText(`Nº ${dados.numero}`, {
      x: inicioMarca,
      y: altura - 120,
      size: 10,
      font: fonte,
      color: suave,
    });
    pagina.drawText(`Emitido em ${dados.dataHoje}`, {
      x: inicioMarca,
      y: altura - 136,
      size: 9,
      font: fonte,
      color: suave,
    });
    pagina.drawRectangle({
      x: margem,
      y: altura - 161,
      width: larguraConteudo,
      height: 3,
      color: dourado,
    });

    function adicionarPaginaContinua() {
      pagina = pdfDoc.addPage([largura, altura]);
      y = altura - 58;
      pagina.drawText(`RECIBO Nº ${dados.numero} — CONTINUAÇÃO`, {
        x: margem,
        y,
        size: 11,
        font: fonteNegrito,
        color: azul,
      });
      y -= 22;
      pagina.drawRectangle({
        x: margem,
        y,
        width: larguraConteudo,
        height: 2,
        color: dourado,
      });
      y -= 20;
    }

    function garantirEspaco(necessario) {
      if (y - necessario < 64) adicionarPaginaContinua();
    }

    function desenharParagrafo(texto, x, topo, maxWidth, tamanho, cor = tinta, face = fonte) {
      const entrelinha = tamanho + 5;
      const linhas = quebrarTextoPDF(texto, face, tamanho, maxWidth);
      linhas.forEach((linha, indice) => {
        pagina.drawText(linha, {
          x,
          y: topo - indice * entrelinha,
          size: tamanho,
          font: face,
          color: cor,
        });
      });
      return linhas.length * entrelinha;
    }

    const declaracao = `Recebi de ${dados.nome}, inscrito(a) no CPF ${dados.cpf}, o valor de ${dados.valorFormatado}, referente a ${dados.pacote}.`;
    const alturaDeclaracao = desenharParagrafo(
      declaracao,
      margem,
      y,
      larguraConteudo,
      11,
    );
    y -= alturaDeclaracao + 22;

    garantirEspaco(68);
    pagina.drawRectangle({
      x: margem,
      y: y - 54,
      width: larguraConteudo,
      height: 54,
      color: fundoValor,
      borderColor: rgb(230 / 255, 223 / 255, 197 / 255),
      borderWidth: 0.8,
    });
    pagina.drawRectangle({
      x: margem,
      y: y - 54,
      width: 4,
      height: 54,
      color: dourado,
    });
    pagina.drawText("VALOR RECEBIDO", {
      x: margem + 16,
      y: y - 20,
      size: 8,
      font: fonteNegrito,
      color: suave,
    });
    pagina.drawText(dados.valorFormatado, {
      x: margem + 16,
      y: y - 42,
      size: 18,
      font: fonteNegrito,
      color: azul,
    });
    y -= 78;

    pagina.drawText("DETALHES DO PAGAMENTO", {
      x: margem,
      y,
      size: 10,
      font: fonteNegrito,
      color: azul,
    });
    y -= 15;
    pagina.drawLine({
      start: { x: margem, y },
      end: { x: largura - margem, y },
      thickness: 0.7,
      color: rgb(229 / 255, 231 / 255, 235 / 255),
    });
    y -= 15;

    const campos = [
      ["Cliente", dados.nome],
      ["CPF", dados.cpf],
      ["Serviço / pacote", dados.pacote],
      ["Forma de pagamento", dados.pagamento],
      ["Data do recebimento", dados.dataRecebimento],
    ];
    if (dados.comprovanteRef) campos.push(["Referência do comprovante", dados.comprovanteRef]);

    const espacamentoColuna = 24;
    const larguraColuna = (larguraConteudo - espacamentoColuna) / 2;
    for (let indice = 0; indice < campos.length; indice += 2) {
      const esquerda = campos[indice];
      const direita = campos[indice + 1];
      const linhasEsquerda = quebrarTextoPDF(esquerda[1], fonteNegrito, 10, larguraColuna);
      const linhasDireita = direita
        ? quebrarTextoPDF(direita[1], fonteNegrito, 10, larguraColuna)
        : [];
      const linhasAltura = Math.max(linhasEsquerda.length, linhasDireita.length, 1);
      const alturaLinha = 18 + linhasAltura * 13;
      garantirEspaco(alturaLinha + 8);

      [[esquerda, margem, linhasEsquerda], [direita, margem + larguraColuna + espacamentoColuna, linhasDireita]]
        .forEach(([campo, x, linhas]) => {
          if (!campo) return;
          pagina.drawText(campo[0].toUpperCase(), {
            x,
            y,
            size: 7,
            font: fonteNegrito,
            color: suave,
          });
          linhas.forEach((linha, linhaIndice) => {
            pagina.drawText(linha, {
              x,
              y: y - 15 - linhaIndice * 13,
              size: 10,
              font: fonteNegrito,
              color: tinta,
            });
          });
        });
      y -= alturaLinha;
      pagina.drawLine({
        start: { x: margem, y: y + 5 },
        end: { x: largura - margem, y: y + 5 },
        thickness: 0.5,
        color: rgb(229 / 255, 231 / 255, 235 / 255),
      });
      y -= 12;
    }

    if (dados.obs) {
      garantirEspaco(70);
      pagina.drawText("OBSERVAÇÕES", {
        x: margem,
        y,
        size: 7,
        font: fonteNegrito,
        color: suave,
      });
      y -= 16;
      const alturaObservacoes = desenharParagrafo(
        dados.obs,
        margem,
        y,
        larguraConteudo,
        10,
      );
      y -= alturaObservacoes + 18;
    }

    garantirEspaco(76);
    y -= 12;
    pagina.drawLine({
      start: { x: margem, y },
      end: { x: margem + 250, y },
      thickness: 0.8,
      color: suave,
    });
    y -= 16;
    pagina.drawText("Wender Messias José da Silva", {
      x: margem,
      y,
      size: 9,
      font: fonteNegrito,
      color: azul,
    });
    pagina.drawText("Vétus Gestão de Acesso", {
      x: margem,
      y: y - 13,
      size: 8,
      font: fonte,
      color: suave,
    });

    pdfDoc.getPages().forEach((paginaAtual) => {
      paginaAtual.drawLine({
        start: { x: margem, y: 45 },
        end: { x: largura - margem, y: 45 },
        thickness: 0.6,
        color: rgb(229 / 255, 231 / 255, 235 / 255),
      });
      paginaAtual.drawText("Recibo emitido após confirmação do recebimento do pagamento.", {
        x: margem,
        y: 31,
        size: 7,
        font: fonte,
        color: suave,
      });
    });

    return new Uint8Array(await pdfDoc.save());
  }

  function nomeArquivoPDF(numero) {
    const parteSegura = String(numero).replace(/[^a-z\d_-]+/gi, "-").replace(/^-+|-+$/g, "");
    return `Recibo-Vetus-${parteSegura || "Pagamento"}.pdf`;
  }

  function baixarPDF(bytes, nomeArquivo) {
    const blob = new Blob([bytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = nomeArquivo;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function suportaCompartilhamentoDeArquivo() {
    if (
      typeof File !== "function" ||
      typeof navigator.share !== "function" ||
      typeof navigator.canShare !== "function"
    ) return false;

    try {
      const arquivoExemplo = new File([""], "recibo.pdf", { type: "application/pdf" });
      return navigator.canShare({ files: [arquivoExemplo] });
    } catch {
      return false;
    }
  }

  function mostrarAvisoCompartilhamento(mensagem, tipo = "sucesso") {
    const aviso = document.getElementById("aviso-compartilhamento");
    if (!aviso) return;
    aviso.textContent = mensagem;
    aviso.dataset.kind = tipo;
    aviso.hidden = false;
  }

  async function compartilharPDF(dados, criarDestinoFallback, mensagem, botao) {
    const textoOriginal = botao?.textContent || "";
    if (botao) {
      botao.disabled = true;
      botao.textContent = "Preparando PDF...";
    }
    const compartilhamentoNativoDisponivel = suportaCompartilhamentoDeArquivo();
    const janelaFallback = compartilhamentoNativoDisponivel
      ? null
      : window.open("about:blank", "_blank");
    try {
      const bytes = await gerarPDFRecibo(dados);
      const nomeArquivo = nomeArquivoPDF(dados.numero);
      const blob = new Blob([bytes], { type: "application/pdf" });
      const arquivo = typeof File === "function"
        ? new File([blob], nomeArquivo, { type: "application/pdf" })
        : null;

      if (arquivo && compartilhamentoNativoDisponivel) {
        try {
          await navigator.share({
            files: [arquivo],
            title: `Recibo ${dados.numero} — Vétus Gestão de Acesso`,
            text: mensagem,
          });
          mostrarAvisoCompartilhamento(
            "PDF anexado ao menu de compartilhamento. Escolha o aplicativo e o destinatário; o navegador não preenche o contato automaticamente.",
          );
          return;
        } catch (erroCompartilhamento) {
          if (erroCompartilhamento?.name === "AbortError") {
            mostrarAvisoCompartilhamento("Compartilhamento cancelado.");
            return;
          }
          // Se o menu nativo falhar, oferece o fluxo compatível com todos os navegadores.
        }
      }

      baixarPDF(bytes, nomeArquivo);
      const destino = criarDestinoFallback(nomeArquivo);
      if (destino) {
        if (janelaFallback && !janelaFallback.closed) {
          janelaFallback.opener = null;
          janelaFallback.location.href = destino;
        } else {
          const janela = window.open(destino, "_blank");
          if (janela) janela.opener = null;
          else window.location.href = destino;
        }
        mostrarAvisoCompartilhamento(
          `PDF baixado. Na conversa ou no rascunho, anexe ${nomeArquivo} antes de enviar.`,
        );
      } else {
        mostrarAvisoCompartilhamento(
          `PDF baixado como ${nomeArquivo}. Abra o aplicativo desejado e anexe o arquivo.`,
        );
      }
    } catch (erro) {
      if (janelaFallback && !janelaFallback.closed) janelaFallback.close();
      mostrarAvisoCompartilhamento(
        erro instanceof Error ? erro.message : "Não foi possível gerar o PDF.",
        "erro",
      );
    } finally {
      if (botao) {
        botao.disabled = false;
        botao.textContent = textoOriginal;
      }
    }
  }

  // ==================================================
  // BOTÕES
  // ==================================================

  const btnGerar = document.getElementById("btn-gerar");
  if (btnGerar) {
    btnGerar.addEventListener("click", async function () {
      const dados = coletarDados();
      if (!validarDados(dados)) return;
      atribuirNumeroRecibo(dados);

      const textoOriginal = this.textContent;
      this.disabled = true;
      this.textContent = "Gerando PDF...";
      try {
        const bytes = await gerarPDFRecibo(dados);
        const nomeArquivo = nomeArquivoPDF(dados.numero);
        baixarPDF(bytes, nomeArquivo);
        mostrarAvisoCompartilhamento(`Recibo baixado como ${nomeArquivo}.`);
      } catch (erro) {
        mostrarAvisoCompartilhamento(
          erro instanceof Error ? erro.message : "Não foi possível gerar o PDF.",
          "erro",
        );
      } finally {
        this.disabled = false;
        this.textContent = textoOriginal;
      }
    });
  }

  const btnWhats = document.getElementById("btn-whatsapp");
  if (btnWhats) {
    btnWhats.addEventListener("click", function () {
      const dados = coletarDados();
      if (!validarDados(dados)) return;
      if (!dados.whats && !suportaCompartilhamentoDeArquivo()) {
        mostrarErro("rec-whats", "rec-whats-erro", "Informe o WhatsApp do cliente");
        return;
      }
      atribuirNumeroRecibo(dados);
      const mensagem = `Olá ${dados.nome}! Segue em anexo o recibo referente ao serviço contratado. Agradecemos pela confiança!`;
      const numeroLimpo = dados.whats.replace(/\D/g, "");
      compartilharPDF(
        dados,
        () => numeroLimpo
          ? "https://wa.me/55" + numeroLimpo + "?text=" + encodeURIComponent(mensagem)
          : "",
        mensagem,
        this,
      );
    });
  }

  const btnEmail = document.getElementById("btn-email");
  if (btnEmail) {
    btnEmail.addEventListener("click", function () {
      const dados = coletarDados();
      if (!validarDados(dados)) return;
      if (!dados.email && !suportaCompartilhamentoDeArquivo()) {
        mostrarErro("rec-email", "rec-email-erro", "Informe o e-mail para enviar");
        return;
      }
      atribuirNumeroRecibo(dados);
      const assunto = `Recibo ${dados.numero} — Vétus Gestão de Acesso`;
      const corpo =
        `Olá ${dados.nome}!\n\n` +
        "Segue em anexo o recibo referente ao serviço contratado.\n\n" +
        "Agradecemos pela confiança!\n\n" +
        "Atenciosamente,\n" +
        "Wender Messias José da Silva\n" +
        "Vétus Gestão de Acesso\n" +
        "@vetusacessodigital";
      const destino =
        dados.email
          ? `mailto:${dados.email}?subject=${encodeURIComponent(assunto)}` +
            `&body=${encodeURIComponent(corpo)}`
          : "";
      compartilharPDF(dados, () => destino, corpo, this);
    });
  }

  // Inicializa ao carregar
  const inputData = document.getElementById("rec-data");
  if (inputData && !inputData.value) inputData.value = dataISOHoje();
  verificarPacote();
});
