/* نسخة تجريبية محلية (بدون Firebase) */
/* مؤقتاً للاختبار: تسجيل/دخول/امتحان/حفظ النتائج في localStorage */
const ADMIN_EMAIL = "teacher@example.com"; // غيّر لبريدك لو عايز لوحة المدرس

// DOM
const authSection = document.getElementById('authSection');
const dashboard = document.getElementById('dashboard');
const adminPanel = document.getElementById('adminPanel');
const yearEl = document.getElementById('year');
yearEl.textContent = new Date().getFullYear();

// Tabs
document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab).classList.add('active');
  });
});

// Fake DB in localStorage
let fakeDB = { users: {}, results: [] };
function loadFakeDB() {
  const raw = localStorage.getItem('lms_fake_db');
  fakeDB = raw ? JSON.parse(raw) : { users: {}, results: [] };
}
function saveFakeDB() {
  localStorage.setItem('lms_fake_db', JSON.stringify(fakeDB));
}

// Current user
let currentUser = JSON.parse(localStorage.getItem('lms_currentUser') || 'null');

function setCurrentUser(u) {
  currentUser = u;
  if (u) localStorage.setItem('lms_currentUser', JSON.stringify(u));
  else localStorage.removeItem('lms_currentUser');
  updateUIForAuth();
}

// Sign up
document.getElementById('signupBtn').addEventListener('click', () => {
  loadFakeDB();
  const name = document.getElementById('signupName').value.trim();
  const grade = document.getElementById('signupGrade').value;
  const email = document.getElementById('signupEmail').value.trim();
  const pass = document.getElementById('signupPassword').value.trim();
  if (!name || !email || !pass) return alert('اكمل البيانات لو سمحت');
  // check existing
  const exists = Object.values(fakeDB.users).find(u => u.email === email);
  if (exists) return alert('الإيميل مستخدم بالفعل، جرّب تسجيل الدخول');
  const uid = 'u' + Date.now();
  fakeDB.users[uid] = { uid, name, grade, email, password: pass, isTeacher: (email === ADMIN_EMAIL) };
  saveFakeDB();
  setCurrentUser({ uid, name, grade, email });
  alert('تم إنشاء الحساب (نسخة تجريبية محلياً)');
});

// Login
document.getElementById('loginBtn').addEventListener('click', () => {
  loadFakeDB();
  const email = document.getElementById('loginEmail').value.trim();
  const pass = document.getElementById('loginPassword').value.trim();
  const user = Object.values(fakeDB.users).find(u => u.email === email && u.password === pass);
  if (!user) return alert('بيانات خاطئة أو المستخدم غير موجود');
  setCurrentUser({ uid: user.uid, name: user.name, grade: user.grade, email: user.email });
});

// Logout
document.getElementById('logoutBtn').addEventListener('click', () => setCurrentUser(null));

// UI update
function updateUIForAuth() {
  if (currentUser) {
    authSection.classList.add('hidden');
    dashboard.classList.remove('hidden');
    document.getElementById('studentInfo').textContent = `${currentUser.name} — الصف: ${currentUser.grade || 'غير محدد'}`;
    if (currentUser.email === ADMIN_EMAIL || (fakeDB.users[currentUser.uid] && fakeDB.users[currentUser.uid].isTeacher)) {
      adminPanel.classList.remove('hidden');
      loadAdminTable();
    } else {
      adminPanel.classList.add('hidden');
    }
    loadMyAttempts(currentUser.uid);
  } else {
    authSection.classList.remove('hidden');
    dashboard.classList.add('hidden');
    adminPanel.classList.add('hidden');
  }
}

// Sample EXAMS (نفس الشكل)
const EXAMS = {
  "أولى ثانوي": { "تاريخ": [{ id: "1H1", title: "تاريخ تجريبي 1", questions: [{q:"متى حدث كذا؟", options:["أ","ب","ج","د"], answer:0}] }] },
  "تانية ثانوي": { "تاريخ": [{ id: "2H1", title: "تاريخ تجريبي 2", questions: [{q:"سؤال؟", options:["أ","ب","ج","د"], answer:1}] }], "جغرافيا":[{ id:"2G1", title:"جغرافيا تجريبي", questions:[{q:"سؤال جغرافيا؟", options:["أ","ب","ج","د"], answer:2}]}] },
  "تالتة ثانوي": { "تاريخ":[{ id:"3H1", title:"تاريخ تالتة", questions:[{q:"سؤال تالتة؟", options:["أ","ب","ج","د"], answer:3}] }], "جغرافيا":[{ id:"3G1", title:"جغرافيا تالتة", questions:[{q:"سؤال؟", options:["أ","ب","ج","د"], answer:0}]}] }
};

// Exam selection handlers
const examPicker = document.getElementById('examPicker');
const examPickerTitle = document.getElementById('examPickerTitle');
const examList = document.getElementById('examList');
const quizArea = document.getElementById('quizArea');
const questionsContainer = document.getElementById('questionsContainer');
const quizTitle = document.getElementById('quizTitle');
const quizMeta = document.getElementById('quizMeta');
const submitQuizBtn = document.getElementById('submitQuiz');
const cancelQuizBtn = document.getElementById('cancelQuiz');
const quizResult = document.getElementById('quizResult');
let currentSelection = { grade: null, subject: null, exam: null };

document.querySelectorAll('.grade .subject-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const grade = btn.closest('.grade').dataset.grade;
    const subject = btn.dataset.subject;
    showExamPicker(grade, subject);
  });
});

function showExamPicker(grade, subject) {
  currentSelection.grade = grade; currentSelection.subject = subject;
  const exams = (EXAMS[grade] && EXAMS[grade][subject]) || [];
  examPickerTitle.textContent = `اختر امتحان — ${grade} / ${subject}`;
  examList.innerHTML = '';
  if (!exams.length) examList.innerHTML = `<div class="exam-card"><p>لا يوجد امتحانات حالياً لهذه المادة.</p></div>`;
  else {
    exams.forEach(ex => {
      const card = document.createElement('div'); card.className = 'exam-card';
      card.innerHTML = `<h4>${ex.title}</h4><p>عدد الأسئلة: ${ex.questions.length}</p><button class="primary">ابدأ</button>`;
      card.querySelector('button').addEventListener('click', () => startQuiz(ex));
      examList.appendChild(card);
    });
  }
  examPicker.classList.remove('hidden'); quizArea.classList.add('hidden'); quizResult.classList.add('hidden');
}

function startQuiz(exam) {
  currentSelection.exam = exam;
  quizTitle.textContent = exam.title;
  quizMeta.textContent = `${currentSelection.grade} — ${currentSelection.subject}`;
  questionsContainer.innerHTML = '';
  exam.questions.forEach((item, idx) => {
    const qDiv = document.createElement('div'); qDiv.className = 'question';
    qDiv.innerHTML = `<h5>${idx+1}) ${item.q}</h5>`;
    const opts = document.createElement('div'); opts.className = 'options';
    item.options.forEach((opt, i) => {
      const optDiv = document.createElement('label'); optDiv.className='option';
      optDiv.innerHTML = `<input type="radio" name="q${idx}" value="${i}"/> <span>${opt}</span>`;
      opts.appendChild(optDiv);
    });
    qDiv.appendChild(opts); questionsContainer.appendChild(qDiv);
  });
  examPicker.classList.add('hidden'); quizArea.classList.remove('hidden'); quizResult.classList.add('hidden');
}

submitQuizBtn.addEventListener('click', () => {
  const exam = currentSelection.exam; if (!exam) return;
  let correct = 0;
  exam.questions.forEach((item, idx) => {
    const sel = document.querySelector(`input[name="q${idx}"]:checked`);
    if (sel && Number(sel.value) === item.answer) correct++;
  });
  const total = exam.questions.length; const score = correct;
  quizResult.classList.remove('hidden'); quizResult.textContent = `نتيجتك: ${score} من ${total}`;
  // save locally
  if (currentUser) {
    loadFakeDB();
    fakeDB.results.unshift({
      userId: currentUser.uid,
      name: currentUser.name,
      email: currentUser.email,
      grade: currentSelection.grade,
      subject: currentSelection.subject,
      examId: exam.id,
      examTitle: exam.title,
      score, total, createdAt: Date.now()
    });
    saveFakeDB();
    loadMyAttempts(currentUser.uid);
    if (currentUser.email === ADMIN_EMAIL) loadAdminTable();
  }
});

cancelQuizBtn.addEventListener('click', () => { quizArea.classList.add('hidden'); examPicker.classList.remove('hidden'); });

// my attempts
function loadMyAttempts(uid) {
  const list = document.getElementById('attemptsList'); list.innerHTML = '';
  loadFakeDB();
  const arr = fakeDB.results.filter(r => r.userId === uid).sort((a,b)=> b.createdAt - a.createdAt);
  arr.forEach(r => {
    const li = document.createElement('li');
    li.textContent = `${r.examTitle} — ${r.grade}/${r.subject} — ${r.score}/${r.total} — ${new Date(r.createdAt).toLocaleString('ar-EG')}`;
    list.appendChild(li);
  });
}

// admin table
document.getElementById('refreshAdmin').addEventListener('click', loadAdminTable);
function loadAdminTable() {
  const tbody = document.querySelector('#resultsTable tbody'); tbody.innerHTML = '';
  loadFakeDB();
  fakeDB.results.sort((a,b)=> b.createdAt - a.createdAt).forEach(r => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${r.name||''}</td><td>${r.email||''}</td><td>${r.grade||''}</td><td>${r.subject||''}</td><td>${r.examTitle||''}</td><td>${r.score}</td><td>${r.total}</td><td>${new Date(r.createdAt).toLocaleString('ar-EG')}</td>`;
    tbody.appendChild(tr);
  });
}

// init
loadFakeDB();
updateUIForAuth();
