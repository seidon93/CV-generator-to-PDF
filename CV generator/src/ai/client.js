// Společné nastavení Claude API pro import, přizpůsobení životopisu a hledání práce
import Anthropic, {
  AuthenticationError, PermissionDeniedError, RateLimitError, BadRequestError,
  PaymentRequiredError, APIConnectionError, APIError,
} from '@anthropic-ai/sdk';

export const MODEL = 'claude-opus-5-5';
export const AI_DEFAULTS = { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' };
export const createClient = (apiKey) => new Anthropic({ apiKey, dangerouslyAllowBrowser: true });

export const friendlyError = (err) => {
  if (err instanceof AuthenticationError) return 'API klíč je neplatný. Zkontrolujte ho prosím.';
  if (err instanceof PermissionDeniedError) return 'Tento API klíč nemá oprávnění k modelu Claude.';
  if (err instanceof PaymentRequiredError) return 'Na účtu Claude Console nejsou kredity. Dobijte je v sekci Billing.';
  if (err instanceof RateLimitError) return 'Příliš mnoho požadavků na Claude API. Zkuste to za chvíli znovu.';
  if (err instanceof BadRequestError) {
    if (/credit balance/i.test(err.message)) return 'Na účtu Claude Console nejsou kredity. Dobijte je v sekci Billing.';
    return `Claude API požadavek odmítlo: ${err.message}`;
  }
  if (err instanceof APIConnectionError) return 'Nepodařilo se spojit s Claude API. Zkontrolujte připojení k internetu.';
  if (err instanceof APIError) return `Chyba Claude API (${err.status}): ${err.message}`;
  return err.message || 'Neznámá chyba při rozpoznávání pomocí AI.';
};
