# Guia do administrador (GSil Papéis)

Tudo é feito em **https://catalogo-gsil.vercel.app/admin**. A senha fica salva por 30 dias no aparelho.

## Entrar e sair

1. Abra `/admin`. Se pedir senha, digite a senha do administrador (o olho mostra o que foi digitado).
2. Para sair, clique em **Sair** na barra de cima.

## Produtos

### Criar ou editar

**Novo produto** (ou **Editar** na lista) e preencha:

- **Nome, categoria, descrição.**
- **Fotos:** até 8. Pode tirar do celular, o site diminui o tamanho sozinho. Use as setas para mudar a
  ordem; **a primeira é a capa**. O ✕ remove.
- **Opções:** larguras, gramaturas e metragens, separadas por vírgula. Exemplos que o site entende:
  - Largura: `50cm, 70cm, 1,20m`
  - Gramatura: `20g/m², 30gr`
  - Metragem: `100mtrs, 200m, 1.000 metros`
  - Não repita a mesma opção (o site avisa).

### Preço

Duas formas:

**1. Preço por peso (recomendado)** — o site calcula o preço de cada combinação:

> (peso do papel + peso do tubete) × R$/kg da tabela × (1 − desconto da metragem)
>
> peso do papel = largura (m) × metragem (m) × gramatura ÷ 1000

- **Tabelas de preço:** por exemplo *Varejo* a partir de 1 unidade, R$ 30,00/kg; *Atacado* a partir de 10
  unidades, R$ 26,00/kg. O site escolhe a tabela sozinho pela quantidade total desse produto no carrinho.
  Até 6 tabelas.
- **Tubete (tara) por largura:** o peso do tubete em kg para cada largura (ex.: `0,15`). Ele entra no peso
  e no preço. Deixe vazio se não houver tubete.
- **Desconto por metragem:** % de desconto para cada metragem. A menor fica 0 (preço base); as maiores
  ganham desconto (ex.: 100mtrs 0%, 200mtrs 5%, 300mtrs 8%).
  - Para deixar uma metragem **mais cara**, use número **negativo**: `-10` = 10% mais caro. O cliente vê
    só o preço final, sem aviso de acréscimo.
- Embaixo aparece a **prévia** com o preço de cada combinação. Confira antes de salvar.
- Se aparecer **"Não consegui ler: …"**, alguma opção está escrita de um jeito que o site não entende.
  Corrija o texto (ex.: `100 mtrs` → `100mtrs`).

**2. Preço fixo** — um único preço por unidade, sem cálculo.

### Excluir

Na lista de produtos, **Excluir** (pede confirmação). As fotos do produto também são apagadas.

## Pedidos

Menu **Pedidos**. Cada pedido enviado pelo site aparece aqui (o cliente também manda no WhatsApp).

- Veja os dados do cliente, CNPJ/CPF, entrega ou retirada, endereço, itens, tabela usada e total.
- Mude a **situação**: *Novo* → *Em contato* → *Fechado* (ou *Cancelado*). Use os filtros no topo.
- **Anotação interna:** só você vê (ex.: "frete R$ 80 combinado").
- **Chamar no WhatsApp** abre a conversa com o cliente.

O frete de entrega não é calculado pelo site: o cliente é avisado que o custo será informado depois.

## Textos do site

Menu **Textos do site**: nome da empresa, WhatsApp que recebe os pedidos, e-mail, endereço, título do
catálogo, textos das páginas "Sobre" e "Contato", início e fim da mensagem de pedido e o aviso de frete.
Clique em **Salvar**; o site atualiza na hora.

O WhatsApp deve ter DDD (ex.: `(11) 2451-3366`).

## Dúvidas comuns

- **Mudei e não apareceu no site:** recarregue a página. Se em 5 minutos não mudar, fale com o Marcos.
- **Esqueci a senha:** só o Marcos troca (no painel da Vercel). Trocar a senha desconecta todos os aparelhos.
- **"A partir de" no catálogo:** é o menor preço possível do produto (menor combinação, primeira tabela).
