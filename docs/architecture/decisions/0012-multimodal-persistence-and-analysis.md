# 0012 — Multimodal persistence and analysis

- Status: accepted
- Date: 2026-12-18

## Context

Phase 10 needs uploaded files to survive the request and to produce real text
for audio and images, instead of placeholders.

## Decision

- Add a private `attachments` storage bucket with the same workspace-based RLS
  as `artifacts` and `library`.
- Upload the original file to that bucket from `POST /api/v1/attachments` and
  return its storage path.
- Transcribe audio with Groq Whisper and describe images with a Gemini vision
  model when their keys are configured; fall back to metadata-only text
  otherwise.
- Keep provider calls in the app layer; `@genpilot/multimodal` stays free of
  providers, storage and React.

## Consequences

- Attachments are durable and access-controlled per workspace.
- Analysis degrades gracefully without keys or network.
- The chat context includes extracted attachment text.
