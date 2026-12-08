/**
 * Star & Sky Spa booking endpoint
 *
 * 1. Replace SPREADSHEET_ID with the ID from the Google Sheets URL.
 * 2. Replace OWNER_EMAIL with the email address that should receive bookings.
 * 3. Deploy as a Web app: Execute as "Me", access "Anyone".
 */

const SPREADSHEET_ID = "PASTE_YOUR_GOOGLE_SHEET_ID_HERE";
const OWNER_EMAIL = "PASTE_SPA_OWNER_EMAIL_HERE";
const SHEET_NAME = "Bookings";

function doPost(e) {
  const lock = LockService.getScriptLock();

  try {
    lock.waitLock(15000);

    if (!e || !e.parameter) {
      throw new Error("No booking data was received.");
    }

    const data = e.parameter;

    const name = String(data.name || "").trim();
    const email = String(data.email || "").trim();
    const phone = String(data.phone || "").trim();
    const date = String(data.date || "").trim();
    const time = String(data.time || "").trim();
    const service = String(data.service || "").trim();
    const message = String(data.message || "").trim();

    if (!name || !phone || !date || !time || !service) {
      throw new Error("Please provide name, phone, date, time and service.");
    }

    if (SPREADSHEET_ID === "PASTE_YOUR_GOOGLE_SHEET_ID_HERE") {
      throw new Error("Configure SPREADSHEET_ID in Apps Script.");
    }

    if (OWNER_EMAIL === "PASTE_SPA_OWNER_EMAIL_HERE" ||
        !OWNER_EMAIL.includes("@")) {
      throw new Error("Configure OWNER_EMAIL in Apps Script.");
    }

    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = spreadsheet.getSheetByName(SHEET_NAME);

    if (!sheet) {
      sheet = spreadsheet.insertSheet(SHEET_NAME);
    }

    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        "Booking ID",
        "Submitted At",
        "Full Name",
        "Email",
        "Mobile Number",
        "Preferred Date",
        "Preferred Time",
        "Service",
        "Special Requests",
        "Status"
      ]);
      sheet.setFrozenRows(1);
    }

    const bookingId = "SSS-" + Utilities.getUuid().slice(0, 8).toUpperCase();
    const submittedAt = new Date();

    // Prefix phone with apostrophe to preserve leading zeros / plus signs.
    sheet.appendRow([
      bookingId,
      submittedAt,
      safeCell(name),
      safeCell(email),
      "'" + phone,
      safeCell(date),
      safeCell(time),
      safeCell(service),
      safeCell(message),
      "New"
    ]);

    const subject = "New Spa Booking Request - " + bookingId;
    const body =
      "A new booking request was received from the Star & Sky Spa website.\n\n" +
      "Booking ID: " + bookingId + "\n" +
      "Submitted: " + submittedAt + "\n\n" +
      "CUSTOMER DETAILS\n" +
      "Name: " + name + "\n" +
      "Email: " + (email || "Not provided") + "\n" +
      "Mobile: " + phone + "\n\n" +
      "APPOINTMENT DETAILS\n" +
      "Preferred date: " + date + "\n" +
      "Preferred time: " + time + "\n" +
      "Service: " + service + "\n\n" +
      "SPECIAL REQUESTS\n" + (message || "None") + "\n\n" +
      "Please contact the customer to confirm the appointment.";

    MailApp.sendEmail({
      to: OWNER_EMAIL,
      subject: subject,
      body: body,
      name: "Star & Sky Spa Booking"
    });

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        bookingId: bookingId,
        message: "Booking saved and email notification sent."
      }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    console.error("Booking error: " + error.message);

    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        message: error.message
      }))
      .setMimeType(ContentService.MimeType.JSON);

  } finally {
    if (lock.hasLock()) {
      lock.releaseLock();
    }
  }
}

/**
 * Prevent spreadsheet formula injection from customer-entered text.
 */
function safeCell(value) {
  const text = String(value || "");
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}
