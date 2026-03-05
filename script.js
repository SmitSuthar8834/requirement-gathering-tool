const firebaseConfig = {
  apiKey: "AIzaSyCbTKzcT1FiIa4AWs-gyWXsIfuY-6mM5sY",
  authDomain: "requirement-gathering-to-cd36a.firebaseapp.com",
  projectId: "requirement-gathering-to-cd36a",
  storageBucket: "requirement-gathering-to-cd36a.firebasestorage.app",
  messagingSenderId: "736791617203",
  appId: "1:736791617203:web:ac69652d6cb131c9b69ac6",
  measurementId: "G-MM6RZPB1E0",
};

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-app.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  writeBatch,
} from "https://www.gstatic.com/firebasejs/12.10.0/firebase-firestore.js";

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const state = {
  projects: [],
  activeProjectId: null,
  activeProject: null,
  editingQuestionId: null,
};

const dashboardPage = document.getElementById("dashboard");
const projectDetailPage = document.getElementById("project-detail");
const projectList = document.getElementById("project-list");
const emptyProjects = document.getElementById("empty-projects");
const projectTitle = document.getElementById("project-title");
const projectMeta = document.getElementById("project-meta");
const questionRows = document.getElementById("question-rows");
const progressSummary = document.getElementById("progress-summary");
const totalQuestionsEl = document.getElementById("total-questions");
const answeredQuestionsEl = document.getElementById("answered-questions");
const unansweredQuestionsEl = document.getElementById("unanswered-questions");
const progressFill = document.getElementById("progress-fill");
const unansweredList = document.getElementById("unanswered-list");

const projectModal = document.getElementById("project-modal");
const projectForm = document.getElementById("project-form");
const questionModal = document.getElementById("question-modal");
const questionForm = document.getElementById("question-form");
const questionModalTitle = document.getElementById("question-modal-title");

const answerPanel = document.getElementById("answer-panel");
const panelQuestion = document.getElementById("panel-question");
const panelStatus = document.getElementById("panel-status");
const panelAnswer = document.getElementById("panel-answer");
const panelAnsweredBy = document.getElementById("panel-answered-by");
const answerForm = document.getElementById("answer-form");
const closePanelBtn = document.getElementById("close-panel");

const navDashboard = document.getElementById("nav-dashboard");
const navCreate = document.getElementById("nav-create");
const createProjectBtn = document.getElementById("create-project");
const backDashboardBtn = document.getElementById("back-dashboard");
const addQuestionBtn = document.getElementById("add-question");
const exportPdfBtn = document.getElementById("export-pdf");
const importQuestionsBtn = document.getElementById("import-questions");
const importFileInput = document.getElementById("import-file");

const closeProjectBtn = document.getElementById("close-project");
const closeQuestionBtn = document.getElementById("close-question");

const projectDateInput = document.getElementById("project-date");
const questionTextInput = document.getElementById("question-text");
const questionCategoryInput = document.getElementById("question-category");
const questionPriorityInput = document.getElementById("question-priority");
const questionStatusInput = document.getElementById("question-status");
const answerTextInput = document.getElementById("answer-text");
const answeredByInput = document.getElementById("answered-by");

function setActivePage(page) {
  dashboardPage.classList.toggle("active", page === "dashboard");
  projectDetailPage.classList.toggle("active", page === "project");
}

function openProjectModal() {
  projectForm.reset();
  projectDateInput.valueAsDate = new Date();
  projectModal.showModal();
}

function closeProjectModal() {
  projectModal.close();
}

function openQuestionModal(editingQuestion = null) {
  state.editingQuestionId = editingQuestion ? editingQuestion.id : null;
  questionModalTitle.textContent = editingQuestion ? "Edit Question" : "Add Question";
  questionForm.reset();

  if (editingQuestion) {
    questionTextInput.value = editingQuestion.questionText;
    questionCategoryInput.value = editingQuestion.category;
    questionPriorityInput.value = editingQuestion.priority;
    questionStatusInput.value = editingQuestion.status;
    answerTextInput.value = editingQuestion.answer || "";
    answeredByInput.value = editingQuestion.answeredBy || "";
  }

  questionModal.showModal();
}

function closeQuestionModal() {
  questionModal.close();
}

function renderDashboard() {
  projectList.innerHTML = "";
  if (state.projects.length === 0) {
    emptyProjects.style.display = "block";
    return;
  }

  emptyProjects.style.display = "none";
  state.projects.forEach((project) => {
    const card = document.createElement("div");
    card.className = "card";
    const answered = project.answeredQuestions ?? 0;
    const total = project.totalQuestions ?? 0;
    card.innerHTML = `
      <div>
        <h4>${project.projectName}</h4>
        <small>${project.clientName}</small>
      </div>
      <p>${project.description || "No description"}</p>
      <small>Created: ${project.dateCreated}</small>
      <small>${answered} / ${total} Questions Answered</small>
      <div class="card-actions">
        <button class="primary" data-open="${project.id}">Open</button>
        <button class="secondary" data-delete="${project.id}">Delete</button>
      </div>
    `;
    projectList.appendChild(card);
  });
}

function renderProjectDetail() {
  const project = state.activeProject;
  if (!project) return;

  projectTitle.textContent = project.projectName;
  projectMeta.textContent = `${project.clientName} • Created ${project.dateCreated}`;

  const total = project.questions.length;
  const answered = project.questions.filter((q) => q.status === "Answered").length;
  const unanswered = total - answered;
  const percentage = total === 0 ? 0 : Math.round((answered / total) * 100);

  progressSummary.textContent = `${answered} / ${total} Questions Answered`;
  totalQuestionsEl.textContent = `Total: ${total}`;
  answeredQuestionsEl.textContent = `Answered: ${answered}`;
  unansweredQuestionsEl.textContent = `Unanswered: ${unanswered}`;
  progressFill.style.width = `${percentage}%`;

  unansweredList.innerHTML = "";
  const unansweredQuestions = project.questions.filter((q) => q.status !== "Answered");
  if (unansweredQuestions.length === 0) {
    const li = document.createElement("li");
    li.textContent = "All questions are answered.";
    unansweredList.appendChild(li);
  } else {
    unansweredQuestions.forEach((q) => {
      const li = document.createElement("li");
      li.textContent = q.questionText;
      unansweredList.appendChild(li);
    });
  }

  questionRows.innerHTML = "";
  if (project.questions.length === 0) {
    const empty = document.createElement("div");
    empty.className = "row";
    empty.textContent = "No questions yet. Add the first question to capture requirements.";
    questionRows.appendChild(empty);
    return;
  }

  project.questions.forEach((question) => {
    const row = document.createElement("div");
    row.className = "row";
    row.dataset.openQuestion = question.id;
    const answerPreview = question.answer ? `<div class="answer-preview">${question.answer}</div>` : "";

    row.innerHTML = `
      <div>
        <div class="question-text">${question.questionText}</div>
        ${answerPreview}
      </div>
      <div>${question.category}</div>
      <div>${question.priority}</div>
      <div>${question.status}</div>
      <div>${question.answeredBy || "-"}</div>
      <div class="actions">
        <button class="secondary" data-edit="${question.id}">Edit</button>
        <button class="ghost" data-delete-question="${question.id}">Delete</button>
      </div>
    `;
    questionRows.appendChild(row);
  });
}

async function refreshDashboard() {
  const projectsSnapshot = await getDocs(query(collection(db, "projects"), orderBy("createdAt", "desc")));
  const projects = projectsSnapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));

  const enriched = await Promise.all(
    projects.map(async (project) => {
      const questionsSnap = await getDocs(collection(db, "projects", project.id, "questions"));
      const questions = questionsSnap.docs.map((q) => q.data());
      const answered = questions.filter((q) => q.status === "Answered").length;
      return {
        ...project,
        totalQuestions: questions.length,
        answeredQuestions: answered,
      };
    })
  );

  state.projects = enriched;
  renderDashboard();
}

async function loadProjectDetail(projectId) {
  const projectSnap = await getDoc(doc(db, "projects", projectId));
  if (!projectSnap.exists()) {
    alert("Project not found");
    return;
  }
  const project = { id: projectSnap.id, ...projectSnap.data() };
  const questionsSnap = await getDocs(collection(db, "projects", projectId, "questions"));
  const questions = questionsSnap.docs
    .map((q) => ({ id: q.id, ...q.data() }))
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  state.activeProject = { ...project, questions };
  renderProjectDetail();
}

async function createProjectFromForm(formData) {
  const project = {
    id: crypto.randomUUID(),
    clientName: formData.get("clientName").trim(),
    projectName: formData.get("projectName").trim(),
    description: formData.get("description").trim(),
    dateCreated: formData.get("dateCreated"),
    createdAt: Date.now(),
  };

  await setDoc(doc(db, "projects", project.id), project);
  await refreshDashboard();
}

async function upsertQuestion(formData) {
  const projectId = state.activeProjectId;
  if (!projectId) return;

  const payload = {
    id: state.editingQuestionId || crypto.randomUUID(),
    questionText: formData.get("questionText").trim(),
    category: formData.get("category").trim(),
    priority: formData.get("priority"),
    status: formData.get("status"),
    answer: formData.get("answer").trim(),
    answeredBy: formData.get("answeredBy").trim(),
  };

  if (state.editingQuestionId) {
    await updateDoc(doc(db, "projects", projectId, "questions", payload.id), {
      questionText: payload.questionText,
      category: payload.category,
      priority: payload.priority,
      status: payload.status,
      answer: payload.answer,
      answeredBy: payload.answeredBy,
    });
  } else {
    await setDoc(doc(db, "projects", projectId, "questions", payload.id), {
      ...payload,
      createdAt: Date.now(),
    });
  }

  await loadProjectDetail(projectId);
}

async function addImportedQuestions(questions) {
  const projectId = state.activeProjectId;
  if (!projectId) return;
  if (!questions.length) return;

  const cleaned = questions
    .map((q) => ({
      id: crypto.randomUUID(),
      questionText: (q.questionText || "").trim(),
      category: (q.category || "General").trim() || "General",
      priority: q.priority || "Medium",
      status: q.status || "Unanswered",
      answer: (q.answer || "").trim(),
      answeredBy: (q.answeredBy || "").trim(),
    }))
    .filter((q) => q.questionText.length > 0);

  if (cleaned.length === 0) return;

  const batch = writeBatch(db);
  cleaned.forEach((q) => {
    batch.set(doc(db, "projects", projectId, "questions", q.id), {
      ...q,
      createdAt: Date.now(),
    });
  });
  await batch.commit();
  await loadProjectDetail(projectId);
}

function normalizeHeader(header) {
  return header.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function mapRowToQuestion(row) {
  const entry = {};
  const directMap = {
    question: "questionText",
    questiontext: "questionText",
    text: "questionText",
    category: "category",
    priority: "priority",
    status: "status",
    answer: "answer",
    answeredby: "answeredBy",
    answeredbyname: "answeredBy",
  };

  Object.keys(row).forEach((key) => {
    const normalized = normalizeHeader(key);
    const target = directMap[normalized];
    if (target) entry[target] = row[key];
  });

  if (!entry.questionText) {
    const firstValue = Object.values(row)[0];
    if (firstValue) entry.questionText = String(firstValue);
  }

  return entry;
}

function loadExternalScript(url) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = url;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load ${url}`));
    document.head.appendChild(script);
  });
}

async function ensureXlsxLoaded() {
  if (window.XLSX) return;
  const urls = [
    "https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js",
    "https://cdn.jsdelivr.net/npm/xlsx@0.20.3/dist/xlsx.full.min.js",
    "https://unpkg.com/xlsx@0.20.3/dist/xlsx.full.min.js",
  ];
  for (const url of urls) {
    try {
      await loadExternalScript(url);
      if (window.XLSX) return;
    } catch (err) {
      // Try next CDN
    }
  }
}

async function ensureMammothLoaded() {
  if (window.mammoth) return;
  const urls = [
    "https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js",
    "https://cdn.jsdelivr.net/npm/mammoth@1.6.0/mammoth.browser.min.js",
    "https://unpkg.com/mammoth@1.6.0/mammoth.browser.min.js",
  ];
  for (const url of urls) {
    try {
      await loadExternalScript(url);
      if (window.mammoth) return;
    } catch (err) {
      // Try next CDN
    }
  }
}

async function importFromExcelOrCsv(file) {
  await ensureXlsxLoaded();
  if (!window.XLSX) {
    alert("Excel import library failed to load. Check your network or CDN access.");
    return [];
  }

  const isCsv = file.name.toLowerCase().endsWith(".csv");
  const data = await new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    if (isCsv) {
      reader.readAsText(file);
    } else {
      reader.readAsArrayBuffer(file);
    }
  });

  const workbook = XLSX.read(data, { type: isCsv ? "string" : "array" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!sheet) return [];

  return XLSX.utils.sheet_to_json(sheet, { defval: "" });
}

async function importFromWord(file) {
  await ensureMammothLoaded();
  if (!window.mammoth) {
    alert("Word import library failed to load. Check your network or CDN access.");
    return [];
  }

  const arrayBuffer = await file.arrayBuffer();
  const result = await window.mammoth.extractRawText({ arrayBuffer });
  const lines = result.value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.map((line) => ({ questionText: line }));
}

async function handleImportFile(file) {
  if (!state.activeProjectId) {
    alert("Open a project before importing questions.");
    return;
  }

  const lower = file.name.toLowerCase();
  if (lower.endsWith(".docx")) {
    const rows = await importFromWord(file);
    const questions = rows.map((row) => mapRowToQuestion(row));
    addImportedQuestions(questions);
  } else if (lower.endsWith(".xlsx") || lower.endsWith(".xls") || lower.endsWith(".csv")) {
    const rows = await importFromExcelOrCsv(file);
    const questions = rows.map(mapRowToQuestion);
    addImportedQuestions(questions);
  } else {
    alert("Unsupported file type. Use .xlsx, .xls, .csv, or .docx.");
  }
}

async function deleteProject(projectId) {
  const questionsSnap = await getDocs(collection(db, "projects", projectId, "questions"));
  const batch = writeBatch(db);
  questionsSnap.docs.forEach((docSnap) => batch.delete(docSnap.ref));
  await batch.commit();
  await deleteDoc(doc(db, "projects", projectId));
  await refreshDashboard();
  if (state.activeProjectId === projectId) {
    state.activeProjectId = null;
    state.activeProject = null;
    setActivePage("dashboard");
  }
}

async function deleteQuestion(questionId) {
  const projectId = state.activeProjectId;
  if (!projectId) return;
  await deleteDoc(doc(db, "projects", projectId, "questions", questionId));
  await loadProjectDetail(projectId);
}

async function openProject(projectId) {
  state.activeProjectId = projectId;
  setActivePage("project");
  await loadProjectDetail(projectId);
}

function openAnswerPanel(question) {
  if (!question) return;
  panelQuestion.textContent = question.questionText;
  panelStatus.value = question.status || "Unanswered";
  panelAnswer.value = question.answer || "";
  panelAnsweredBy.value = question.answeredBy || "";
  answerPanel.classList.add("open");
  answerPanel.setAttribute("aria-hidden", "false");
  answerPanel.dataset.questionId = question.id;
}

function closeAnswerPanel() {
  answerPanel.classList.remove("open");
  answerPanel.setAttribute("aria-hidden", "true");
  answerPanel.dataset.questionId = "";
}

function exportToPdf() {
  const project = state.activeProject;
  if (!project) return;
  if (!window.jspdf) {
    alert("jsPDF failed to load. Please check your connection.");
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  let y = 15;

  doc.setFontSize(16);
  doc.text("Requirement Capture Tool", 14, y);
  y += 10;

  doc.setFontSize(12);
  doc.text(`Client: ${project.clientName}`, 14, y);
  y += 7;
  doc.text(`Project: ${project.projectName}`, 14, y);
  y += 7;
  doc.text(`Created: ${project.dateCreated}`, 14, y);
  y += 10;

  project.questions.forEach((q, index) => {
    const blocks = [
      `Q${index + 1}: ${q.questionText}`,
      `Category: ${q.category}`,
      `Priority: ${q.priority}`,
      `Status: ${q.status}`,
      `Answered By: ${q.answeredBy || "-"}`,
      `Answer: ${q.answer || "-"}`,
      "",
    ];

    blocks.forEach((line) => {
      const wrapped = doc.splitTextToSize(line, 180);
      wrapped.forEach((segment) => {
        if (y > 270) {
          doc.addPage();
          y = 15;
        }
        doc.text(segment, 14, y);
        y += 6;
      });
    });
  });

  doc.save(`${project.projectName.replace(/\s+/g, "-")}-requirements.pdf`);
}

projectForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(projectForm);
  createProjectFromForm(formData);
  closeProjectModal();
});

questionForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(questionForm);
  upsertQuestion(formData);
  closeQuestionModal();
});

projectList.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;

  if (target.dataset.open) {
    openProject(target.dataset.open);
  }
  if (target.dataset.delete) {
    deleteProject(target.dataset.delete);
  }
});

questionRows.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;

  if (target.dataset.edit) {
    const question = state.activeProject?.questions.find((q) => q.id === target.dataset.edit);
    if (question) openQuestionModal(question);
    return;
  }

  if (target.dataset.deleteQuestion) {
    deleteQuestion(target.dataset.deleteQuestion);
    return;
  }

  const row = target.closest(".row");
  if (row?.dataset.openQuestion) {
    const question = state.activeProject?.questions.find((q) => q.id === row.dataset.openQuestion);
    openAnswerPanel(question);
  }
});

navDashboard.addEventListener("click", () => setActivePage("dashboard"));
navCreate.addEventListener("click", openProjectModal);
createProjectBtn.addEventListener("click", openProjectModal);
backDashboardBtn.addEventListener("click", () => setActivePage("dashboard"));
addQuestionBtn.addEventListener("click", () => openQuestionModal());
exportPdfBtn.addEventListener("click", exportToPdf);
closeProjectBtn.addEventListener("click", closeProjectModal);
closeQuestionBtn.addEventListener("click", closeQuestionModal);
importQuestionsBtn.addEventListener("click", () => importFileInput.click());
importFileInput.addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  await handleImportFile(file);
  importFileInput.value = "";
});
closePanelBtn.addEventListener("click", closeAnswerPanel);
answerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const questionId = answerPanel.dataset.questionId;
  const project = state.activeProject;
  if (!questionId || !project) return;
  const question = project.questions.find((q) => q.id === questionId);
  if (!question) return;

  await updateDoc(doc(db, "projects", state.activeProjectId, "questions", questionId), {
    status: panelStatus.value,
    answer: panelAnswer.value.trim(),
    answeredBy: panelAnsweredBy.value.trim(),
  });
  await loadProjectDetail(state.activeProjectId);
  closeAnswerPanel();
});

async function init() {
  await refreshDashboard();
  setActivePage("dashboard");
}

init();
