# Emitir Recibo — Vétus Gestão de Acesso

Ferramenta interna para preencher os dados de um pagamento confirmado e gerar um recibo simples em PDF.

## Como usar

Abra `index.html` em um navegador moderno, preencha os dados do cliente e clique em **Baixar Recibo em PDF**. O arquivo será salvo com o primeiro nome do cliente, por exemplo, `Recibo Jose.pdf`.

## Arquivos principais

- `index.html` contém o formulário e a estrutura da página.
- `css/style.css` define o visual e a adaptação para telas menores.
- `css/social-footer.css` define o rodapé do site.
- `js/app.js` valida os campos, prepara o recibo e gera o PDF.
- `js/vendor/pdf-lib.min.js` é a biblioteca local usada para criar o PDF.
- `image/logo-vetus.webp` é a logo usada na página e no recibo.

## Observações

- O PDF é gerado no navegador. A biblioteca PDF está incluída nesta pasta, sem necessidade de instalação.
- O número automático do recibo usa o armazenamento local do navegador para manter a sequência por ano.
- Este recibo é um registro simples de pagamento e não possui valor fiscal nem substitui documento oficial.
- Para manter a ferramenta funcionando, preserve a estrutura das pastas e os caminhos dos arquivos acima.
