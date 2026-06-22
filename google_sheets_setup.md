# Google Sheets Setup Guide

This guide explains how to set up the Google Sheets database connection for your portfolio contact form.

---

## Option A: Google Apps Script Web App (Recommended & Simplest)

This method requires **no Google Cloud Platform (GCP) configurations** and is the easiest to set up.

### 1. Create your Google Sheet
1. Open [Google Sheets](https://sheets.google.com) and create a new blank spreadsheet.
2. Add the following headers to the first row (Row 1):
   - **Column A:** `Name`
   - **Column B:** `Email`
   - **Column C:** `Subject`
   - **Column D:** `Message`
   - **Column E:** `Timestamp`

### 2. Add the Apps Script Code
1. In the Google Sheets menu bar, go to **Extensions > Apps Script**.
2. Delete any default code in the editor and paste the following script:

```javascript
function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    
    // Append the row: Name, Email, Subject, Message, Timestamp
    sheet.appendRow([
      data.name,
      data.email,
      data.subject,
      data.message,
      data.timestamp || new Date().toISOString()
    ]);
    
    return ContentService.createTextOutput(JSON.stringify({
      status: 'success',
      message: 'Row appended successfully.'
    })).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      status: 'error',
      message: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}
```

3. Save the script (click the floppy disk icon or press `Ctrl + S`).

### 3. Deploy as a Web App
1. Click the **Deploy** button in the top right, then select **New deployment**.
2. Click the gear icon next to "Select type" and choose **Web app**.
3. Fill in the deployment details:
   - **Description:** Portfolio DB Connector
   - **Execute as:** Me (your email address)
   - **Who has access:** **Anyone** (This is crucial so your server can POST to it).
4. Click **Deploy**.
5. You will see an authorization prompt. Click **Authorize access**, log in with your Google account, click **Advanced**, and then click **Go to Untitled project (unsafe)** (Google shows a security warning because this is a custom script). Click **Allow**.
6. Copy the **Web app URL** generated (it will end in `/exec`).

### 4. Configure Server Environment
Paste the copied URL in your server's `.env` file:
```env
GOOGLE_SHEETS_WEBAPP_URL=https://script.google.com/macros/s/XXXXX/exec
```

---

## Option B: Google Cloud Service Account API (Direct Node.js API)

This approach uses official GCP Service Account credentials to authorize direct server-to-server writes.

### 1. Create a GCP Project and Service Account
1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project (e.g., `portfolio-sheets-db`).
3. Search for the **Google Sheets API** in the API Library and enable it.
4. Go to **IAM & Admin > Service Accounts**.
5. Click **Create Service Account**, give it a name, and proceed.
6. Click on the created service account, go to the **Keys** tab, click **Add Key > Create new key**, choose **JSON**, and click **Create**. Save the downloaded JSON file.

### 2. Share the Google Sheet
1. Create a Google Sheet and copy its **Spreadsheet ID** from the URL:
   `https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit`
2. Open the downloaded JSON key file and find the `"client_email"` value.
3. Click the **Share** button on your Google Sheet and share it with that `"client_email"` as an **Editor**.

### 3. Configure Server Environment
Open the downloaded JSON key file and transfer the values to your server's `.env` file:
```env
GOOGLE_SPREADSHEET_ID=your_copied_spreadsheet_id
GOOGLE_SERVICE_ACCOUNT_EMAIL=your-service-account@gcp-project.iam.gserviceaccount.com
# Keep the quotes around the private key so the newline (\n) characters are handled correctly
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQC7...\n-----END PRIVATE KEY-----\n"
GOOGLE_SHEET_NAME=Sheet1
```
