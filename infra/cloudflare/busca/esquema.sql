-- Contadores do freio da busca do site (site/functions/api/busca.js), em chamadas a Shopee no site todo: 96 por minuto,
-- 800 por hora e 8000 por dia. Aqui nao entra nada de visitante, nem hash: isso fica so na memoria e no cache.
-- O banco (D1) se liga ao projeto do Cloudflare Pages com o nome BUSCA_DB. "expira" e em milissegundos; a funcao apaga
-- a linha vencida.
CREATE TABLE IF NOT EXISTS busca_conta (
  chave TEXT PRIMARY KEY,
  n INTEGER NOT NULL,
  expira INTEGER NOT NULL
);
