# Setting up the credentialing collector — step by step

This connects your candidate-facing webpage to your Google account, so uploaded
documents land in Drive and you get notified by email. Takes about 10 minutes,
one-time setup.

## Part 1 — Create the Apps Script project

1. Go to **script.google.com** (use the same Google account you want the Drive
   folder and email notifications tied to).
2. Click **New project**.
3. Delete everything in the code editor and paste in the full contents of
   `AppsScript_Code.gs` (provided alongside this guide).
4. At the top of the file, you'll see:
   ```
   const NOTIFY_EMAIL = 'Cydney.Hughes@healthcareaustralia.com.au';
   ```
   This is already set to your email — change it if needed.
5. Click the **save icon** (or Ctrl+S). Name the project something like
   `HCA Locum Credentialing Backend`.

## Part 2 — Deploy it as a Web App

1. Click **Deploy** (top right) → **New deployment**.
2. Click the gear icon next to "Select type" → choose **Web app**.
3. Fill in:
   - **Description:** `Credentialing collector v1`
   - **Execute as:** `Me` (your account)
   - **Who has access:** `Anyone` — this is important. It needs to be "Anyone"
     because candidates filling out the form aren't logged into your Google
     account. (This doesn't make your Drive public — it only allows the
     script to *receive* submissions; nobody can browse your Drive through it.)
4. Click **Deploy**.
5. The first time, Google will ask you to **authorize** the script — click
   through the prompts (you may see an "unverified app" warning since this is
   your own private script; click **Advanced** → **Go to [project name]
   (unsafe)** → **Allow**. This warning is expected for personal scripts and
   is safe to dismiss here since you wrote/own the script).
6. After deployment, you'll get a **Web app URL** — looks like:
   `https://script.google.com/macros/s/AKfycb.../exec`
   **Copy this URL.**

## Part 3 — Connect it to the webpage

1. Open `config.js` (sits next to `index.html`).
2. Paste your Web App URL in between the quotes:
   ```js
   const SCRIPT_URL = "https://script.google.com/macros/s/AKfycb.../exec";
   ```
3. Save.

That's it — the webpage will now send submissions to your script, which saves
files to a Drive folder called **"HCA Locum Credentialing Submissions"** (auto
-created the first time someone submits) and emails you a summary with links.

## If you ever need to update the script

If you edit `AppsScript_Code.gs` later, you'll need to redeploy:
1. **Deploy** → **Manage deployments**.
2. Click the **pencil icon** on your existing deployment.
3. Under "Version," choose **New version** → **Deploy**.

(The Web App URL stays the same, so you won't need to update `config.js` again
unless you create a brand new deployment from scratch.)

## A note on file size

Apps Script Web Apps can handle reasonably large uploads, but very large files
(e.g. scanned PDFs over ~15-20MB) may be slow or occasionally fail. If a
candidate's file is huge, it's worth asking them to compress it or send it
directly to you as a backup.

## Testing it

Once connected, open the page, click through all three steps with a test
"candidate," upload a small test file or two, and submit. You should get an
email within a few seconds, and a new folder should appear in your Google
Drive.
