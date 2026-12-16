// Validação estática da landing (sem dependências): links, âncoras, arquivos, SEO e CSP.
// Uso: npm test            (ou: node scripts/check.mjs --online, para testar também os links do sistema)
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PUB = fileURLToPath(new URL('../public/', import.meta.url));
const SITE = 'https://ocargoeseu.pages.dev/';
const APP = 'https://ocargoeseu.4clover.workers.dev/';
const online = process.argv.includes('--online');
const errors = [];
const ok = (cond, msg) => { if (!cond) errors.push(msg); };
const read = (f) => readFileSync(join(PUB, f), 'utf8');

for (const f of ['index.html', '404.html', 'styles.css', 'robots.txt', 'sitemap.xml', '_headers']) ok(existsSync(join(PUB, f)), `falta public/${f}`);
const html = read('index.html');
const decode = (s) => decodeURIComponent(s);

// SEO
const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
const desc = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
ok(title.length >= 30 && title.length <= 90, `title com ${title.length} caracteres`);
ok(desc.length >= 120 && desc.length <= 200, `description com ${desc.length} caracteres`);
ok(html.includes(`<link rel="canonical" href="${SITE}" />`), 'canonical ausente ou diferente');
for (const p of ['og:title', 'og:description', 'og:url', 'og:image', 'og:type', 'og:locale']) ok(html.includes(`property="${p}"`), `falta ${p}`);
for (const n of ['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image']) ok(html.includes(`name="${n}"`), `falta ${n}`);
ok((html.match(/<h1[\s>]/g) ?? []).length === 1, 'deve haver exatamente um <h1>');
ok(/<html lang="pt-BR">/.test(html), 'lang="pt-BR" ausente');
for (const tag of ['header', 'nav', 'main', 'section', 'footer']) ok(html.includes(`<${tag}`), `falta <${tag}>`);

// JSON-LD
const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
ok(ld.length === 1, 'esperado um bloco JSON-LD');
for (const [, j] of ld) { try { JSON.parse(j); } catch (e) { errors.push(`JSON-LD inválido: ${e.message}`); } }

// CSP: nada inline além do JSON-LD
ok(!/\sstyle="/.test(html), 'atributo style inline (bloqueado pela CSP)');
ok(!/\son[a-z]+="/.test(html), 'handler de evento inline (bloqueado pela CSP)');
ok(!/<script(?![^>]*application\/ld\+json)[^>]*>/.test(html), 'script executável na página');

// imagens
for (const [img] of html.matchAll(/<img [^>]*>/g)) {
  ok(/\salt="/.test(img), `imagem sem alt: ${img}`);
  ok(/\swidth="\d+"/.test(img) && /\sheight="\d+"/.test(img), `imagem sem width/height: ${img}`);
}

// arquivos locais referenciados
const local = [...html.matchAll(/(?:href|src|content)="((?:assets\/|\/assets\/|styles\.css|https:\/\/ocargoeseu\.pages\.dev\/assets\/)[^"#?]*)"/g)].map((m) => m[1]);
for (const ref of local) {
  const file = ref.replace(SITE, '').replace(/^\//, '');
  ok(existsSync(join(PUB, decode(file))), `arquivo referenciado não existe: ${ref}`);
}
const css = read('styles.css');
for (const [, u] of css.matchAll(/url\("?((?!data:)[^")]+)"?\)/g)) ok(existsSync(join(PUB, u)), `CSS referencia arquivo inexistente: ${u}`);

// âncoras internas
for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) ok(html.includes(`id="${id}"`), `âncora sem destino: #${id}`);

// links externos: só para o sistema oficial e os perfis do criador
const CREATOR = ['https://www.linkedin.com/in/luan-machado-0329b7302/', 'https://github.com/Luanreli'];
const external = [...new Set([...html.matchAll(/<a [^>]*href="(https?:[^"]+)"/g)].map((m) => m[1]))];
for (const u of external) ok(u.startsWith(APP) || CREATOR.includes(u), `link externo fora do sistema oficial: ${u}`);
ok(external.some((u) => u.endsWith('/cadastro')), 'nenhum botão para /cadastro');
ok(external.some((u) => u.endsWith('/entrar')), 'nenhum botão para /entrar');

// robots e sitemap
ok(read('robots.txt').includes(`Sitemap: ${SITE}sitemap.xml`), 'robots.txt sem Sitemap');
ok(read('sitemap.xml').includes(`<loc>${SITE}</loc>`), 'sitemap.xml sem a URL canônica');
ok(read('_headers').includes('Content-Security-Policy'), '_headers sem CSP');

if (online) {
  for (const u of external) {
    const res = await fetch(u, { redirect: 'manual' });
    ok(res.status === 200, `${u} respondeu ${res.status}`);
    console.log(`  ${res.status}  ${u}`);
  }
}

if (errors.length) { console.error(`✗ ${errors.length} problema(s):\n- ${errors.join('\n- ')}`); process.exit(1); }
console.log(`✓ landing válida: ${external.length} links do sistema, ${local.length} arquivos locais, JSON-LD ok.`);
