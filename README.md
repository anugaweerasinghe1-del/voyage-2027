# VOYAGE 2027

Run `python3 build.py` in this directory. Python standard library only. The build writes the Worker ES module with embedded assets to dist/server/index.js and copies the Sites manifest into dist/.openai. Serve through ChatGPT Sites with the BUCKET R2 binding. Opening the HTML as files cannot provide authentication or storage.

- web/ contains the homepage, forms, editorial inbox, fonts and images.
- worker/index.js handles routing, authorization and storage. Keep it behind Sites dispatch. Never trust identity headers on an open origin.
- The public can browse. Visitors can contribute without accounts. Email, school affiliation and grade are self-reported. A short-lived upload ticket authorizes only a single entry ID. The per-worker burst limit is best effort, not a global quota. The designated owner email digest is pinned in worker/index.js and web/admin.backup.txt. On first verified access the approved address is bound to a stable Sites identity. A different account reusing the address will be denied. Review identity changes separately.
- Share /submissions.html. Review /admin.html while signed in as the owner. Open attachments cautiously. They are untrusted and have no malware scanner.
- Each entries/ object holds a four-byte big-endian metadata length, UTF-8 JSON and original attachment bytes. Objects are retained until removed from storage. No live entries or credentials are in this source package.
- Deadline remains unset. Implement server enforcement alongside the display before announcing a hard cutoff.
- The live test record is titled TEST ONLY — File delivery check. Its selections are synthetic. Exclude it from publication.

## Summit edition

Film layers live in web/film.js. Keep the portrait dimensions in sync with the walking figure if the hero asset changes. The paired-page reader in web/reader.js uses selected archive pages. Test it with keyboard arrows, phone swipes, zoom and reduced motion. The opening valley and explorer are conceptual artwork. Retain the separate artwork and navigation rows in web/film.css at short heights.

Exclude the synthetic entry TEST ONLY — Summit storage check and its summit-test.txt attachment from editorial review.

## Official release

Keep data-release-at empty on #release in web/index.html until publication is scheduled. Then set the confirmed local timestamp in YYYY-MM-DDTHH:mm:ss+05:30 format and rebuild. The release clock uses Sri Lanka time, stops at zero, and never changes submissions or automatically publishes an issue. Replace the status with a reading link when the issue is available.

## Editorial access

Use /admin.html in a top-level browser tab. Team is available only to the designated inbox owner. Add each reviewer by email, then click Issue code. Editors activate once within seven days and choose a 15–128 character password. Password access persists until removal. Reissuing an invite resets the password and revokes sessions. Send codes privately. Only the owner uses ChatGPT. Confirm each address before adding it. Share the panel URL privately. This does not send invitations, give Site editing privileges or grant Google Drive access. Reviewers can see existing and future answers, names, grades and files and write shared status decisions. The separate email field is hidden from reviewers. Student documents or free text can still contain sensitive data. No administrator permissions are assigned to student uploaders.

The server checks membership on every protected request. Removal blocks future access. Already displayed or downloaded data cannot be retracted. Review statuses are separate versioned objects. Refresh the inbox to see changes, including updates by other reviewers. Storage keys include entries/, reviews/, settings/ and archive-v2/. Retain the same storage binding on future deployments. Keep approved reviewers and the retention schedule under regular review.

## Automatic Drive backup

Only the owner can activate the archive from Google Drive in the desk. Keep the folder and standalone script private. Never send a backup key to someone else. The Drive connector used to provision the folder cannot install Google triggers or authorize file copies on behalf of anonymous contributors.

1. In the panel, select Google Drive and expand Set up automatic backups. Use the Google account matching the inbox owner. The script creates a new private archive on install. Open the new Apps Script link and paste the copied contents of web/admin.backup.txt in Code.gs. Save.
2. Generate a key in the panel. Copy it once to the script property VOYAGE_KEY in Project Settings. Do not put it in code. Treat it as private read access to pending and future submissions. The website only keeps a digest. Replacing a key invalidates the previous one.
3. Select install in the script editor and run once. Review the permissions for Drive, external requests and a scheduled trigger. This creates a five-minute trigger. Never deploy it as a public web app. Existing and future entries, including system tests, are eligible.
4. Refresh the inbox. Confirm that the last check appears. A check alone does not confirm backup. Verify a test entry's Submission.txt and original attachment in the linked folder. A copy is marked only after the script sees both files and matches the attachment size. Status decisions stay in VOYAGE. Copies are snapshots, not a two-way mirror. Do not move or rename files during sync.
5. If backup fails, check Apps Script Executions, Drive space, permissions and quotas. The trigger processes up to 60 records per run in bounded batches and retries pending entries. The original stays in R2. For suspected key exposure, revoke access in the panel and run uninstall in Google Apps Script. Remove the property there. Revocation does not delete existing copies. Changing the Site domain or archive destination requires updating both the script and owner settings. No paid API or subscription is required.

## Verification

After python3 build.py run node tests/roles.mjs and node tests/drive.cjs under Node 24. Run node tests/desk.cjs with jsdom available for DOM tests. These use synthetic data and mock infrastructure, never the live bucket or Google account. The public cinematic effects are in web/exposure.js and web/exposure.css. The reduced-motion and low-resource paths skip expensive transitions. Maintain support for silent viewing.

## Colombo light edition

The v2 team and Drive settings start empty. Legacy reviewer grants, sync results, copy receipts and tokens are ignored. Never roll back to a pre-transfer Worker or restore old access settings. Preserve entries and reviews. Anyone able to change the Worker or administer Site storage remains a privileged infrastructure operator. Review those privileges separately. Restrict editing of the Google script to its owner. Neither access revocation nor switching a folder can recall downloaded data.

Open the entry titled TEST ONLY — Private editor upload check to compare the original with the file returned by the protected download route. This test and all other system tests are excluded from publication by editorial policy. The inbox clears after inactivity and rechecks roles every 30 seconds. Sign out before leaving a shared computer. File format screening is a precaution, not a malware scanner.

The time-of-day grade uses Asia/Colombo, with no location request. The flight, light and mist layers live in web/exposure.js and web/exposure.css. New responsive scenic photographs are licensed under https://unsplash.com/license and are not images of the school.

- Beyond the familiar, cloud inversion — https://images.unsplash.com/photo-1506905925346-21bda4d32df4
- Contents, reflected peaks — https://images.unsplash.com/photo-1493246507139-91e8fad9978e
- Share your work, ridge light — https://images.unsplash.com/photo-1469474968028-56623f02e42e
- Closing, Milky Way — https://images.unsplash.com/photo-1519681393784-d120267933ba

## Two origins and one inbox

Run python3 vercel_public.py to create dist/vercel and dist/public-vercel.zip. Deploy only that directory to the production Vercel project voyage2027. The magazine and form run there. Guest requests use the existing HTTPS write API directly with cookies omitted to avoid a serverless body size bottleneck. The public magazine, contributor form and editorial desk all run at https://voyage2027.vercel.app. The admin entry point is /admin or /admin.html. The owner uses a top-level round trip to the existing Sites sign-in. A one-use code bound to the originating tab expires after 90 seconds. The Vercel client keeps a 15-minute session token in memory only and sends it to the exact Worker origin with cookies omitted. The Worker rechecks current permissions on every request. The Sites desk remains available as a fallback. Do not remove the Sites project or storage. Update the fixed origins, CSP and callback when changing domains. Publish API changes before the Vercel build.

Drive is an auxiliary copy of answers and original files. It does not power the desk or mirror reviews, featured text or permissions. Keep the owner-only script and folder private. Expired, abandoned authentication records in desk/code/ and desk/session/ are invalid after expiry. Purge stale records periodically under the school's retention policy.

## Chapter excerpts

Only the owner can use Feature an excerpt inside an entry. The text must be verbatim from its description, up to 140 characters, and the entry must grant publication permission. Confirm specific permission for anonymous web publication separately and screen for identifiers before publishing. No upload or full entry appears automatically. A public GET of /api/glimpses returns only approved text keyed by chapter number. Withdrawal removes the excerpt for subsequent reads, including on reload and tab return. It cannot recall earlier copies. The event chapter continues to use the approved archive. No real entry is used by the role tests.

## Movement

web/ascent.js uses the same sampled geometry as the SVGs in main.js. The chapter plate uses an inset mask controlled by native scroll. The stage stays in flow on short screens and with reduced motion. Chapter buttons and the contents links remain available. Test with python build.py and node tests/roles.mjs. The integration tests use an in-memory bucket.

The form collects a fresh acknowledgement for each entry. Changing the guidelines requires updating both version strings in submissions.js and worker/index.js. The stored version is a declaration by the submitter and cannot prove that someone read the text. For local DOM tests run node tests/guidelines.cjs with jsdom available. Google Apps Script setup starts with install, never a helper. The private key belongs only in VOYAGE_KEY in script properties. Do not paste it into the source or logs.

## Access and recovery
The primary owner enters at /admin/chatgpt. Editors and co-owners use /admin. Only the primary account may issue or revoke co-owner invitations or change backup settings. Choose the role before issuing an invitation. Resetting revokes the password and sessions. Trash hides entries and attachments from reviewers, withdraws excerpts, and retains the original for restoration. Drive backup continues independently, including trashed records. Restore does not republish. Avoid sharing the Drive folder or Apps Script. Keep hosting and repository administration separate from editorial privileges.

## Git deployment
Production builds use main and the root vercel.json. Run python3 vercel_public.py from a clean checkout to check the guest build. Only dist/vercel should ever be served. The private Sites worker, storage and Drive job are separate and require separate releases. Deploy compatible backend changes before any frontend that depends on them. Preserve the production hostname and /admin and /admin/chatgpt rewrites.

After a main push, match the production deployment commit to GitHub, then verify /submissions.html, /admin and /admin/chatgpt before announcing the release.
