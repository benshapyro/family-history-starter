# The message to start with

Open an empty folder in an AI agent that can save files and run commands on your computer, such as Claude Code, Codex, Gemini or Cursor. Then paste in everything below the line. Have names, dates, old papers and photos handy if you can. Rough memories are enough to start.

---

Help me build a private history of my family, with a website I can explore on this computer. There is a starter project that already has the site, the tools and the rules. I may not be technical, so do the technical parts yourself and explain things in plain English.

**Set it up first. This happens once.**

1. **Get a copy.** Download the starter from https://github.com/benshapyro/family-history-starter/archive/refs/heads/main.zip and unpack it here. It arrives inside a folder of its own, so move everything up, including the files whose names start with a dot, until `AGENTS.md` is at the top of this folder. Then move the empty folder and the ZIP file to the Trash. Do not use GitHub's Fork button, because a fork of a public project is public too. If you can only get it with `git clone`, move the copied `.git` folder to the Trash afterwards, so that my copy has no connection to theirs.
2. **Check for Node.js.** Run `node --version`. It needs to be 20 or newer. If it is missing, ask me before you install it: the simplest way is the "LTS" installer from https://nodejs.org. Nothing else is needed.
3. **Read `AGENTS.md`** and follow it from now on. If your app reads a different file at the start of each session, make that file point to `AGENTS.md`.
4. **Keep it private.** If git is available, start a new history here on this computer only and make a first commit. Set a name and email for this folder alone if git asks for them. Do not add a remote and do not push.
5. **Check it works.** Run `node scripts/check.mjs` and then `node scripts/build.mjs`. Open `site/index.html` for me. It should show an invented family, with a line at the top saying that nobody in it is real. If git is set up, `git remote` should print nothing. Fix anything that fails.

Tell me in a sentence or two when that's done, and say if any step did not work.

**Then start.** Read `.agents/skills/family-research/SKILL.md` and interview me, one to three questions at a time. As soon as you know a few people, put them in, suggest a title for the site, and show me my own family on it. Then tell me your plan in a few lines and keep going.
