# Vida acadêmica (app DALS) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Acrescentar ao protótipo DALS Estudos a "vida acadêmica" do aluno (matérias, cronograma, faltas, notas, conexões entre matérias) e deixá-lo instalável no celular, mantendo o Jornal DALS como primeira tela.

**Architecture:** Toda a regra fica em funções puras em `src/lib/academico.ts` (testadas com vitest, ambiente node). O `store.ts` ganha o campo `academico` (schema v3, migração só acrescenta) e ações finas que chamam essas funções. As telas são componentes de cliente em `src/app/(estudos)/`, no mesmo padrão das existentes. Nada de servidor: tudo em `localStorage`.

**Tech Stack:** Next.js 15.5.4, React 19, Tailwind 4, TypeScript, vitest 3 (já instalados; não adicionar dependências).

**Spec:** `docs/superpowers/specs/2026-12-04-app-dals-design.md`

## Global Constraints

- Dados só no aparelho (`localStorage`, chave existente `dals-questoes:v1`); sem login real, sem servidor, sem dependência nova.
- Jornal continua em `/` (rota pública já existente); a área do aluno continua atrás da sessão de demonstração em `(estudos)`.
- Nada inventado como oficial: a lista de matérias do aluno começa **vazia**; limite de faltas e média mínima são digitados pelo aluno; qualquer dado de exemplo leva o rótulo "exemplo".
- Datas são strings `"YYYY-MM-DD"` e horas `"HH:MM"`; nunca `new Date("YYYY-MM-DD")` para calcular (fuso). Usar `Date.UTC`.
- Textos de interface em português do Brasil; identificadores de código em português, como o resto do projeto.
- Preservar a identidade: tokens `--color-dals-*`, fontes Oswald/Nunito Sans, cards, alvos de toque ≥ 44px, contraste WCAG 2.2 AA (ver `PRODUCT.md`). Design visual segue a skill Impeccable.
- Migração do schema só acrescenta campos; histórico, revisão, simulados, biblioteca e jornal existentes não podem ser perdidos.
- Commits em português, autor "Lucas" (git local já configurado), terminando com `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus

- Matéria apagada: suas aulas e avaliações somem junto; nada fica órfão.
- Limite de faltas vazio ou 0: não dividir por zero; mostrar "sem limite definido".
- Notas fora de 0–10, peso 0 ou soma de pesos 0: recusar a nota inválida; média `null` em vez de `NaN`.
- Repetição semanal com data final anterior à inicial, ou data inválida (`2026-02-30`): não gerar aulas e dizer o motivo.
- Tags com acento, caixa ou espaços diferentes ("Coração", "coracao ") contam como o mesmo tema.
- `localStorage` antigo (v2) sem `academico`, ou com `academico` incompleto: abre normalmente, sem erro.

---

## File Structure

- Create `src/lib/academico.ts` — tipos do módulo e funções puras (datas, repetição, faltas, média, próximas aulas, conexões, reducers).
- Create `src/lib/academico.test.ts` — testes dessas funções.
- Modify `src/lib/types.ts` — tipos `Materia`, `Aula`, `Avaliacao`, `Academico` (exportados daqui, usados por `academico.ts`).
- Modify `src/lib/store.ts` e `src/lib/store.test.ts` — schema v3, `academico` no estado, ações.
- Create `src/app/(estudos)/materias/page.tsx` e `src/app/(estudos)/materias/[id]/page.tsx`.
- Create `src/app/(estudos)/cronograma/page.tsx`.
- Create `src/app/(estudos)/conexoes/page.tsx`.
- Modify `src/app/(estudos)/inicio/page.tsx` — cartão "Próximas aulas".
- Modify `src/components/AppShell.tsx` — itens de menu novos e barra inferior no celular.
- Create `public/manifest.webmanifest`, `src/app/icon` já existe; modify `src/app/layout.tsx` — metadados PWA.

---

### Task 1: Tipos e regras puras do módulo acadêmico

**Files:**
- Modify: `src/lib/types.ts` (acrescentar no fim)
- Create: `src/lib/academico.ts`
- Test: `src/lib/academico.test.ts`

**Interfaces:**
- Produces (em `types.ts`):
  - `Materia { id: string; nome: string; limiteFaltas?: number; mediaMinima?: number }`
  - `Aula { id: string; materiaId: string; data: string; inicio: string; fim: string; conteudo: string; tags: string[]; presenca?: "presente" | "falta" }`
  - `Avaliacao { id: string; materiaId: string; nome: string; nota: number; peso: number }`
  - `Academico { materias: Materia[]; aulas: Aula[]; avaliacoes: Avaliacao[] }`
- Produces (em `academico.ts`):
  - `ACADEMICO_VAZIO: Academico`
  - `dataValida(d: string): boolean`
  - `expandirSemanal(base: Omit<Aula, "id" | "presenca">, ate: string, novoId: () => string): { aulas: Aula[]; erro?: string }` — uma aula a cada 7 dias de `base.data` até `ate` inclusive.
  - `faltasPorMateria(a: Academico): ResumoFaltas[]` com `ResumoFaltas { materiaId: string; faltas: number; limite?: number; restantes?: number; nivel: "sem-limite" | "ok" | "atencao" | "estourou" }`
  - `mediaMateria(a: Academico, materiaId: string): { media: number | null; pesoTotal: number; atingiuMedia: boolean | null }`
  - `proximasAulas(a: Academico, hoje: string, agoraHora: string, max: number): Aula[]` — aulas não passadas, ordenadas por data e início.
  - `normalizarTag(t: string): string` — minúsculas, sem acento, sem espaços nas pontas.
  - `conexoes(a: Academico): { tag: string; materiaIds: string[]; aulaIds: string[] }[]` — só temas que aparecem em 2+ matérias, ordenados por número de matérias (maior primeiro), depois alfabético.
  - Reducers puros (retornam novo `Academico`): `addMateria(a, m: Materia)`, `removerMateria(a, id)`, `addAulas(a, aulas: Aula[])`, `marcarPresenca(a, aulaId, p: "presente" | "falta" | undefined)`, `addAvaliacao(a, av: Avaliacao): { academico: Academico; erro?: string }`, `removerAvaliacao(a, id)`.
- Consumes: nada.

Regras que o implementador não pode decidir sozinho:
- `nivel`: sem `limiteFaltas` (ou ≤ 0) → `"sem-limite"`; `faltas > limite` → `"estourou"`; `faltas >= 0.75 * limite` → `"atencao"`; senão `"ok"`. `restantes = max(limite - faltas, 0)`.
- Só aulas com `presenca === "falta"` contam como falta.
- `media`: média ponderada `Σ(nota·peso)/Σpeso`, `null` se não há avaliação ou `Σpeso === 0`; `atingiuMedia` é `null` se `mediaMinima` não foi definida ou `media` é `null`, senão `media >= mediaMinima`.
- `addAvaliacao` recusa (retorna `erro` e o `academico` intacto) nota fora de 0–10, peso ≤ 0 ou `materiaId` inexistente.
- `expandirSemanal` devolve `erro` (e `aulas: []`) se `base.data` ou `ate` forem inválidas, ou `ate < base.data`; limite de 120 aulas por chamada (acima disso, `erro`).
- `proximasAulas`: inclui aula de hoje se `fim >= agoraHora`.

- [ ] **Step 1: Escrever os testes que falham** em `src/lib/academico.test.ts`, um `describe` por função, com estes casos exatos:
  - `dataValida`: `"2026-02-28"` true; `"2026-02-30"` false; `"2026-13-01"` false; `"abc"` false.
  - `expandirSemanal`: base `2026-12-07`, até `2026-12-21` → 3 aulas nas datas `2026-12-07`, `2026-12-14`, `2026-12-21`; base `2026-12-28`, até `2027-01-04` → `2026-12-28`, `2027-01-04` (virada de ano); até anterior à base → `aulas: []` e `erro` definido; `2026-02-30` → erro; período que gera 121 aulas → erro.
  - `faltasPorMateria`: limite 8 com 6 faltas → `nivel "atencao"`, `restantes 2`; 5 faltas → `"ok"`; 9 faltas → `"estourou"`, `restantes 0`; sem limite → `"sem-limite"` e `restantes` indefinido; limite `0` → `"sem-limite"`; aula com `presenca` `"presente"` ou indefinida não conta.
  - `mediaMateria`: notas 8 (peso 1) e 6 (peso 2) → média `6.666…` (`toBeCloseTo(20/3, 5)`); sem avaliações → `media null`; `mediaMinima 7` e média 6.67 → `atingiuMedia false`; sem `mediaMinima` → `null`.
  - `addAvaliacao`: nota 10.5, nota -1, peso 0 e matéria inexistente → `erro` e `academico` igual ao de entrada; nota 0 e nota 10 válidas.
  - `removerMateria`: some a matéria, suas aulas e avaliações; as de outras matérias ficam.
  - `marcarPresenca`: define e desfaz (`undefined`).
  - `proximasAulas`: com hoje `2026-12-07` e hora `10:00`, aula hoje `08:00–09:00` fica de fora, hoje `09:30–11:00` entra, ordenação por data e início, respeita `max`.
  - `normalizarTag`: `" Coração "` → `"coracao"`.
  - `conexoes`: tag "Coração" em Anatomia e "coracao" em Fisiologia → 1 conexão com 2 matérias; tag usada em 2 aulas da mesma matéria → não aparece; ordenação por nº de matérias desc.
- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/lib/academico.test.ts` → FAIL (módulo inexistente).
- [ ] **Step 3: Implementar** os tipos em `types.ts` e as funções acima em `academico.ts` com as assinaturas exatas. Datas via `Date.UTC` e `toISOString().slice(0, 10)`; `dataValida` confere ida e volta (`2026-02-30` não pode virar março). Normalização de tag: `normalize("NFD")` removendo `̀-ͯ`.
- [ ] **Step 4: Rodar e ver passar** — `npx vitest run src/lib/academico.test.ts` → PASS; depois `npx tsc --noEmit` sem erros.
- [ ] **Step 5: Commit** — `git add src/lib/types.ts src/lib/academico.ts src/lib/academico.test.ts docs && git commit -m "Módulo acadêmico: regras de faltas, média, repetição semanal e conexões"`

---

### Task 2: Estado v3 e ações no store

**Files:**
- Modify: `src/lib/store.ts` (`VERSAO_SCHEMA`, `Estado`, `VAZIO`, `migrar`, ações)
- Modify: `src/lib/store.test.ts`

**Interfaces:**
- Consumes: `Academico`, `ACADEMICO_VAZIO`, reducers e tipos da Task 1.
- Produces em `store.ts`:
  - `Estado.academico?: Academico`
  - `migrar` agora devolve `versaoSchema: 3` e `academico` completo; um `academico` parcial (por exemplo sem `avaliacoes`) é completado com listas vazias.
  - Ações (todas gravam via `gravar`): `cadastrarMateria(m: Omit<Materia, "id">): string` (devolve o id), `excluirMateria(id: string)`, `cadastrarAulas(aulas: Aula[])`, `definirPresenca(aulaId: string, p?: "presente" | "falta")`, `lancarAvaliacao(av: Omit<Avaliacao, "id">): string | undefined` (devolve a mensagem de erro, se houver), `excluirAvaliacao(id: string)`.
  - `useAcademico(): Academico` — `useEstado().academico ?? ACADEMICO_VAZIO`.
  - Ids gerados com `crypto.randomUUID()`.

- [ ] **Step 1: Atualizar e acrescentar testes** em `store.test.ts`: o teste existente passa a esperar `versaoSchema` `3`; novos casos: v2 sem `academico` → `academico` vazio; `academico` parcial `{ materias: [{ id: "m1", nome: "Anatomia" }] }` → `aulas` e `avaliacoes` viram `[]` e a matéria é preservada; `academico` já preenchido não é sobrescrito.
- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/lib/store.test.ts` → FAIL.
- [ ] **Step 3: Implementar** `migrar` e as ações; cada ação lê o estado, aplica o reducer correspondente e chama `gravar`. `lancarAvaliacao` não grava quando o reducer devolve `erro`.
- [ ] **Step 4: Rodar tudo** — `npm test` → todos PASS (os testes antigos continuam verdes); `npx tsc --noEmit`.
- [ ] **Step 5: Commit** — `git add src/lib/store.ts src/lib/store.test.ts && git commit -m "Store v3: estado acadêmico e ações"`

---

### Task 3: Matérias (cadastro, faltas e notas)

**Files:**
- Create: `src/app/(estudos)/materias/page.tsx`, `src/app/(estudos)/materias/[id]/page.tsx`
- Modify: `src/components/ui.tsx` só se faltar um componente de barra de progresso (reaproveitar o que existir).

**Interfaces:**
- Consumes: `useAcademico`, `cadastrarMateria`, `excluirMateria`, `definirPresenca`, `lancarAvaliacao`, `excluirAvaliacao`, `faltasPorMateria`, `mediaMateria`.
- Produces: rotas `/materias` e `/materias/[id]`.

Comportamento:
- `/materias`: lista de cartões, um por matéria, com faltas (`3 de 8`, barra colorida por `nivel`, texto "sem limite definido" quando for o caso) e média (`—` quando `null`). Estado vazio com texto "Cadastre suas matérias para começar" e o formulário já visível. Formulário: nome (obrigatório), limite de faltas (opcional, inteiro ≥ 1), média mínima (opcional, 0–10). Aviso fixo: "Limites e médias são os que você digita; confira com o regulamento da FMC."
- `/materias/[id]`: cabeçalho com resumo de faltas e média; lista de aulas da matéria (data, horário, conteúdo, tags) com botões Presente/Falta/Limpar por aula passada; lista e formulário de avaliações (nome, nota, peso, padrão 1) mostrando a mensagem de erro devolvida por `lancarAvaliacao`; botão "Excluir matéria" com confirmação que informa que aulas e notas vão junto. Id inexistente → mensagem "Matéria não encontrada" com link para `/materias`.
- Sem `any`; sem texto de venda; botões com nome acessível e alvo ≥ 44px.

- [ ] **Step 1: Implementar** as duas páginas conforme acima.
- [ ] **Step 2: Verificar tipos e lint** — `npx tsc --noEmit && npm run lint` → sem erros.
- [ ] **Step 3: Verificar no navegador** — `preview_start` com o servidor de dev; entrar com a sessão de demonstração, cadastrar "Anatomia" com limite 8, abrir a matéria, lançar nota 8 peso 1 e nota 11 (deve mostrar erro), conferir média `8,0`. Em largura de celular (375px) sem rolagem horizontal. Sem erros no console.
- [ ] **Step 4: Commit** — `git add src/app src/components && git commit -m "Matérias: cadastro, faltas e notas"`

---

### Task 4: Cronograma

**Files:**
- Create: `src/app/(estudos)/cronograma/page.tsx`

**Interfaces:**
- Consumes: `useAcademico`, `cadastrarAulas`, `definirPresenca`, `expandirSemanal`, `proximasAulas`.
- Produces: rota `/cronograma`.

Comportamento:
- Lista agrupada por dia, semana atual primeiro, com navegação para semana anterior/próxima; aulas passadas com botões Presente/Falta, futuras sem esses botões.
- Formulário "Nova aula": matéria (select das matérias cadastradas; sem matérias → link para `/materias`), data, início, fim (fim > início, senão erro), conteúdo, tags separadas por vírgula, e opção "Repetir toda semana até" com data final. Usa `expandirSemanal` sempre (sem repetição = data final igual à data inicial) e mostra o `erro` devolvido.
- Aviso na tela: "Importação do PDF da faculdade chega numa próxima etapa."
- Hoje é obtido do relógio do navegador no formato `YYYY-MM-DD` local (não UTC), em função isolada `hojeLocal(): string` dentro de `academico.ts` com teste (`new Date(2026, 11, 7, 23, 30)` → `"2026-12-07"`).

- [ ] **Step 1: Teste de `hojeLocal`** em `academico.test.ts` com o caso acima; rodar → FAIL; implementar → PASS (`npx vitest run src/lib/academico.test.ts`).
- [ ] **Step 2: Implementar** a página.
- [ ] **Step 3: Verificar tipos e lint** — `npx tsc --noEmit && npm run lint`.
- [ ] **Step 4: Verificar no navegador** — com a matéria da Task 3, criar aula toda segunda até duas semanas depois (3 aulas), marcar uma passada como falta e ver a contagem subir em `/materias`; tentar data final anterior e ver a mensagem de erro; 375px sem rolagem horizontal; sem erros no console.
- [ ] **Step 5: Commit** — `git add src && git commit -m "Cronograma com repetição semanal e presença"`

---

### Task 5: Início com próximas aulas e conexões entre matérias

**Files:**
- Modify: `src/app/(estudos)/inicio/page.tsx`
- Create: `src/app/(estudos)/conexoes/page.tsx`

**Interfaces:**
- Consumes: `useAcademico`, `proximasAulas`, `conexoes`, `faltasPorMateria`, `hojeLocal`.
- Produces: rota `/conexoes`; bloco "Sua semana" no `/inicio`.

Comportamento:
- `/inicio`: acima do conteúdo atual, bloco "Sua semana" com as próximas 3 aulas (matéria, dia, horário, conteúdo) e, se alguma matéria estiver em `"atencao"` ou `"estourou"`, um aviso com o nome dela e as faltas restantes. Sem matérias: um cartão convidando a cadastrar, linkando `/materias`. Não alterar o resto da página.
- `/conexoes`: lista de temas em comum (tag) com as matérias onde aparecem e as aulas (data + conteúdo) de cada; estado vazio explicando que as conexões aparecem quando o mesmo tema (tag) é usado em matérias diferentes. Nome do tema exibido na grafia da primeira aula que o usa.

- [ ] **Step 1: Implementar** os dois.
- [ ] **Step 2: Verificar tipos e lint** — `npx tsc --noEmit && npm run lint`.
- [ ] **Step 3: Verificar no navegador** — criar aulas de duas matérias com a tag "Coração" e "coracao"; `/conexoes` mostra um único tema com as duas matérias; `/inicio` mostra as próximas aulas e o aviso de faltas quando o limite estiver perto; sem erros no console.
- [ ] **Step 4: Commit** — `git add src && git commit -m "Início com próximas aulas e página de conexões"`

---

### Task 6: Menu, navegação no celular e PWA

**Files:**
- Modify: `src/components/AppShell.tsx`, `src/app/layout.tsx`
- Create: `public/manifest.webmanifest`, `public/icon-192.png`, `public/icon-512.png` (gerados a partir de `public/dals-emblema.png` com `sharp` já disponível via Next, ou redimensionados sem dependência nova; se não der, usar o emblema original referenciado nos dois tamanhos)

**Interfaces:**
- Consumes: rotas das Tasks 3–5.
- Produces: itens de menu `Matérias` (`/materias`), `Cronograma` (`/cronograma`), `Conexões` (`/conexoes`) em `NAV`, logo após "Início"; barra inferior fixa no celular (`lg:hidden`) com **Jornal** (`/`) e **Área do aluno** (`/inicio`), destacando a ativa; `main` ganha padding inferior para não ficar atrás da barra.

Manifesto: `name` "DALS", `short_name` "DALS", `start_url` `/`, `display` `standalone`, `theme_color` `#14382f`, `background_color` `#ffffff`, ícones 192 e 512. `layout.tsx` referencia `manifest` e `themeColor` em `metadata`/`viewport`. Sem service worker nesta etapa (instalável pelo manifesto; offline fica fora do escopo).

- [ ] **Step 1: Implementar** menu, barra inferior e manifesto.
- [ ] **Step 2: Verificar build completo** — `npm test && npm run lint && npm run build` → tudo passa.
- [ ] **Step 3: Verificar no navegador** — em 375px: abrir `/`, ver o Jornal primeiro; barra inferior leva à área do aluno e volta; os três itens novos aparecem no menu; DevTools/`javascript_tool`: `fetch("/manifest.webmanifest")` responde JSON com `short_name` "DALS"; sem erros no console. Em telas de simulado e impressão (tela cheia) a barra não aparece.
- [ ] **Step 4: Atualizar `PRODUCT.md`** — acrescentar em "Operating Context" as rotas `/materias`, `/cronograma`, `/conexoes` e em "Capabilities" a frase "Módulo de vida acadêmica (matérias, cronograma, faltas, notas, conexões) com dados só no aparelho; importação de PDF pendente de exemplo".
- [ ] **Step 5: Commit** — `git add . && git commit -m "Menu, barra inferior no celular e manifesto PWA"`

---

## Auto-revisão

- **Cobertura do desenho:** jornal primeiro (rota `/` existente + barra inferior, Task 6); cronograma e aulas futuras com conteúdos (Tasks 1, 4); faltas com aviso (Tasks 1, 3, 5); pontuação (Tasks 1, 3); conexões por tags (Tasks 1, 5); PWA (Task 6); dados só no aparelho (Task 2); nada inventado como oficial (Global Constraints, Task 3). Fora do plano, por decisão do desenho: importação de PDF, DALS Estudos como seção nova (já existe no menu), painel de publicação do jornal (o protótipo já tem painel editorial).
- **Consistência de nomes:** `Materia`, `Aula`, `Avaliacao`, `Academico`, `useAcademico`, `hojeLocal` e as ações do store têm a mesma grafia em todas as tasks.
- **Em aberto para o dono:** serviço de offline (service worker) e importação do PDF ficam para quando houver exemplo de cronograma.
