// Email is not wired to a provider yet. Messages are written to the server log
// so the purchase path can be tested. Swap the body of sendEmail for your
// provider's API (Resend, Postmark, SES, ...) before launch.
export type Email = { to: string; subject: string; text: string };

export async function sendEmail(msg: Email): Promise<void> {
  console.log(`\n[email:not-sent] To: ${msg.to}\nSubject: ${msg.subject}\n${msg.text}\n`);
}
