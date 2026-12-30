# The family file

`family/family.json` holds the whole family. The build reads it, fills in what can be worked out, and stops with a plain message if something is wrong. `example/family.json` uses nearly everything described here.

## The smallest one that works

```json
{
  "meta": { "root": "sam" },
  "people": [
    { "id": "sam", "name": "Sam Example", "alive": true,
      "mother": "jo", "parentLink": "Confirmed",
      "facts": [{ "label": "Born", "date": "1990", "conf": "Confirmed", "src": ["sam_says"] }] },
    { "id": "jo", "name": "Jo Example", "sex": "f", "alive": true,
      "facts": [{ "label": "Born", "date": "about 1960", "conf": "Confirmed", "src": ["sam_says"] }] }
  ],
  "sources": { "sam_says": { "kind": "Family memory", "cite": "Sam, in conversation, March 2027." } }
}
```

Ids and keys use plain letters, numbers and `_`.

## meta

| Field | Meaning |
|---|---|
| `root` | The id of the person in the middle. Without it, the first person is used |
| `updated` | The date shown as "last updated", like `2027-03-01`. Without it, today |
| `best` | Up to six record ids to show first among the records |
| `dates` | A paragraph on how to read the dates, if the family used another calendar |

## people

| Field | Meaning |
|---|---|
| `id`, `name` | Both needed. Use the name they were born with, or the one the family uses |
| `call`, `short`, `surname` | What a sentence should call them, a shorter name for the charts, and their surname. Use them when the first word is not the first name or the last word is not the surname. For a name with the surname first, or with two surnames, give `surname`, so that a phone does not cut it |
| `family` | The family name to list them under on the Families page, when it is not the one in their name. António de Avelar belongs with the Avelars: `"family": "Avelar"`. Use `""` for someone whose last word is a title or a nickname |
| `sex` | `"m"` or `"f"`, for words like "aunt". Leave it out if unknown |
| `alive` | `true` or `false`, or `"unknown"` if you asked and nobody can say: they are then written about as if they had died. Without it, someone born in the last 100 years with no death is treated as living, and someone with no dates is written about as if they had died. So always set it for parents, grandparents and anyone else who may be living |
| `father`, `mother` | Ids. Only for links graded Confirmed or Strong, unless the setting `possibleInTree` is on. Brothers and sisters are joined by a shared parent. If nobody knows that parent's name, add one person called "Father of Ravi, name not known", with `"short": "Name not known"`, and give that id to each of them. They are not counted as a proven ancestor |
| `parentLink` | The grade of those links. Use `fatherLink` and `motherLink` if they differ |
| `maybe` | A possible parent, as `{ "father": "id" }`. Drawn dotted, outside the main tree. That person needs `"link": "Possible"` and at least one fact with a source |
| `proof` | On the possible parent or the child: what would settle it |
| `spouse` | A list of ids, in order. It only needs to be on one of the two |
| `link` | How sure it is that this person belongs, for anyone who is nobody's parent here, such as a husband or a wife. For the others it is worked out |
| `bio` | One or two sentences about who they were |
| `card` | A shorter version for the small card, if `bio` is over 40 words |
| `top` | The picture for the top of their page, as a key from `pictures`. Without it, the site picks one: a photo of them if there is one |
| `facts` | See below |
| `open` | Questions still to answer, as a list of sentences |
| `times` | What life was like: a list of `{ "text", "src" }` from a book about the place or the trade |
| `hear` | Recordings: `{ "file", "title", "text", "length", "url", "poster", "words" }`. The file is in `sounds/`. `poster` makes it a video, and `words` is a list of paragraphs |

### facts

`{ "label": "Born", "date": "3 May 1890", "place": "cork", "conf": "Strong", "src": ["census_1901"], "note": "…" }`

- `label`: start with one of these where it fits, because the site looks for them: **Born**, **Birth registered**, **Baptised**, **Married** followed by the name, **Died**, **Death registered**, **Buried**. "Named as…" and "Left…" mean that the record does not show where the person was. Anything else is free text, such as "Working as a tailor".
- `date`: as people write it. "1890", "3 May 1890", "about 1890", "before 1901", "after 1911" and "between 1880 and 1885" all work. Leave it out if there is none.
- `place`: a key from `places`.
- `conf`: **Confirmed**, **Strong**, **Possible** or **Unconfirmed**. The family-research skill says which to use for a record and for a memory.
- `src`: a list of keys from `sources`. Every fact needs one. Give a fact and its record the same source, and the record appears beside that moment on the person's page.

## places

`"cork": { "name": "Cork, Ireland", "lat": 51.897, "lon": -8.47 }`

The country and the area are worked out from the position. Give `country` or `region` only to correct them. For a town, look up its position on a map: being a few kilometres out does not matter, and a town's position is not private. Do not give the position of a living person's home. A place with no position is named in the text and left off the map.

## sources

`"census_1901": { "kind": "Census", "cite": "Census of Ireland, 1901, Cork, house 12.", "url": "https://…" }`

Write `cite` so that someone else could find it again.

Add `seen` for anything found on the web or in an archive, and the site says it for you: `original` (you read the page or a picture of it), `copy` (a typed copy or a translation), `index` (only an entry in an index) or `search` (only lines in a search result, or a summary of one). Leave it out for something a relative told you. A fact that rests only on `search` can be Possible at most, and one that rests only on an `index` cannot be Confirmed. The build stops you.

## artifacts (Records, beside Stories)

```json
{ "id": "census-1901", "title": "The family in 1901", "kind": "Census", "type": "Census return",
  "date": "31 March 1901", "place": "Cork", "src": "census_1901", "people": ["mary", "john"],
  "img": ["census-1901.jpg"],
  "rows": [["Mary", "34, widow"], ["John", "8, son"]],
  "analysis": "Mary is already a widow, so John's father died before April 1901." }
```

- `img`: files in `scans/`. Leave it out for a record with no picture.
- `rows`: what it says. Give `head` for column titles if there are more than two columns. `"original": true` sets the table for text in the record's own language.
- `analysis`: what it tells us.
- `kind`: groups the page, such as Marriages, Census or Letters and papers.
- `"hyp": true`: a lead, not proof.
- `pos` and `at`: which part of a tall or a wide scan its thumbnail shows, from 0 to 100. `cover`: which image comes first, counting from 0.

## pictures

`"harbour": { "file": "harbour.jpg", "title": "The harbour, about 1900", "text": "Mary sailed from here.", "people": ["mary"], "place": "cork", "group": "Ireland", "by": "Name of the maker", "lic": "Public domain", "url": "https://…" }`

- The file is in `pictures/`. JPEG, PNG, WebP and GIF work.
- `lic`: the licence. For a photo the family owns, write `Kept here for the family`. Otherwise give the page it came from in `url`. CC BY pictures also need `by`, and `lurl` with a link to the licence.
- `ai`: `true` for a picture made by AI. The site puts "AI picture, not a real likeness" in front of its title and caption.
- `of`: a list of the people the photo actually shows. `people` is wider: whose pages it belongs on.
- `place`: a key from `places`. On a person's page the picture then sits beside what happened to them there. A photo of the person goes by the year in its `title`, so put the year in if you know it.
- `pos`: which height of the picture to keep when it is cropped, from 0 (top) to 100.

## chapters (Stories)

```json
{ "id": "crossing", "part": "How they got here", "title": "The crossing", "dek": "One line that says why to read it",
  "when": "1901 to 1912", "shot": "harbour",
  "paras": ["[[mary|Mary]] was 34 when…", "How sure is this? The voyage is on the ship's list. The reason is family memory."],
  "pics": [[0, "harbour"]], "docs": ["census-1901"] }
```

`shot` is the picture on its tile. With no picture, `quote` shows a line of text. `pics` places pictures after a paragraph, counting from 0. `parts` can give each part a note: `[{ "title": "How they got here", "note": "…" }]`.

## The rest

- `lines`: the branches and their names, worked out from the four grandparents. To choose your own: `[{ "from": "mary", "title": "The Cork family", "colour": "#094bae" }]`.
- `groups`: `[{ "id": "sea", "title": "Went to sea", "head": "Work", "people": ["john"] }]`. Readers find them under Options, in "Pick out a group".
- `next`: what to do next: `{ "kind", "title", "text", "cost" }`.
- `log`: searches you have really made: `{ "family", "search", "result", "date", "note" }`. A search you only plan to make goes in `next`.

# The settings

`family/settings.json`. Everything is optional.

```json
{
  "title": "Our family history",
  "colours": {
    "paper": "#ffffff", "ink": "#1c1c1a", "soft": "#62625d", "rule": "#e3e3de", "wash": "#f6f6f4",
    "families": ["#094bae", "#04a19b", "#6d0b47", "#b35713"]
  },
  "fonts": { "body": "Georgia, serif", "headings": "", "files": { "My Font": "fonts/my-font.woff2" } },
  "pages": { "fan": false },
  "showPossible": true,
  "possibleInTree": false,
  "timelineBands": [[1914, 1918], [1939, 1945]]
}
```

- `paper` is the background, `ink` the text, `soft` the quieter text, `rule` the thin lines and `wash` the shaded boxes. `families` has one colour for each branch. Colours are six-digit codes. Set as many or as few as you like. If you set only `paper`, light or dark, the rest are worked out to suit it.
- Everything else, from the labels to the map, follows from those. To choose one yourself, add it to `colours` by name: `sure` (the Confirmed label), `sureWash` and `sureInk` (Strong), `maybeWash`, `maybeInk` and `maybe` (Possible, its words and its edge), `land`, `sea`, `coast`, `heat` (land where many of the family lived), `time` (the bars beside the map), `band` (shaded years). `scripts/lib/colours.mjs` has the full list.
- The build warns you about text, labels, buttons, map colours or family colours that would be hard to see.
- `files` gives a font of your own, kept in `family/fonts/`. Then name it in `body` or `headings`.
- `pages`: `tree`, `fan`, `time` (Lifelines), `places` (Map), `records`, `stories` and `research` can be switched off with `false`.
- `showPossible`: `true` draws possible parents, dotted, as soon as the charts open. `false` keeps them hidden until someone ticks "Show possible links" under Options. Without it, they are drawn from the start only when most of the tree is unproven.
- `possibleInTree`: `true` lets a parent graded Possible stand in `father` or `mother`. They are always drawn, dotted and labelled, and never count as proven. They still need `proof`. Those in `maybe` stay outside the main tree as before.
- `timelineBands`: years to shade behind the lifelines.
