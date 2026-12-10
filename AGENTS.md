# Project architecture rules

- Keep Kai behavioural evaluation fixtures and runners in `evals/`, separate from application code, so synthetic testing never changes user conversations or message allowances.
- Gate production model and prompt changes on a saved baseline and a no-regression evaluation; provider reachability or compilation alone is not evidence of coaching quality.
- Evaluation reports identify the transport and layer under test; a direct provider run does not verify authenticated Supabase, billing, memory persistence or the UI.
- Use only synthetic profiles and conversations in evaluation fixtures and reports so testing does not expose people's relationship data.
- Keep server-authored Kai replies intact in the chat coordinator; client word caps can delete crisis resources and practical scripts.
- Keep candidate server prompts disconnected from production until evaluated against the accepted comparison model and checked through a real signed-in flow.
- Define the candidate suicide handoff once in the shared safety module and reuse it in instructions and deterministic responses so the scripted response cannot drift.
