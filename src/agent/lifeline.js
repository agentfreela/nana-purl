import { execFile } from "node:child_process";

function spriteEnv(args, timeout = 60_000) {
  return new Promise((resolve) => {
    execFile("sprite-env", args, { timeout }, (error, stdout, stderr) => {
      let body = null;
      try {
        body = JSON.parse(stdout);
      } catch {}
      resolve({ ok: !error, body, problem: error ? String(stderr || error.message).trim().slice(0, 300) : null });
    });
  });
}

export function createLifeline({ run = spriteEnv, wait = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  return {
    async tie(comment) {
      const started = Date.now();
      for (let i = 0; i < 5; i++) {
        const res = await run(["checkpoint", "create", "--comment", comment]);
        if (res.ok) return { id: String(res.body?.id ?? "").split(":").at(-1), ms: Date.now() - started };
        if (!/in_progress/.test(res.problem)) return { id: null, problem: res.problem };
        await wait(700 * (i + 1));
      }
      return { id: null, problem: "the needles were busy" };
    },
    async pull(id) {
      const res = await run(["checkpoint", "restore", id]);
      if (!res.ok) throw new Error(res.problem);
      return { id };
    },
    stayUp: (minutes) => run(["keep-awake", "--for", `${minutes}m`]),
    rest: () => run(["keep-awake", "--release"]),
  };
}
