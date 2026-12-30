---
name: family-setup
description: Set up a new family history, back it up, bring in a newer version of the starter, or let relatives see the site. Use on the first day, and for "back it up", "put it online", "share it with my cousins", "see it on my phone" or "is there an update?".
---

# Setting up, backing up, updating and sharing

Read only the part you need. On the first day that is this list and "First day", and nothing after it. In each part:

- Ask a few questions first, then work in short steps, and check each one before the next.
- Keep each message short and plain. Give them one job at a time, and leave out commands, file names and what you tried, unless they need them.
- When only the person can do a step, stop and say **Your turn**: the exact page, what to press, and what they should see. Then wait.
- Never ask for a password or a key in chat, print one, or save one in this folder. They sign in on the service's own page or in its own window, or use a password manager.
- For anything about a service, read its own current pages first. Prices, limits and menus change, so do not go from memory. Say where you read it.

## First day

1. **All the files.** Check that `.agents`, `.claude`, `.githooks` and `.github` are at the top of this folder, beside `AGENTS.md`. Some apps protect hidden folders. If one was left behind, ask the person to allow the move, or **Your turn**: they drag it up themselves (on a Mac, Command-Shift-full stop shows hidden files). Do this before the next steps.
2. **Node.js.** Run `node --version`. It needs to be 20 or newer. If it is missing, ask before you install it: the "LTS" installer from https://nodejs.org is simplest.
3. **A history of its own.** Run `git --version`. If git is there and this folder has no `.git`, run `git init`. If the starter was cloned, there is a `.git` already: keep it, but run `git remote`, and if it shows `origin` pointing at the starter, run `git remote remove origin`. If git wants a name and email, set them for this folder only. If the app blocks it, stop and ask the person to allow it. Say why in a sentence: it keeps every version, like an undo button, and the check that keeps their family off public sites needs it. If git is missing, or they would rather not, carry on without it and tell them that it can be added later.
4. **Switch things on.** Run `node scripts/setup.mjs`. It notes what the starter looked like, for later updates, and makes git refuse to push the family anywhere public. Any git checks they already had still run. Then commit, so that there is a version from before their family went in.
5. **Your own app.** If it does not read `AGENTS.md` by itself, make the file it does read point there.
6. **The research guides.** Run `node scripts/get-toolkit.mjs`. It downloads guides to the archives of many countries, at a version that has been read, and runs nothing in them. The start message asks for this, so it needs no separate yes. If it fails, carry on and try again another day.
7. **Can you open web pages?** Test it now, because it decides how good the research can be. Search for something, then open two ordinary pages in full, such as an article on Wikipedia and a page at archive.org. Some apps can search but block pages. If yours does, tell them before the interview: where the setting is, to allow all websites if it offers that, and otherwise which ones (start with wikipedia.org, archive.org, wikitree.com, findagrave.com and the archives of their countries). Then carry on without waiting.
8. **Check it.** Run `node scripts/check.mjs` and `node scripts/build.mjs`, and open `site/index.html` for them. It should show an invented family, with a line at the top saying that nobody in it is real.

Tell them in a sentence or two that it works, and what did not. Then read **family-research** and start the interview. Once their family is on the screen, offer a backup.

## Back it up

Ask: do they already back up this computer? Do they have a drive or a USB stick to spare? Do they already use iCloud, OneDrive, Google Drive or Dropbox? Wait for the answers, suggest the simplest that fits, and give the steps for that one only. "Online" does not have to mean GitHub: a folder they already sync is online too.

What needs keeping is `family/`. The rest can be downloaded again, unless they changed it. Git does not keep `family/inbox/`, so a copy of the folder is more complete than a push.

- **What they already use**, such as Time Machine, File History or a synced folder. Simplest. Check that this folder is included. If it is a synced folder, tell them that the company running it holds a copy.
- **A copy on a drive.** Copy the whole folder, with the date in its name. Offer to remind them.
- **A private project online,** on GitHub or GitLab. Do this only if they ask for it by name, or nothing simpler fits. First tell them that the company can hold it, and that living people are in it. So are `family/notes.md` and every earlier version, with anything sensitive they told you and asked to keep off the site. If they want that left out, sort it out before the first push.
  1. **Your turn:** they make an account if they need one, and turn on two-step sign-in.
  2. **Your turn:** they make a new, empty project and choose **Private**. No Fork, no README.
  3. Check that the push check is on: `node scripts/setup.mjs`. Look through `git status` for anything that should not go.
  4. Show them the exact address, and say what will be sent: everything, with its whole history, and the name and email on each saved version. After their yes, add it with `git remote add backup ADDRESS` and push. Git may open a window for them to sign in.
  5. The check asks the site whether strangers can see the project, and stops the push if they can or if it cannot tell. If it stops you, do not get round it.
  6. Never switch on a public website for that project (GitHub Pages, for example), and never make it public later. The check cannot see either.

**Then test it.** Open the copy somewhere else, run `node scripts/build.mjs` in it, and see their family. A backup nobody has opened is only a hope. Write in `family/notes.md` where it is and how often it is made.

## Bring in a newer version

1. Finish and commit what you are doing.
2. Run `node scripts/update.mjs`. It downloads the newest version, says what is new and lists the files that would change. Nothing changes yet. If yours is as new or newer, it says so. If they already have the new version, give its folder or ZIP file: `node scripts/update.mjs PATH`.
3. Tell them what is new in plain words. If it warns that they changed some of those files themselves, say what they would lose, and ask.
4. After their yes, run the command it prints. It copies everything to `backups/` first, and never touches `family/`.
5. Put back any changes of their own that they still want, by hand, into the new files.
6. If `toolkit/autoresearch-genealogy/` is there, run `node scripts/get-toolkit.mjs`. It fetches a newer one if this version of the starter uses one.
7. Read `AGENTS.md` again. Run `node scripts/check.mjs`, build, look at the site with them, and commit.

If it goes wrong, copy everything except `family/` back from `backups/`.

## Let relatives see it

Ask two things, and only then recommend:

1. **Who needs to see it?** One person, a few, or the whole family? On a phone or a computer?
2. **Will they only look, or add things themselves?**

Recommend the first of these that fits. Say what it costs and what it needs from them afterwards.

| Way | Fits | Cost and upkeep |
|---|---|---|
| **Keep it here** and show people on this screen, or in a video call | Nobody else needs their own copy. This is the default | Nothing |
| **Send a copy** | A few people with a computer, who only look | No cost. Each new version is sent again, and a copy cannot be taken back. Phones often cannot open a folder of web pages |
| **Online, behind a sign-in** | People on phones, or many people, who only look | Maybe free, maybe monthly. An account to look after and a list of who may come in. Usually no database |
| **Accounts, where relatives add things** | They want to write memories or add photos themselves | A real project. See below |

If relatives only want to send in a memory or a photo now and then, they can send it to the person, and you add it. That needs no accounts.

### First, take out what is private

For anything that leaves this computer:

1. Copy `family/` to a new folder outside this project. Work on the copy.
2. Go through it with the person: living people, addresses, sensitive matters, open questions and searches (the site shows them), and what the scans and letters show. Phone photos can hold the place they were taken inside the file. Let the person decide what stays.
3. Build it: `node scripts/build.mjs COPY_OF_FAMILY OUTPUT_FOLDER`.
4. Search the output for every name and address you took out, in the file names too. Look at it with them.

Only the output folder is shared. Never share `family/`, `.git` or this whole folder.

**To send a copy,** zip the output folder. They unpack it and open `index.html`. Let the person send it.

### Online, behind a sign-in

The site is a folder of plain files, so it needs a host for files with a sign-in **in front of all of them**. A hard-to-guess address is not a sign-in. Neither is a password box added to the page: the data files would still open by themselves. Turning search engines away is not one either.

1. Look for a host whose own sign-in covers every file, on a plan they are happy with. Read its current pages on access, prices and limits. A list of invited email addresses is better than one shared password, because one person can be removed. Suggest one, and say why.
2. **Your turn:** they make the account and turn on two-step sign-in.
3. Try it with the invented example first: `node scripts/build.mjs example OUTPUT_FOLDER`. Set up the sign-in **before** any family file goes up. Check the extra addresses that hosts make for previews and older versions, since those can be open when the main one is not.
4. Run the check below on the example.
5. Show them what will go up, where, and who can open it. After their yes, upload their version and run the check again.

**The check, signed out.** Use a private window, and a command that sends no sign-in. Ask for each of these by its direct address: the front page, `index.html`, `data.js`, `more.js`, one file each from `pictures/`, `scans/` and `small/`, and any preview address. Every one must be refused or lead to the sign-in page, and none may contain a family name. If even one opens, take the site down first and look for the reason afterwards. Then sign in as an invited person, on a phone, and see that it works.

Finish by writing in `family/notes.md`: the address, who can open it, how to add or remove someone, how to put up a new version, what it costs, and **how to take it down**. Tell the person that last one yourself.

### Accounts, where relatives add things

The starter does not include this. Say so plainly: it is a real project. It needs a database, a place for uploaded files, a way to send email, backups, a security review before anyone is invited, and someone to look after it for as long as it runs. Do not start building. Write a short plan first: who can see and change what, what happens when someone is removed, how new facts get checked before they reach the tree, what it costs each month, and who fixes it. Offer the simpler ways above beside it, and let them choose.

## When something goes wrong

| What you see | What to do |
|---|---|
| `node` is not found, but it was just installed | Close the terminal or the app and open it again |
| The app will not move or change a hidden folder | Ask the person to allow it, or to drag the folder themselves |
| Setup says there is no git history | `git init`, then `node scripts/setup.mjs` |
| Setup says the folder is inside a bigger git project | Run `git init` in this folder, then `node scripts/setup.mjs` |
| A push is stopped as public | It worked. Make the project private in its settings, or use a new private one |
| A push is stopped as not certain | Check the internet connection. Use the full github.com or gitlab.com address, not a nickname. For another host, tell the person that it cannot be checked, and use a copy instead |
| Git asks for a password | They sign in through the window git or the service's own app opens. Never in chat |
| The shared site is blank | They opened it inside the ZIP file. Unpack it first |
| A relative can't get in | Check the exact email address that was invited |
