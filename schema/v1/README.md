# Oriel's schemas

`list.schema.json`, `show.schema.json` and `init.schema.json` describe what `oriel list --json`, `oriel show --json`
and `oriel init --json` print. The rest of this page is about the recording and view-model schemas.

## The recording and view-model schemas, frozen

These are the recording and view-model schemas of Oriel 1.0, kept as they were so that a tool that vendored them keeps
working. They don't change any more.

From Oriel 1.1, the record Oriel draws is Acta's, the family's record of an agent's run (private for now, like Oriel).
Acta's schemas describe it, open within v1: they sit in the Acta package inside Oriel's
(`node_modules/@kurvball/acta/schema/v1/`). A recording these schemas take still reads and replays, but one 1.1 writes
carries fields they don't take, so validate it with Acta's.
