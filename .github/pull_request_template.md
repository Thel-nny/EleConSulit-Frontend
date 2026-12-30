## Title
<!-- [Feature] / [Fix] / [Refactor] / [Chore] / [Docs]  Short description of the change -->

## Summary
<!-- What changed and why, in 2–4 sentences. Write it for a teammate who hasn't seen the code. -->

## Related
<!-- Linear issue(s), e.g. Closes: CAP-xx. Depends on: CAP-yy -->

## Changes
<!-- Group by area. Name the files in backticks. -->
- **Area** (`path/to/file`):
  - What changed

## Type
- [ ] Feature
- [ ] Bug fix
- [ ] Refactor / chore
- [ ] Docs

## How to test
<!-- Steps a reviewer can follow, starting from a clean setup. -->
1.
2.
3.

Expected result:

## Screenshots / recordings
<!-- UI changes: add Expo Go screenshots or a screen recording. -->

## Checklist
- [ ] Targets `dev`, not `main`
- [ ] Ran locally and works
- [ ] No secrets or `.env` committed; `.env.example` updated if new vars were added
- [ ] `npx tsc --noEmit` and `npx expo lint` pass
- [ ] Tested on Android (and iOS if possible)
- [ ] Packages added with `npx expo install`
