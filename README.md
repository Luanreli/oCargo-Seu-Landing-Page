# oCargoéSeu — Landing page

Site estático de apresentação do [oCargoéSeu](https://ocargoeseu.4clover.workers.dev/). Os botões de acesso levam ao sistema oficial.

- Endereço: https://ocargoeseu.pages.dev/
- Hospedagem: Cloudflare Pages (plano gratuito), sem framework e sem etapa de build.

## Estrutura

```
public/            o que é publicado
  index.html       página (SEO, Open Graph, Twitter Cards, JSON-LD)
  styles.css       estilos (tokens do design system do app)
  404.html         página de erro (noindex)
  _headers         cabeçalhos de segurança e cache do Cloudflare Pages
  robots.txt, sitemap.xml, llms.txt
  assets/          fonte Geist (self-hosted), ícones e imagem de compartilhamento
scripts/check.mjs  validação estática (links, arquivos, SEO, CSP)
wrangler.jsonc     configuração do Pages (pasta de saída: public)
```

## Comandos

```bash
npm test               # validação estática
npm run test:online    # + confere se os links do sistema respondem 200
npx wrangler pages dev # servidor local com os _headers do Pages
```

## Cloudflare Pages

Conectado ao GitHub (Workers & Pages → Create → Pages → Connect to Git):

| Campo | Valor |
|---|---|
| Nome do projeto | `ocargoeseu` |
| Branch de produção | `main` |
| Framework preset | None |
| Build command | `npm test` (ou vazio) |
| Build output directory | `public` |

Ou por upload direto: `npx wrangler pages deploy` (lê o `wrangler.jsonc`).

Se o nome `ocargoeseu` não estiver disponível, troque a URL em `index.html` (canonical, og:url, og:image, twitter:image, JSON-LD), `robots.txt`, `sitemap.xml` e `scripts/check.mjs`.
