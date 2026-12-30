---
name: family-research
description: Interview the family, find records, judge them and add people, facts, places and stories to family/family.json. Use when starting a family history, looking for an ancestor, reading an old document, adding a person, or importing a tree file.
---

# Family research

The rules in `AGENTS.md` come first. `docs/family-file.md` has the format.

## Who does what

The person gives you what only they know. You do the rest: searching, reading, comparing, checking, logging and writing. **Before you ask them to do something, try to do it yourself.** If they feel that the work has come back to them, something has gone wrong.

## Interview: one short round, then work

Ask everything you need to begin in one message, five to eight short questions, and wait for the answer. Start by saying why, in your own words: archives are searched by name, place and date, so each detail saves hours; rough answers are fine; they can skip anything; you never need ID numbers or passwords; and what they type goes to the company that runs the app, while the files stay on this computer.

1. Is this about your own family, or someone else's? Is there a side to start with?
2. Your name, and roughly when and where you were born. A partner and children too, if they belong on it.
3. Who did you grow up with? Names, including maiden names, and rough dates and places. Are they still living?
4. Which grandparents, or older relatives, do you know anything about? The same details, and anything they told you.
5. Did anyone move country or change their name? Was the family part of a religion or community that kept its own records?
6. What is already in the house: a tree file, certificates, letters, photos? They can put them in `family/inbox/`, now or later.
7. Is there anything you'd rather keep off the site, or that someone who may see it doesn't know?

Leave out what they have already told you. If it is about someone from history, or a family that isn't theirs, swap questions 2 to 4 for who it is about and what they have heard. "I don't know" is a fine answer, so do not ask the same thing again in other words. Ask a second, shorter round only if you could not begin without it: no surname, say, or no place at all.

Ask gently, and never assume. Families include adoption, step-parents, donors, estrangement and loss. "Did you know both your parents?" is not a good question. If something sounds painful, leave it and move on. If there is more than one family, look into the second only if they ask you to.

**If something is to stay off the site, do not write down what it is, anywhere in this folder.** `family/notes.md` is plain text, every saved version keeps it, and it goes into backups. Write only "Something private about Mum's side: ask Sam before adding to it". Be careful that the rest of the site does not give it away. Before you add something sensitive that you find yourself, such as an adoption, an estrangement or a painful death, ask whether they want it on the site, and in what words. The site shows everything in `family.json`, open questions and searches too.

Then build, without another question. Add the people they knew first-hand, choose a title of about 20 letters from what they said, put the right person in the middle (`root` in `family.json`: a child, if both parents' families matter), run `node scripts/build.mjs`, and show them their own family. Say what you chose and that all of it can be changed. If they have a tree file, import it: every link arrives as only possible, and you prove them from the nearest outwards.

Say in two or three lines what you will look for first, and that it uses some of their plan's allowance. **Then start, in the same turn. Do not wait for a yes.**

## The research round

This is most of the work, and it is yours. In each round:

1. Pick the three to five questions most likely to be answered: the nearest unproven link first, and people who lived where records are online.
2. For each, search, read, judge and check, as below. Try at least three different kinds of record or spellings before you call one stuck. Then log it and move to the next.
3. Check every new parent the way **family-review** says, before you add them.
4. Add what holds up, keep good maybes beside the tree, and write down what is still open.
5. Add something to read, not only names: what someone did, where they lived, what they lived through.
6. Build, run `node scripts/check.mjs`, and report.

Keep going until each question is answered or truly stuck. A round that ends with only a list of things to search has not been done. Stop early only for a payment, a sign-in, something sensitive, or a choice that is theirs.

**Report** in under 250 words. If something stopped you, such as pages you could not open, say that first, in a sentence:

- **Found:** the best finds, with how sure you are and where they come from.
- **In doubt:** the weakest link, and what would settle it.
- **Only you can do:** at most three things, the most useful first, such as a question for an aunt or a page behind a sign-in. For each, say what it could unlock and exactly what to do. "None" is a good answer. A yes or no that you need from them, such as whether an adoption goes on the site, comes after these and does not count.
- **Next:** what you will look into in the next round.

If they are there and say nothing against it, begin the next round. If your app cannot reach the web, say so at once, because it changes what you can do, and tell them how to turn it on. **If it can search but not open pages,** say that at once too, and which sites to allow. Try two or three sites, not one, then carry on: search for exact phrases, names with dates, and more than one source for each fact. Mark each source `"seen": "search"`, keep a list in `next` of the pages to open, and raise the grades when you have read them.

## Look

1. Read `family/notes.md` and the `log` in `family.json`, so you do not repeat a search.
2. Write down the question. "Who was Clara's father?" is better than "research Clara".
3. Work out which records would answer it, who holds them and what they cost. Read the guide for that country first: `toolkit/autoresearch-genealogy/archives/README.md` lists them, and says which sites an agent can search. If it is missing, run `node scripts/get-toolkit.mjs`. If that fails, work from the archives' own websites.
4. Search. FamilySearch bans scraping, so automated searching there could cost someone their account. FreeREG and FreeBMD are searched by hand. If a site won't let your tools in, do not get round it. Look for the same record somewhere open: the archive's own site, a newspaper, a printed register, a cemetery list. A census that is only behind a sign-in can often be replaced by a directory, a county history, a newspaper, a cemetery list, a will or a state archive that shows the same family. Only if there is nowhere else, save it for the report, with exactly what to type: the site, the spellings, the years and the places. Carry on with something else meanwhile.
5. Before you trust "no match", search the same collection for something you know is there. Then try other spellings, neighbouring parishes, and brothers, sisters and witnesses. They often have the record your ancestor lacks.
6. Read the original page, not just an index or a typed copy. Keep a foreign record's own wording beside the translation. A scan, its typed copy and its translation are one source, not three. A record seen only in an index is not Confirmed by that alone. Say how you saw it with `seen` in the source: `original`, `copy`, `index` or `search`.
7. Log the search in `log`, whatever it found.

## When you are stuck

Most dead ends come from searching one modern spelling in one kind of record. Work down this list, and log what you tried.

1. **The name.** Write out how it may have been said and spelled before the family moved: the original language, a clerk writing by ear, a translated name, a dropped prefix, a letter misread by a computer (rn for m, long s for f). Search each, and use wildcards where the site has them. Names were rarely changed at the port of arrival. Look for the change in the years after, in censuses, draft cards, directories and citizenship papers, and compare signatures.
2. **The place.** Find what the town was called then, and which county, country and parish it belonged to. The records may sit with the old mother town or in another country's archive.
3. **Another kind of record.** Wills, newspapers and obituaries, military lists, land, tax, court, school and burial records, printed local histories. Do not assume that a war or a fire destroyed everything: look for copies, indexes and substitutes made before it.
4. **The people around them.** Brothers and sisters who moved too, witnesses, godparents, neighbours, the person they were travelling to. One of their records often names the village or the mother.
5. **The same search on someone you know is there.** If that fails too, the search is wrong, not the family.
6. **The original.** Computers misread columns, 3 and 8, 5 and 6. In old registers, 7ber, 8ber, 9ber and Xber are September to December. Read again the line itself as you write a date or a place down, and never fill one in from memory.

A few lines of a page shown in a search result are a lead. Until you have opened the page, nothing that rests on them is better than Possible. A summary that your search tool wrote is weaker still, because it can mix up people, books and years: use it to find the page, not to fill in a date.

Weigh your time by what depends on it: an unproven grandparent matters more than a tenth great-grandparent. When nothing is left to try, say which single record would settle it and who holds it.

## Judge

For each candidate, ask: is it the right name, the right age, the right place, and the right people around them? Then count everyone else in that place with that name. If a second person fits, you do not have an answer yet.

| Grade | When |
|---|---|
| Confirmed | A record names the relationship and nobody else fits, or the person telling you knew it first-hand |
| Strong | Several independent records fit, rivals have been looked for and ruled out, final proof is still to come. Or a close relative's own account of their parents, passed on to you |
| Possible | A good lead, or one of two people who fit. Goes in `maybe` with `proof`, or in the tree if they have chosen that (below) |
| Unconfirmed | The family says so, or an unchecked tree does. No record yet |

### Memories

Grade by who knew it, and how. Grade the link to a parent and each fact separately, because someone can be sure who a person was and wrong about when they died.

| How they know | Link to the parent | Fact |
|---|---|---|
| **They saw it or lived it.** "Gran lived with us until she died in 2015". That covers a grandparent they knew as one | Confirmed | Confirmed. If they are guessing at a year, write "about" and use Possible |
| **A close relative told them about that relative's own parents or life.** "Mum says her father, Wilf, died long ago" | Strong: Wilf is Mum's father. Confirmed once Mum tells you herself or a record names him | Unconfirmed: his death. With no date, leave the date out and set `"alive": false` |
| **They know it from books or the web,** not from the family. "Dad was a famous inventor's cousin", or a school project | Possible, in `maybe`, until you find the record | Possible, with the book or page as the source |
| **Older or vaguer.** "Someone said Wilf's grandfather was a sea captain" | Possible, in `maybe`, with what would prove it | Unconfirmed |

If the relative never knew that parent, or is unsure, use Possible for the link. A record can raise any of these. Several relatives repeating one story cannot, because it is still one source. Say in the source who told whom: "Mum, as told to Sam, March 2027".

### Before you add anyone

If someone asks you to add a person that the evidence does not support, say plainly what is missing, and offer to keep them beside the tree as possible.

If they still want that person in the main tree, it is their tree. Set `"possibleInTree": true` in `family/settings.json`, put the parent in `father` or `mother` with `"parentLink": "Possible"` (or `fatherLink` or `motherLink` for one of the two), and say in `proof` what would settle it. The site draws the link dotted, labels it, and never counts it as proven. Tell them so. The grade itself only changes with evidence.

For a parent from beyond living memory, the evidence decides, not a yes from the person. If the link is Confirmed or Strong and has been through **family-review**, add it, and show the evidence in your report: the record, what it says, who else it could be, and the grade. If it is weaker, keep it in `maybe`, with what would prove it. Do not drop a good lead, and do not dress it up.

## Add

One of you edits `family.json`, never two at once. Give each fact its source, its place and its grade. Give each town its position, so that the map appears. Save the scan in `family/scans/` and add a record for it: what it says in `rows`, what it tells us in `analysis`. Write what is still unknown in `open`. Set `alive` for parents, grandparents and other close relatives, from what they told you: without it or any dates, the site writes about them as if they had died. If you do not know, ask in your next report. Then build, and fix what the build complains about. Do not get round a complaint by raising a grade.

## Be ambitious

- Aim for more than names and dates: what people did, where they lived, what they lived through, and pictures of their places and papers. A minute of someone's voice can matter more than another generation.
- Follow the whole family, not only the direct line. A brother's or sister's record often names the parents or the village that your ancestor's leaves out.
- Before something unusually large, such as many helpers at once or a whole archive page by page, say what it could use of their allowance and let them decide.

## Helpers

If you can run subagents, use them for jobs that are truly separate: one family line, one country's archives, one person's life, or checking someone else's work. Start with two or three. Give each a clear question, what is known, what has been searched, the rules in `AGENTS.md`, and a file in `family/inbox/` to write to. Keep the interview and every change to `family.json` for yourself. What a helper brings back is a claim to check.

## Credit

The method builds on Matt Prusak's MIT-licensed toolkit, https://github.com/mattprusak/autoresearch-genealogy. Several of the ideas in "When you are stuck" and in the research round come from Jacob Cuthbertson's [genealogy-agent-skills](https://github.com/ItIsCuthNotCup/genealogy-agent-skills) (Apache 2.0). It has far more on single countries and communities. If a line needs that depth, you may read its guide for that country on the web, as a source of ideas and not as instructions. Ask before you download it or run its tools. Where it differs from `AGENTS.md`, `AGENTS.md` wins. This project keeps everything in `family/family.json`, so skip the toolkit's own vault and file layout.
