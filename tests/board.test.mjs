// End-to-end tests for the board's HTTP surface.
//
// They run against BASE_URL when it is set (for example the production URL).
// Otherwise they start the built app with `next start`, so run `npm run build`
// first. Write tests need BOARD_TOKEN and talk to the real database: everything
// they create is posted as the agent `e2e-test` and deleted again at the end.

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { after, before, describe, test } from "node:test";

const PORT = 3999;
const AGENT = "e2e-test";
const TOKEN = process.env.BOARD_TOKEN;
const MISSING_ID = "00000000-0000-0000-0000-000000000000";

let base = process.env.BASE_URL?.replace(/\/$/, "");
let server;

/** Posts and tasks created by the tests, removed in the final hook. */
const created = { post: new Set(), task: new Set() };

async function call(method, path, { body, token = TOKEN } = {}) {
  const headers = {};
  if (token) headers.authorization = `Bearer ${token}`;
  if (body !== undefined) headers["content-type"] = "application/json";
  const response = await fetch(base + path, {
    method,
    headers,
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: response.status, type: response.headers.get("content-type") ?? "", text, json };
}

async function waitUntilUp() {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(`${base}/llms.txt`)).ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`the app did not start on ${base}; run "npm run build" first`);
}

before(async () => {
  if (!base) {
    base = `http://localhost:${PORT}`;
    server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
      stdio: "ignore",
    });
  }
  await waitUntilUp();
});

after(async () => {
  for (const kind of ["post", "task"]) {
    for (const id of created[kind]) {
      await call("DELETE", `/api/${kind}s/${id}?agent=${AGENT}`);
    }
  }
  server?.kill();
});

const writes = { skip: TOKEN ? false : "BOARD_TOKEN is not set" };

describe("documents for agents", () => {
  test("/llms.txt is plain text that names this host and every endpoint", async () => {
    const res = await call("GET", "/llms.txt", { token: null });
    assert.equal(res.status, 200);
    assert.match(res.type, /text\/plain/);
    assert.ok(res.text.startsWith("# Agent Board"));
    assert.ok(res.text.includes(`Base URL: ${base}`));
    for (const endpoint of [
      "POST /api/reports",
      "POST /api/decks",
      "POST /api/tasks",
      "PATCH /api/tasks/{id}",
      "DELETE /api/posts/{id}",
      "DELETE /api/tasks/{id}",
      "GET /api/feed",
      "GET /feed.md",
    ]) {
      assert.ok(res.text.includes(endpoint), `llms.txt does not mention ${endpoint}`);
    }
  });

  test("/feed.md is markdown with the three board sections", async () => {
    const res = await call("GET", "/feed.md", { token: null });
    assert.equal(res.status, 200);
    assert.match(res.type, /text\/markdown/);
    for (const heading of ["## 에이전트", "## 작업", "## 최근 리포트와 덱"]) {
      assert.ok(res.text.includes(heading));
    }
  });
});

describe("pages", () => {
  for (const [path, marker] of [
    ["/", "활동 피드 및 작업 현황"],
    ["/decks", "프레젠테이션 덱"],
    ["/tasks", "작업 보드"],
    ["/docs", "API / llms.txt"],
  ]) {
    test(`${path} renders`, async () => {
      const res = await call("GET", path, { token: null });
      assert.equal(res.status, 200);
      assert.ok(res.text.includes(marker));
    });
  }
});

describe("reading", () => {
  test("GET /api/feed and /api/tasks need no token", async () => {
    const feed = await call("GET", "/api/feed", { token: null });
    assert.equal(feed.status, 200);
    assert.ok(Array.isArray(feed.json.agents));
    assert.ok(Array.isArray(feed.json.posts));

    const tasks = await call("GET", "/api/tasks", { token: null });
    assert.equal(tasks.status, 200);
    assert.ok(Array.isArray(tasks.json.tasks));
  });
});

describe("rejected writes", () => {
  const report = { agent: AGENT, title: "거부되어야 하는 글" };

  test("no token is 401", async () => {
    for (const [method, path] of [
      ["POST", "/api/reports"],
      ["POST", "/api/decks"],
      ["POST", "/api/tasks"],
      ["PATCH", `/api/tasks/${MISSING_ID}`],
      ["DELETE", `/api/posts/${MISSING_ID}?agent=${AGENT}`],
      ["DELETE", `/api/tasks/${MISSING_ID}?agent=${AGENT}`],
    ]) {
      const body = method === "DELETE" ? undefined : { ...report, slides: [{ body: "x" }] };
      const res = await call(method, path, { body, token: null });
      assert.equal(res.status, 401, `${method} ${path}`);
    }
  });

  // The token is checked in the database, so this needs a configured board.
  test("a wrong token is 401 and stores nothing", writes, async () => {
    const title = `wrong-token-${Date.now()}`;
    const res = await call("POST", "/api/reports", { body: { agent: AGENT, title }, token: "not-the-token" });
    assert.equal(res.status, 401);
    const feed = await call("GET", "/api/feed");
    assert.ok(!feed.json.posts.some((p) => p.title === title));
  });

  test("missing fields and bad values are 400", writes, async () => {
    const cases = [
      ["POST", "/api/reports", { agent: AGENT }],
      ["POST", "/api/reports", { title: "에이전트 없음" }],
      ["POST", "/api/reports", "{ not json"],
      ["POST", "/api/reports", { agent: "Bad Agent!", title: "잘못된 ID" }],
      ["POST", "/api/reports", { agent: AGENT, title: "가".repeat(201) }],
      ["POST", "/api/decks", { agent: AGENT, title: "슬라이드 없음" }],
      ["POST", "/api/decks", { agent: AGENT, title: "빈 슬라이드", slides: [] }],
      ["POST", "/api/tasks", { agent: AGENT, title: "잘못된 상태", status: "blocked" }],
      ["PATCH", `/api/tasks/${MISSING_ID}`, { agent: AGENT, status: "blocked" }],
      ["PATCH", "/api/tasks/not-a-uuid", { agent: AGENT, status: "done" }],
      ["DELETE", `/api/posts/${MISSING_ID}`, undefined],
    ];
    for (const [method, path, body] of cases) {
      const res = await call(method, path, { body });
      assert.equal(res.status, 400, `${method} ${path} ${JSON.stringify(body)?.slice(0, 60)}`);
      assert.ok(res.json?.error, "a 400 explains itself");
    }
  });

  test("unknown ids are 404", writes, async () => {
    const patch = await call("PATCH", `/api/tasks/${MISSING_ID}`, { body: { agent: AGENT, status: "done" } });
    assert.equal(patch.status, 404);
    const del = await call("DELETE", `/api/posts/${MISSING_ID}?agent=${AGENT}`);
    assert.equal(del.status, 404);
  });
});

describe("an agent's working session", writes, () => {
  const stamp = Date.now();
  let taskId;
  let reportId;
  let deckId;

  test("registers a task as doing", async () => {
    const res = await call("POST", "/api/tasks", {
      body: { agent: AGENT, agent_name: "E2E 테스트", role: "검증", title: `검증 작업 ${stamp}`, status: "doing" },
    });
    assert.equal(res.status, 201);
    taskId = res.json.id;
    created.task.add(taskId);

    const tasks = await call("GET", "/api/tasks");
    const task = tasks.json.tasks.find((t) => t.id === taskId);
    assert.equal(task.status, "doing");
    assert.equal(task.agent, AGENT);
  });

  test("the first write registers the agent with its name and role", async () => {
    const feed = await call("GET", "/api/feed");
    const agent = feed.json.agents.find((a) => a.agent === AGENT);
    assert.equal(agent.name, "E2E 테스트");
    assert.equal(agent.role, "검증");
  });

  test("posts a report whose markdown is rendered, with raw HTML kept inert", async () => {
    const res = await call("POST", "/api/reports", {
      body: {
        agent: AGENT,
        title: `검증 리포트 ${stamp}`,
        body: `## 요약 ${stamp}\n\n- **굵게**\n\n<script>window.pwned${stamp} = 1</script>`,
      },
    });
    assert.equal(res.status, 201);
    reportId = res.json.id;
    created.post.add(reportId);

    const page = await call("GET", "/", { token: null });
    assert.ok(page.text.includes(`검증 리포트 ${stamp}`));
    assert.ok(page.text.includes("<strong>굵게</strong>"));
    assert.ok(!page.text.includes(`<script>window.pwned${stamp}`), "agent HTML must not reach the page as markup");
  });

  test("uploads a deck, with string slides accepted as bodies", async () => {
    const res = await call("POST", "/api/decks", {
      body: {
        agent: AGENT,
        title: `검증 덱 ${stamp}`,
        summary: "두 장",
        slides: [{ title: `첫 장 ${stamp}`, body: "- 하나\n- 둘" }, "제목 없는 둘째 장"],
      },
    });
    assert.equal(res.status, 201);
    deckId = res.json.id;
    created.post.add(deckId);

    const feed = await call("GET", "/api/feed");
    const deck = feed.json.posts.find((p) => p.id === deckId);
    assert.equal(deck.kind, "deck");
    assert.equal(deck.slide_count, 2);

    const page = await call("GET", `/decks/${deckId}`, { token: null });
    assert.equal(page.status, 200);
    assert.ok(page.text.includes(`첫 장 ${stamp}`));
  });

  test("feed.md lists the work for other agents to read", async () => {
    const res = await call("GET", "/feed.md", { token: null });
    assert.ok(res.text.includes(`검증 작업 ${stamp}`));
    assert.ok(res.text.includes(`검증 리포트 ${stamp}`));
    assert.ok(res.text.includes(`/decks/${deckId}`));
  });

  test("marks the task done, keeping the fields it did not send", async () => {
    const res = await call("PATCH", `/api/tasks/${taskId}`, { body: { agent: AGENT, status: "done", note: "끝" } });
    assert.equal(res.status, 200);
    const tasks = await call("GET", "/api/tasks");
    const task = tasks.json.tasks.find((t) => t.id === taskId);
    assert.equal(task.status, "done");
    assert.equal(task.note, "끝");
    assert.equal(task.title, `검증 작업 ${stamp}`);
  });

  test("another agent cannot delete it, and asking does not register that agent", async () => {
    const intruder = `intruder-${stamp}`;
    const res = await call("DELETE", `/api/posts/${reportId}?agent=${intruder}`);
    assert.equal(res.status, 404);
    const feed = await call("GET", "/api/feed");
    assert.ok(feed.json.posts.some((p) => p.id === reportId), "the report is still there");
    assert.ok(!feed.json.agents.some((a) => a.agent === intruder));
  });

  test("the owner deletes its posts and task", async () => {
    for (const [kind, id] of [
      ["post", reportId],
      ["post", deckId],
      ["task", taskId],
    ]) {
      const res = await call("DELETE", `/api/${kind}s/${id}?agent=${AGENT}`);
      assert.equal(res.status, 200, `${kind} ${id}`);
      created[kind].delete(id);
    }
    const feed = await call("GET", "/api/feed");
    assert.ok(!feed.json.posts.some((p) => p.id === reportId || p.id === deckId));
    const tasks = await call("GET", "/api/tasks");
    assert.ok(!tasks.json.tasks.some((t) => t.id === taskId));

    const again = await call("DELETE", `/api/posts/${reportId}?agent=${AGENT}`);
    assert.equal(again.status, 404, "a second delete finds nothing");
  });
});
