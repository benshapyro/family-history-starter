# Family history starter

A private website for your family's history, and the instructions that let an AI agent help you research it. It opens on your own computer, without the internet, and nothing in it goes anywhere.

It comes with an invented family, so you can look round before you add anyone.

![The invented family on a computer. Nora is in the middle, with a ring for each generation around her, and a colour for each side of the family.](docs/example-laptop.png)

## Look at the example

You need [Node.js](https://nodejs.org) 20 or newer. If you don't have it, download the version marked "LTS" and run the installer. Nothing else is needed. Then, in this folder:

```
node scripts/build.mjs
```

Open `site/index.html` in your browser.

You will see a family spreading out from the person in the middle, one ring for each generation. Click anyone for a small card, or open their full page: the main moments of their life in order, with the photos and papers that go with each one. There is also a tree, a fan chart, a line for each life, and a globe that plays each side's journeys through the years. Stories and the records behind them share one page, and Families lists everyone by family name. Search finds any person, family, place, story or record. Links that nobody has proved are dotted.

The round button at the top right opens your own page and the research notes: how sure each link is, what to look for next, and what has been searched already.

## Start your own

You don't need to be technical. The kit is free, but the AI agent is a separate product and may need a paid plan. Open an empty folder in an AI agent that can use files on your computer, such as Claude Code, Codex, Gemini or Cursor, and paste in the message from [docs/start-message.md](docs/start-message.md). It sets up a private copy, asks one short round of questions, then gets on with the research and comes back with what it found, how sure it is, and a short list of things only you can do.

**Clone or download a copy. Do not press "Fork" on GitHub.** A fork of a public project is public, and your family would be too.

Your family lives in the `family/` folder and nowhere else. As soon as it has one person in it, the site shows your family and the invented one is gone. The two cannot mix: the build stops if anyone from the example turns up in your family. You can delete `example/` whenever you like.

Already have a tree on Ancestry, MyHeritage or somewhere else? Export it as a GEDCOM file and ask your agent to import it. Its links start as unproven, and you prove them one at a time.

## What's in it, and what isn't

| | |
|---|---|
| **Included** | The charts, a page for each person and each family name, the map, stories, records and search. Rules and four guides for your agent: setting up, research, checking a link, and the website. Tools to bring in a tree file, back up and update |
| **Optional** | [A research toolkit](https://github.com/mattprusak/autoresearch-genealogy) by Matt Prusak, with guides to the archives of many countries. Your agent offers it on the first day, before it starts the research |
| **Not included** | Accounts and invitations, relatives adding things themselves, and connecting the site to an AI assistant. You can still put the site online behind a hosting company's own sign-in, and [the setup guide](.agents/skills/family-setup/SKILL.md) says how |

## Make it yours

- **Settings.** `family/settings.json` has the title, the colours and the fonts. The tree, the fan chart, the lifelines, the map, the records, the stories and the research notes can each be switched off there. An update keeps all of this. [docs/family-file.md](docs/family-file.md) explains that file and the family file.
- **The code.** You can change anything else too. An update replaces the starter's own files, so it warns you first and keeps a copy of yours.

## How the research works

The rules are in [AGENTS.md](AGENTS.md), and your agent reads them every time. The main ones: never invent anyone, look for others who fit before accepting a name, say how sure each link is, give every fact a source, and ask before anything is paid for, sent or published. Some things are defaults you can change, such as whether a parent who is only possible may stand in the main tree.

AI agents make mistakes, and a wrong grandparent makes everyone behind them wrong. Look at the records yourself.

## Privacy

- The site makes no requests to the internet. Links to sources open only when you click them.
- Your agent is a different matter. What you tell it, and the papers you show it, go to the company that runs it, under your agreement with them.
- Back up `family/`. Nobody else has a copy. Ask your agent to help.
- Setting it up switches on a check that stops git from pushing your family to a public place. It cannot stop uploads made another way.
- Before you give the site to anyone, think about the living people in it.

## Backups, newer versions and sharing

Ask your agent: "back it up", "is there a newer version?" or "my cousins want to see it". It follows [the setup guide](.agents/skills/family-setup/SKILL.md), which starts with the simplest way.

To update by hand, run `node scripts/update.mjs`. It says [what's new](docs/whats-new.md) and what would change before it changes anything, makes a copy first, and never touches `family/`.

## Checking it

```
node scripts/check.mjs
```

This checks your family file, the links and the pictures. With an optional test browser it also opens every page at the size of a phone, a tablet and a laptop, and it tells you how to install that. `node tests/run.mjs` tests the starter itself.

## Sending back a fix

Fixes and ideas are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first. It is about making sure that your family does not come along with your fix.

## Licence

MIT. See [LICENSE](LICENSE), and [CREDITS.md](CREDITS.md) for the pictures, the maps and the research toolkit this builds on.
