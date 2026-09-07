const cron = require('node-cron');
const nodemailer = require('nodemailer');
const db = require('../config/db');

function createTransporter() {
  const {
    SMTP_HOST,
    SMTP_PORT,
    SMTP_SECURE,
    SMTP_USER,
    SMTP_PASS
  } = process.env;

  if (
    !SMTP_HOST ||
    !SMTP_PORT ||
    !SMTP_USER ||
    !SMTP_PASS
  ) {
    return null;
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: SMTP_SECURE === 'true',
    auth: {
      user: SMTP_USER.trim(),
      pass: SMTP_PASS.trim()
    }
  });
}

function formatDate(dateValue) {
  if (!dateValue) {
    return 'Not specified';
  }

  return new Date(dateValue).toLocaleDateString(
    'en-GB',
    {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }
  );
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

async function verifyEmailConfiguration() {
  const transporter = createTransporter();

  if (!transporter) {
    console.error(
      'SMTP configuration is incomplete. Check SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS in .env.'
    );

    return false;
  }

  try {
    await transporter.verify();

    console.log(
      'SMTP configuration verified successfully.'
    );

    return true;
  } catch (error) {
    console.error(
      'SMTP verification failed:',
      error.message
    );

    return false;
  }
}

async function getExpiringConventions() {
  const [rows] = await db.execute(`
    SELECT
      c.id,
      c.title,
      c.partner_name,
      c.end_date,
      d.name AS domain_name
    FROM conventions c
    LEFT JOIN domains d
      ON d.id = c.domain_id
    WHERE c.is_archived = 0
      AND c.end_date >= CURDATE()
      AND c.end_date <= DATE_ADD(
        CURDATE(),
        INTERVAL 30 DAY
      )
    ORDER BY c.end_date ASC, c.title ASC
  `);

  return rows;
}

async function getAdminUsers() {
  const [rows] = await db.execute(`
    SELECT
      id,
      name,
      email
    FROM users
    WHERE role = 'admin'
      AND email IS NOT NULL
      AND email <> ''
  `);

  return rows;
}

async function inAppNotificationExists(conventionId) {
  const [rows] = await db.execute(
    `
      SELECT id
      FROM notifications
      WHERE convention_id = ?
        AND trigger_date = CURDATE()
        AND channel = 'in_app'
      LIMIT 1
    `,
    [conventionId]
  );

  return rows.length > 0;
}

/*
  One email reminder per convention.

  This looks for any prior successful email notification
  for the convention, regardless of the date it was sent.
*/
async function emailNotificationExists(conventionId) {
  const [rows] = await db.execute(
    `
      SELECT id
      FROM notifications
      WHERE convention_id = ?
        AND channel = 'email'
      LIMIT 1
    `,
    [conventionId]
  );

  return rows.length > 0;
}

async function createInAppNotification(conventionId) {
  await db.execute(
    `
      INSERT INTO notifications
        (
          convention_id,
          trigger_date,
          sent_at,
          channel
        )
      VALUES
        (?, CURDATE(), NULL, 'in_app')
    `,
    [conventionId]
  );
}

async function createEmailNotification(conventionId) {
  await db.execute(
    `
      INSERT INTO notifications
        (
          convention_id,
          trigger_date,
          sent_at,
          channel
        )
      VALUES
        (?, CURDATE(), NOW(), 'email')
    `,
    [conventionId]
  );
}

function buildEmailHtml(adminName, convention) {
  const safeAdminName = escapeHtml(
    adminName || 'Administrator'
  );

  const title = escapeHtml(
    convention.title || 'Untitled convention'
  );

  const organization = escapeHtml(
    convention.partner_name || 'Not specified'
  );

  const domain = escapeHtml(
    convention.domain_name || 'Not specified'
  );

  const expirationDate = formatDate(
    convention.end_date
  );

  return `
    <div
      style="
        max-width: 650px;
        color: #243b53;
        font-family: Arial, Helvetica, sans-serif;
        line-height: 1.6;
      "
    >
      <h2 style="color: #102a43;">
        Convention expiration reminder
      </h2>

      <p>Hello ${safeAdminName},</p>

      <p>
        The following convention expires within the next
        <strong>30 days</strong>.
      </p>

      <table
        cellpadding="10"
        cellspacing="0"
        style="
          width: 100%;
          border: 1px solid #cbd5e1;
          border-collapse: collapse;
        "
      >
        <tr>
          <td
            style="
              width: 35%;
              border: 1px solid #cbd5e1;
              background: #f7f9fc;
              font-weight: bold;
            "
          >
            Convention
          </td>

          <td style="border: 1px solid #cbd5e1;">
            ${title}
          </td>
        </tr>

        <tr>
          <td
            style="
              border: 1px solid #cbd5e1;
              background: #f7f9fc;
              font-weight: bold;
            "
          >
            Organization
          </td>

          <td style="border: 1px solid #cbd5e1;">
            ${organization}
          </td>
        </tr>

        <tr>
          <td
            style="
              border: 1px solid #cbd5e1;
              background: #f7f9fc;
              font-weight: bold;
            "
          >
            Domain
          </td>

          <td style="border: 1px solid #cbd5e1;">
            ${domain}
          </td>
        </tr>

        <tr>
          <td
            style="
              border: 1px solid #cbd5e1;
              background: #f7f9fc;
              font-weight: bold;
            "
          >
            Expiration date
          </td>

          <td style="border: 1px solid #cbd5e1;">
            ${expirationDate}
          </td>
        </tr>
      </table>

      <p>
        Please review this convention in NAU Convention Manager.
      </p>
    </div>
  `;
}

async function sendDeadlineEmails(
  transporter,
  admins,
  convention
) {
  if (!admins.length) {
    console.warn(
      'Deadline email skipped: no admin users with valid email addresses.'
    );

    return false;
  }

  const title =
    convention.title || 'Untitled convention';

  const expirationDate = formatDate(
    convention.end_date
  );

  const subject =
    `Reminder: ${title} expires on ${expirationDate}`;

  for (const admin of admins) {
    await transporter.sendMail({
      from:
        process.env.MAIL_FROM ||
        process.env.SMTP_USER,
      to: admin.email,
      subject,
      html: buildEmailHtml(
        admin.name,
        convention
      )
    });
  }

  return true;
}

async function checkUpcomingDeadlines() {
  try {
    const transporter = createTransporter();

    if (!transporter) {
      console.warn(
        'SMTP is not configured. In-app deadline notifications will be created, but no emails will be sent.'
      );
    }

    const conventions =
      await getExpiringConventions();

    if (!conventions.length) {
      console.log(
        'Deadline checker completed. No active conventions expire within the next 30 days.'
      );

      return;
    }

    const admins = transporter
      ? await getAdminUsers()
      : [];

    let inAppCreated = 0;
    let emailNotificationsCreated = 0;
    let emailNotificationsSkipped = 0;

    for (const convention of conventions) {
      const hasInAppNotification =
        await inAppNotificationExists(
          convention.id
        );

      if (!hasInAppNotification) {
        await createInAppNotification(
          convention.id
        );

        inAppCreated += 1;
      }

      if (!transporter) {
        continue;
      }

      const hasEmailNotification =
        await emailNotificationExists(
          convention.id
        );

      if (hasEmailNotification) {
        emailNotificationsSkipped += 1;
        continue;
      }

      try {
        const emailSent = await sendDeadlineEmails(
          transporter,
          admins,
          convention
        );

        if (emailSent) {
          await createEmailNotification(
            convention.id
          );

          emailNotificationsCreated += 1;
        }
      } catch (emailError) {
        console.error(
          `Deadline email failed for convention ID ${convention.id}:`,
          emailError.message
        );
      }
    }

    console.log(
      `Deadline checker completed. In-app created: ${inAppCreated}. Email notifications created: ${emailNotificationsCreated}. Existing email reminders skipped: ${emailNotificationsSkipped}.`
    );
  } catch (error) {
    console.error(
      'Deadline checker error:',
      error
    );
  }
}

function startDeadlineChecker() {
  cron.schedule(
    '0 0 * * *',
    checkUpcomingDeadlines,
    {
      timezone: 'Africa/Tunis'
    }
  );

  console.log(
    'Deadline checker scheduled to run daily at midnight.'
  );
}

module.exports = {
  checkUpcomingDeadlines,
  startDeadlineChecker,
  verifyEmailConfiguration
};