// -----------------------------------------------------------------------------
// Email notifications via Resend.
//
// Written to fail *silently* when RESEND_API_KEY is unset — the app must still
// work in development and in demos where a live email provider isn't
// configured. The Booking APIs deliberately swallow errors from these
// functions (see `.catch(() => undefined)` at call sites) so a mail failure
// never breaks a booking.
// -----------------------------------------------------------------------------

const RESEND_API = "https://api.resend.com/emails";

function fromAddress(): string {
  return process.env.EMAIL_FROM ?? "Haircon <bookings@haircon.example>";
}

async function send({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    // Dev / demo mode — log and move on.
    console.log(`[email:skipped] to=${to} subject="${subject}"`);
    return;
  }
  try {
    const res = await fetch(RESEND_API, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: fromAddress(), to, subject, html }),
    });
    if (!res.ok) {
      const text = await res.text();
      console.warn(`[email:failed] to=${to} status=${res.status} body=${text}`);
    }
  } catch (e) {
    console.warn(`[email:error] to=${to}`, e);
  }
}

interface BookingEmailInput {
  to: string;
  customerName: string;
  serviceName: string;
  stylistName: string;
  startTime: Date;
}

export async function sendBookingCreated(input: BookingEmailInput) {
  const when = input.startTime.toLocaleString();
  return send({
    to: input.to,
    subject: `Your Haircon booking is pending — ${input.serviceName}`,
    html: shell(`
      <h2>Booking received</h2>
      <p>Hi ${escape(input.customerName)},</p>
      <p>We've received your booking for <strong>${escape(input.serviceName)}</strong>
      with <strong>${escape(input.stylistName)}</strong> on <strong>${escape(when)}</strong>.</p>
      <p>If a deposit is required, please pay it from your Haircon dashboard —
      the booking is only fully confirmed once the deposit is received.</p>
    `),
  });
}

export async function sendBookingConfirmed(input: BookingEmailInput) {
  const when = input.startTime.toLocaleString();
  return send({
    to: input.to,
    subject: `Confirmed: your Haircon booking on ${when}`,
    html: shell(`
      <h2>Confirmed — see you soon</h2>
      <p>Hi ${escape(input.customerName)},</p>
      <p>Your booking for <strong>${escape(input.serviceName)}</strong>
      with <strong>${escape(input.stylistName)}</strong> is now confirmed for
      <strong>${escape(when)}</strong>.</p>
      <p>If you need to cancel, please do so from your dashboard — repeated
      no-shows will require a deposit for future bookings.</p>
    `),
  });
}

export async function sendBookingCancelled(input: BookingEmailInput) {
  const when = input.startTime.toLocaleString();
  return send({
    to: input.to,
    subject: `Cancelled: your Haircon booking on ${when}`,
    html: shell(`
      <h2>Booking cancelled</h2>
      <p>Hi ${escape(input.customerName)},</p>
      <p>Your booking for <strong>${escape(input.serviceName)}</strong>
      with <strong>${escape(input.stylistName)}</strong> on
      <strong>${escape(when)}</strong> has been cancelled.</p>
    `),
  });
}

function shell(inner: string): string {
  return `<!DOCTYPE html><html><body style="font-family: system-ui, sans-serif; color:#552e1c; line-height:1.5;">
    <div style="max-width:520px; margin:0 auto; padding:24px;">
      <h1 style="color:#a45525; margin:0 0 16px;">Haircon</h1>
      ${inner}
      <hr style="margin-top:24px; border:none; border-top:1px solid #f2c9a3;" />
      <p style="font-size:12px; color:#834321;">Sent automatically. Reply to this email if anything looks wrong.</p>
    </div>
  </body></html>`;
}

function escape(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    c === "&"
      ? "&amp;"
      : c === "<"
        ? "&lt;"
        : c === ">"
          ? "&gt;"
          : c === '"'
            ? "&quot;"
            : "&#39;",
  );
}
