
// Asme3 Yaw - التطبيق الصوتي

const listenBtn = document.getElementById("listen");
const cancelBtn = document.getElementById("cancel");
const permissionBtn = document.getElementById("permission");
const statusText = document.getElementById("status");
const clock = document.getElementById("clock");
const resultBox = document.getElementById("result");

let timerInterval = null;
let alarmInterval = null;
let vibrationInterval = null;
let endTime = null;
let audioContext = null;
let recognition = null;
let alarmActive = false;

// توحيد الكلمات العربية
function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[ًٌٍَُِّْـ]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
    .replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/[،,.!?؟؛]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// فهم المدة
function getMinutes(text) {
  let t = normalize(text);

  // أوامر المخبزة
  const customCommands = [
    { words: ["كرواسو", "كرواصو", "كرواس"], minutes: 10 },
    { words: ["نقطع كوفار", "نقطع كوفر"], minutes: 5 },
    { words: ["كوفار مقطعا", "كوفار مقطع", "كوڤار مقطعا"], minutes: 15 },
    { words: ["ليفاي", "لي فاي"], minutes: 20 },
    { words: ["ليزوراي", "لي زوراي"], minutes: 20 },
    { words: ["طوماطيش", "طماطيش"], minutes: 60 }
  ];

  for (const command of customCommands) {
    if (command.words.some(word => t.includes(normalize(word)))) {
      return command.minutes;
    }
  }

  // صيغ شائعة
  t = t
    .replace(/دقيقتين/g, "2 دقائق")
    .replace(/ساعتين/g, "2 ساعات")
    .replace(/ثانيتين/g, "2 ثواني")
    .replace(/نصف ساعة/g, "0.5 ساعة")
    .replace(/نص ساعة/g, "0.5 ساعة")
    .replace(/ساعة ونصف/g, "1.5 ساعة")
    .replace(/ساعه ونص/g, "1.5 ساعة")
    .replace(/دقيقة ونصف/g, "1.5 دقيقة")
    .replace(/دقيقه ونص/g, "1.5 دقيقة")
    .replace(/نصف دقيقة/g, "0.5 دقيقة")
    .replace(/نص دقيقة/g, "0.5 دقيقة");

  const numbers = {
    "واحد": 1, "واحدة": 1, "وحد": 1,
    "زوج": 2, "اثنين": 2, "اثنتين": 2,
    "ثلاثة": 3, "ثلاث": 3,
    "اربعة": 4, "اربع": 4,
    "خمسة": 5, "خمس": 5,
    "ستة": 6, "ست": 6,
    "سبعة": 7, "سبع": 7,
    "ثمانية": 8, "ثمان": 8,
    "تسعة": 9, "تسع": 9,
    "عشرة": 10, "عشر": 10,
    "احد عشر": 11,
    "اثنا عشر": 12,
    "ثلاثة عشر": 13,
    "اربعة عشر": 14,
    "خمسة عشر": 15,
    "عشرين": 20, "عشرون": 20,
    "ثلاثين": 30, "ثلاثون": 30,
    "اربعين": 40, "خمسين": 50,
    "ستين": 60,
    "نصف": 0.5, "نص": 0.5
  };

  const numberPattern = Object.keys(numbers)
    .sort((a, b) => b.length - a.length)
    .map(word => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");

  const unitPattern =
    "(ساعة|ساعات|دقيقة|دقائق|دقايق|ثانية|ثواني)";

  const regex = new RegExp(
    "(\\d+(?:\\.\\d+)?|" + numberPattern + ")\\s*" +
    unitPattern,
    "g"
  );

  let total = 0;
  let found = false;
  let match;

  while ((match = regex.exec(t)) !== null) {
    const value = numbers[match[1]] ?? Number(match[1]);
    const unit = match[2];

    if (unit.startsWith("ساع")) {
      total += value * 60;
    } else if (unit.startsWith("ثان")) {
      total += value / 60;
    } else {
      total += value;
    }

    found = true;
  }

  // رقم مكتوب دون وحدة
  if (!found) {
    const digit = t.match(/\d+(?:\.\d+)?/);
    if (digit) return Number(digit[0]);
  }

  return found && total > 0 ? total : null;
}

// عرض الوقت
function updateClock() {
  if (!endTime) return;

  const remaining = Math.max(0, endTime - Date.now());
  const seconds = Math.ceil(remaining / 1000);
  const minutes = Math.floor(seconds / 60);
  const restSeconds = seconds % 60;

  clock.textContent =
    String(minutes).padStart(2, "0") + ":" +
    String(restSeconds).padStart(2, "0");

  if (remaining <= 0) {
    clearInterval(timerInterval);
    timerInterval = null;
    endTime = null;
    clock.textContent = "00:00";
    startAlarm();
  }
}

// تشغيل المنبه
function startTimer(minutes, commandText) {
  stopAlarm();

  if (timerInterval) clearInterval(timerInterval);

  endTime = Date.now() + minutes * 60 * 1000;

  resultBox.textContent =
    "تم ضبط المنبه: " + commandText +
    " — بعد " + formatDuration(minutes);

  statusText.textContent = "المنبه يعمل الآن";

  updateClock();
  timerInterval = setInterval(updateClock, 500);
}

function formatDuration(minutes) {
  if (minutes >= 60 && minutes % 60 === 0) {
    return (minutes / 60) + " ساعة";
  }
  if (minutes < 1) {
    return Math.round(minutes * 60) + " ثانية";
  }
  return Number(minutes.toFixed(2)) + " دقيقة";
}

// صوت التنبيه
function playBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!audioContext) audioContext = new AudioCtx();

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = 880;
    gain.gain.value = 0.25;

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.45);
  } catch (error) {
    console.log("تعذر تشغيل الصوت", error);
  }
}

// بدء الصوت والاهتزاز
function startAlarm() {
  if (alarmActive) return;
  alarmActive = true;

  statusText.textContent = "انتهى الوقت!";
  resultBox.textContent = "⏰ انتهى الوقت! أوقف التنبيه عند الضغط على إلغاء.";

  playBeep();
  alarmInterval = setInterval(playBeep, 1200);

  if ("vibrate" in navigator) {
    navigator.vibrate([700, 300, 700, 300]);
    vibrationInterval = setInterval(() => {
      navigator.vibrate([700, 300, 700, 300]);
    }, 2200);
  }

  sendNotification();
}

// إيقاف الصوت والاهتزاز
function stopAlarm() {
  alarmActive = false;

  if (alarmInterval) clearInterval(alarmInterval);
  if (vibrationInterval) clearInterval(vibrationInterval);

  alarmInterval = null;
  vibrationInterval = null;

  if ("vibrate" in navigator) navigator.vibrate(0);
}

// إشعار الهاتف
async function sendNotification() {
  try {
    if ("Notification" in window &&
        Notification.permission === "granted") {
      new Notification("Asme3 Yaw", {
        body: "انتهى الوقت! ⏰",
        icon: "manifest.json",
        vibrate: [700, 300, 700]
      });
    }
  } catch (error) {
    console.log("تعذر إرسال الإشعار", error);
  }
}

// طلب إذن الإشعارات
permissionBtn.addEventListener("click", async () => {
  if (!("Notification" in window)) {
    statusText.textContent = "الإشعارات غير مدعومة في هذا المتصفح";
    return;
  }

  try {
    const permission = await Notification.requestPermission();

    if (permission === "granted") {
      statusText.textContent = "تم تفعيل الإشعارات";
    } else {
      statusText.textContent = "لم يتم السماح بالإشعارات";
    }
  } catch (error) {
    statusText.textContent = "تعذر تفعيل الإشعارات";
  }
});

// إلغاء المنبه
cancelBtn.addEventListener("click", () => {
  if (timerInterval) clearInterval(timerInterval);

  timerInterval = null;
  endTime = null;

  stopAlarm();

  clock.textContent = "00:00";
  resultBox.textContent = "لا يوجد منبه حالياً";
  statusText.textContent = "تم إلغاء المنبه";
});

// التعرف على الصوت
const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = "ar-DZ";
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.maxAlternatives = 3;

  recognition.onstart = () => {
    statusText.textContent = "أسمعك... تكلم الآن";
  };

  recognition.onresult = (event) => {
    let recognizedText = "";

    for (let i = 0; i < event.results[0].length; i++) {
      recognizedText += event.results[0][i].transcript + " ";
    }

    recognizedText = recognizedText.trim();
    statusText.textContent = "سمعت: " + recognizedText;

    const minutes = getMinutes(recognizedText);

    if (minutes && minutes > 0) {
      startTimer(minutes, recognizedText);
    } else {
      resultBox.textContent = "لم أفهم المدة، حاول مرة أخرى";
    }
  };

  recognition.onerror = (event) => {
    statusText.textContent =
      "حدث خطأ في الميكروفون: " + event.error;
  };

  recognition.onend = () => {
    listenBtn.disabled = false;
  };

  listenBtn.addEventListener("click", () => {
    try {
      stopAlarm();
      listenBtn.disabled = true;

      // تهيئة الصوت بعد ضغط المستخدم
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx && !audioContext) audioContext = new AudioCtx();
      if (audioContext && audioContext.state === "suspended") {
        audioContext.resume();
      }

      recognition.start();
    } catch (error) {
      listenBtn.disabled = false;
      statusText.textContent = "اضغط مرة أخرى لتشغيل الميكروفون";
    }
  });
} else {
  listenBtn.disabled = true;
  statusText.textContent =
    "التعرف على الصوت غير مدعوم. افتح التطبيق في Chrome.";
}

// تحديث الساعة عند العودة للتطبيق
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) updateClock();
});
