# 💈 Bolão da Barbearia — Mega da Virada (Concurso 3100)

Site para a galera da barbearia acompanhar os jogos do bolão da Mega da Virada: conferência das dezenas, cálculo exato de Senas/Quinas/Quadras em cartelas de 10 e 20 dezenas, valor da nossa cota, valor por cabeça e... o **Modo Ostentação Milionária** 💸.

- **Stack:** Next.js 16 (App Router, TypeScript), Tailwind CSS 4, framer-motion, canvas-confetti, Lucide.
- **Banco:** SQLite embutido do Node (local) ou Postgres (produção), atrás de um repositório único com **seed automático** dos 3 bolões do concurso 3100.
- **Admin:** `/admin` protegido por senha (`ADMIN_PASSWORD`) + cookie `httpOnly` assinado.

---

## Rodando localmente

Requisitos: **Node.js 22.13+** (recomendado Node 24). O SQLite local usa o módulo `node:sqlite` que já vem no Node, sem dependência nativa para compilar.

```bash
npm install
cp .env.example .env.local      # depois edite ADMIN_PASSWORD
npm run dev                     # http://localhost:3000
```

Na primeira requisição o banco é criado em `./data/bolao.db` e os bolões do concurso 3100 são inseridos. Para recomeçar do zero, basta apagar a pasta `data/`.

> Se o Node avisar `ExperimentalWarning: SQLite is an experimental feature`, pode ignorar: é só em desenvolvimento.

### Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm start` | Sobe o build de produção |
| `npm test` | Testes unitários (Vitest): matemática dos prêmios e integração com a Caixa |
| `npm run lint` | ESLint |

---

## Senha do admin

Defina `ADMIN_PASSWORD` em `.env.local` (local) ou nas variáveis de ambiente da hospedagem. Sem ela o login fica desativado.

- Login em `/admin/login`; a sessão dura 7 dias (cookie `httpOnly`, `SameSite=Lax`, `Secure` em produção).
- Todas as APIs de escrita (`POST`/`PUT`/`DELETE`) validam o cookie no servidor.
- Para derrubar todas as sessões sem trocar a senha, defina/troque `AUTH_SECRET`.

---

## Deploy (Vercel)

Serverless não tem disco gravável, então em produção use **Postgres**:

1. Crie um banco Postgres grátis (Supabase, Neon ou Vercel Postgres) e copie a connection string.
   - Supabase: use a string do **pooler** (porta 6543), que funciona bem com serverless.
2. Na Vercel, importe o repositório e configure as variáveis:
   - `DATABASE_URL=postgresql://...?...sslmode=require`
   - `ADMIN_PASSWORD=sua-senha`
3. Deploy. As tabelas e o seed são criados sozinhos na primeira visita.

Qualquer `DATABASE_URL` começando com `postgres://` ou `postgresql://` usa o driver Postgres; o resto (`file:...`) usa SQLite.

Também roda em VPS ou Docker com `npm run build && npm start`; aí dá para manter o SQLite (`DATABASE_URL=file:/caminho/persistente/bolao.db`).

---

## 🖼️ Memes, GIFs e som (plug-and-play)

Os arquivos ficam nestas pastas, **com estes nomes exatos** (✅ = já incluído no projeto):

```
public/
├── memes/
│   ├── vorcaro.png              ✅ recorte com fundo transparente, 4:5 (os óculos "deal with it" estão alinhados a ele)
│   ├── nota-200.png             ✅ verso da nota de R$ 200 (lobo-guará)
│   ├── dolar.png                ✅ nota de US$ 100
│   ├── danca-1.gif              ⬜ GIF de dança do canto esquerdo (sem arquivo: dançarina neon)
│   └── danca-2.gif              ⬜ GIF de dança do canto direito (sem arquivo: dançarina neon)
└── sounds/
    ├── caixa-registradora.mp3   ✅ "cha-ching" que toca quando a festa abre
    └── celebracao.mp3           ⬜ (opcional) música da festa em loop (sem arquivo: batidão sintetizado)
```

### Créditos dos arquivos incluídos

Todos com licença livre, sem exigência de atribuição, mas fica o registro:

| Arquivo | Origem | Licença |
| --- | --- | --- |
| `vorcaro.png` | [Daniel Vorcaro - 2024.jpg](https://commons.wikimedia.org/wiki/File:Daniel_Vorcaro_-_2024.jpg), foto de Márcio Gustavo Vasconcelos. Fundo removido e enquadrado. | CC0 (domínio público) |
| `nota-200.png` | [200 Brazil real Second Reverse.jpg](https://commons.wikimedia.org/wiki/File:200_Brazil_real_Second_Reverse.jpg), Banco Central do Brasil. Reduzida. | Domínio público |
| `dolar.png` | [Obverse of the series 2009 $100 Federal Reserve Note.jpg](https://commons.wikimedia.org/wiki/File:Obverse_of_the_series_2009_$100_Federal_Reserve_Note.jpg), Bureau of Engraving and Printing. Reduzida. | Domínio público |
| `caixa-registradora.mp3` | [Cash register.ogg](https://commons.wikimedia.org/wiki/File:Cash_register.ogg) (Wikimedia Commons). Convertido para MP3. | Domínio público |

Se trocar a foto do Vorcaro por outra, ajuste a posição dos óculos em `MillionaireCelebrationOverlay.tsx` (procure `PixelShades`): eles estão calibrados para olhos a ~33% da altura de um recorte 4:5.

- **Arquivo faltando não quebra nada:** cada item tem uma arte reserva em SVG/CSS (magnata de terno com óculos pixelados, dançarinas neon, notas caricatas da "Barbearia") e o som vira um batidão sintetizado com Web Audio (caixa registradora + fanfarra + grave).
- **Trocar sem mexer no código:** em `/admin` → aba **Barbearia & Memes**, cole outro caminho (`/memes/outro.gif`) ou uma URL `https://...`. Tem prévia ao lado de cada campo e botão para voltar ao padrão.
- Use só imagens que vocês têm direito de usar, ainda mais se o link for compartilhado fora do grupo.

---

## Como funciona o cálculo dos prêmios

`src/lib/lottery-math.ts` (funções puras, testadas em `lottery-math.test.ts`).

Um volante com **n** dezenas equivale a C(n, 6) apostas simples. Se **k** dezenas marcadas forem sorteadas, a quantidade de prêmios da faixa **m** (6 Sena, 5 Quina, 4 Quadra) é:

```
QtdPrêmios(n, k, m) = C(k, m) × C(n − k, 6 − m)
```

| Jogo | 6 acertos | 5 acertos | 4 acertos |
| --- | --- | --- | --- |
| 20 dezenas | 1 Sena + 84 Quinas + 1.365 Quadras | 15 Quinas + 525 Quadras | 120 Quadras |
| 10 dezenas | 1 Sena + 24 Quinas + 90 Quadras | 5 Quinas + 50 Quadras | 15 Quadras |

- **Prêmio bruto do jogo** = Senas × valor Sena + Quinas × valor Quina + Quadras × valor Quadra
- **Nossa parte** = bruto × (minhasCotas / totalCotas)
- **Por cabeça** = nossa parte ÷ participantes (configurável no admin)

Enquanto o rateio oficial não sai, o site usa os **valores estimados** configurados no admin (e avisa na tela).

---

## Usando o admin na noite da virada

**Aba Resultado & Sincronização**
- **Puxar Resultado da Internet:** o servidor consulta `servicebus2.caixa.gov.br` e, se falhar, tenta `api.guidi.dev.br` e `loteriascaixa-api.herokuapp.com`. Preenche dezenas, data e valores de Sena/Quina/Quadra para você revisar e salvar, ou use **Puxar e salvar direto**. O log mostra o que cada fonte respondeu.
- **Ao vivo pela TV:** marque as dezenas uma a uma e clique em **Salvar** a cada bolinha. O placar aceita resultado parcial (1 a 5 dezenas) e a página da galera se atualiza sozinha a cada 20 s.
- **Limpar resultado** volta o site para "Aguardando Sorteio".

**Aba Jogos e Bolões:** cria, edita e exclui bolões. Cada bolão pode ter vários jogos (6 a 20 dezenas), marcados na grade 01–60 ou colados como texto (`02 04 06 10 15 17`), com validação de repetidas e fora do intervalo.

**Aba Barbearia & Memes:** nome da barbearia, participantes, concurso, data/hora do sorteio (contagem regressiva), valores estimados de prêmio e os memes.

---

## Estrutura

```
src/
├── app/
│   ├── page.tsx                 # Landing (Server Component + Suspense)
│   ├── admin/                   # Painel e login
│   └── api/                     # state, auth, result, pools, settings, caixa/sync
├── components/
│   ├── home/                    # Placar, dashboard, cards, mapa de calor, simulador
│   ├── admin/                   # Abas do painel
│   ├── celebration/             # MillionaireCelebrationOverlay + artes reserva
│   └── ui/                      # Bola, barber pole, seletor de dezenas, MemeImage
├── lib/
│   ├── lottery-math.ts          # Matemática dos prêmios (+ testes)
│   ├── caixa.ts                 # Busca e normalização do resultado (+ testes)
│   ├── db.ts                    # Drivers SQLite/Postgres
│   ├── repository.ts            # Camada de dados + seed
│   ├── seed.ts                  # Bolões do concurso 3100
│   └── auth.ts                  # Sessão HMAC do admin
└── proxy.ts                     # Redireciona /admin sem sessão para o login
```

---

Valores exibidos são estimativas: confira sempre o resultado e o rateio oficiais da Caixa. Jogue com responsabilidade. 💈
