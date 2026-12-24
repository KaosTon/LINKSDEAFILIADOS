/**
 * JSON para <script type="application/ld+json">. O JSON.stringify puro deixa
 * "</script>" passar: um título, pergunta de FAQ ou bio com isso fecharia o
 * bloco e o resto viraria HTML na página exportada. Escapar "<" mantém o JSON
 * válido para o Google e o bloco fechado só onde deve. Veio do EvolProt
 * (16/11/2026).
 */
export function jsonLd(dado: unknown): { __html: string } {
  return { __html: JSON.stringify(dado).replace(/</g, "\\u003c") };
}
