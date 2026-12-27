const GATEWAY = "http://sprite.internal/v1/gateway";

export function createLines({ fetch = globalThis.fetch, gateway = GATEWAY, onCall = () => {} } = {}) {
  let book = null;
  let readAt = 0;

  async function phonebook() {
    if (book && Date.now() - readAt < 60_000) return book;
    const res = await fetch(`${gateway}/list`, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`the switchboard said ${res.status}`);
    book = (await res.json()).connections ?? [];
    readAt = Date.now();
    return book;
  }

  function line(name, host) {
    return {
      name,
      async call(method, path, body, { timeout = 20_000 } = {}) {
        const found = (await phonebook()).find((c) => c.upstream_host === host || c.base_api_url === `https://${host}`);
        if (!found) throw new Error(`nobody connected a line to ${host}`);
        const started = Date.now();
        const res = await fetch(`${found.gateway_base_url}${path}`, {
          method,
          headers: body === undefined ? {} : { "Content-Type": "application/json" },
          body: body === undefined ? undefined : JSON.stringify(body),
          signal: AbortSignal.timeout(timeout),
        });
        const text = await res.text();
        onCall({ line: name, method, path: path.split("?")[0], status: res.status, ms: Date.now() - started });
        let parsed = null;
        try {
          parsed = JSON.parse(text);
        } catch {
          parsed = { text: text.slice(0, 300) };
        }
        return { status: res.status, body: parsed };
      },
    };
  }

  return { github: line("GitHub", "api.github.com"), model: line("Gemini", "generativelanguage.googleapis.com"), phonebook };
}
