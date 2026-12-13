# Experimental environment

Historical configuration **as recorded during the experiments** and
corroborated by session metadata (model id `qwen38-local:64k`, provider
`Ollama`, variant `medium`, agent `build` in every development-flow
session). Current-machine values were not re-measured for this mission
except where noted; historical and current configuration must not be
conflated.

| Component | Historical configuration | Evidence |
|---|---|---|
| CPU | AMD Ryzen 5 5600G | Recorded during the one-shot restart investigation |
| GPU | AMD Radeon RX 9060 XT, 16 GB VRAM | Same |
| System RAM | 32 GB | Same |
| Host OS | Windows 11 | Same; Event ID 1074 restart record (see one-shot incidents) |
| Dev environment | WSL2 (development inside WSL2 on the Windows host) | Same |
| Agent harness | OpenCode (CLI `session list/export` used for recovery) | Session exports |
| Inference provider | Ollama | `info.model.providerID = "Ollama"` in all dev sessions |
| Primary model | Bonsai 2.5 27B (`frob/ternary-bonsai-2.5:27b`) | Recorded configuration |
| Local model identifier | `qwen38-local:64k` | `info.model.id` in all dev sessions |
| Configured context capacity | 131,072 tokens (`num_ctx 131072`) | Recorded Modelfile parameters |
| Model variant shown by OpenCode | Medium | `info.model.variant = "medium"` |
| Seed | 42 (recorded) | Recorded Modelfile |

Recorded Ollama Modelfile parameters:

```dockerfile
FROM frob/ternary-bonsai-2.5:27b
PARAMETER num_gpu 999
PARAMETER num_ctx 131072
PARAMETER num_batch 512
PARAMETER draft_num_predict 4
PARAMETER num_thread 10
PARAMETER seed 42
```

Caveats:

- The local identifier `qwen38-local:64k` is **not** evidence of the
  actual context capacity; the configured capacity above (131,072) is the
  recorded value.
- Sampling parameters inherited from the base model, the effective
  runtime configuration, the model digest and client-side generation
  limits (the one-shot session ended on an output-token limit, see its
  incidents) were not fully recovered; they are not invented here.
- All development-flow sessions (one-shot and planning + T01–T11) show
  the identical model/provider/variant tuple, so no configuration
  difference between the two completed experiments was found in the
  session metadata.
- One excluded, non-development session was run with a different model
  (`gpt-5.6-luna` via OpenAI) for monitoring/restart investigation; it is
  inventoried in the one-shot README and excluded from all metrics.
- A fixed seed does not guarantee identical outputs across runs.
