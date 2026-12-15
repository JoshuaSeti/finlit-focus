export function explicitRecipients(emails: string, isValid: (email: string) => boolean) {
  const requested = emails.split(/[\s,;]+/).map((email) => email.trim()).filter(Boolean);
  return {
    invalid: requested.filter((email) => !isValid(email)),
    recipients: [...new Set(requested.map((email) => email.toLowerCase()))],
  };
}