# The message to start with

1. Make a new, empty folder on your computer.
2. Open it in an AI agent that can save files and run commands there, such as Claude Code, Codex, Gemini or Cursor. A chat on a website or a phone can't do that.
3. Paste in everything below the line.

Good to know before you start:

- **The kit is free.** The AI agent is a separate product, and it may need a paid plan.
- **You give it a start, and it does the digging.** It asks one short round of questions about names, places and dates, because that is how archives are searched. Rough memories are enough, and you can skip anything.
- **It may ask to install Node.js,** a free program that builds the website. That is expected.
- **The website stays on your computer.** What you tell the agent, and the papers you show it, go to the company that runs it.

---

Help me build a private history of my family, with a website I can explore on this computer. There is a starter project that already has the site, the tools and the rules. I may not be technical, so do the technical parts yourself and explain things in plain English.

1. **Get a copy.** At the end, `AGENTS.md` and the hidden folder `.agents` should be at the top of this folder.
   - **If git is already on this computer,** run `git clone https://github.com/benshapyro/family-history-starter.git .` here. The dot at the end matters: it puts the files in this folder, not in one inside it. Then run `git remote remove origin`, so that this copy has no link to the public project, and check that `git remote` shows nothing.
   - **If git is missing, or the clone does not work,** download https://github.com/benshapyro/family-history-starter/archive/refs/heads/main.zip and unpack it here. Do not install git just for this. The ZIP arrives inside a folder of its own, so move everything up, including the files whose names start with a dot. If your app won't let you move a hidden folder, ask me to allow it, or tell me how to drag it myself. Then move the empty folder and the ZIP file to the Trash.
   - **Do not use GitHub's Fork button,** because a fork of a public project is public too, and my family would be.
2. **Read `AGENTS.md`** and follow it from now on.
3. **Set it up.** Follow "First day" in `.agents/skills/family-setup/SKILL.md`. That includes downloading the free research guides. Tell me in a sentence or two when that's done, and say if any step did not work.
4. **Start.** Read `.agents/skills/family-research/SKILL.md` and ask me one short round of questions, all together, and say why you need them. I can skip any of them. Then put in the people I told you about and show me my own family on the site.
5. **Do the research yourself.** Search, read, compare, double-check and add what the evidence supports, without waiting for me. Then tell me what you found, what is still in doubt, and the few things only I can do. Ask me first before you pay, sign in, install, contact anyone, or add something sensitive.
