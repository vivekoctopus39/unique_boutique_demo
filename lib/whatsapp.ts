/** wa.me deep link for a WhatsApp number, with an optional prefilled message. */
export function buildWhatsappLink(number: string, message?: string): string {
  const digits = number.replace(/[^0-9]/g, "");
  return message
    ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
    : `https://wa.me/${digits}`;
}
