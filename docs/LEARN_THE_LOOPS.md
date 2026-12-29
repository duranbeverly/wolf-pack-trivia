# Learn the loops by hand

A practice script: open a pull request and watch QA Wolf test it, merge it and watch staging get tested, then break the wiring on purpose and fix it.

**How it fits together**

```
you push a branch ─► PR ─► Vercel builds a preview ─► GitHub "deployment_status"
                                                        │
                    .github/workflows/qawolf-deploy.yml ◄┘  (works out: PR preview or staging?)
                                                        │
                            QA Wolf gets a deploy report ─► a loop matches it ─► run starts
                                                                                   │
                                                  results come back as a check on the PR
```

Three things must line up for a run to start. Most problems are one of these:

| Piece | Lives in | What must match |
| --- | --- | --- |
| Deploy report | GitHub Action log | It ran, it was green, it named the right environment |
| Environment | QA Wolf › Environments | `pr-<number>` for previews, `Staging` for staging |
| Loop | QA Wolf › Loops | Its environment pattern matches the name above, and its other filters pass |

**Where the workflow file came from**

`.github/workflows/qawolf-deploy.yml` is two parts:

| Part | Source | Can a client copy it? |
| --- | --- | --- |
| The `uses: qawolf/notify-qawolf-on-deploy-action@v3` steps | **QA Wolf's official GitHub Action**, [github.com/qawolf/notify-qawolf-on-deploy-action](https://github.com/qawolf/notify-qawolf-on-deploy-action). Its inputs (`qawolf-api-key`, `workspace-id`, `environment`, `ephemeral-environment`, `base-environment`, `changes`, and so on) are listed in that repo's `action.yml`. QA Wolf's trigger setup guidance says which ones to use for per-PR previews. | Yes. Same for every client on GitHub. |
| Everything around it: `on: deployment_status`, the "Work out what was deployed" step, the staging URL | **Written for this repo.** Vercel calls every non-production deploy "Preview", so this step works out "staging or which PR?" before calling QA Wolf's action. | No. It depends on their host (Vercel, Netlify, their own CI), their branch names and their URLs. |

**Exercise: find the snippet yourself.** Don't copy ours. Every FDE should know where the official one lives:

1. Open the QA Wolf docs page **[Deployment testing › GitHub Actions](https://docs.qawolf.com/deployment-testing/github-actions)**. It has the copy-paste YAML (`notify-qawolf-on-deploy-action@v3`, plus an optional `wait-for-verdict-action@v1` gate that blocks a release on the result). Its neighbours **[PR testing](https://docs.qawolf.com/deployment-testing/pr-testing)** and **[Loops › Deployments](https://docs.qawolf.com/loops/deployments)** cover previews and loops.
2. Compare it with `.github/workflows/qawolf-deploy.yml`. What did we keep, what did we add, and why? (The docs example runs inside the job that deploys. Our deploys happen in Vercel, outside GitHub Actions, so we listen for `deployment_status` instead.)
3. Avoid the old pages. Anything under **Legacy triggers** uses `@v1`/`@v2`, which only reach legacy triggers. Loops never see those reports.
4. The full list of inputs is in the action's own README: [github.com/qawolf/notify-qawolf-on-deploy-action](https://github.com/qawolf/notify-qawolf-on-deploy-action).

> The docs store the workspace id as a *secret* (`secrets.QAWOLF_WORKSPACE_ID`). We used a *variable* (`vars.QAWOLF_WORKSPACE_ID`) because it isn't secret. Both work, but the YAML has to match whichever one you created.

**Where it lives:** `.github/workflows/` at the root of the repo. GitHub only runs workflow files from that folder, and any `.yml` there is picked up on its own, with no registering. This repo's other two workflows sit beside it: `ci.yml` (typecheck, test, build) and `risk-label.yml`.

**Words you'll see**

| Term | Plain meaning | Here |
| --- | --- | --- |
| Preview (deploy) | A temporary copy of the site built from one pull request's code, at its own URL | Vercel builds one for every PR |
| Ephemeral environment | QA Wolf's short-lived environment for one preview. It points at that preview's URL and is meant to go away when the PR is done. Permanent environments, like Staging, stay. | `pr-7`, `pr-8`… created by the workflow with `ephemeral-environment: true` |
| Base environment | The permanent environment an ephemeral one copies its settings and variables from | `Staging` (QA Wolf › Settings › "Preview base environment") |
| Deploy report | The message telling QA Wolf "this code is now live at this URL, in this environment" | `.github/workflows/qawolf-deploy.yml` sends it |
| Merge vs deploy | Merge = the code lands on the `staging` branch in Git. Deploy = Vercel builds that code and puts it live at the staging URL, a minute or two later. A merge whose build fails never deploys. | Loop B listens for the deploy, so tests run only once the new code is live |
| Loop (trigger) | A rule in QA Wolf: when X happens, run Y | Loop A: a preview is reported → smart smoke. Loop B: staging is reported → all flows |
| Pull request previews | The loop start that listens for deploy reports into ephemeral PR environments | What loop A uses |
| Pull request | The loop start that listens to GitHub PR events (opened, labeled, merged…) and doesn't wait for a deploy | Not used for testing the change |
| Smart smoke suite | QA Wolf reads what the PR changed and runs only the flows that change could affect | Loop A's action |

---

## Lesson 0 · One-time setup (about 10 minutes)

1. **Get the workspace id and an API key.** Beverly Sandbox › workspace settings. Keep the key to yourself: don't paste it into chat, a file or a commit.
2. **Store them in the repo.** Do one by command and one by hand, so you know both ways:
   - **Workspace id, by command** (a *variable*, not secret): `! gh variable set QAWOLF_WORKSPACE_ID --repo duranbeverly/wolf-pack-trivia --body <workspace id>`. Check it with `! gh variable list --repo duranbeverly/wolf-pack-trivia`.
   - **API key, by command:** copy the key, then `! pbpaste | gh secret set QAWOLF_API_KEY --repo duranbeverly/wolf-pack-trivia`. A bare `! gh secret set …` can't prompt you from the Claude Code prompt and saves an empty secret. In your own Terminal app it prompts normally.
   - **API key, by hand:** repo **Settings › Secrets and variables › Actions › Secrets › New repository secret**. The name must be exactly `QAWOLF_API_KEY`.
   - GitHub never shows a secret again, so the real test is Lesson 1: the report step goes green.
3. **Create loop A, "Test each pull request".** In QA Wolf › Loops › New, pick **Pull request previews**, not **Pull request** (see below):
   - Environment name pattern: `pr-*`
   - Pull request status: Ready for review
   - Then: Run AI › Smart smoke suite
4. **Create loop B, "Test staging after each deploy".** Start a new loop on **deploys to an environment**:
   - Environment: `Staging`
   - Pull request status: **leave it empty**. Staging deploys carry no pull request, and QA Wolf never matches a deploy without one to that filter, so loop B would never run.
   - Then: run all flows. There are only 5, so run the full set rather than the smart pick. Leave investigating failures on.

> **Pull request previews vs Pull request.** Both start "when there's a PR", but they listen for different things:
>
> | | Pull request previews | Pull request |
> | --- | --- | --- |
> | Starts when | A PR's preview **deploy** is reported to QA Wolf | GitHub says something **happened to the PR**: opened, ready for review, commits pushed, labeled, merged |
> | Waits for the build? | Yes, it fires only after the preview is live | No, it fires right away, often before Vercel finishes |
> | Tests against | That PR's own preview (`pr-N`), so the new code | One fixed environment you pick (here `Staging`), so the old code |
> | Good for | Testing the change itself. This is loop A. | Kicking off an AI session about the PR (review it, plan tests, act on a label like `qa-wolf`), or running something on merge |
>
> The trap: a **Pull request** loop that runs flows when a PR opens tests Staging, not the PR. It goes green even when the PR is broken.

> Why `pr-*`? Vercel calls every preview, and staging too, "Preview". The workflow gives each pull request its own name (`pr-7`, `pr-8`, and so on) so QA Wolf can't mix them up.

---

## Lesson 1 · A pull request that starts a run

The hookup itself is your first pull request. Its files are waiting, uncommitted, on branch `feat/report-deploys-to-qawolf`.

```bash
cd ~/wolf-pack-trivia
git status                      # the two new files show up here
git add .github/workflows/qawolf-deploy.yml docs/LEARN_THE_LOOPS.md
git commit -m "Report deploys to QA Wolf"
git push -u origin feat/report-deploys-to-qawolf
gh pr create --base staging --fill --web    # finish the PR in the browser
```

**What each command does, and how people trip on it**

Think of it as packing a box and mailing it: `add` puts things in the box, `commit` seals and labels it (on your computer only), `push` mails it to GitHub, and `gh pr create` asks for it to be let into `staging`.

| Command | In plain words | Common mistake → what they'll see | How to help |
| --- | --- | --- | --- |
| `git status` | "What's changed?" Safe to run any time. | `not a git repository` → they're in the wrong folder | `cd` into the project folder |
| `git add <files>` | Put these files in the box | Forgot a file → it's missing from the PR, and `git status` still lists it. Or ran `git add .` and swept in a secret like `.env` | Add the missing file and commit again. For a secret: remove it, **rotate the key**, and check `.gitignore` |
| `git commit -m "…"` | Seal the box with a label. Saved only on their computer. | `nothing to commit` → they skipped `add`. `Author identity unknown` → git doesn't know who they are. Committed on `staging` itself instead of a branch | Run `add` first. Set `git config user.name` / `user.email`. Wrong branch: `git switch -c <new-branch>` carries the commit over |
| `git push -u origin <branch>` | Mail the box to GitHub. `-u` remembers where, so next time it's just `git push`. | `protected branch` → pushed to `staging` or `main` directly. `Authentication failed` → not signed in. `refusing to allow … workflow` → the change touches `.github/workflows` and their login lacks that permission. `rejected (fetch first)` → GitHub has newer commits | Push a branch instead. `gh auth login`. `gh auth refresh -s workflow` (we hit this one). `git pull --rebase`, then push again |
| `gh pr create --base staging --fill --web` | Open the request to merge into `staging`. `--fill` uses the commit message as the title, and `--web` opens the browser to finish. | Base is `main` → it skips staging. Opened as a **draft** → no QA Wolf run. `a pull request already exists` → they already opened one | Change the base on the PR page (Edit next to the title). Click **Ready for review**. Just push more commits to the existing PR |

> Once the PR is open, everything else (preview, report, loop, run) happens without them. If it doesn't, use the debugging order below.

Watch, in this order:

1. **PR › Checks:** "Typecheck, test, build" turns green, and the risk label says **high**, because it touches `.github/`.
2. **PR › the Vercel comment:** the preview link appears.
3. **No QA Wolf run for this PR.** Two reasons, and both catch people out:
   - Vercel finished the preview *before* the PR was opened (push first, PR second). When the report step ran, no open PR had that commit, so it logged "Nothing to report".
   - Even with a report, the PR loop only runs once the API key secret is real. See the quiz.

Merge it (Lesson 2). After that, every new pull request runs the full chain. To see it:

```bash
git switch staging && git pull
git switch -c copy/practice-pr
# make a small visible change, e.g. one question's "explain" text in src/questions.json
git commit -am "Practice: tweak a question explanation"
git push -u origin copy/practice-pr
gh pr create --base staging --fill
```

Now you should see:

- **GitHub › Actions › "Report deploys to QA Wolf":** the first step prints "preview for pull request #N", and the report step is green.
- **QA Wolf › Environments:** a new `pr-N` environment.
- **QA Wolf › Runs:** a smart smoke run on `pr-N`.
- **PR › Checks:** "QA Wolf Test Results".

Try **draft vs ready**: open the next PR with `gh pr create --draft`. The deploy gets reported, but loop A skips it. Click **Ready for review** and the run starts.

---

## Lesson 2 · A merge whose deploy starts a run

1. Merge the PR into `staging` (the button on the PR, or `gh pr merge --merge`).
2. Vercel deploys staging, then the Action runs again. This time its first step prints "This deploy is staging."
3. **QA Wolf › Runs:** loop B runs all 5 flows on `Staging`.
4. **Release to production:** `gh pr create --base main --head staging --title "Release: <what>"`. Merge it once checks pass. Production isn't reported yet. It gets its own loop in a later lesson.

---

## Where QA Wolf's results show up on GitHub

QA Wolf posts results in different places depending on what was deployed. Know all three, because clients will ask "where do I see it?"

| What was tested | Where on GitHub | What you see |
| --- | --- | --- |
| **A pull request's preview** (loop A) | The PR page. Scroll to the **comment from QA Wolf** and the **checks box** above the Merge button | The full comment: pass/fail table, which flows ran and why, UAT verdict with screenshot and **video**, investigation status ("1 failure pending investigation"). The checks are **QA Wolf Test Run** (the run itself) and **QA Wolf Test Results** (the verdict the merge gate reads) |
| **A staging deploy** (loop B) | No PR comment, because the deploy belongs to no open PR. The results are **checks on the staging commit** | Status icon only: 🟡 running, ✅ passed, ❌ failed. Click it to see QA Wolf Test Run / Results. **Details** opens the run in QA Wolf, where the rich report lives |
| **A release PR** (`staging` → `main`) | The release PR's checks box | The checks from the staging commit it carries, so it can only merge once staging passed |

**How to find a staging commit's checks:**

1. Open the repo's **Code** tab. Check that the branch picker (top left, above the files) says `staging`. It's the default branch, so it usually does.
2. Look at the bar just above the file list: it shows the latest commit's message, a **status icon** (🟡/✅/❌) and, on the right, a **clock icon with "N Commits"**. That's the commit history link. GitHub has no button named "Commits" on the main page.
3. Click the **status icon** (or the count next to it, such as **4/5**, meaning 4 of 5 checks passed) to open a box listing every check. A ❌ next to **QA Wolf Test Results** means the staging run found a problem. Click it or click **N Commits** for the history, where every commit has its own icon.
4. To reach the run in QA Wolf from a check, open the check and click **View more details on QA Wolf Code**. It's a small link, and the check page itself is nearly empty. On a PR, the **Run details** link in QA Wolf's comment is easier.
5. Or go straight to a commit: `github.com/<owner>/<repo>/commit/<sha>`. The checks are at the top of the page.

> Screenshot spots for the training doc: (1) a PR's QA Wolf comment with the video, (2) the PR checks box while "pending investigation", (3) the staging commit's status icon opened to show the two QA Wolf checks.

---

## Lesson 2b · Open pull requests the ways clients do

Clients don't all work the same way, and each way leaves different clues when something goes wrong. Open one small PR (a question's `explain` text, say) each way, and fill in the last column yourself.

| # | How | Steps | What's different to watch for | What you saw |
| --- | --- | --- | --- | --- |
| A | **Local machine, terminal** | Branch, edit, `git commit`, `git push`, `gh pr create` (Lesson 1) | The most common way for engineers. If nothing happens, check the push went to GitHub and the PR's base is `staging`. | |
| B | **Browser, github.com editor** | Open `src/questions.json` on GitHub › pencil › edit › **Commit changes** › "Create a new branch… and start a pull request" | No local tools at all. The branch gets an auto name like `<user>-patch-1`. Product folks and PMs often work this way. | |
| C | **Browser, github.dev** | On the repo page press `.`. Edit, commit to a new branch from the Source Control panel, then open the PR as a **draft** | Draft → the deploy is reported but loop A waits. Click **Ready for review** and the run starts. A very common "QA Wolf didn't run" ticket. | |
| D | **Cloud coding agent** | Ask a cloud agent (Claude Code on the web, or QA Wolf's Fix new bugs loop later) to make the change and open the PR | The author is a bot or app. Check the PR still targets `staging`, Vercel still built it, and the report step ran. | |
| E | **Push more commits to an open PR** | Add a second commit to any PR above | Each push makes a new preview and a new report into the same `pr-N`. Expect a new run per push. | |

**Triage questions to ask a client**, in this order, mirroring the debugging order below:

1. Which PR? Paste the link. That gives you the repo, base branch, draft or ready, and the head commit.
2. Did the preview build? Look at the Vercel check on the PR.
3. Did the deploy get reported? Look at the "Report deploys to QA Wolf" Action run for that commit.
4. Under what name? Look at QA Wolf › Environments for `pr-N`.
5. Did a loop match it? Look at the deploy's loop evaluations. Usually it's the pattern, the PR status or a paused loop.

---

## Quiz · Check yourself

Answers are under each question. Cover them up first.

1. **You push the branch that adds `qawolf-deploy.yml` and open the PR. Does a QA Wolf run start for that PR?**
   <details><summary>Answer</summary>No. The preview usually finishes before the PR exists, so the workflow finds no open PR and reports nothing. Look in Actions › "Report deploys to QA Wolf" for <code>Nothing to report</code>. This happened on PR #6.</details>
2. **`gh pr create --web` finished without errors. Is the PR open?**
   <details><summary>Answer</summary>Not yet. <code>--web</code> only opens the form, and you still have to click <b>Create pull request</b>. Check with <code>gh pr list</code>.</details>
3. **You merged to `staging`, and the Action run for the staging deploy is red: <code>'qawolf-api-key' input is required</code>. What's wrong?**
   <details><summary>Answer</summary>The secret is empty. A bare <code>! gh secret set …</code> from the Claude Code prompt can't ask for a value, so it saves an empty secret. Re-save it with <code>pbpaste |</code> or on GitHub's Settings page, then <b>Re-run jobs</b>. <code>gh secret list</code> shows when it was last saved, so check the time changed.</details>
3b. **You re-saved the key, re-ran the job, and still get <code>401 Unauthorized: invalid access token</code>. In the log, <code>workspace-id:</code> now shows as <code>***</code>. What happened?**
   <details><summary>Answer</summary>The secret holds the workspace ID, not the key. GitHub hides any secret's value wherever it appears in a log. The workspace ID is a plain variable, so it should show in full. If it's hidden, a secret contains it. The API keys page has a "Copy workspace ID" button right next to the key, which makes this an easy mix-up. Copy the key itself, save it, and re-run.</details>
4. **Is merging to `staging` the same as deploying staging?**
   <details><summary>Answer</summary>No. A merge moves the code, and a deploy is Vercel putting it live a minute or two later. Loop B listens for the deploy. A failed build means no deploy, so no run.</details>
5. **A client's PR is open but QA Wolf never ran. It's marked Draft. Why?**
   <details><summary>Answer</summary>Loop A only runs for PRs that are Ready for review. Click <b>Ready for review</b>, and the newest preview gets tested.</details>
6. **Why does loop A use "Pull request previews" and not "Pull request"?**
   <details><summary>Answer</summary>Previews wait for the PR's own site and test the new code. "Pull request" starts on GitHub events against a fixed environment (Staging), so it tests old code and can pass on a broken PR.</details>
7. **Loop B has "Pull request status: Ready for review" set. What happens?**
   <details><summary>Answer</summary>It never runs. Staging deploys carry no PR, and that filter never matches a deploy without one.</details>

---

## Lesson 3 · Break it, then fix it

Do one at a time. Each lists where to look and how to fix it.

| # | Break it like this | What you'll see | Where to look | Fix |
| --- | --- | --- | --- | --- |
| 1 | In loop A, change the pattern to `preview-*` | Deploy reported, no run | QA Wolf: the deploy's trigger/loop evaluations say it didn't match | Set the pattern back to `pr-*` |
| 2 | Open a PR as a draft | Deploy reported, no run | Loop evaluation: status filter not met | Mark the PR **Ready for review** |
| 3 | `! gh secret delete QAWOLF_API_KEY --repo duranbeverly/wolf-pack-trivia`, then push to a PR | The Action's report step fails (red) with an auth error | GitHub › Actions log | Set the secret again (Lesson 0, step 2), then **Re-run jobs** |
| 4 | Push a TypeScript error to a PR | The Vercel build fails, so there's no report and no run | PR › Checks (Vercel red) | Fix the code. A report only goes out when the deploy succeeds |
| 5 | Pause loop B, then merge a PR | Staging deploy reported, no run | QA Wolf › Loops (paused) | Resume it. Afterwards, rerun from QA Wolf if you need that deploy tested |
| 6 | **Planted bug:** in `src/App.tsx`, make the last question not count toward the score (an off-by-one) | The full-round flow fails on the PR | QA Wolf run › AI investigation explains the failure | Revert it. This is the "regression caught" proof for the exercise |
| 7 | Make a copy of loop A that starts on **Pull request** instead of previews, then push the planted bug from row 6 | The copy runs straight away on `Staging` and **passes**. Loop A fails on `pr-N` | QA Wolf › Runs: compare each run's environment | Delete the copy. Test a change on its own preview |

**Debugging order, every time:** did the deploy succeed (Vercel) → did the Action run and report (GitHub › Actions) → did QA Wolf get it under the name you expect (Environments) → did the loop match (evaluations) → did the run start (Runs).
