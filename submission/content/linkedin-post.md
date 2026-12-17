Stateless AI agents fail in B2B sales because meeting five forgets what happened in meeting one.
I built DealPulse to fix that by giving every deal its own persistent memory bank.

Four decisions that made it reliable:
1. One isolated Hindsight bank per deal (`dealpulse-deal-<id>`) so accounts never leak context.
2. Separate SQLite state from Hindsight retention—local saves stay unretained until `retain()` confirms.
3. Idempotent retries via `documentId` + `operationId` plus an audit log for `recall()` and `reflect()`.
4. Before vs. After: an empty baseline bank sees only today's email; the deal bank recalls the $165k cap, Snowflake Cortex rivalry, and SOC 2 gate.

Repo: https://github.com/mohithreddy-git/dealpulse

#AIAgents #AgentMemory #Hindsight #LLM
