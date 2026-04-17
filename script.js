const levels = document.querySelectorAll('.level-btn');
const startBtn = document.getElementById('start-btn');
const viewLB = document.getElementById('view-leaderboard');
const startScreen = document.getElementById('start-screen');
const quizBox = document.getElementById('quiz-box');
const questionEl = document.getElementById('question');
const optionsEl = document.getElementById('options');
const nextBtn = document.getElementById('next-btn');
const timerFill = document.getElementById('timer-fill');
const qCount = document.getElementById('question-count');

let allQuestions = {}, quizData = [], current = 0, score = 0, selected = false, timer;
let chosenLevel = '';

allQuestions.easy = [
  { question: "Which data structure works on FIFO principle?", options:["Stack","Queue"," Linked List","Tree"], answer:"Queue" },
  { question: " Mother of all programming languages??", options:["Python","Java","C++","C"], answer:"C" },
  { question: "What comes after 3?", options:["4","5","2","1"], answer:"4" },
  { question: "Opposite of hot?", options:["Cold","Fire","Sun","Boil"], answer:"Cold" },
  { question: "Cat is a?", options:["Fruit","Animal","Car","Plant"], answer:"Animal" }
];
allQuestions.medium = [
  { question: "symbol used for single-line comments in C++?", options:["/*","//","#","<>"], answer:"//" },
  { question: "Web styling language?", options:["Java","Python","CSS","C++"], answer:"CSS" },
  { question: "What is 12/4?", options:["3","4","2","6"], answer:"3" },
  { question: "Planet closest to sun?", options:["Mars","Mercury","Venus","Earth"], answer:"Mercury" },
  { question: "HTML is a?", options:["Markup","Code","Script","Style"], answer:"Markup" }
];
allQuestions.hard = [
  { question: "5+'5' in JS?", options:["10","55","NaN","undefined"], answer:"55" },
  { question: "Sleeping is ___ paradigm?", options:["OOP","Functional","Logical","Sleeping"], answer:"Sleeping" },
  { question: "console.log(typeof NaN)?", options:["NaN","undefined","number","object"], answer:"number" },
  { question: "Which is NOT primitive?", options:["Boolean","String","Object","Number"], answer:"Object" },
  { question: "JS runs in?", options:["Browser","Compiler","Server only","Terminal"], answer:"Browser" }
];

levels.forEach(btn => {
  btn.onclick = () => {
    chosenLevel = btn.dataset.level;
    quizData = [...allQuestions[chosenLevel]];
    startBtn.disabled = false;
  }
});

viewLB.onclick = () => showLeaderboard();

startBtn.onclick = () => {
  startScreen.classList.add('hidden');
  quizBox.classList.remove('hidden');
  loadQuestion();
};

nextBtn.onclick = () => {
  if (!selected) return;
  current++; selected = false;
  if (current < quizData.length) loadQuestion();
  else finishQuiz();
};

function loadQuestion() {
  const q = quizData[current];
  questionEl.textContent = q.question;
  optionsEl.innerHTML = '';
  nextBtn.disabled = true;
  qCount.textContent = `Question ${current + 1}/${quizData.length}`;
  clearInterval(timer);
  let t = 10; timerFill.style.width = '100%';
  timer = setInterval(() => {
    t--;
    timerFill.style.width = `${(t / 10) * 100}%`;
    if (t <= 0) {
      clearInterval(timer);
      lockOptions();
      nextBtn.disabled = false;
    }
  }, 1000);

  q.options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'option';
    btn.innerHTML = `<span>${String.fromCharCode(65 + i)}</span> ${opt}`;
    btn.onclick = () => selectOption(btn, q.answer, opt);
    optionsEl.appendChild(btn);
  });
}

function selectOption(btn, answer, chosen) {
  if (selected) return;
  selected = true; clearInterval(timer); nextBtn.disabled = false;
  recordAnswer({ question: questionEl.textContent, chosen, correct: answer });
  document.querySelectorAll('.option').forEach(b => {
    b.disabled = true;
    if (b.textContent.slice(2).trim() === answer) b.classList.add('correct');
    else if (b === btn) b.classList.add('wrong');
  });
  if (chosen === answer) score++;
}

let resultLog = [];
function recordAnswer(log) {
  resultLog.push(log);
}

function lockOptions() {
  document.querySelectorAll('.option').forEach(b => {
    b.disabled = true;
    const text = b.textContent.slice(2).trim();
    if (text === quizData[current].answer) b.classList.add('correct');
  });
  selected = true;
}

function finishQuiz() {
  const name = prompt('Enter name:', 'Anonymous') || 'Anonymous';

  // ✅ Send score to backend instead of localStorage
  fetch("http://localhost:5000/api/leaderboard", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, level: chosenLevel, score })
  })
    .then(res => res.json())
    .then(() => {
      // After saving, show results
      quizBox.innerHTML = `
        <h2>Your Score: ${score}/${quizData.length}</h2>
        <button id="download-btn">Download Result</button>
        <button onclick="location.reload()">Restart</button>
      `;
      document.getElementById('download-btn').onclick = downloadAsText;
    })
    .catch(err => {
      console.error("❌ Error saving score:", err);
      alert("Something went wrong while saving your score.");
    });
}


function downloadAsText() {
  let txt = `Quiz Results\nLevel: ${chosenLevel}\nScore: ${score}/${quizData.length}\n\n`;
  resultLog.forEach(r => {
    txt += `Q: ${r.question}\nYour Answer: ${r.chosen}\nCorrect Answer: ${r.correct}\n\n`;
  });

  const blob = new Blob([txt], { type: 'text/plain' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'quiz-results.txt';
  link.click();
}

function showLeaderboard() {
  const levelToShow = chosenLevel || 'easy';

  fetch(`http://localhost:5000/api/leaderboard/${levelToShow}`)
    .then(res => res.json())
    .then(top => {
      let html = `<h2>🏆 Top 6 - ${levelToShow.toUpperCase()} Level</h2><ol>`;
      top.forEach(p => html += `<li>${p.name}: ${p.score}</li>`);
      html += '</ol><button onclick="location.reload()">🔙 Back</button>';
      quizBox.innerHTML = html;
      startScreen.classList.add('hidden');
      quizBox.classList.remove('hidden');
    })
    .catch(err => {
      console.error(err);
      quizBox.innerHTML = `<h2>Error loading leaderboard</h2><button onclick="location.reload()">🔙 Back</button>`;
      startScreen.classList.add('hidden');
      quizBox.classList.remove('hidden');
    });
}

