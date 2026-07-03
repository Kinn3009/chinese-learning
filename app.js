/* =====================================================
   CHINESE LEARNING — APP LOGIC
   ===================================================== */

// =====================================================
// DATA
// =====================================================
const lessons = [
  {
    id: 1,
    title: "Bài 1: Chào hỏi",
    description: "Học các câu chào hỏi cơ bản trong tiếng Trung.",
    grammar: "你 + 好 = Xin chào. Cấu trúc này dùng để chào người khác.",
    words: [
      { hanzi: "你好", pinyin: "nǐ hǎo", meaning: "Xin chào" },
      { hanzi: "您好", pinyin: "nín hǎo", meaning: "Xin chào (trang trọng)" },
      { hanzi: "再见", pinyin: "zài jiàn", meaning: "Tạm biệt" },
      { hanzi: "谢谢", pinyin: "xiè xie", meaning: "Cảm ơn" },
      { hanzi: "不客气", pinyin: "bú kè qi", meaning: "Không có gì" }
    ]
  },
  {
    id: 2,
    title: "Bài 2: Giới thiệu bản thân",
    description: "Học cách nói tên, quốc tịch và nghề nghiệp.",
    grammar: "我叫... = Tôi tên là... / 我是... = Tôi là...",
    words: [
      { hanzi: "我", pinyin: "wǒ", meaning: "Tôi" },
      { hanzi: "你", pinyin: "nǐ", meaning: "Bạn" },
      { hanzi: "叫", pinyin: "jiào", meaning: "Tên là, gọi là" },
      { hanzi: "是", pinyin: "shì", meaning: "Là" },
      { hanzi: "学生", pinyin: "xué sheng", meaning: "Học sinh / sinh viên" }
    ]
  },
  {
    id: 3,
    title: "Bài 3: Số đếm",
    description: "Học số từ 1 đến 10 trong tiếng Trung.",
    grammar: "Số đếm dùng trong tuổi, số điện thoại, giá tiền và ngày tháng.",
    words: [
      { hanzi: "一", pinyin: "yī", meaning: "Một (1)" },
      { hanzi: "二", pinyin: "èr", meaning: "Hai (2)" },
      { hanzi: "三", pinyin: "sān", meaning: "Ba (3)" },
      { hanzi: "四", pinyin: "sì", meaning: "Bốn (4)" },
      { hanzi: "五", pinyin: "wǔ", meaning: "Năm (5)" },
      { hanzi: "六", pinyin: "liù", meaning: "Sáu (6)" },
      { hanzi: "七", pinyin: "qī", meaning: "Bảy (7)" },
      { hanzi: "八", pinyin: "bā", meaning: "Tám (8)" },
      { hanzi: "九", pinyin: "jiǔ", meaning: "Chín (9)" },
      { hanzi: "十", pinyin: "shí", meaning: "Mười (10)" }
    ]
  },
  {
    id: 4,
    title: "Bài 4: Mua sắm",
    description: "Học câu hỏi giá tiền và mẫu câu khi đi mua hàng.",
    grammar: "多少钱？= Bao nhiêu tiền? / 我要... = Tôi muốn...",
    words: [
      { hanzi: "多少钱", pinyin: "duō shao qián", meaning: "Bao nhiêu tiền" },
      { hanzi: "我要", pinyin: "wǒ yào", meaning: "Tôi muốn" },
      { hanzi: "这个", pinyin: "zhè ge", meaning: "Cái này" },
      { hanzi: "那个", pinyin: "nà ge", meaning: "Cái kia" },
      { hanzi: "便宜", pinyin: "pián yi", meaning: "Rẻ" },
      { hanzi: "贵", pinyin: "guì", meaning: "Đắt" }
    ]
  }
];

let notes = JSON.parse(localStorage.getItem("chinese_notes")) || [];
let quizCorrect = 0;
let quizTotal = 0;

// =====================================================
// PARTICLE BACKGROUND
// =====================================================
function initParticles() {
  const canvas = document.getElementById('particleCanvas');
  const ctx = canvas.getContext('2d');
  let particles = [];
  const PARTICLE_COUNT = 50;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  resize();
  window.addEventListener('resize', resize);

  class Particle {
    constructor() {
      this.reset();
    }
    reset() {
      this.x = Math.random() * canvas.width;
      this.y = Math.random() * canvas.height;
      this.size = Math.random() * 2 + 0.5;
      this.speedX = (Math.random() - 0.5) * 0.4;
      this.speedY = (Math.random() - 0.5) * 0.4;
      this.opacity = Math.random() * 0.4 + 0.1;
    }
    update() {
      this.x += this.speedX;
      this.y += this.speedY;
      if (this.x < 0 || this.x > canvas.width) this.speedX *= -1;
      if (this.y < 0 || this.y > canvas.height) this.speedY *= -1;
    }
    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 77, 109, ${this.opacity})`;
      ctx.fill();
    }
  }

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.push(new Particle());
  }

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      p.update();
      p.draw();
    });

    // Draw connecting lines
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 150) {
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(255, 77, 109, ${0.06 * (1 - dist / 150)})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }

    requestAnimationFrame(animate);
  }

  animate();
}

// =====================================================
// NAVIGATION & SECTIONS
// =====================================================
function showSection(sectionId, button) {
  document.querySelectorAll(".section").forEach(section => {
    section.classList.remove("active");
  });
  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.classList.remove("active");
  });

  document.getElementById(sectionId).classList.add("active");
  button.classList.add("active");

  if (sectionId === "quiz") {
    loadQuiz();
  }

  // Scroll to top of content
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Nav scroll effect
window.addEventListener('scroll', () => {
  const nav = document.getElementById('mainNav');
  if (window.scrollY > 100) {
    nav.classList.add('scrolled');
  } else {
    nav.classList.remove('scrolled');
  }
});

// =====================================================
// LESSONS
// =====================================================
function renderLessons() {
  const lessonList = document.getElementById("lessonList");
  lessonList.innerHTML = "";

  lessons.forEach((lesson, index) => {
    const div = document.createElement("div");
    div.className = "lesson-card fade-up";
    div.style.setProperty('--delay', `${index * 0.08}s`);

    div.innerHTML = `
      <div class="lesson-card-number">${lesson.id}</div>
      <h3>${lesson.title}</h3>
      <p class="lesson-desc">${lesson.description}</p>
      <div class="lesson-grammar">
        <strong>📝 Ngữ pháp:</strong> ${lesson.grammar}
      </div>
      <div class="lesson-card-footer">
        <span class="lesson-word-count">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
          ${lesson.words.length} từ vựng
        </span>
        <button class="btn btn-primary" onclick="goToLesson(${lesson.id})">
          Học ngay
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      </div>
    `;

    lessonList.appendChild(div);
  });
}

// =====================================================
// LESSON FILTER
// =====================================================
function renderLessonFilter() {
  const lessonFilter = document.getElementById("lessonFilter");

  lessons.forEach(lesson => {
    const option = document.createElement("option");
    option.value = lesson.id;
    option.textContent = `📖 ${lesson.title}`;
    lessonFilter.appendChild(option);
  });
}

function goToLesson(id) {
  document.getElementById("lessonFilter").value = id;
  renderVocab();

  document.querySelectorAll(".section").forEach(section => {
    section.classList.remove("active");
  });
  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.classList.remove("active");
  });

  document.getElementById("vocab").classList.add("active");
  document.querySelector('[data-section="vocab"]').classList.add("active");

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// =====================================================
// VOCABULARY
// =====================================================
function renderVocab() {
  const vocabList = document.getElementById("vocabList");
  const filterValue = document.getElementById("lessonFilter").value;
  vocabList.innerHTML = "";

  let selectedLessons = lessons;
  if (filterValue !== "all") {
    selectedLessons = lessons.filter(lesson => lesson.id == filterValue);
  }

  selectedLessons.forEach(lesson => {
    const lessonTitle = document.createElement("h3");
    lessonTitle.className = "vocab-lesson-title";
    lessonTitle.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
      ${lesson.title}
    `;
    vocabList.appendChild(lessonTitle);

    lesson.words.forEach(word => {
      const div = document.createElement("div");
      div.className = "word-card";

      div.innerHTML = `
        <div class="word-info">
          <div class="word-hanzi">${word.hanzi}</div>
          <div class="word-pinyin">${word.pinyin}</div>
          <div class="word-meaning">${word.meaning}</div>
        </div>
        <button class="btn btn-speak" onclick="speakChinese('${word.hanzi}')" title="Nghe phát âm">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
        </button>
      `;

      vocabList.appendChild(div);
    });
  });
}

// =====================================================
// TEXT TO SPEECH
// =====================================================
function speakChinese(text) {
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "zh-CN";
  utterance.rate = 0.8;
  speechSynthesis.speak(utterance);
}

// =====================================================
// QUIZ
// =====================================================
function getAllWords() {
  return lessons.flatMap(lesson => lesson.words);
}

function loadQuiz() {
  const words = getAllWords();
  const randomWord = words[Math.floor(Math.random() * words.length)];

  const wrongOptions = words
    .filter(word => word.meaning !== randomWord.meaning)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);

  const options = [...wrongOptions, randomWord].sort(() => Math.random() - 0.5);

  document.getElementById("quizQuestion").innerHTML = `
    Nghĩa của từ này là gì?
    <span class="q-hanzi">${randomWord.hanzi}</span>
    <span class="q-pinyin">${randomWord.pinyin}</span>
  `;

  const quizOptions = document.getElementById("quizOptions");
  quizOptions.innerHTML = "";
  document.getElementById("quizResult").textContent = "";
  document.getElementById("quizResult").className = "quiz-result";

  options.forEach((option, index) => {
    const button = document.createElement("button");
    button.className = "quiz-option";
    button.style.animationDelay = `${index * 0.05}s`;
    button.textContent = option.meaning;
    button.onclick = function () {
      checkAnswer(button, option.meaning, randomWord.meaning);
    };
    quizOptions.appendChild(button);
  });
}

function checkAnswer(button, selected, correct) {
  const buttons = document.querySelectorAll(".quiz-option");
  quizTotal++;

  buttons.forEach(btn => {
    btn.disabled = true;
    btn.style.cursor = 'default';
    if (btn.textContent === correct) {
      btn.classList.add("correct");
    }
  });

  const resultEl = document.getElementById("quizResult");

  if (selected === correct) {
    button.classList.add("correct");
    resultEl.textContent = "🎉 Chính xác! Tuyệt vời!";
    resultEl.className = "quiz-result correct-text";
    quizCorrect++;
  } else {
    button.classList.add("wrong");
    resultEl.textContent = `❌ Sai rồi! Đáp án đúng là: ${correct}`;
    resultEl.className = "quiz-result wrong-text";
  }

  // Update score display
  document.getElementById("quizCorrectCount").textContent = quizCorrect;
  document.getElementById("quizTotalCount").textContent = quizTotal;

  // Update progress bar
  const progressPercent = quizTotal > 0 ? (quizCorrect / quizTotal) * 100 : 0;
  document.getElementById("quizProgressFill").style.width = progressPercent + "%";

  // Update home stat
  document.getElementById("quizScore").textContent = quizCorrect;
}

// =====================================================
// NOTES
// =====================================================
function saveNote() {
  const title = document.getElementById("noteTitle").value.trim();
  const tag = document.getElementById("noteTag").value;
  const content = document.getElementById("noteContent").value.trim();

  if (!title || !content) {
    showToast("Vui lòng nhập tiêu đề và nội dung ghi chú.", "error");
    return;
  }

  const note = {
    id: Date.now(),
    title,
    tag,
    content,
    date: new Date().toLocaleString("vi-VN")
  };

  notes.unshift(note);
  localStorage.setItem("chinese_notes", JSON.stringify(notes));

  document.getElementById("noteTitle").value = "";
  document.getElementById("noteContent").value = "";

  renderNotes();
  updateStats();
  showToast("✅ Ghi chú đã được lưu thành công!", "success");
}

function renderNotes() {
  const noteList = document.getElementById("noteList");
  const searchValue = document.getElementById("searchNote").value.toLowerCase();
  noteList.innerHTML = "";

  const filteredNotes = notes.filter(note => {
    return (
      note.title.toLowerCase().includes(searchValue) ||
      note.content.toLowerCase().includes(searchValue) ||
      note.tag.toLowerCase().includes(searchValue)
    );
  });

  if (filteredNotes.length === 0) {
    noteList.innerHTML = `
      <div class="note-empty">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
        </svg>
        <p>Chưa có ghi chú nào. Hãy tạo ghi chú đầu tiên!</p>
      </div>
    `;
    return;
  }

  filteredNotes.forEach((note, index) => {
    const div = document.createElement("div");
    div.className = "note-item fade-up";
    div.style.setProperty('--delay', `${index * 0.05}s`);

    div.innerHTML = `
      <h3>${note.title}</h3>
      <div class="note-meta">
        <span class="note-tag">${note.tag}</span>
        <span>${note.date}</span>
      </div>
      <div class="note-content">${note.content.replace(/\n/g, "<br>")}</div>
      <div class="note-actions">
        <button class="btn btn-danger" onclick="deleteNote(${note.id})">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          Xóa
        </button>
      </div>
    `;

    noteList.appendChild(div);
  });
}

function deleteNote(id) {
  if (!confirm("Bạn có chắc muốn xóa ghi chú này không?")) return;

  notes = notes.filter(note => note.id !== id);
  localStorage.setItem("chinese_notes", JSON.stringify(notes));

  renderNotes();
  updateStats();
  showToast("🗑️ Ghi chú đã được xóa.", "success");
}

function exportNotes() {
  if (notes.length === 0) {
    showToast("Bạn chưa có ghi chú để xuất.", "error");
    return;
  }

  let text = "═══════════════════════════════════════\n";
  text += "     GHI CHÚ HỌC TIẾNG TRUNG\n";
  text += "═══════════════════════════════════════\n\n";

  notes.forEach((note, index) => {
    text += `[${index + 1}] ${note.title}\n`;
    text += `    Phân loại: ${note.tag}\n`;
    text += `    Ngày tạo: ${note.date}\n`;
    text += `    Nội dung:\n`;
    text += `    ${note.content.replace(/\n/g, "\n    ")}\n`;
    text += "───────────────────────────────────────\n\n";
  });

  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "ghi-chu-hoc-tieng-trung.txt";
  a.click();

  URL.revokeObjectURL(url);
  showToast("📥 Ghi chú đã được xuất thành công!", "success");
}

// =====================================================
// STATS & DAILY WORD
// =====================================================
function updateStats() {
  const totalLessons = lessons.length;
  const totalWords = getAllWords().length;
  const totalNotes = notes.length;

  // Animate counter
  animateCounter("totalLessons", totalLessons);
  animateCounter("totalWords", totalWords);
  animateCounter("totalNotes", totalNotes);

  // Header stats
  animateCounter("animLessons", totalLessons);
  animateCounter("animWords", totalWords);
}

function animateCounter(elementId, target) {
  const el = document.getElementById(elementId);
  if (!el) return;

  const duration = 1000;
  const start = parseInt(el.textContent) || 0;
  const increment = (target - start) / (duration / 16);
  let current = start;

  const timer = setInterval(() => {
    current += increment;
    if ((increment > 0 && current >= target) || (increment < 0 && current <= target)) {
      current = target;
      clearInterval(timer);
    }
    el.textContent = Math.round(current);
  }, 16);
}

function randomDailyWord() {
  const words = getAllWords();
  const word = words[Math.floor(Math.random() * words.length)];

  const hanziEl = document.getElementById("dailyHanzi");
  const pinyinEl = document.getElementById("dailyPinyin");
  const meaningEl = document.getElementById("dailyMeaning");

  // Animation
  const content = document.getElementById("dailyWordContent");
  content.style.opacity = "0";
  content.style.transform = "translateY(10px)";

  setTimeout(() => {
    hanziEl.textContent = word.hanzi;
    pinyinEl.textContent = word.pinyin;
    meaningEl.textContent = word.meaning;
    content.style.opacity = "1";
    content.style.transform = "translateY(0)";
  }, 200);
}

  content.style.transform = "translateY(10px)";

  setTimeout(() => {
    hanziEl.textContent = word.hanzi;
    pinyinEl.textContent = word.pinyin;
    meaningEl.textContent = word.meaning;
    content.style.opacity = "1";
    content.style.transform = "translateY(0)";
  }, 200);
}

// =====================================================
// TOAST NOTIFICATIONS
// =====================================================
function showToast(message, type = "success") {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.className = `toast show ${type}`;

  setTimeout(() => {
    toast.className = "toast";
  }, 3000);
}

// =====================================================
// AI VOICE CHAT & PRONUNCIATION LOGIC
// =====================================================
let geminiApiKey = localStorage.getItem("gemini_api_key") || "";
let isRecording = false;
let recognition = null;

function initSpeechRecognition() {
  if (recognition) return;

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    showToast("Trình duyệt không hỗ trợ Web Speech API. Hãy dùng Chrome hoặc Edge.", "error");
    return;
  }

  recognition = new SpeechRecognition();
  recognition.lang = "zh-CN"; // Chinese (Simplified)
  recognition.interimResults = true;
  recognition.continuous = false;

  recognition.onstart = () => {
    isRecording = true;
    document.getElementById("voiceRecordArea").querySelector(".voice-mic-container").classList.add("recording");
    document.getElementById("micIconDefault").style.display = "none";
    document.getElementById("micIconStop").style.display = "block";
    document.getElementById("voiceMicLabel").textContent = "Đang nghe... Nói tiếng Trung ngay";
    document.getElementById("voiceLiveTranscript").textContent = "";
  };

  recognition.onresult = (event) => {
    let interimTranscript = "";
    let finalTranscript = "";

    for (let i = event.resultIndex; i < event.results.length; ++i) {
      if (event.results[i].isFinal) {
        finalTranscript += event.results[i][0].transcript;
      } else {
        interimTranscript += event.results[i][0].transcript;
      }
    }

    document.getElementById("voiceLiveTranscript").textContent = interimTranscript || finalTranscript;
  };

  recognition.onerror = (event) => {
    console.error("Speech recognition error:", event.error);
    stopRecordingUI();
    showToast("Có lỗi xảy ra khi nhận diện giọng nói: " + event.error, "error");
  };

  recognition.onend = () => {
    if (isRecording) {
      const transcript = document.getElementById("voiceLiveTranscript").textContent.trim();
      stopRecordingUI();
      if (transcript) {
        sendVoiceMessage(transcript);
      } else {
        showToast("Không nghe thấy bạn nói gì. Hãy thử lại!", "error");
      }
    }
  };
}

function stopRecordingUI() {
  isRecording = false;
  document.getElementById("voiceRecordArea").querySelector(".voice-mic-container").classList.remove("recording");
  document.getElementById("micIconDefault").style.display = "block";
  document.getElementById("micIconStop").style.display = "none";
  document.getElementById("voiceMicLabel").textContent = "Nhấn để nói tiếng Trung";
}

function toggleVoiceRecording() {
  if (!geminiApiKey) {
    showToast("Vui lòng kết nối Gemini API Key trước!", "error");
    showSection("aichat", document.querySelector('[data-section="aichat"]'));
    document.getElementById("geminiApiKey").focus();
    return;
  }

  initSpeechRecognition();
  if (!recognition) return;

  if (isRecording) {
    recognition.stop();
  } else {
    try {
      recognition.start();
    } catch (e) {
      console.error(e);
      recognition.stop();
    }
  }
}

// Gemini API Key Management
function saveApiKey() {
  const keyInput = document.getElementById("geminiApiKey").value.trim();
  if (!keyInput) {
    showToast("Vui lòng điền API Key!", "error");
    return;
  }

  geminiApiKey = keyInput;
  localStorage.setItem("gemini_api_key", keyInput);
  document.getElementById("apiKeyCard").style.display = "none";
  showToast("Kết nối Gemini AI thành công!", "success");
}

function toggleApiKeyVisibility() {
  const input = document.getElementById("geminiApiKey");
  const icon = document.getElementById("eyeIcon");
  if (input.type === "password") {
    input.type = "text";
    icon.innerHTML = '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>';
  } else {
    input.type = "password";
    icon.innerHTML = '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
  }
}

function checkApiKeySetup() {
  const card = document.getElementById("apiKeyCard");
  if (geminiApiKey) {
    card.style.display = "none";
    document.getElementById("geminiApiKey").value = geminiApiKey;
  } else {
    card.style.display = "block";
  }
}

// Message handling
function appendChatMessage(sender, text, feedback = null) {
  const messagesContainer = document.getElementById("chatMessages");
  
  // Remove welcome guide if message is added
  const welcome = messagesContainer.querySelector(".chat-welcome");
  if (welcome) welcome.remove();

  const msgDiv = document.createElement("div");
  msgDiv.className = `chat-msg ${sender}`;

  let bubbleHTML = `<div class="msg-bubble">${text}`;
  
  if (feedback) {
    let scoreClass = "score-improve";
    if (feedback.score >= 85) scoreClass = "score-excellent";
    else if (feedback.score >= 60) scoreClass = "score-good";

    bubbleHTML += `
      <div class="pronunciation-feedback">
        <span class="pronunciation-score ${scoreClass}">Phát âm: ${feedback.score}/100</span>
        <div><strong>💡 Nhận xét:</strong> ${feedback.comment}</div>
        ${feedback.details ? `<div class="feedback-details">${feedback.details}</div>` : ""}
      </div>
    `;
  }

  bubbleHTML += `</div>`;
  msgDiv.innerHTML = bubbleHTML;
  messagesContainer.appendChild(msgDiv);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Call Gemini API
async function askGemini(promptText) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: promptText }] }],
      generationConfig: { responseMimeType: "application/json" }
    })
  });

  if (!response.ok) {
    throw new Error("Không thể kết nối với máy chủ AI. Hãy kiểm tra lại API Key.");
  }

  const data = await response.json();
  const textResponse = data.candidates[0].content.parts[0].text;
  return JSON.parse(textResponse);
}

async function sendVoiceMessage(spokenText) {
  appendChatMessage("user", spokenText);

  // Add temporary loading indicator
  const loadingId = "loading-" + Date.now();
  appendChatMessage("ai", "正在 analyze Phát âm của bạn...", null);
  const loadingMsg = document.getElementById("chatMessages").lastChild;
  loadingMsg.id = loadingId;

  // AI analysis prompt for checking pronunciation
  const systemPrompt = `
  You are an expert Chinese teacher evaluating the user's spoken Chinese: "${spokenText}".
  Compare it to correct standard Mandarin and provide feedback in Vietnamese.
  Return a JSON object matching this structure EXACTLY:
  {
    "correct_mandarin": "The standard Chinese representation of what they probably meant",
    "pinyin": "pinyin of the standard Chinese",
    "translation": "Vietnamese translation",
    "score": 85, // out of 100
    "comment": "Một nhận xét ngắn gọn và động viên bằng tiếng Việt về phát âm/thanh điệu của họ",
    "details": "Chi tiết sửa lỗi phát âm hoặc gợi ý bằng tiếng Việt nếu có"
  }
  Make sure it is clean JSON.
  `;

  try {
    const aiFeedback = await askGemini(systemPrompt);
    
    // Remove loading indicator
    document.getElementById(loadingId).remove();

    // Prepare response
    const textResp = `Hệ thống nhận diện bạn vừa nói: <strong>${spokenText}</strong><br>
    Câu chuẩn: <strong>${aiFeedback.correct_mandarin}</strong> (${aiFeedback.pinyin})<br>
    Nghĩa: ${aiFeedback.translation}`;

    appendChatMessage("ai", textResp, {
      score: aiFeedback.score,
      comment: aiFeedback.comment,
      details: aiFeedback.details
    });

    // Speak correct pronunciation
    speakChinese(aiFeedback.correct_mandarin);

  } catch (error) {
    document.getElementById(loadingId).remove();
    appendChatMessage("ai", "Lỗi: " + error.message);
  }
}

async function sendMessage() {
  const input = document.getElementById("chatInput");
  const text = input.value.trim();
  if (!text) return;

  if (!geminiApiKey) {
    showToast("Vui lòng kết nối Gemini API Key trước!", "error");
    return;
  }

  input.value = "";
  autoResizeChatInput();
  appendChatMessage("user", text);

  const loadingId = "loading-" + Date.now();
  appendChatMessage("ai", "Đang suy nghĩ...", null);
  const loadingMsg = document.getElementById("chatMessages").lastChild;
  loadingMsg.id = loadingId;

  const systemPrompt = `
  You are a Chinese pronunciation and grammar corrector. The user input: "${text}".
  If the text is Vietnamese or requesting learning help, act as a tutor and reply in Vietnamese.
  If it contains Chinese, correct any grammar or tone issues, translate to Vietnamese, provide pinyin.
  Return a JSON object matching this structure:
  {
    "correct_mandarin": "Corrected standard Chinese text",
    "pinyin": "pinyin of corrected text",
    "translation": "Vietnamese translation",
    "score": 100, // score their sentence out of 100
    "comment": "Lời khuyên ngắn bằng tiếng Việt",
    "details": "Giải thích ngữ pháp/từ vựng chi tiết"
  }
  `;

  try {
    const aiFeedback = await askGemini(systemPrompt);
    document.getElementById(loadingId).remove();

    const textResp = `Câu chuẩn: <strong>${aiFeedback.correct_mandarin}</strong> (${aiFeedback.pinyin})<br>
    Nghĩa: ${aiFeedback.translation}`;

    appendChatMessage("ai", textResp, {
      score: aiFeedback.score,
      comment: aiFeedback.comment,
      details: aiFeedback.details
    });

    speakChinese(aiFeedback.correct_mandarin);

  } catch (error) {
    document.getElementById(loadingId).remove();
    appendChatMessage("ai", "Lỗi: " + error.message);
  }
}

function handleChatKeydown(event) {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
}

function autoResizeChatInput() {
  const input = document.getElementById("chatInput");
  input.style.height = "auto";
  input.style.height = (input.scrollHeight) + "px";
}

function sendSuggestion(text) {
  document.getElementById("chatInput").value = text;
  autoResizeChatInput();
  sendMessage();
}

// =====================================================
// INITIALIZATION
// =====================================================
document.addEventListener("DOMContentLoaded", () => {
  initParticles();
  renderLessons();
  renderLessonFilter();
  renderVocab();
  renderNotes();
  updateStats();
  randomDailyWord();
  checkApiKeySetup();

  // Add smooth transition to daily word content
  const dailyContent = document.getElementById("dailyWordContent");
  if (dailyContent) {
    dailyContent.style.transition = "opacity 0.3s ease, transform 0.3s ease";
  }
});

