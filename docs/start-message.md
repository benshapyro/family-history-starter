# The message to start with

1. Make a new, empty folder on your computer.
2. Open it in an AI agent that can save files and run commands there, such as Claude Code, Codex, Gemini or Cursor. A chat on a website or a phone can't do that.
3. Paste in everything below the line.

Good to know before you start:

- **The kit is free.** The AI agent is a separate product, and it may need a paid plan.
- **Rough memories are enough.** Have names, dates, old papers and photos handy if you can.
- **It may ask to install Node.js,** a free program that builds the website. That is expected.
- **The website stays on your computer.** What you tell the agent, and the papers you show it, go to the company that runs it.

---

Help me build a private history of my family, with a website I can explore on this computer. There is a starter project that already has the site, the tools and the rules. I may not be technical, so do the technical parts yourself and explain things in plain English.

1. **Get a copy.** At the end, `AGENTS.md` and the hidden folder `.agents` should be at the top of this folder.
   - **If git is already on this computer,** run `git clone https://github.com/benshapyro/family-history-starter.git .` here, with the dot at the end. Then run `git remote remove origin`, so that this copy has no link to the public project, and check that `git remote` shows nothing.
   - **If git is missing, or the clone does not work,** download https://github.com/benshapyro/family-history-starter/archive/refs/heads/main.zip and unpack it here. Do not install git just for this. The ZIP arrives inside a folder of its own, so move everything up, including the files whose names start with a dot. If your app won't let you move a hidden folder, ask me to allow it, or tell me how to drag it myself. Then move the empty folder and the ZIP file to the Trash.
   - **Do not use GitHub's Fork button,** because a fork of a public project is public too, and my family would be.
2. **Read `AGENTS.md`** and follow it from now on.
3. **Set it up.** Follow "First day" in `.agents/skills/family-setup/SKILL.md`. Tell me in a sentence or two when that's done, and say if any step did not work.
4. **Start.** Read `.agents/skills/family-research/SKILL.md` and interview me, one to three questions at a time. As soon as you know a few people, put them in, suggest a title for the site, and show me my own family on it. Then tell me your plan in a few lines and keep going.
