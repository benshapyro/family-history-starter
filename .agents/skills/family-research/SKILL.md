---
name: family-research
description: Interview the family, find records, judge them and add people, facts, places and stories to family/family.json. Use when starting a family history, looking for an ancestor, reading an old document, adding a person, or importing a tree file.
---

# Family research

The rules in `AGENTS.md` come first. `docs/family-file.md` has the format.

## Interview

Ask one to three questions at a time. "I don't know" is a fine answer. Start with the person themselves, then the family they grew up with: names, including maiden names and nicknames, rough dates, places, religion, work, who moved country.

Ask gently, and never assume. Families include adoption, step-parents, donors, estrangement and loss. "Who did you grow up with?" and "Which grandparents do you remember?" are good questions. "Did you know both your parents?" is not. How well they knew someone only matters when you have to grade what they said, and their own words often show it already. If something sounds painful, leave it and move on. If there is more than one family, ask which they would like to start with, and look into the other only if they ask you to.

Before you add something sensitive, such as an adoption, an estrangement or a painful death, ask whether they want it on the site, and in what words. The site shows everything in `family.json`, open questions and searches too.

**Early on, before you add anyone beyond the closest family, ask: "Is there anything you'd rather keep off the site, or that someone who may see it doesn't know?"** If there is, do not write down what it is, anywhere in this folder. `family/notes.md` is plain text, every saved version keeps it, and it goes into backups. Write only "Something private about Mum's side: ask Sam before adding to it". Be careful that the rest of the site does not give it away.

Then ask what is in the house: certificates, letters, photos, a tree someone made. Then ask who the oldest relatives are, because they come before any archive.

Ask who the site is for, because that decides who goes in the middle (`root` in `family.json`). With a parent in the middle, a husband's or wife's own family is not in the main picture. If both sides matter, suggest putting a child in the middle.

After a few answers, stop and build. Add the people they knew first-hand, run `node scripts/build.mjs`, and show them their own family on the screen. Suggest a title from what they have told you, such as the surnames or a place. Keep it to about 20 letters, or a phone cuts it short. Then put it in `family/settings.json`, and say that they can change it. One real tree with seven people is worth more than a long plan. Then say in a few lines what you will do next, and carry on.

If they have a tree file, import it. Every link arrives as only possible, and you prove them from the nearest outwards.

## Look

1. Read `family/notes.md` and the `log` in `family.json`, so you do not repeat a search.
2. Write down the question. "Who was Clara's father?" is better than "research Clara".
3. Work out which records would answer it, who holds them and what they cost. The toolkit has guides for each country and a page on archive manners: if `toolkit/autoresearch-genealogy/` is there, start with its `archives/README.md`. To get it, run `node scripts/get-toolkit.mjs`. Without it, work from the archives' own websites.
4. Search. FamilySearch bans scraping, so automated searching there could cost someone their account. FreeREG and FreeBMD are searched by hand. If a site won't let your tools in, give the person exactly what to type: the site, the spellings, the years and the places.
5. Before you trust "no match", search the same collection for something you know is there. Then try other spellings, neighbouring parishes, and brothers, sisters and witnesses. They often have the record your ancestor lacks.
6. Read the original page, not just an index or a typed copy. Keep a foreign record's own wording beside the translation. A scan, its typed copy and its translation are one source, not three. A record seen only in an index is not Confirmed by that alone. Say in the source how you saw it: the original page, a typed copy or an index.
7. Log the search in `log`, whatever it found.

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
| **Older or vaguer.** "Someone said Wilf's grandfather was a sea captain" | Possible, in `maybe`, with what would prove it | Unconfirmed |

If the relative never knew that parent, or is unsure, use Possible for the link. A record can raise any of these. Several relatives repeating one story cannot, because it is still one source. Say in the source who told whom: "Mum, as told to Sam, March 2027".

### Before you add anyone

If someone asks you to add a person that the evidence does not support, say plainly what is missing, and offer to keep them beside the tree as possible.

If they still want that person in the main tree, it is their tree. Set `"possibleInTree": true` in `family/settings.json`, put the parent in `father` or `mother` with `"parentLink": "Possible"` (or `fatherLink` or `motherLink` for one of the two), and say in `proof` what would settle it. The site draws the link dotted, labels it, and never counts it as proven. Tell them so. The grade itself only changes with evidence.

Show the evidence before you add a parent from beyond living memory: the record, what it says, who else it could be, and the grade you would give.

## Add

One of you edits `family.json`, never two at once. Give each fact its source, its place and its grade. Give each town its position, so that the map appears. Save the scan in `family/scans/` and add a record for it: what it says in `rows`, what it tells us in `analysis`. Write what is still unknown in `open`. Ask gently whether parents, grandparents and other close relatives are still living, and set `alive` for each: without it or any dates, the site writes about them as if they had died. Then build, and fix what the build complains about. Do not get round a complaint by raising a grade.

## Be ambitious

- Aim for more than names and dates: what people did, where they lived, what they lived through, and pictures of their places and papers. A minute of someone's voice can matter more than another generation.
- Keep going without waiting. When one line is stuck, log it and move to another.
- Stop only for something you need from the person: a memory, a sign-in, a payment, a page you cannot open, or a decision that is theirs. Save those up and ask together.
- Before a big push that could use a lot of their allowance, tell them and let them decide.

## Helpers

If you can run subagents, use them for jobs that are truly separate: one family line, one country's archives, one person's life, or checking someone else's work. Start with two or three. Give each a clear question, what is known, what has been searched, the rules in `AGENTS.md`, and a file in `family/inbox/` to write to. Keep the interview and every change to `family.json` for yourself. What a helper brings back is a claim to check.

## Credit

The method builds on Matt Prusak's MIT-licensed toolkit, https://github.com/mattprusak/autoresearch-genealogy. Where it differs from `AGENTS.md`, `AGENTS.md` wins. This project keeps everything in `family/family.json`, so skip the toolkit's own vault and file layout.
