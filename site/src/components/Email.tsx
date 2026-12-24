import { SITE } from "@/data/site";

/**
 * E-mail de contato como texto da página. O Cloudflare troca todo e-mail do HTML por "[email protected]" com um link
 * para /cdn-cgi/l/email-protection, que o Google rastreia e recebe 404 (HOSPEDAGEM.md da fábrica, 24/11/2026). Os
 * comentários email_off são o jeito documentado de deixar um e-mail de fora, sem mudar a configuração da zona.
 */
export default function Email() {
  return <span dangerouslySetInnerHTML={{ __html: `<!--email_off-->${SITE.email}<!--/email_off-->` }} />;
}
