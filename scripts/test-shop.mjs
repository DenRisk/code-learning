// Kleiner Shop für die Playwright-Lektionen des Testing-Kurses. Nur zum Prüfen der Codebeispiele, nicht Teil der Website.
// check-tests.mjs startet ihn selbst. Von Hand: node scripts/test-shop.mjs 3000
//
// Seiten:  /  /cart  /checkout  /orders/<nr>  /login  /account (nur angemeldet)
// Warenkorb und Anmeldung hängen am Cookie `sid`, jeder Browser-Kontext hat also eigene.
// Bestellungen gehören zu einer E-Mail-Adresse und liegen im Speicher.
// API:     GET /api/products · GET/POST/DELETE /api/cart · POST /api/coupon · GET/POST/DELETE /api/orders
//          POST /api/login · POST /api/logout · POST /api/users (Testnutzer anlegen)
import http from 'node:http';
import { randomUUID } from 'node:crypto';

const products = [
  { id: 1, name: 'Mug', price: 1299 },
  { id: 2, name: 'Poster', price: 1999 },
  { id: 3, name: 'Notebook', price: 899 },
];
const coupons = { SAVE10: 10, SAVE20: 20 };
const shippingCost = (total) => (total >= 5000 ? 0 : 499);
const euro = (cents) => `€${(cents / 100).toFixed(2)}`;
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function startShop(port = 0) {
  const sessions = new Map();
  const users = new Map([['kim@example.com', 'test1234'], ['alex@example.com', 'test1234']]);
  const orders = [];
  let nextId = 1001;

  const sums = (session) => {
    const total = session.cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const discounted = Math.round((total * (100 - session.percent)) / 100);
    const shipping = session.cart.length ? shippingCost(discounted) : 0;
    return { total: discounted, shipping, sum: discounted + shipping };
  };
  const count = (session) => session.cart.reduce((n, i) => n + i.quantity, 0);

  const page = (session, title, body, script = '') => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${title} | Shop</title>
<style>body{font:16px system-ui;margin:0 auto;max-width:40rem;padding:1rem}nav{display:flex;gap:1rem}li{margin:.5rem 0}label{display:block;margin:.5rem 0}</style></head>
<body><nav aria-label="Main"><a href="/">Shop</a><a href="/cart" id="cart-link">Cart (${count(session)})</a>${
    session.email ? '<a href="/account">Your orders</a><button id="logout">Sign out</button>' : '<a href="/login">Sign in</a>'
  }</nav><main><h1>${title}</h1>${body}</main>
<script>
const send = (method, url, data) => fetch(url, { method, headers: { 'content-type': 'application/json' }, body: data && JSON.stringify(data) });
document.querySelector('#logout')?.addEventListener('click', async () => { await send('POST', '/api/logout'); location.href = '/'; });
${script}
</script></body></html>`;

  const pages = {
    '/': (s) =>
      page(
        s,
        'Products',
        `<ul>${products.map((p) => `<li>${p.name} ${euro(p.price)} <button data-id="${p.id}">Add to cart</button></li>`).join('')}</ul><p role="status"></p>`,
        `document.querySelectorAll('[data-id]').forEach((b) => b.addEventListener('click', async () => {
  const cart = await (await send('POST', '/api/cart', { id: Number(b.dataset.id) })).json();
  document.querySelector('#cart-link').textContent = 'Cart (' + cart.count + ')';
  document.querySelector('[role=status]').textContent = 'Added to cart';
}));`,
      ),
    '/cart': (s) => {
      const { shipping, sum } = sums(s);
      if (!s.cart.length) return page(s, 'Cart', '<p>Your cart is empty</p>');
      return page(
        s,
        'Cart',
        `<ul>${s.cart.map((i) => `<li>${i.quantity} x ${i.name} ${euro(i.price * i.quantity)} <button data-id="${i.id}">Remove</button></li>`).join('')}</ul>
<p>Shipping: ${euro(shipping)}</p><p id="total">Total: ${euro(sum)}</p>
<form><label>Coupon code <input name="code" required></label><button>Apply</button><p role="status"></p></form>
<p><a href="/checkout">Checkout</a></p>`,
        `document.querySelectorAll('[data-id]').forEach((b) => b.addEventListener('click', async () => { await send('DELETE', '/api/cart', { id: Number(b.dataset.id) }); location.reload(); }));
document.querySelector('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const res = await (await send('POST', '/api/coupon', { code: new FormData(e.target).get('code') })).json();
  document.querySelector('[role=status]').textContent = res.percent ? res.percent + '% off' : 'Unknown coupon';
  document.querySelector('#total').textContent = 'Total: ' + res.total;
});`,
      );
    },
    '/checkout': (s) =>
      page(
        s,
        'Checkout',
        `<p id="total">Calculating total …</p><form><label>Email <input type="email" name="email" required value="${esc(s.email ?? '')}"></label><button disabled>Place order</button><p role="alert"></p></form>`,
        `const button = document.querySelector('form button');
send('GET', '/api/cart').then((r) => r.json()).then((cart) => { document.querySelector('#total').textContent = 'Total: ' + cart.sum; button.disabled = cart.count === 0; });
document.querySelector('form').addEventListener('submit', async (e) => {
  e.preventDefault(); button.disabled = true;
  const res = await send('POST', '/api/orders', { email: new FormData(e.target).get('email') });
  if (res.ok) location.href = '/orders/' + (await res.json()).id;
  else { document.querySelector('[role=alert]').textContent = 'Something went wrong. Please try again.'; button.disabled = false; }
});`,
      ),
    '/login': (s) =>
      page(
        s,
        'Sign in',
        `<form><label>Email <input type="email" name="email" required></label><label>Password <input type="password" name="password" required></label><button>Sign in</button><p role="alert"></p></form>`,
        `document.querySelector('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const res = await send('POST', '/api/login', Object.fromEntries(new FormData(e.target)));
  if (res.ok) location.href = '/account'; else document.querySelector('[role=alert]').textContent = 'Wrong email or password';
});`,
      ),
    '/account': (s) => {
      const own = orders.filter((o) => o.email === s.email);
      return page(s, 'Your orders', own.length ? `<ul>${own.map((o) => `<li>Order ${o.id}: ${euro(o.total)}</li>`).join('')}</ul>` : '<p>No orders yet</p>');
    },
  };

  const server = http.createServer(async (req, res) => {
    const { pathname } = new URL(req.url, 'http://shop');
    let sid = /(?:^|;\s*)sid=([\w-]+)/.exec(req.headers.cookie ?? '')?.[1];
    if (!sid || !sessions.has(sid)) {
      sid = randomUUID();
      sessions.set(sid, { cart: [], percent: 0, email: undefined });
      res.setHeader('set-cookie', `sid=${sid}; Path=/; HttpOnly; SameSite=Lax`);
    }
    const s = sessions.get(sid);
    const json = (status, data) => res.writeHead(status, { 'content-type': 'application/json' }).end(data === undefined ? '' : JSON.stringify(data));
    const html = (status, text) => res.writeHead(status, { 'content-type': 'text/html; charset=utf-8' }).end(text);

    if (!pathname.startsWith('/api/')) {
      if (pathname === '/account' && !s.email) return res.writeHead(302, { location: '/login' }).end();
      const id = /^\/orders\/(\d+)$/.exec(pathname)?.[1];
      if (id) return orders.some((o) => o.id === Number(id)) ? html(200, page(s, 'Thank you', `<p>Order ${id} confirmed</p>`)) : html(404, page(s, 'Not found', ''));
      return Object.hasOwn(pages, pathname) ? html(200, pages[pathname](s)) : html(404, page(s, 'Not found', ''));
    }

    let raw = '';
    for await (const part of req) raw += part;
    let body;
    try {
      body = raw ? JSON.parse(raw) : {};
    } catch {
      return json(400, { error: 'invalid json' });
    }
    await pause(100); // ein bisschen Netz, damit Warten im Test eine Rolle spielt
    const route = `${req.method} ${pathname}`;
    const cart = () => ({ items: s.cart, count: count(s), sum: euro(sums(s).sum) });
    switch (route) {
      case 'GET /api/products':
        return json(200, products);
      case 'GET /api/cart':
        return json(200, cart());
      case 'POST /api/cart': {
        const product = products.find((p) => p.id === body.id);
        if (!product) return json(404, { error: 'unknown product' });
        const quantity = body.quantity ?? 1;
        const known = s.cart.find((i) => i.id === product.id);
        if (known) known.quantity += quantity;
        else s.cart.push({ ...product, quantity });
        return json(201, cart());
      }
      case 'DELETE /api/cart':
        s.cart = body.id ? s.cart.filter((i) => i.id !== body.id) : [];
        return json(200, cart());
      case 'POST /api/coupon':
        s.percent = Object.hasOwn(coupons, body.code) ? coupons[body.code] : 0;
        return json(200, { percent: s.percent, total: euro(sums(s).sum) });
      case 'POST /api/orders': {
        if (!s.cart.length) return json(400, { error: 'cart is empty' });
        if (!body.email) return json(400, { error: 'email is required' });
        const order = { id: nextId++, email: body.email, total: sums(s).sum };
        orders.push(order);
        s.cart = [];
        s.percent = 0;
        return json(201, order);
      }
      case 'GET /api/orders':
        return s.email ? json(200, orders.filter((o) => o.email === s.email)) : json(401, { error: 'not signed in' });
      case 'DELETE /api/orders':
        if (!s.email) return json(401, { error: 'not signed in' });
        for (let i = orders.length - 1; i >= 0; i--) if (orders[i].email === s.email) orders.splice(i, 1);
        return res.writeHead(204).end();
      case 'POST /api/users':
        if (users.has(body.email)) return json(409, { error: 'user exists' });
        users.set(body.email, body.password);
        return json(201, { email: body.email });
      case 'POST /api/login':
        if (!body.email || users.get(body.email) !== body.password) return json(401, { error: 'wrong email or password' });
        s.email = body.email;
        return json(200, { email: s.email });
      case 'POST /api/logout':
        s.email = undefined;
        return res.writeHead(204).end();
      default:
        return json(404, { error: 'not found' });
    }
  });
  return new Promise((done) => server.listen(port, '127.0.0.1', () => done({ url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() })));
}

if (process.argv[1]?.endsWith('test-shop.mjs')) {
  const { url } = await startShop(Number(process.argv[2] ?? 3000));
  console.log(url);
}
