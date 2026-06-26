/**
 * HCA Locum Credentialing Collector — Google Apps Script backend
 * -----------------------------------------------------------------
 * What this does:
 *  1. Receives the candidate's form submission (incl. uploaded files) from the webpage.
 *  2. Saves all uploaded files into a Google Drive folder, organised by candidate.
 *  3. Sends an email to Cydney with the candidate's details, checklist status,
 *     and links to every uploaded file.
 *
 * SETUP — see APPS_SCRIPT_SETUP.md for the full step-by-step walkthrough.
 */

const NOTIFY_EMAIL = 'Cydney.Hughes@healthcareaustralia.com.au';
const DRIVE_FOLDER_NAME = 'HCA Locum Credentialing Submissions';

function doPost(e) {
  try {
    // The frontend sends a single JSON body (not multipart/form-data) —
    // Apps Script Web Apps don't reliably receive file uploads via
    // multipart from a browser fetch() call, so files are base64-encoded
    // and included directly in the JSON payload instead.
    const data = JSON.parse(e.postData.contents);

    const firstName = data.firstName || 'Unknown';
    const lastName = data.lastName || 'Candidate';
    const email = data.email || '';
    const phone = data.phone || '';
    const jurisdiction = data.jurisdiction || '';
    const specType = data.specType || '';
    const checklistSummary = data.checklistSummary || '';
    const files = data.files || []; // [{docId, docName, filename, mimeType, base64}, ...]

    const candidateFolder = getOrCreateCandidateFolder(firstName, lastName);

    // Decode each base64 file and save it into the candidate's Drive folder
    const fileLinks = [];
    files.forEach(f => {
      if (!f.base64) return;
      const bytes = Utilities.base64Decode(f.base64);
      const blob = Utilities.newBlob(bytes, f.mimeType, f.filename);
      const driveFile = candidateFolder.createFile(blob);
      fileLinks.push(`${f.docName}: ${driveFile.getUrl()}`);
    });

    // Build email body
    const subject = `New Locum Credentialing Submission — ${firstName} ${lastName} (${jurisdiction})`;
    const bodyLines = [
      `New credentialing documents submitted via the HCA Locum Credentialing tool.`,
      ``,
      `Candidate: ${firstName} ${lastName}`,
      `Email: ${email}`,
      `Phone: ${phone || '(not provided)'}`,
      `State/Territory: ${jurisdiction}`,
      `Specialist/Non-specialist: ${specType}`,
      ``,
      `--- Checklist status ---`,
      checklistSummary,
      ``,
      `--- Uploaded files (saved to Drive folder "${candidateFolder.getName()}") ---`,
      fileLinks.length ? fileLinks.join('\n') : '(No files uploaded — candidate may have ticked "already sent" for everything.)',
      ``,
      `Drive folder: ${candidateFolder.getUrl()}`,
    ];

    MailApp.sendEmail({
      to: NOTIFY_EMAIL,
      subject: subject,
      body: bodyLines.join('\n'),
    });

    return ContentService
      .createTextOutput(JSON.stringify({ status: 'success' }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function getOrCreateCandidateFolder(firstName, lastName) {
  const rootFolder = getOrCreateRootFolder();
  const folderName = `${lastName}_${firstName}_${new Date().toISOString().slice(0,10)}`;
  const existing = rootFolder.getFoldersByName(folderName);
  if (existing.hasNext()) return existing.next();
  return rootFolder.createFolder(folderName);
}

function getOrCreateRootFolder() {
  const folders = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  if (folders.hasNext()) return folders.next();
  return DriveApp.createFolder(DRIVE_FOLDER_NAME);
}
