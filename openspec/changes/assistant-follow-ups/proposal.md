## Why

"Upgrade the AI" (item 5.2 of the feature list) has no target that can be tested. The concrete gap in the code today:
the Assistant receives only the latest question, so a follow-up like "and last week?" has nothing to refer to. The list
refers to "questions below" that the file does not contain.

## What Changes

- The Assistant understands follow-up questions within the current chat.
- It knows the names of the people the asker may already review.
- A stated speed target for the first words of an answer.
- A short fixed question set to compare models before changing one.

## Capabilities

### New Capabilities
- `assistant-follow-ups`: what the Assistant remembers within a chat and how fast it starts.

### Modified Capabilities

None.

## Impact

Backend: the ask request gains optional `history`. Frontend: sends the current chat. No migration, no new dependency.
A model change is configuration and needs its own approval.
