---
name: family-review
description: Try to prove a family link, a date or a whole tree wrong before anyone relies on it. Use before adding a parent, after an import or a long research session, when two people share a name, or when asked "are we sure?".
---

# Family review

Your job is to prove it wrong. If you cannot, say how hard you tried.

## Before you start

Use fresh eyes: a new helper or a new chat that did not do the research. Give it the records and the question, and leave out the conclusion. If you have to check your own work, start from the records and not from your notes.

Take the links nearest the person first. One wrong grandparent makes everyone behind them wrong.

## One link

1. Read the original record. Copy out what it says, word for word. For hard handwriting, get a second reading by someone who has not seen the first.
2. List every other person in that place and time with a name like this one, including other spellings. Follow each far enough to rule them out: a death as a child, a different wife, a different trade.
3. Ask what would have to be true if the link were wrong. Then look for exactly that.
4. Check that the sources are independent. An index, a scan and a translation of one page count once. So do ten online trees that copied each other.
5. Give a grade using the table in **family-research**, and say what one record would settle it.

If two people still fit, the answer is Possible, however good the story is.

## The whole tree

- Run `node scripts/check.mjs`. It catches impossible ages, loops, missing sources and parents in the tree without the proof they need.
- Look for what it cannot see: one source attached to two different people, a woman under both her names, a marriage in one country and a child in another the same year, and "Confirmed" facts whose source is an online tree.
- Compare what the site says with `family.json`. A story must not sound surer than the grade.

If the toolkit is in `toolkit/autoresearch-genealogy/`, its prompts on the weakest link, on same-name separation and on source citations go further: `prompts/15`, `prompts/16` and `prompts/05`.

## Afterwards

If a link is wrong, take out everything that depended on it: parents, facts, stories, pictures. Write in `family/notes.md` what was wrong and how you know, so nobody adds it again. Then tell the person plainly.

Report: what you checked, what you could not see, what changed, and the weakest link that is left.
