# Kodeverket Q-54 read-only pilot

Scope authorized in [Dev Blueprint #264](https://github.com/magtheo/dev-blueprint/issues/264#issuecomment-7885755024). This is a one-ask preview, not the queue, a new source of truth, or approval to merge. It compares the actual Q-54 Owner Queue citation against the current open PR #416 head. Later prose may contain a newer re-confirmation: the preview deliberately does not infer it supersedes the queue, nor whether the ask is resolved. Open the source to reconcile.

- **Matches:** counts one evidence-matched queue entry in this pilot. Not an approval, check verdict or mergeability conclusion.
- **Changed / unknown:** the ask and source links remain available but the pilot counts zero actionable. Unknown covers unavailable or malformed sources, an absent/changed queue entry format, and a non-open PR. Nothing is cleared by inference.
- The preview is hidden from ordinary Today visits. Only an already authenticated Coordinator admin can call the read endpoint. No GitHub token means no upstream requests. The app has no write path for this pilot.

## Reviewing locally

1. Use the existing local dev setup with a nonempty Coordinator admin token. To test live reads on an explicitly authorized local preview, provision a dedicated token with only **Contents: read** for Dev Blueprint and **Pull requests: read** for Platform Core; if scoped separately in your GitHub configuration, limit both read permissions to those two repositories. Supply it server-side as VAULT_KODEVERKET_READ_TOKEN. Do not use a write-capable token, paste it in the PWA, or add it to repository files.
2. On the PWA, open /?pilot=kodeverket. On both desktop and a phone-width viewport, check the decision and source links. The Q-54 fixture from 20 December cited ecb74932 while the open head was 291a8d44; verify current values from source rather than assuming that fixture is still live.
3. Run python -m unittest discover -s tests -p test_kodeverket_attention.py for the API with mocked sources and the unauthorized/disabled cases; run npm run typecheck in frontend for types.
4. Remove the server-side variable and restart the local preview after testing. No shared deployment, refresh job, source write, agent message or merge is needed for review.
