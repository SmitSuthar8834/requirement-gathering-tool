import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import sqlite3 from "sqlite3";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();

const dbPath = path.join(__dirname, "requirements.db");
const db = new sqlite3.Database(dbPath);

const run = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });

const get = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });

const all = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });

async function initDb() {
  await run(
    `CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      clientName TEXT NOT NULL,
      projectName TEXT NOT NULL,
      description TEXT,
      dateCreated TEXT NOT NULL
    )`
  );

  await run(
    `CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY,
      projectId TEXT NOT NULL,
      questionText TEXT NOT NULL,
      category TEXT,
      priority TEXT,
      status TEXT,
      answer TEXT,
      answeredBy TEXT,
      FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
    )`
  );
}

app.use(express.json());

app.get("/api/projects", async (req, res) => {
  try {
    const projects = await all(
      `SELECT p.*, 
        (SELECT COUNT(*) FROM questions q WHERE q.projectId = p.id) AS totalQuestions,
        (SELECT COUNT(*) FROM questions q WHERE q.projectId = p.id AND q.status = 'Answered') AS answeredQuestions
       FROM projects p
       ORDER BY rowid DESC`
    );
    res.json(projects);
  } catch (err) {
    res.status(500).json({ error: "Failed to load projects" });
  }
});

app.get("/api/projects/:id", async (req, res) => {
  try {
    const project = await get(`SELECT * FROM projects WHERE id = ?`, [req.params.id]);
    if (!project) return res.status(404).json({ error: "Project not found" });
    const questions = await all(`SELECT * FROM questions WHERE projectId = ?`, [req.params.id]);
    res.json({ ...project, questions });
  } catch (err) {
    res.status(500).json({ error: "Failed to load project" });
  }
});

app.post("/api/projects", async (req, res) => {
  const { id, clientName, projectName, description, dateCreated } = req.body;
  if (!id || !clientName || !projectName || !dateCreated) {
    return res.status(400).json({ error: "Missing required fields" });
  }
  try {
    await run(
      `INSERT INTO projects (id, clientName, projectName, description, dateCreated)
       VALUES (?, ?, ?, ?, ?)`
      , [id, clientName, projectName, description || "", dateCreated]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to create project" });
  }
});

app.delete("/api/projects/:id", async (req, res) => {
  try {
    await run(`DELETE FROM questions WHERE projectId = ?`, [req.params.id]);
    await run(`DELETE FROM projects WHERE id = ?`, [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete project" });
  }
});

app.post("/api/projects/:id/questions", async (req, res) => {
  const { id, questionText, category, priority, status, answer, answeredBy } = req.body;
  if (!id || !questionText) {
    return res.status(400).json({ error: "Missing required fields" });
  }
  try {
    await run(
      `INSERT INTO questions (id, projectId, questionText, category, priority, status, answer, answeredBy)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      , [id, req.params.id, questionText, category || "", priority || "", status || "", answer || "", answeredBy || ""]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to create question" });
  }
});

app.post("/api/projects/:id/questions/bulk", async (req, res) => {
  const { questions } = req.body;
  if (!Array.isArray(questions)) {
    return res.status(400).json({ error: "Questions must be an array" });
  }
  try {
    await run("BEGIN");
    for (const q of questions) {
      await run(
        `INSERT INTO questions (id, projectId, questionText, category, priority, status, answer, answeredBy)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        , [
          q.id,
          req.params.id,
          q.questionText,
          q.category || "",
          q.priority || "",
          q.status || "",
          q.answer || "",
          q.answeredBy || "",
        ]
      );
    }
    await run("COMMIT");
    res.json({ ok: true, count: questions.length });
  } catch (err) {
    await run("ROLLBACK");
    res.status(500).json({ error: "Failed to import questions" });
  }
});

app.put("/api/questions/:id", async (req, res) => {
  const { questionText, category, priority, status, answer, answeredBy } = req.body;
  if (!questionText) return res.status(400).json({ error: "Question text required" });
  try {
    await run(
      `UPDATE questions SET questionText = ?, category = ?, priority = ?, status = ?, answer = ?, answeredBy = ?
       WHERE id = ?`
      , [questionText, category || "", priority || "", status || "", answer || "", answeredBy || "", req.params.id]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to update question" });
  }
});

app.delete("/api/questions/:id", async (req, res) => {
  try {
    await run(`DELETE FROM questions WHERE id = ?`, [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete question" });
  }
});

const staticRoot = path.join(__dirname, "..");
app.use(express.static(staticRoot));

const port = process.env.PORT || 3000;
initDb().then(() => {
  app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
  });
});
