const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');
const sheets = require('@googleapis/sheets');
const { GoogleAuth } = require('google-auth-library');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend requests
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173', process.env.FRONTEND_URL].filter(Boolean),
  methods: ['POST', 'GET', 'OPTIONS'],
  credentials: true
}));

app.use(express.json());

// Heartbeat check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'UP', timestamp: new Date() });
});

/**
 * Appends the contact information to Google Sheets.
 * Supports Option A (Apps Script Web App) or Option B (Service Account API).
 */
async function appendToGoogleSheet(name, email, subject, message) {
  const timestamp = new Date().toISOString();

  // Option A: Google Apps Script Web App
  if (process.env.GOOGLE_SHEETS_WEBAPP_URL) {
    console.log('[Google Sheets] Appending via Apps Script Web App...');
    try {
      const response = await fetch(process.env.GOOGLE_SHEETS_WEBAPP_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name, email, subject, message, timestamp })
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`Apps Script responded with status ${response.status}: ${text}`);
      }
      console.log('[Google Sheets] Successfully recorded via Apps Script.');
      return true;
    } catch (error) {
      console.error('[Google Sheets Error] Apps Script submission failed:', error.message);
      throw error;
    }
  }

  // Option B: Google Cloud Service Account API
  if (process.env.GOOGLE_SPREADSHEET_ID && process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_PRIVATE_KEY) {
    console.log('[Google Sheets] Appending via Service Account API...');
    try {
      const privateKey = process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n');
      
      const auth = new GoogleAuth({
        credentials: {
          client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
          private_key: privateKey,
        },
        scopes: ['https://www.googleapis.com/auth/spreadsheets'],
      });

      const sheetsClient = sheets.sheets({ version: 'v4', auth });
      const spreadsheetId = process.env.GOOGLE_SPREADSHEET_ID;
      const range = process.env.GOOGLE_SHEET_NAME || 'Sheet1!A:E';

      await sheetsClient.spreadsheets.values.append({
        spreadsheetId,
        range,
        valueInputOption: 'USER_ENTERED',
        requestBody: {
          values: [[name, email, subject, message, timestamp]],
        },
      });

      console.log('[Google Sheets] Successfully recorded via Service Account.');
      return true;
    } catch (error) {
      console.error('[Google Sheets Error] Service Account direct write failed:', error.message);
      throw error;
    }
  }

  console.warn('[Google Sheets Warning] Google Sheets credentials are not configured.');
  return false;
}

// Contact endpoint
app.post('/api/contact', async (req, res) => {
  const { name, email, subject, message } = req.body;

  if (!name || !email || !subject || !message) {
    return res.status(400).json({ message: 'All fields are required.' });
  }

  console.log(`[Form Submission] Name: ${name}, Email: ${email}, Subject: ${subject}`);
  console.log(`Message: ${message}`);

  let sheetsRecorded = false;
  let sheetsErrorMsg = null;
  const isSheetsConfigured = process.env.GOOGLE_SHEETS_WEBAPP_URL || 
                             (process.env.GOOGLE_SPREADSHEET_ID && process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_PRIVATE_KEY);

  if (isSheetsConfigured) {
    try {
      sheetsRecorded = await appendToGoogleSheet(name, email, subject, message);
    } catch (err) {
      sheetsErrorMsg = err.message;
    }
  }

  // Check if SMTP is configured
  const hasSMTPConfig = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS;

  if (!hasSMTPConfig) {
    console.warn('[Warning] SMTP credentials are not configured. Logging contact message instead.');
    
    if (isSheetsConfigured && !sheetsRecorded) {
      return res.status(500).json({ 
        message: `Failed to save inquiry to database: ${sheetsErrorMsg}` 
      });
    }

    return res.status(200).json({
      message: sheetsRecorded
        ? 'Message recorded successfully in Google Sheets.'
        : 'Message processed successfully (Development/Mock Mode). Set up environment variables to receive actual emails.',
      mocked: !sheetsRecorded
    });
  }

  // Create transporter
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  try {
    // Send email to owner
    await transporter.sendMail({
      from: `"${name}" <${email}>`,
      to: process.env.RECEIVER_EMAIL || 'apoorvanidagundi12@gmail.com',
      subject: `[Portfolio Inquiry] ${subject}`,
      text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
      html: `
        <h3>New Contact Form Submission</h3>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Subject:</strong> ${subject}</p>
        <br/>
        <p><strong>Message:</strong></p>
        <p style="white-space: pre-wrap;">${message}</p>
      `,
    });

    res.status(200).json({ 
      message: sheetsRecorded 
        ? 'Message sent and recorded in Google Sheets successfully.' 
        : 'Message sent successfully.' 
    });
  } catch (error) {
    console.error('[Mail Error] Failed to send email:', error);
    
    if (sheetsRecorded) {
      return res.status(200).json({
        message: 'Message was recorded in Google Sheets, but email notification failed.'
      });
    }

    res.status(500).json({ message: 'Mail delivery failure. Please try contacting via email directly.' });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`[Server] Portfolio backend running on port ${PORT}`);
});
