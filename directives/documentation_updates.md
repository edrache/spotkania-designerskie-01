# Documentation Maintenance Standard

## Goal
Ensure the project has an up-to-date `README.md` and `CHANGELOG.md` at all times, serving as the source of truth for project status and history.

## Instructions
1. **Language**: All documentation must be written in English.
2. **README.md**:
   - If it does not exist, create it.
   - It should contain: Project title, Description, Layer 3 tools description (from `execution/`), and Layer 1 SOPs overview (from `directives/`).
   - Update it whenever a new tool or directive is added.
3. **CHANGELOG.md**:
   - If it does not exist, create it.
   - Follow the "Keep a Changelog" format (Added, Changed, Fixed).
   - Update it after every successful execution or system update.
4. **Execution**:
   - Use a Python script in `execution/` to programmatically update these files to ensure consistency.

## Edge Cases
- When a `Self-annealing` loop completes, the changes MUST be documented in the `CHANGELOG.md` automatically.