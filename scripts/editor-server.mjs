import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import * as esbuild from "esbuild";

const ROOT = process.cwd();
const PROJECTS_DIR = path.join(ROOT, "projects");
const PUBLIC_DIR = path.join(ROOT, "public");
const DIST_DIR = path.join(ROOT, ".editor-dist");
const PORT = Number(process.env.EDITOR_PORT || 3005);

const AGENT_PROFILES = {
  director: {
    agentId: "director",
    name: "Claude · Diretor",
    role: "Cenas & Ritmo",
    color: "#6366F1",
  },
  motion: {
    agentId: "motion",
    name: "Claude · Motion",
    role: "Overlays & Gancho",
    color: "#EC4899",
  },
  captions: {
    agentId: "captions",
    name: "Claude · Legendas",
    role: "Captions Sincronizadas",
    color: "#F59E0B",
  },
  audio: {
    agentId: "audio",
    name: "Claude · Áudio",
    role: "SFX & Auto-Ducking",
    color: "#10B981",
  },
  colorist: {
    agentId: "colorist",
    name: "Claude · Cor & Look",
    role: "Color Grading",
    color: "#06B6D4",
  },
};

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".m4a": "audio/mp4",
  ".woff2": "font/woff2",
};

const sseClients = new Set();
const projectSnapshots = new Map();
const activeCursors = new Map();
const activityLogs = [];
const recentUiSaves = new Map();

function broadcast(event, payload) {
  const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(data);
    } catch {
      sseClients.delete(res);
    }
  }
}

function pushLog(agentId, message) {
  const profile = AGENT_PROFILES[agentId] || {
    agentId,
    name: agentId,
    color: "#A855F7",
  };
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    agentId: profile.agentId,
    agentName: profile.name,
    color: profile.color,
    message,
    timestamp: new Date().toLocaleTimeString("pt-BR", { hour12: false }),
  };
  activityLogs.unshift(entry);
  if (activityLogs.length > 80) activityLogs.length = 80;
  broadcast("agent-log", entry);
}

function emitCursor(raw) {
  const base = AGENT_PROFILES[raw.agentId] || {
    agentId: raw.agentId || "director",
    name: raw.name || "Claude AI",
    role: raw.role || "Editor",
    color: raw.color || "#6366F1",
  };

  const cursor = {
    agentId: base.agentId,
    name: raw.name || base.name,
    role: raw.role || base.role,
    color: raw.color || base.color,
    target: raw.target || "canvas",
    offsetX: typeof raw.offsetX === "number" ? raw.offsetX : 0.5,
    offsetY: typeof raw.offsetY === "number" ? raw.offsetY : 0.5,
    action: raw.action || "Editando...",
    clicking: Boolean(raw.clicking),
    status: raw.status || "working",
    projectName: raw.projectName || null,
    seekFrame: typeof raw.seekFrame === "number" ? raw.seekFrame : null,
    updatedAt: Date.now(),
  };

  activeCursors.set(cursor.agentId, cursor);
  broadcast("agent-cursor", cursor);
  if (raw.log !== false && cursor.action) {
    pushLog(cursor.agentId, cursor.action);
  }
}

function listProjectsMeta() {
  fs.mkdirSync(PROJECTS_DIR, { recursive: true });
  return fs
    .readdirSync(PROJECTS_DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => {
      const full = path.join(PROJECTS_DIR, f);
      const stat = fs.statSync(full);
      const name = f.replace(/\.json$/i, "");
      try {
        const json = JSON.parse(fs.readFileSync(full, "utf8"));
        return {
          name,
          file: `projects/${f}`,
          title: json.title || name,
          format: json.format || "short-9x16",
          fps: json.fps || 30,
          sceneCount: Array.isArray(json.scenes) ? json.scenes.length : 0,
          mtimeMs: stat.mtimeMs,
        };
      } catch {
        return {
          name,
          file: `projects/${f}`,
          title: name,
          format: "short-9x16",
          fps: 30,
          sceneCount: 0,
          mtimeMs: stat.mtimeMs,
          invalid: true,
        };
      }
    })
    .sort((a, b) => b.mtimeMs - a.mtimeMs);
}

function readProjectJson(name) {
  const safeName = name.replace(/\.json$/i, "").replace(/[^a-zA-Z0-9_-]/g, "");
  const full = path.join(PROJECTS_DIR, `${safeName}.json`);
  if (!fs.existsSync(full)) return null;
  return JSON.parse(fs.readFileSync(full, "utf8"));
}

function computeSceneStartFrame(project, sceneIndex) {
  const fps = project.fps || 30;
  let cursor = 0;
  for (let i = 0; i < project.scenes.length; i++) {
    const sc = project.scenes[i];
    let overlap = 0;
    if (i > 0 && sc.transition && sc.transition.type !== "cut") {
      const prevDur = project.scenes[i - 1].durationSec || 1;
      overlap = Math.min(
        sc.transition.durationSec ?? 0.35,
        Math.min(prevDur, sc.durationSec || 1) * 0.45,
      );
    }
    const startSec = Math.max(0, cursor - overlap);
    if (i === sceneIndex) {
      return Math.round(startSec * fps);
    }
    cursor = startSec + (sc.durationSec || 1);
  }
  return 0;
}

/**
 * Compares previous vs new project JSON and dispatches realistic multiplayer
 * AI cursor choreography whenever Claude edits a project file!
 */
function dispatchDiffCursors(name, prev, next) {
  const steps = [];
  const nextScenes = Array.isArray(next.scenes) ? next.scenes : [];
  const prevScenes = Array.isArray(prev?.scenes) ? prev.scenes : [];

  if (!prev) {
    // Brand new project created by AI!
    const firstId = nextScenes[0]?.id;
    steps.push({
      delay: 0,
      agentId: "director",
      target: firstId ? `scene:${firstId}` : "track:scenes",
      action: `Criou projeto "${next.title || name}" com ${nextScenes.length} cenas`,
      clicking: true,
      seekFrame: 0,
      projectName: name,
    });
    if (nextScenes.some((s) => (s.overlays || []).length > 0)) {
      steps.push({
        delay: 420,
        agentId: "motion",
        target: "canvas",
        offsetX: 0.52,
        offsetY: 0.45,
        action: "Posicionando ganchos e overlays de motion graphics",
        clicking: true,
        projectName: name,
      });
    }
    if ((next.captions?.words || []).length > 0) {
      steps.push({
        delay: 820,
        agentId: "captions",
        target: "track:captions",
        offsetX: 0.35,
        offsetY: 0.5,
        action: `Sincronizou ${next.captions.words.length} palavras (${next.captions.style || "hormozi"})`,
        clicking: true,
        projectName: name,
      });
    }
    if (next.audio?.music || (next.audio?.voiceover || []).length > 0 || (next.audio?.sfx || []).length > 0) {
      steps.push({
        delay: 1180,
        agentId: "audio",
        target: "track:audio",
        offsetX: 0.45,
        offsetY: 0.5,
        action: "Mixando trilha, narração e efeitos SFX",
        clicking: true,
        projectName: name,
      });
    }
  } else {
    // Diff existing project
    const prevMap = new Map(prevScenes.map((s) => [s.id, s]));
    let directorTriggered = false;
    let motionTriggered = false;

    nextScenes.forEach((sc, idx) => {
      const old = prevMap.get(sc.id);
      const startFrame = computeSceneStartFrame(next, idx);

      if (!old && !directorTriggered) {
        directorTriggered = true;
        steps.push({
          delay: 0,
          agentId: "director",
          target: `scene:${sc.id}`,
          action: `Adicionou cena "${sc.name || sc.id}" (${sc.durationSec}s)`,
          clicking: true,
          seekFrame: startFrame + 10,
          projectName: name,
        });
      } else if (old) {
        const overlaysChanged =
          JSON.stringify(old.overlays || []) !== JSON.stringify(sc.overlays || []);
        const coreChanged =
          old.durationSec !== sc.durationSec ||
          old.layout !== sc.layout ||
          JSON.stringify(old.transition || null) !== JSON.stringify(sc.transition || null) ||
          JSON.stringify(old.backgroundMedia || null) !==
            JSON.stringify(sc.backgroundMedia || null) ||
          JSON.stringify(old.bRoll || null) !== JSON.stringify(sc.bRoll || null);

        if (coreChanged && !directorTriggered) {
          directorTriggered = true;
          steps.push({
            delay: 0,
            agentId: "director",
            target: `scene:${sc.id}`,
            action: `Ajustou corte/transição da cena "${sc.name || sc.id}"`,
            clicking: true,
            seekFrame: startFrame + 8,
            projectName: name,
          });
        }
        if (overlaysChanged && !motionTriggered) {
          motionTriggered = true;
          steps.push({
            delay: 280,
            agentId: "motion",
            target: "canvas",
            offsetX: 0.5,
            offsetY: 0.42,
            action: `Atualizou overlays na cena "${sc.name || sc.id}"`,
            clicking: true,
            seekFrame: startFrame + 12,
            projectName: name,
          });
        }
      }
    });

    if (JSON.stringify(prev.captions || null) !== JSON.stringify(next.captions || null)) {
      const count = next.captions?.words?.length || 0;
      steps.push({
        delay: 480,
        agentId: "captions",
        target: "track:captions",
        offsetX: 0.4 + Math.random() * 0.25,
        offsetY: 0.5,
        action: `Editou legendas (${next.captions?.style || "hormozi"} · ${count} palavras)`,
        clicking: true,
        projectName: name,
      });
    }

    if (JSON.stringify(prev.audio || null) !== JSON.stringify(next.audio || null)) {
      steps.push({
        delay: 680,
        agentId: "audio",
        target: "track:audio",
        offsetX: 0.35 + Math.random() * 0.3,
        offsetY: 0.5,
        action: "Ajustou áudio, SFX e auto-ducking",
        clicking: true,
        projectName: name,
      });
    }

    if (
      JSON.stringify(prev.look || null) !== JSON.stringify(next.look || null) ||
      JSON.stringify(prev.brand || null) !== JSON.stringify(next.brand || null) ||
      JSON.stringify(prev.chrome || null) !== JSON.stringify(next.chrome || null)
    ) {
      steps.push({
        delay: 820,
        agentId: "colorist",
        target: "inspector",
        offsetX: 0.45,
        offsetY: 0.35,
        action: `Aplicou look "${next.look?.preset || "none"}" & estilo visual`,
        clicking: true,
        projectName: name,
      });
    }

    if (steps.length === 0) {
      steps.push({
        delay: 0,
        agentId: "director",
        target: "canvas",
        action: `Salvou atualização em "${name}.json"`,
        clicking: true,
        projectName: name,
      });
    }
  }

  for (const step of steps) {
    setTimeout(() => {
      emitCursor(step);
    }, step.delay);
  }
}

function runSwarmDemo(projectName) {
  const proj = readProjectJson(projectName);
  if (!proj) return;
  const scenes = proj.scenes || [];
  const s0 = scenes[0];
  const s1 = scenes[Math.min(1, scenes.length - 1)];
  const s2 = scenes[Math.min(2, scenes.length - 1)];
  const sLast = scenes[scenes.length - 1];

  const choreography = [
    {
      delay: 0,
      agentId: "director",
      target: s0 ? `scene:${s0.id}` : "track:scenes",
      action: "Revisando gancho inicial (0–3s)...",
      clicking: true,
      seekFrame: 15,
      projectName,
    },
    {
      delay: 260,
      agentId: "captions",
      target: "track:captions",
      offsetX: 0.18,
      offsetY: 0.5,
      action: "Alinhando timing das palavras-chave...",
      clicking: false,
      projectName,
    },
    {
      delay: 480,
      agentId: "audio",
      target: "track:audio",
      offsetX: 0.25,
      offsetY: 0.5,
      action: "Calibrando auto-ducking da trilha sonora...",
      clicking: true,
      projectName,
    },
    {
      delay: 950,
      agentId: "motion",
      target: "canvas",
      offsetX: 0.52,
      offsetY: 0.38,
      action: "Ajustando posição segura dos overlays...",
      clicking: true,
      seekFrame: s1 ? computeSceneStartFrame(proj, Math.min(1, scenes.length - 1)) + 20 : 60,
      projectName,
    },
    {
      delay: 1400,
      agentId: "director",
      target: s1 ? `scene:${s1.id}` : "track:scenes",
      action: `Refinando corte da cena "${s1?.name || s1?.id || "02"}"`,
      clicking: true,
      projectName,
    },
    {
      delay: 1750,
      agentId: "captions",
      target: "track:captions",
      offsetX: 0.52,
      offsetY: 0.5,
      action: "Destacando palavras de impacto em amarelo",
      clicking: true,
      projectName,
    },
    {
      delay: 2200,
      agentId: "colorist",
      target: "curve-graph",
      offsetX: 0.48,
      offsetY: 0.45,
      action: `Calibrando curva spring & look "${proj.look?.preset || "vibrant-shorts"}"`,
      clicking: true,
      seekFrame: s2 ? computeSceneStartFrame(proj, Math.min(2, scenes.length - 1)) + 15 : 120,
      projectName,
    },
    {
      delay: 2650,
      agentId: "audio",
      target: "track:audio",
      offsetX: 0.68,
      offsetY: 0.5,
      action: "Inserindo whoosh + boom nas transições",
      clicking: true,
      projectName,
    },
    {
      delay: 3150,
      agentId: "motion",
      target: sLast ? `scene:${sLast.id}` : "track:overlays",
      offsetX: 0.5,
      offsetY: 0.5,
      action: "Polindo CTA final e safe zones ✓",
      clicking: true,
      projectName,
    },
    {
      delay: 3700,
      agentId: "director",
      target: "play-btn",
      offsetX: 0.5,
      offsetY: 0.5,
      action: "Edição pronta! Dando Play no preview ▶",
      clicking: true,
      seekFrame: 0,
      projectName,
      autoPlay: true,
    },
  ];

  for (const step of choreography) {
    setTimeout(() => {
      emitCursor(step);
      if (step.autoPlay) {
        broadcast("player-command", {
          command: "play",
          frame: 0,
          projectName,
        });
      }
    }, step.delay);
  }
}

function startProjectsWatcher() {
  fs.mkdirSync(PROJECTS_DIR, { recursive: true });
  for (const meta of listProjectsMeta()) {
    try {
      const json = readProjectJson(meta.name);
      if (json) projectSnapshots.set(meta.name, json);
    } catch {
      // ignore
    }
  }

  const debounceTimers = new Map();

  fs.watch(PROJECTS_DIR, (_eventType, filename) => {
    if (!filename || !filename.endsWith(".json")) return;
    const name = filename.replace(/\.json$/i, "");

    clearTimeout(debounceTimers.get(name));
    debounceTimers.set(
      name,
      setTimeout(() => {
        const full = path.join(PROJECTS_DIR, filename);
        if (!fs.existsSync(full)) {
          projectSnapshots.delete(name);
          broadcast("projects-list", listProjectsMeta());
          return;
        }
        try {
          const next = JSON.parse(fs.readFileSync(full, "utf8"));
          const prev = projectSnapshots.get(name) || null;
          if (prev && JSON.stringify(prev) === JSON.stringify(next)) {
            return;
          }
          projectSnapshots.set(name, next);

          const savedByUiAt = recentUiSaves.get(name) || 0;
          const isUiSave = Date.now() - savedByUiAt < 1200;

          broadcast("projects-list", listProjectsMeta());
          broadcast("project-updated", {
            name,
            project: next,
            changedBy: isUiSave ? "user" : "ai",
          });

          if (!isUiSave) {
            dispatchDiffCursors(name, prev, next);
          }
        } catch {
          // File might be mid-write by AI; next watch event will parse cleanly
        }
      }, 140),
    );
  });
}

async function bundleEditorApp() {
  fs.mkdirSync(DIST_DIR, { recursive: true });
  const t0 = Date.now();
  await esbuild.build({
    entryPoints: [path.join(ROOT, "src", "editor", "main.tsx")],
    bundle: true,
    format: "esm",
    platform: "browser",
    target: ["es2022"],
    jsx: "automatic",
    sourcemap: true,
    outfile: path.join(DIST_DIR, "editor.js"),
    define: {
      "process.env.NODE_ENV": '"development"',
    },
    loader: {
      ".css": "css",
    },
  });
  console.log(`[Live Editor] Bundled UI in ${Date.now() - t0}ms`);
}

function serveFileWithRange(req, res, filePath) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }

  const stat = fs.statSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";
  const range = req.headers.range;

  if (range) {
    const match = range.match(/bytes=(\d*)-(\d*)/);
    const start = match && match[1] ? parseInt(match[1], 10) : 0;
    const end = match && match[2] ? Math.min(stat.size - 1, parseInt(match[2], 10)) : stat.size - 1;
    const chunkSize = end - start + 1;

    res.writeHead(206, {
      "Content-Range": `bytes ${start}-${end}/${stat.size}`,
      "Accept-Ranges": "bytes",
      "Content-Length": chunkSize,
      "Content-Type": contentType,
      "Cache-Control": "no-cache",
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
  } else {
    res.writeHead(200, {
      "Content-Length": stat.size,
      "Accept-Ranges": "bytes",
      "Content-Type": contentType,
      "Cache-Control": "no-cache",
    });
    fs.createReadStream(filePath).pipe(res);
  }
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 25 * 1024 * 1024) {
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

const INDEX_HTML = `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Remotion AI Live Editor · Multiplayer Cursors</title>
    <link rel="stylesheet" href="/assets/editor.css" />
    <script>
      window.remotion_staticBase = "/public";
    </script>
  </head>
  <body style="margin:0;background:#09090B;color:#FAFAFA;overflow:hidden;">
    <div id="root"></div>
    <script type="module" src="/assets/editor.js"></script>
  </body>
</html>`;

async function start() {
  await bundleEditorApp();
  startProjectsWatcher();

  const server = http.createServer(async (req, res) => {
    const urlObj = new URL(req.url || "/", `http://localhost:${PORT}`);
    const pathname = decodeURIComponent(urlObj.pathname);

    // CORS for local CLI/agent tooling
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    if (pathname === "/" || pathname === "/index.html") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(INDEX_HTML);
      return;
    }

    if (pathname.startsWith("/assets/")) {
      const rel = pathname.slice("/assets/".length);
      const target = path.resolve(DIST_DIR, rel);
      if (!target.startsWith(DIST_DIR)) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
      }
      serveFileWithRange(req, res, target);
      return;
    }

    if (pathname.startsWith("/public/")) {
      const rel = pathname.slice("/public/".length);
      const target = path.resolve(PUBLIC_DIR, rel);
      if (!target.startsWith(PUBLIC_DIR)) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
      }
      serveFileWithRange(req, res, target);
      return;
    }

    // SSE Live Stream
    if (pathname === "/api/events" && req.method === "GET") {
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      });
      res.write("\n");
      sseClients.add(res);

      const projects = listProjectsMeta();
      const first = projects[0]?.name || null;
      res.write(
        `event: init\ndata: ${JSON.stringify({
          projects,
          activeProjectName: first,
          activeProject: first ? readProjectJson(first) : null,
          cursors: Array.from(activeCursors.values()),
          logs: activityLogs,
        })}\n\n`,
      );

      const keepAlive = setInterval(() => {
        try {
          res.write(": ping\n\n");
        } catch {
          clearInterval(keepAlive);
          sseClients.delete(res);
        }
      }, 20000);

      req.on("close", () => {
        clearInterval(keepAlive);
        sseClients.delete(res);
      });
      return;
    }

    // Projects list
    if (pathname === "/api/projects" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true, projects: listProjectsMeta() }));
      return;
    }

    // Read/Write individual project
    if (pathname.startsWith("/api/projects/")) {
      const name = pathname.slice("/api/projects/".length).replace(/\.json$/i, "");
      if (req.method === "GET") {
        const json = readProjectJson(name);
        if (!json) {
          res.writeHead(404, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: false, error: "Project not found" }));
          return;
        }
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true, name, project: json }));
        return;
      }

      if (req.method === "POST") {
        try {
          const body = await readJsonBody(req);
          const safeName = name.replace(/[^a-zA-Z0-9_-]/g, "");
          const full = path.join(PROJECTS_DIR, `${safeName}.json`);
          recentUiSaves.set(safeName, Date.now());
          fs.writeFileSync(full, JSON.stringify(body, null, 2) + "\n");
          projectSnapshots.set(safeName, body);
          broadcast("project-updated", { name: safeName, project: body, changedBy: "user" });
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: true, name: safeName }));
        } catch (err) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: false, error: err.message }));
        }
        return;
      }
    }

    // Explicit AI Agent Cursor / Command API (for Claude Code & parallel subagents!)
    if (pathname === "/api/agent/event" && req.method === "POST") {
      try {
        const body = await readJsonBody(req);
        if (body.command === "play" || body.command === "pause" || body.command === "seek") {
          broadcast("player-command", {
            command: body.command,
            frame: typeof body.frame === "number" ? body.frame : undefined,
            projectName: body.projectName || undefined,
          });
          if (body.action) {
            emitCursor({
              ...body,
              target: body.target || "play-btn",
              clicking: true,
            });
          }
        } else {
          emitCursor(body);
        }
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true }));
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
      return;
    }

    // Trigger 4-agent swarm cursor demo on current project
    if (pathname === "/api/agent/demo" && req.method === "POST") {
      try {
        const body = await readJsonBody(req);
        const name = body.projectName || listProjectsMeta()[0]?.name;
        if (name) {
          runSwarmDemo(name);
        }
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true, projectName: name }));
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
      return;
    }

    // Trigger MP4 render directly from the Live Editor UI
    if (pathname.startsWith("/api/render/") && req.method === "POST") {
      const name = pathname
        .slice("/api/render/".length)
        .replace(/\.json$/i, "")
        .replace(/[^a-zA-Z0-9_-]/g, "");
      const projectFile = `projects/${name}.json`;
      if (!fs.existsSync(path.join(ROOT, projectFile))) {
        res.writeHead(404, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: "Project not found" }));
        return;
      }
      const body = await readJsonBody(req).catch(() => ({}));
      const quality = body.quality || "high";
      pushLog("director", `Iniciando render MP4 (${quality}) de ${projectFile}...`);

      const child = spawn(
        process.execPath,
        [
          "--no-warnings",
          path.join(ROOT, "scripts", "studio.mjs"),
          "render",
          projectFile,
          `--quality=${quality}`,
        ],
        { cwd: ROOT },
      );

      child.stdout.on("data", (chunk) => {
        const line = chunk.toString().trim().split(/\r?\n/).pop();
        if (line && (line.includes("Rendered") || line.includes("Encoded") || line.includes("out/"))) {
          pushLog("director", line);
        }
      });
      child.on("close", (code) => {
        if (code === 0) {
          pushLog("director", `✅ Render concluído! Salvo em out/${name}.mp4`);
        } else {
          pushLog("director", `❌ Erro no render (código ${code})`);
        }
      });

      res.writeHead(202, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true, status: "rendering", output: `out/${name}.mp4` }));
      return;
    }

    res.writeHead(404);
    res.end("Not found");
  });

  server.listen(PORT, () => {
    console.log(
      `\n🎬 Remotion AI Live Multiplayer Editor rodando em: http://localhost:${PORT}\n   • Observando projects/*.json em tempo real\n   • API de cursores IA ativa em POST http://localhost:${PORT}/api/agent/event\n`,
    );
  });
}

start().catch((err) => {
  console.error("[Live Editor] Fatal error:", err);
  process.exit(1);
});
