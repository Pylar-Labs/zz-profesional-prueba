// Decisiones de la analítica, sin DOM: elección guardada, qué scripts cargar y qué cookies caducar.
export const CONSENT_KEY = "cookie-consent";
export type Choice = "accepted" | "rejected";
export interface AnalyticsIds {
  ga4Id?: string;
  metaPixelId?: string;
}
// Una función y no el objeto: con las cookies bloqueadas, el propio acceso a `localStorage` lanza.
type GetStorage = () => Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function readChoice(storage: GetStorage): Choice | null {
  try {
    const value = storage().getItem(CONSENT_KEY);
    return value === "accepted" || value === "rejected" ? value : null;
  } catch {
    return null;
  }
}

export function saveChoice(storage: GetStorage, choice: Choice): void {
  try {
    storage().setItem(CONSENT_KEY, choice);
  } catch {
    // Sin poder escribir queda sin elección: que no sobreviva una anterior (un rechazo no puede dejar "accepted").
    try {
      storage().removeItem(CONSENT_KEY);
    } catch {
      // Sin almacenamiento no hay nada que borrar.
    }
  }
}

export function scriptUrls(choice: Choice | null, ids: AnalyticsIds): { ga4?: string; meta?: string } {
  if (choice !== "accepted") return {};
  return {
    ...(ids.ga4Id && { ga4: `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ids.ga4Id)}` }),
    ...(ids.metaPixelId && { meta: "https://connect.facebook.net/en_US/fbevents.js" }),
  };
}

// Valores para asignar a `document.cookie`. GA y Meta las ponen en el dominio superior que admita el navegador,
// así que se caduca cada una sin dominio y en todos los sufijos del host.
export function cookieExpirations(cookies: string, hostname: string): string[] {
  const labels = hostname.split(".");
  const domains = ["", ...labels.slice(0, -1).map((_, i) => `; domain=${labels.slice(i).join(".")}`)];
  return cookies
    .split(";")
    .map((cookie) => cookie.split("=")[0].trim())
    .filter((name) => /^(_ga|_fbp$|_fbc$)/.test(name))
    .flatMap((name) => domains.map((domain) => `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`));
}
