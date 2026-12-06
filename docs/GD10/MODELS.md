# Model, evidence and resource configuration

## Local models

GD10 calls Ollama's OpenAI-compatible chat endpoint at `127.0.0.1:11434/v1/chat/completions` and llama.cpp's at `127.0.0.1:8080/v1/chat/completions`. In Model Management, **Check local model services** lists model IDs from the local services without inference. Use the exact ID reported by the installed server. The live acceptance used Ollama with `qwen2.5:7b` for Sophia and G-Dragon and `llama3.2:3b` for Victor. Other machines need their own installed models.

A model assignment applies to GD10 case research under the selected agent's existing identity. The independent reviewer must differ from the lead. G-Dragon performs the synthesis. Disabling or changing an assignment can stop an active run before its next dispatch. The model ID and response completion status must match the approved configuration. GD10 stores unknown usage as unknown. Hermes remains the gateway for existing meetings, Agent Messenger and their older workflows.

## External provider catalog

Configure the application process's environment on the server. The app accepts these provider identifiers and corresponding server-side credential names.

| Provider | Credential environment variable |
|---|---|
| openai | OPENAI_API_KEY |
| anthropic | ANTHROPIC_API_KEY |
| gemini | GEMINI_API_KEY |
| deepseek | DEEPSEEK_API_KEY |

Set `ONE_DESK_GD10_MODELS` to a JSON array. Each item takes `provider`, `model`, `inputRate` and `outputRate`. Supply current conservative ceilings in **USD per million tokens** from the plan you operate. Optionally supply `reported` if the provider reports a different, known version identifier. For example, the following shows the field types only. Replace the example model ID and rates with the ones you have verified.

```json
[{"provider":"anthropic","model":"your-approved-model-id","reported":"your-confirmed-returned-model-id","inputRate":3,"outputRate":15}]
```

Restart the application after changing the process environment. Model Management shows a cloud option when the server has both a credential and an approved catalog entry. Credentials must stay out of browser fields, exported reports and release ZIPs.

**Usage & Budgets** accepts daily, per-case and per-provider ceilings in **US cents**. The browser grants a one-hour authorization. The GD10 counter uses the UTC day. The existing hourly research mandate uses its own Sydney-day budget. An estimated reservation accounts for input bytes, framing and the output ceiling before a paid call. The accuracy of the estimate depends on the configured rates. Unknown billed amounts remain held until the Owner enters the provider-confirmed cents and a billing reference. The dashboard includes the current UTC day's reservations. Reconciliation is manual. Billing reconciliation for a previous day has no dedicated browser view in this build.

Cloud execution requires a further confirmation when launching the case. Check which recipients will receive the research packet, approved memory and prior reports. A maximum of five calls can be sent per run. GD10 enforces three active runs, six admitted runs per UTC day, a ten-minute case mandate and an 85-second per-request timeout. Start late-day work with enough time to review any outstanding reservations. Runtime estimates do not measure actual local electricity cost.

## Hermes setup

Use the distribution's Windows manual to connect and test an existing trusted Hermes installation. The launcher file is `ONE_DESK/application/ONE_DESK_MAIN/CONFIGURE_HERMES_GATEWAY.bat`. Relaunch the application after setup. Verify a real reply or tool receipt for the workflow you intend to use. A successful gateway connection alone does not establish that a meeting has completed or an agent has searched the web. GD10 local model health and the legacy Hermes gateway have separate status indicators.
