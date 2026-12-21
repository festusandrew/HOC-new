import { env } from '../config/env.js';
import { serviceUnavailable } from '../utils/errors.js';

const BREVO_API = 'https://api.brevo.com/v3';
const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

function emailShell(title, bodyHtml) {
  return `<!doctype html><html><body style="margin:0;padding:0;background:#f5f5f5;font-family:Helvetica,Arial,sans-serif;color:#111111">
    <div style="max-width:600px;margin:24px auto;background:#ffffff;border:1px solid #e5e5e5">
      <div style="padding:24px 32px;border-bottom:1px solid #e5e5e5;background:#ffffff">
        <strong style="letter-spacing:0.14em;font-size:15px;color:#0c2848">HOUSE OF <span style="color:#e04a2b">COLORS</span></strong>
      </div>
      <div style="padding:32px">
        <h1 style="margin:0 0 16px;font-size:24px;line-height:1.2;color:#111111">${escapeHtml(title)}</h1>
        ${bodyHtml}
      </div>
      <div style="padding:20px 32px;background:#f5f5f5;font-size:12px;color:#595959">
        House of Colors · Lagos, Nigeria · This is a transactional email from ${env.brevo.senderEmail}.
      </div>
    </div>
  </body></html>`;
}

export async function sendEmail({ to, toName = '', subject, htmlContent }) {
  if (!env.brevo.configured) {
    console.log(`[Brevo:DEMO] Would send "${subject}" -> ${to}`);
    return { mode: 'demo', sent: true };
  }

  const res = await fetch(`${BREVO_API}/smtp/email`, {
    method: 'POST',
    headers: {
      'api-key': env.brevo.apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { name: env.brevo.senderName, email: env.brevo.senderEmail },
      to: [{ email: to, name: toName || to }],
      subject,
      htmlContent,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error('[Brevo] Send email failed:', res.status, errText);
    if (env.isProd) throw serviceUnavailable('The transactional email provider could not send the message.');
    return { mode: 'live', sent: false, error: errText };
  }
  const data = await res.json();
  return { mode: 'live', sent: true, messageId: data.messageId };
}

export async function syncNewsletterContact({ email, preferences = [], unsubscribe = false }) {
  if (!env.brevo.configured) {
    console.log(`[Brevo:DEMO] Would ${unsubscribe ? 'unsubscribe' : 'sync'} contact ${email}`);
    return { mode: 'demo', contactId: null };
  }

  if (unsubscribe) {
    const res = await fetch(`${BREVO_API}/contacts/${encodeURIComponent(email)}`, {
      method: 'PUT',
      headers: { 'api-key': env.brevo.apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ emailBlacklisted: true }),
    });
    if (!res.ok && res.status !== 404) {
      throw serviceUnavailable('The newsletter provider could not unsubscribe this address.');
    }
    return { mode: 'live', ok: res.ok };
  }

  const body = {
    email,
    updateEnabled: true,
    attributes: { PREFERENCES: preferences.join(', ') },
    emailBlacklisted: false,
  };
  if (env.brevo.newsletterListId) body.listIds = [env.brevo.newsletterListId];

  const res = await fetch(`${BREVO_API}/contacts`, {
    method: 'POST',
    headers: { 'api-key': env.brevo.apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = res.status !== 204 ? await res.json().catch(() => ({})) : {};
  if (!res.ok) {
    if (env.isProd) throw serviceUnavailable('The newsletter provider could not subscribe this address.');
    console.error('[Brevo] Contact sync failed:', res.status, data);
  }
  return { mode: 'live', ok: res.ok, contactId: data?.id || null };
}

export const sendWelcomeEmail = (user) =>
  sendEmail({
    to: user.email,
    toName: user.name,
    subject: 'Welcome to House of Colors',
    htmlContent: emailShell(
      `Welcome, ${user.name}.`,
      `<p style="line-height:1.6">Your House of Colors account is ready. Explore new arrivals, save favorites, and check out faster on your next visit.</p>
       <p style="margin-top:24px"><a href="${env.clientUrl}/#shop" style="display:inline-block;padding:12px 24px;border-radius:30px;background:#111111;color:#ffffff;text-decoration:none;font-weight:600">Shop the Collection</a></p>`
    ),
  });

export const sendPasswordResetEmail = (user, resetToken) => {
  const link = `${env.clientUrl}/#reset-password=${encodeURIComponent(resetToken)}`;
  return sendEmail({
    to: user.email,
    toName: user.name,
    subject: 'Reset your House of Colors password',
    htmlContent: emailShell(
      'Reset your password',
      `<p style="line-height:1.6">Click below to set a new password. This link expires in 30 minutes.</p>
       <p style="margin-top:24px"><a href="${link}" style="display:inline-block;padding:12px 24px;border-radius:30px;background:#111111;color:#ffffff;text-decoration:none;font-weight:600">Reset Password</a></p>
       <p style="margin-top:20px;font-size:13px;color:#595959">If you didn't request this, you can safely ignore this email.</p>`
    ),
  });
};

export const sendOrderConfirmationEmail = (order) => {
  const rows = order.items
    .map(
      (i) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #eee">${escapeHtml(i.name)} (${escapeHtml(i.size)}) × ${Number(i.quantity)}</td><td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right">₦${Number(
          i.lineTotal
        ).toLocaleString('en-NG')}</td></tr>`
    )
    .join('');

  return sendEmail({
    to: order.customerEmail,
    toName: order.customerName,
    subject: `Order Confirmed — ${order.orderNumber}`,
    htmlContent: emailShell(
      `Thank you for your order, ${order.customerName}.`,
      `<p style="line-height:1.6">Order <strong>${escapeHtml(order.orderNumber)}</strong> is confirmed and being prepared at our Lagos studio.</p>
       <table style="width:100%;border-collapse:collapse;margin:20px 0;font-size:14px">${rows}
         <tr><td style="padding:10px 0;font-weight:700">Total Paid</td><td style="padding:10px 0;text-align:right;font-weight:700">₦${Number(
           order.total
         ).toLocaleString('en-NG')}</td></tr>
       </table>
       <p style="font-size:13px;color:#595959">Shipping to: ${escapeHtml(order.shippingAddress.street)}, ${escapeHtml(order.shippingAddress.city)}, ${escapeHtml(order.shippingAddress.state)}</p>`
    ),
  });
};

export const sendOrderStatusEmail = (order) =>
  sendEmail({
    to: order.customerEmail,
    toName: order.customerName,
    subject: `Order Update — ${order.orderNumber} is now ${order.orderStatus}`,
    htmlContent: emailShell(
      `Your order is ${order.orderStatus}`,
      `<p style="line-height:1.6">Order <strong>${escapeHtml(order.orderNumber)}</strong> status has been updated to <strong>${escapeHtml(order.orderStatus)}</strong>.</p>
       ${order.trackingNumber ? `<p style="line-height:1.6">Tracking number: <strong>${escapeHtml(order.trackingNumber)}</strong></p>` : ''}
       <p style="margin-top:20px"><a href="${env.clientUrl}/#account" style="display:inline-block;padding:12px 24px;border-radius:30px;background:#111111;color:#ffffff;text-decoration:none;font-weight:600">View Order</a></p>`
    ),
  });

export const sendContactNotificationEmail = (msg) =>
  sendEmail({
    to: env.brevo.adminNotifyEmail,
    subject: `[Contact] ${msg.subject} — ${msg.name}`,
    htmlContent: emailShell(
      'New Contact Inquiry',
      `<p><strong>From:</strong> ${escapeHtml(msg.name)} (${escapeHtml(msg.email)})</p>
       ${msg.orderNumber ? `<p><strong>Order:</strong> ${escapeHtml(msg.orderNumber)}</p>` : ''}
       <p style="white-space:pre-line;line-height:1.6">${escapeHtml(msg.message)}</p>`
    ),
  });
