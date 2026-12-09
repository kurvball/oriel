---
'@kurvball/oriel': minor
---

`Markdown` renders long and deeply nested documents in time that grows with their length, without running out of stack, so an app no longer needs to show heavy Markdown as plain text. A run of more than 200 lines without a blank one draws in parts, and a long table repeats its head in each; a line nests at most 32 lists or quotes and 128 columns of indentation; past 1,000 runs of emphasis marks, code ticks or closing brackets, the rest show as written; a table of more than 20,000 cells draws its rows as written; and a reference link finds its definition in any block, which each block now takes only when it uses it. Markdown within those bounds draws as it did. A new export, `plainText`, gives the words of Markdown without its marks. New stories, Long and DeeplyNested, show a long log and a deeply nested quote and list.
