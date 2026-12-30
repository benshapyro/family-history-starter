---
name: family-site
description: Build, check, restyle and write for the family's private website. Use when showing the site, changing its title, colours, fonts or pages, adding pictures, recordings or stories, or fixing how something looks.
---

# The family's website

The starter comes with a finished design, so you can begin by filling it with their family. The look is theirs to change, as little or as much as they like.

## Build and look

```
node scripts/build.mjs
node scripts/check.mjs
```

Open `site/index.html` in the browser for them. Then look at the pages yourself, wide and at the width of a phone: Family, one person's card, one person's page, the map, the families, a story, a record. Put any screenshots you take for yourself in `site/`, where the next build clears them away. The checks cannot tell whether something looks good. Never say it is finished before you have looked, and say plainly what you did not look at.

Pages with nothing in them stay hidden until there is something to show. Research notes, with open questions and past searches, are behind the round button at the top right.

## Make it theirs

`family/settings.json` holds the title, colours, fonts and which pages show. `docs/family-file.md` lists every setting. If it is still called "Our family history", suggest a title of their own and let them change it. If they want another look, show two or three real versions of the site, and let them choose.

Bigger changes are welcome: a new layout, another kind of page, a different feel altogether. Try the settings first, because an update keeps those. For the rest, change `src/`, and tell them that an update replaces changed code, so it would have to be put back. Whatever it looks like, keep it easy to read on a phone, and keep a doubtful link looking different from a proven one, with its label.

## What makes a good screen

The finished design follows these. Keep to them when you add or change something, unless the person wants something else.

- **One job for each screen.** One main button. Tuck optional things away, and leave a button out until it works.
- **People before paperwork.** Who they are to the reader, their life and their face come first. The grade sits beside the fact it belongs to.
- **Show the family, don't describe it.** A tree, a face or a story says more than a paragraph about the site.
- **Colour means a side of the family,** and a word always says it too. Never use a family's colour for anything else.
- **Four text sizes and six gaps.** They are at the top of `src/style.css` (`--t-...` and `--s...`). Use those, not a new number. Nothing is smaller than 14 pixels.
- **Keep people where they are.** Open beside the page or over it, and let Back, Escape and the close button return to the same spot.
- **Make it work for someone of 75 on a phone.** Buttons are at least 44 pixels tall. Text grows with the reader's own setting, up to double. Never block zooming.
- **Design the computer and the phone each on purpose.** One shows things side by side, the other keeps the main button near the thumb.

Before you call it finished, look at it on a phone, a small phone and a computer, with the browser's text size doubled, and using only the keyboard. Try it with one person in the family as well as many.

## Write about lives

- `bio` is one or two sentences about who the person was. Facts and sources are shown separately, so do not repeat dates in it. If it runs over 40 words, add a short `card` for the small card beside the charts.
- Write to the person in the middle: "your grandmother". The site changes the words when someone else is looking.
- A story in `chapters` is a few short paragraphs in plain words. Lead with what happened. Link people with `[[id|the words to show]]`. End with a paragraph that starts "How sure is this?" and separates what records show from what the family remembers.
- Never write a thought, a feeling or a line of speech that no source gives.

## A person's page

It tells a life in order. The site picks the main moments, and "Show all" opens the rest. You decide how full it is:

- Give the fact and its record the same source, and the record sits beside that moment.
- Give a picture its `place`, and a photo of someone the year in its `title`, so that it lands beside the right moment. List who is in a photo in `of`.
- The picture at the top is chosen by the site. Use `top` on the person to choose another.
- A child's birth is added to a parent's page from the child's own dates, so do not write it twice.

## Pictures and recordings

- The family's own photos and papers matter most. Copy them in and leave the originals alone.
- For a place or an object, use a picture that is public domain or CC0, or CC BY with the maker's name. Say what it shows, and say that it is not the family's.
- If they want an AI portrait, add it with `"ai": true` and `"lic": "Made for this family with AI"`. The site then labels it. Do not use it as evidence of what someone looked like. Ask before you send a photo of a living person to another service.
- iPhone photos in HEIC need a JPEG copy. On a Mac: `sips -s format jpeg photo.heic --out photo.jpg`.
- Before you add a scan, look for details of living people in it.

## Before anyone else sees it

The site is for this computer. To send a copy or put it online, follow "Let relatives see it" in **family-setup**.

## If you change the code

The code is plain JavaScript with no packages. `src/core.js` works out how people are related, `src/charts.js` and `src/branch.js` draw the charts, `src/draw.js` draws the first view, `src/person.js` makes a person's page, `src/families.js` the family names, `src/library.js` stories and records, and `src/pages.js` the rest. `src/journeys.js` and `src/globe.js` are the map, `src/beside.js` keeps a page open beside a chart, `src/find.js` is the search and `src/pick.js` the lists you choose from. Keep names, places and branches out of it. Run `node tests/run.mjs` afterwards, and note the change in `family/notes.md`. If the change would help other families too, `CONTRIBUTING.md` explains how to send it back without sending anything about this one.
