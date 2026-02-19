# Relatório Gerencial — Projeto CTE | Mercado Livre

Relatório estático (HTML + CSS + JS) do **Projeto CTE** (SRM Ecosystem), com visão de SVCs, habilitações e saving. Identidade visual Mercado Livre.

## Conteúdo

- **Dados:** carrega da planilha Google Sheets (export CSV) ou usa dados embutidos como fallback.
- **Funcionalidades:** blocos de análise, quadros resumo, gráficos por carrier e por responsável, tabela detalhada com expansão por UF e ação, botão “Atualizar agora” e opção de carregar CSV local.

## Hospedagem no GitHub (GitHub Pages)

### 1. Criar o repositório

1. No GitHub, crie um repositório **novo** (ex.: `relatorio-cte-ml`).
2. **Não** marque “Initialize with README” se for enviar os arquivos desta pasta.

### 2. Enviar os arquivos

Na pasta `relatorio-cte-ml` (onde estão `index.html`, `logo_mercado_livre.svg`, `README.md` e `.gitignore`):

```bash
cd relatorio-cte-ml
git init
git add index.html logo_mercado_livre.svg README.md .gitignore
git commit -m "Relatório Gerencial Projeto CTE - GitHub Pages"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/relatorio-cte-ml.git
git push -u origin main
```

Substitua `SEU_USUARIO` e `relatorio-cte-ml` pelo seu usuário e nome do repositório.

### 3. Ativar o GitHub Pages

1. No repositório no GitHub: **Settings** → **Pages**.
2. Em **Source** escolha **Deploy from a branch**.
3. Em **Branch** selecione `main` (ou `master`) e pasta **/ (root)**.
4. Salve. Em alguns minutos o site ficará em:

   **https://SEU_USUARIO.github.io/relatorio-cte-ml/**

### 4. Comportamento no GitHub Pages

- Não há servidor de CSV; a página usa direto a **planilha** (export CSV) e, se falhar, os **dados embutidos**.
- O link da planilha está no rodapé; mantenha a planilha com “Qualquer pessoa com o link pode ver” (ou equivalente) para o export funcionar.

## Estrutura dos arquivos

```
relatorio-cte-ml/
├── index.html              # Página do relatório (única página)
├── logo_mercado_livre.svg  # Logo do cabeçalho
├── README.md               # Este arquivo
└── .gitignore              # Arquivos ignorados pelo Git
```

## Uso local

Abra `index.html` no navegador (duplo clique ou “Open with Live Server”). No GitHub Pages os dados vêm da planilha ou dos dados embutidos; localmente você também pode usar “Carregar CSV” com um export da planilha.

## Fonte de dados

- [Planilha Projeto CTE (Google Sheets)](https://docs.google.com/spreadsheets/d/1YjeRLf5d7V3wBRolI3yhq6fY34F0l-DXJnkipz4gFKM/edit?pli=1&gid=0#gid=0)

Dados internos · Não distribuir sem autorização.
