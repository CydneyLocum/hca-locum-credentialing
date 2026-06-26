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
    const params = e.parameter;
    const files = e.files; // Apps Script Web Apps surface uploaded files via e.files when form-encoded as multipart

    const firstName = params.firstName || 'Unknown';
    const lastName = params.lastName || 'Candidate';
    const email = params.email || '';
    const phone = params.phone || '';
    const jurisdiction = params.jurisdiction || '';
    const specType = params.specType || '';
    const checklistSummary = params.checklistSummary || '';

    const candidateFolder = getOrCreateCandidateFolder(firstName, lastName);

    // Save each uploaded file and collect links
    const fileLinks = [];
    for (const key in files) {
      if (!key.startsWith('file_')) continue;
      const blob = files[key];
      if (!blob || blob.getBytes().length === 0) continue;
      const driveFile = candidateFolder.createFile(blob);
      const docLabel = key.replace('file_', '');
      fileLinks.push(`${docLabel}: ${driveFile.getUrl()}`);
    }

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
