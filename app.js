import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://aqjnziohauffabqwnlyl.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_7t_Ed8FIKYYVMtcg8WIqQQ_8XMMc7n3";

// غيّر باسورد القائد من هنا وقت ما تحب
const LEADER_PASSCODE = "boka123";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const gateScreen = document.getElementById("gateScreen");
const appWorkspace = document.getElementById("appWorkspace");
const leaderComposer = document.getElementById("leaderComposer");
const leaderAuthBox = document.getElementById("leaderAuthBox");
const leaderPasswordInput = document.getElementById("leaderPassword");
const authError = document.getElementById("authError");
const roleBadge = document.getElementById("roleBadge");
const entriesList = document.getElementById("entriesList");
const entriesCount = document.getElementById("entriesCount");

let currentRole = sessionStorage.getItem("kashaf_role") || null; // "leader" | "member" | null

function applyRoleUI() {
  if (!currentRole) {
    gateScreen.classList.remove("hidden");
    appWorkspace.classList.add("hidden");
    roleBadge.textContent = "اختيار الدور";
    roleBadge.classList.remove("leader-active");
    return;
  }

  gateScreen.classList.add("hidden");
  appWorkspace.classList.remove("hidden");

  if (currentRole === "leader") {
    leaderComposer.classList.remove("hidden");
    roleBadge.textContent = "قائد • وضع النشر والحضور";
    roleBadge.classList.add("leader-active");
  } else {
    leaderComposer.classList.add("hidden");
    roleBadge.textContent = "شخص عادي • قراءة فقط";
    roleBadge.classList.remove("leader-active");
  }

  loadGuide();
}

function setRole(role) {
  currentRole = role;
  if (role) {
    sessionStorage.setItem("kashaf_role", role);
  } else {
    sessionStorage.removeItem("kashaf_role");
  }
  applyRoleUI();
}

document.getElementById("enterMemberBtn").addEventListener("click", () => {
  setRole("member");
});

document.getElementById("openLeaderLoginBtn").addEventListener("click", () => {
  leaderAuthBox.classList.toggle("hidden");
  authError.classList.add("hidden");
  leaderPasswordInput.focus();
});

function handleLeaderLogin() {
  const typedPass = leaderPasswordInput.value.trim();
  if (typedPass === LEADER_PASSCODE) {
    leaderPasswordInput.value = "";
    authError.classList.add("hidden");
    leaderAuthBox.classList.add("hidden");
    setRole("leader");
  } else {
    authError.classList.remove("hidden");
    leaderAuthBox.classList.remove("shake");
    void leaderAuthBox.offsetWidth;
    leaderAuthBox.classList.add("shake");
  }
}

document.getElementById("confirmLeaderBtn").addEventListener("click", handleLeaderLogin);
leaderPasswordInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") handleLeaderLogin();
});

document.getElementById("switchRoleBtn").addEventListener("click", () => {
  setRole(null);
});

document.getElementById("logoutLeaderBtn").addEventListener("click", () => {
  setRole("member");
});

// نخزن المدة والحضور داخل نفس حقل category بدون تغيير هيكل الجدول
function packMeta(category, duration, attendance) {
  const parts = [category || "عام"];
  if (duration) parts.push(`المدة: ${duration}`);
  if (attendance) parts.push(`الحضور: ${attendance}`);
  return parts.join(" || ");
}

function unpackMeta(raw) {
  if (!raw) return { category: "عام", duration: "", attendance: "" };
  const chunks = raw.split(" || ");
  return {
    category: chunks[0] || "عام",
    duration: chunks.find((c) => c.startsWith("المدة: "))?.replace("المدة: ", "") || "",
    attendance: chunks.find((c) => c.startsWith("الحضور: "))?.replace("الحضور: ", "") || ""
  };
}

async function loadGuide() {
  const { data, error } = await supabase
    .from("scout_lessons")
    .select("*")
    .order("id", { ascending: false });

  if (error) {
    console.error(error.message);
    entriesList.innerHTML = `<div class="empty">تعذر تحميل الدليل حالياً.</div>`;
    return;
  }

  const rows = data || [];
  entriesCount.textContent = `${rows.length} سجلات`;
  entriesList.innerHTML = "";

  if (rows.length === 0) {
    entriesList.innerHTML = `<div class="empty">لا توجد سجلات في الدليل بعد.</div>`;
    return;
  }

  rows.forEach((item, index) => {
    const meta = unpackMeta(item.category);
    const card = document.createElement("article");
    card.className = "entry-card";
    card.style.animationDelay = `${Math.min(index * 45, 240)}ms`;
    card.innerHTML = `
      <div class="entry-meta">
        <span class="meta-tag">${meta.category}</span>
        ${meta.duration ? `<span class="meta-time">المدة: ${meta.duration}</span>` : ""}
        ${meta.attendance ? `<span class="meta-attendance">الحضور: ${meta.attendance}</span>` : ""}
      </div>
      <div class="entry-title">${item.title}</div>
      ${item.notes ? `<div class="entry-notes">${item.notes}</div>` : ""}
    `;
    entriesList.appendChild(card);
  });
}

document.getElementById("addEntryBtn").addEventListener("click", async () => {
  if (currentRole !== "leader") {
    alert("وضع القائد فقط هو المسموح له بالنشر.");
    return;
  }

  const title = document.getElementById("lessonTitle").value.trim();
  const category = document.getElementById("lessonCategory").value;
  const duration = document.getElementById("sessionDuration").value.trim();
  const attendance = document.getElementById("attendanceSummary").value.trim();
  const notes = document.getElementById("lessonNotes").value.trim();

  if (!title) {
    alert("اكتب موضوع اليوم أو الدرس أولاً.");
    return;
  }

  const packedCategory = packMeta(category, duration, attendance);

  const { error } = await supabase
    .from("scout_lessons")
    .insert([{ title, category: packedCategory, notes }]);

  if (error) {
    alert("حصل خطأ أثناء النشر: " + error.message);
    return;
  }

  document.getElementById("lessonTitle").value = "";
  document.getElementById("sessionDuration").value = "";
  document.getElementById("attendanceSummary").value = "";
  document.getElementById("lessonNotes").value = "";
  document.getElementById("lessonCategory").value = "ثقافي";

  await loadGuide();
});

applyRoleUI();