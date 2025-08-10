
# Sentinela Nativense — MVP com Mini Agente

Gerado em 2025-08-10T18:29:33.457486Z.

## O que há de novo
- **Agente Sentinela (novo)**: chat leve para responder sobre serviços da Prefeitura (consultas, medicamentos, transporte de pacientes, iluminação, estradas, IPTU, transporte escolar) e noções cívicas (prefeito, vereador, processo legislativo).
- **Fallback local + opcional remoto**: usa `data/agent_kb.json` e regra de similaridade; se você definir `window.SENTINELA_ENV.agent.enabled=true` e `url`, o app passa a chamar seu endpoint de IA.
- **Atalhos**: chips de perguntas prontas para acelerar a experiência.

## Como integrar a um endpoint de IA
1. Copie `env.sample.js` para `env.js`.
2. Em `agent`, defina:
   ```js
   agent: { enabled: true, url: "https://sua-api/agent", apiKey: "SEU_TOKEN" }
   ```
3. O endpoint deve aceitar `POST` com JSON: `{ text: string, suggestions?: string[] }` e responder `{ text: string, suggestions?: string[] }`.

## Onde editar
- `data/agent_kb.json` — base local do agente (intents, sinônimos e respostas).
- `data/vereadores.json` — somente Natividade da Serra (contatos).
- `data/news.json` — coletor externo pode preencher (ver pasta `.github/workflows`).

