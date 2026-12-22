export const MIN_PASSWORD = 10;
const MESSAGES: Record<string, string> = {
  invalid_credentials: "E-mail ou senha incorretos.",
  email_not_confirmed: "Confirme seu e-mail primeiro. O link está na sua caixa de entrada.",
  over_email_send_rate_limit: "Muitos e-mails em pouco tempo. Tente de novo daqui a uma hora.",
  over_request_rate_limit: "Muitas tentativas. Espere alguns minutos.",
  email_address_not_authorized: "O envio de e-mails ainda não está liberado para este endereço.",
  email_address_invalid: "Confira o e-mail.",
  weak_password: "Escolha uma senha mais forte.",
  same_password: "A nova senha precisa ser diferente da atual.",
};
export const authMessage = (code?: string) => MESSAGES[code ?? ""] ?? "Não deu certo. Confira sua internet e tente de novo.";
