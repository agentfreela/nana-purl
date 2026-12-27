import { plain } from "../engine/letters.js";

export async function lookAt(line, { repo, id }) {
  if (!/^[0-9a-f]{7,40}$/.test(id)) throw new Error("that is not a commit");
  const res = await line.call("GET", `/repos/${repo}/commits/${id}`);
  if (res.status !== 200) throw new Error(`GitHub said ${res.status}`);
  const files = res.body.files || [];
  return {
    id: id.slice(0, 7),
    message: plain(res.body.commit.message).slice(0, 600),
    added: res.body.stats?.additions ?? 0,
    removed: res.body.stats?.deletions ?? 0,
    files: files.slice(0, 8).map((f) => f.filename),
    more: Math.max(0, files.length - 8),
  };
}

export async function openIssue(line, { repo, title, body }) {
  const res = await line.call("POST", `/repos/${repo}/issues`, { title, body });
  if (res.status !== 201) throw new Error(`GitHub said ${res.status}`);
  return { url: res.body.html_url, number: res.body.number };
}
