// Arma el mensaje de WhatsApp del formulario de contacto: el saludo y un "Etiqueta: valor" por cada campo escrito.
type Fields = "name" | "email" | "subject" | "message";

export function buildFormMessage(greeting: string, labels: Record<Fields, string>, values: Record<Fields, string>): string {
  const details = (["name", "email", "subject", "message"] as const)
    .filter((key) => values[key].trim() !== "")
    .map((key) => `${labels[key]}: ${values[key].trim()}`);
  return [greeting, ...(details.length ? ["", ...details] : [])].join("\n");
}
