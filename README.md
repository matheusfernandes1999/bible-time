# Linha do tempo bíblica

Site interativo gerado a partir de arquivos `.md`. Cada pessoa, evento, pacto ou reino é **um arquivo**; o site lê tudo, calcula as datas, desenha as ligações e publica.

## Rodar no seu computador

```bash
npm install
npm run dev        # abre em http://localhost:4321/bible-time/ e atualiza ao salvar
npm run verificar  # só confere os arquivos (datas, ligações, ícones)
npm run build      # verifica + gera o site em dist/
```

## Publicar

A cada `git push` na `main`, o GitHub Actions verifica e publica em
`https://matheusfernandes1999.github.io/bible-time/`.
Configuração inicial (uma vez): **Settings → Pages → Source: GitHub Actions**.
Se a verificação encontrar um erro, o site não é publicado e o erro aparece na aba Actions.

## Onde fica cada coisa

```
conteudo/
  pessoas/     um .md por pessoa
  eventos/     acontecimentos
  pactos/
  potencias/   eventos das potências mundiais
config/
  faixas.yaml  colunas da linha do tempo (ordem, nome, descrição, filtros)
  grupos.yaml  blocos coloridos (Sem · Cã · Jafé)
  eras.yaml    atalhos de navegação no topo
  escala.yaml  escala da régua e trechos comprimidos (≈)
icones/        um .svg por ícone (veja todos na página /icones/)
```

As pastas dentro de `conteudo/` são só para organizar: o que vale é o campo `tipo`.
O **nome do arquivo** é o identificador do item (ex.: `abraao.md` → `[[abraao]]`).

## Formato de um arquivo

```markdown
---
tipo: pessoa
titulo: Sete
icone: person
faixa: povo
pai: "[[adao]]"
mae: "[[eva]]"
nascimento: "[[adao]] + 130"
morte: nascimento + 912
refs: Gênesis 4:25; 5:3–8
---
Filho de Adão e Eva dado "em lugar de Abel".
Pode usar **markdown** e ligações no texto: [[noe]] ou [[noe|o patriarca]].
```

> Sempre coloque entre aspas os valores que têm `[[ ]]`.

### Campos

| Campo | Para que serve |
|---|---|
| `tipo` | `pessoa`, `evento`, `pacto`, `reino`, `lugar` ou `profecia` |
| `titulo` | nome do item |
| `importancia` | `1` essencial (aparece sempre), `2` principal, `3` detalhe (só com zoom). Se faltar, vale 3 |
| `rotulo` | texto no círculo, se for diferente do título (ex.: Adão → "Criação de Adão") |
| `icone` | nome de um arquivo da pasta `icones/` |
| `faixa` | coluna da linha do tempo (ids em `config/faixas.yaml`). Sem faixa (e sem filtro que combine), o item tem página própria mas não aparece na linha do tempo |
| `data` | posição na linha do tempo (veja abaixo). Para pessoas, se faltar, usa `nascimento` |
| `ordem` | desempata itens do mesmo ano: mesmo ano + mesma ordem = lado a lado |
| `data_texto` | texto da data mostrado no círculo (ex.: `antes de 3896 AEC`) |
| `nascimento`, `morte` | pessoas — geram a barra de vida, idade, contemporâneos |
| `pai`, `mae` | pessoas — geram a árvore de família e os filhos automaticamente |
| `mostrar_vida: true` | mostra a barra de vida na faixa "Tempo de vida" |
| `vem_de` | lista de itens dos quais este continua (linha contínua) |
| `relacionado` | lista de itens relacionados (linha tracejada) |
| `liga` | ligação com tipo especial: `- { para: "[[x]]", tipo: revela }` (`revela`, `dia`, `rel`, `seq`) |
| `convergencia: true` | evento que atravessa todas as faixas (Dilúvio, Babel) |
| `nova_linha: true` | não liga ao item anterior da mesma faixa |
| `periodo_ate`, `periodo_texto` | barra dourada de período (ex.: 7º dia até o fim dos Mil Anos) |
| `campos` | lista de campos com nome (ex.: os pactos: `quando`, `partes`, `objetivo`, `cumprimento`, `bilateral`, `revela`) |
| `apelidos` | outros nomes, para usar em `[[ ]]` |
| `tags` | marcadores livres, usados por filtros de faixa |
| `refs` | referências; separe com `;` ou `·` (viram links para a Biblioteca On-line) |

### Datas

Anos AEC são negativos, EC positivos.

| Escrito assim | Significa |
|---|---|
| `-1513` | 1513 AEC |
| `33` | 33 EC |
| `c. -2345` | aproximado |
| `entre -2269 e -2030` | intervalo |
| `"[[adao]] + 130"` | 130 anos depois da data (ou nascimento) de Adão |
| `"[[sem]].morte"` | o ano da morte de Sem |
| `nascimento + 912` | 912 anos depois do nascimento deste mesmo item |
| `criação` | dias criativos (use `ordem` 0, 1, 2…) |
| `futuro` | sem data, em ordem (use `ordem` 1, 2, 3…) |

Datas relativas se ajustam sozinhas: corrigindo uma, todas as que dependem dela mudam.

## O que a verificação confere

- ligações `[[ ]]` que não existem ou são ambíguas;
- datas em formato desconhecido ou que dependem de si mesmas;
- morte antes do nascimento; filho que nasce antes (ou menos de 10 anos depois) do pai;
- faixa ou ícone inexistente; títulos repetidos.

## Atalhos no VS Code

Em um `.md` novo, digite `pessoa` ou `evento` e pressione Tab para inserir o modelo.

## Páginas do site

- **Linha do tempo** — faixas paralelas em escala proporcional.
- **Personagens** — todas as pessoas numa cronologia com barras de vida (inclusive as que não estão na linha do tempo).
- **Página de cada item** — texto, campos, referências, família, ligações, contemporâneos e o que aconteceu durante a vida.
- **Índice** e **Ícones**.

`scripts/migracao/` guarda os scripts usados uma vez para converter a versão antiga; não fazem parte do site.
