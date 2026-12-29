# Sending back a fix or an idea

Thank you. This guide is written for the AI agent that does the work, and for the person who decides.

**The danger is that your family comes along with your fix.** A name in a comment, a file name, a screenshot or a commit message is enough, and once something is public it cannot be taken back. So the work happens in a clean copy, and nothing is sent until the person has seen all of it and said yes.

## For the agent

1. **Never work from the family's own folder.** Do not add a remote to it, push from it, or copy files out of it.
2. **Take a fresh copy** of the public project, in a different folder. Use a copy that has never held a family.
3. **Show the problem with the example family.** Run `node scripts/build.mjs` in the clean copy and make the bug happen there. If it needs something the example does not have, add an invented case to `tests/families/`. Never use the person's data with the names changed, because dates, places and the shape of a family can still give it away.
4. **Make the change again by hand.** Only the code, and only what the fix needs. Write the comments and the commit message about the problem in general: "Long surnames overlap in the fan chart".
5. **Test it:** `node tests/run.mjs`.
6. **Check for family files:** `node scripts/contribution-check.mjs`. It refuses anything in `family/`.
7. **Check for family details,** pointing at the person's own folder. This only reads, and nothing leaves the computer:

   ```
   node scripts/privacy-check.mjs --family /path/to/their/project/family
   ```

   It compares every changed line, file name, picture and commit message with the names, places, dates and sources in their family file. If it finds something certain, take it out. If it was already committed, start again from a fresh copy, because it stays in the history. If it lists things to look at, look at every one. It cannot see what a picture shows, and it cannot know a name that is not in the file.
8. **Show the person the full change:** every file, the commit message, the author's name and email, the title and text of the pull request, and any picture. Say in plain English what will become public and that it cannot be taken back.
9. **Send nothing until they say yes** to exactly that. If anything changes afterwards, show them again.

For a bug report without a fix, do steps 2, 3, 7, 8 and 9. **Screenshots must show the example family only.** Do not paste error messages or file paths from the family's folder, since they often hold names.

## What fits

- Fixes, clearer words, better support for names, calendars and kinds of family
- Things that help many families. Something for one family belongs in that family's own copy
- No packages. The site is plain JavaScript that opens without the internet
- Invented people only. Pictures must be public domain or CC0, with their source
- After changing `example/`, run `node scripts/mark-example.mjs`

By sending a change you agree to share it under the MIT licence.
