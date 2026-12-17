const nodemailer = require('nodemailer');
const { generateQrBuffer } = require('./qr');

const createTransporter = () => {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

const sendTicketEmail = async ({ user, event, tickets }) => {
  const transporter = createTransporter();
  if (!transporter) {
    console.log(`[Mailer] SMTP not configured. Skipping email to ${user.email} for ${tickets.length} ticket(s).`);
    return { skipped: true };
  }

  const attachments = await Promise.all(
    tickets.map(async (t, idx) => ({
      filename: `SKIPS-Ticket-${t.ticketId.slice(0, 8)}.png`,
      content: await generateQrBuffer(t.qrToken),
      cid: `qr_${idx}@skips`,
    }))
  );

  const ticketBlocks = tickets
    .map(
      (t, idx) => `
      <div style="border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin:12px 0;background:#ffffff;text-align:center;">
        <p style="margin:0 0 8px;font-weight:700;color:#1B2A5C;">Ticket #${idx + 1} (${t.ticketType})</p>
        <img src="cid:qr_${idx}@skips" alt="QR Code" style="width:180px;height:180px;" />
        <p style="margin:8px 0 0;font-size:12px;color:#555;font-family:monospace;">ID: ${t.ticketId}</p>
      </div>`
    )
    .join('');

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;background:#F7F8FC;padding:24px;border-radius:12px;">
      <div style="background:#1B2A5C;color:#fff;padding:20px;border-radius:10px;text-align:center;">
        <h2 style="margin:0;">SKIPS Events Portal</h2>
        <p style="margin:4px 0 0;color:#D4A017;font-size:13px;">SKIPS University, Ahmedabad</p>
      </div>
      <div style="padding:20px 8px;">
        <p>Hi <strong>${user.name}</strong>,</p>
        <p>Your registration for <strong>${event.title}</strong> is confirmed!</p>
        <p style="font-size:14px;color:#333;">
          <strong>Date:</strong> ${event.date} &bull; <strong>Time:</strong> ${event.time}<br/>
          <strong>Venue:</strong> ${event.venue}
        </p>
        ${ticketBlocks}
        <p style="font-size:12px;color:#666;margin-top:16px;">Please present this QR code at the event gate for entry. Each QR is valid for one-time entry only.</p>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: user.email,
    subject: `Your Ticket(s) for ${event.title} - SKIPS University`,
    html,
    attachments,
  });

  return { sent: true };
};

module.exports = { sendTicketEmail };
