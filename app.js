
const listenBtn = document.getElementById("listen");
const cancelBtn = document.getElementById("cancel");
const permissionBtn = document.getElementById("permission");
const statusEl = document.getElementById("status");
const resultEl = document.getElementById("result");
const clockEl = document.getElementById("clock");

let alarmTimeout = null;
let endTime = null;
let tickInterval = null;

function speak(text) {
  const msg = new SpeechSynthesisUtterance(text);
  msg.lang = "ar";
  msg.rate = 0.9;
  speechSynthesis.speak(msg);
}

function getMinutes(text) {
  const t = text.toLowerCase();

  const numbers = {
    "واحد": 1, "واحدة": 1, "زوج": 2, "اثنين": 2,
    "ثلاثة": 3, "ثلاث": 3, "اربعة": 4, "أربعة": 4,
    "خمسة": 5, "ستة": 6, "سبعة": 7, "ثمانية": 8,
    "تسعة": 9, "عشرة": 10, "عشرين": 20,
    "ثلاثين": 30, "أربعين": 40, "خمسين": 50,
    "ستين": 60
  };

  const match = t.match(/\d+/);
  let n = match ? Number(match[0]) : null;

  if (n === null) {
    for (const word in numbers) {
      if (t.includes(word)) {
        n = numbers[word];
        break;
      }
    }
  }

  if (t.includes("نصف ساعة") || t.includes("نص ساعة")) {
    return 30;
  }

  if (t.includes("ساعة ونصف") || t.includes("ساعة و نصف")) {
    return 90;
  }

  if (n === null) return null;

  if (t.includes("ساعة") || t.includes("ساعات")) {
    return n * 60;
  }

  if (t.includes("دقيقة") || t.includes("دقائق")) {
    return n;
  }

  if (t.includes("ثانية")) {
    return n / 60;
  }

  return null;
}

function setAlarm(minutes) {
  clearTimeout(alarmTimeout);
  clearInterval(tickInterval);

  endTime = Date.now() + minutes * 60000;

  const totalSeconds = minutes * 60;

  resultEl.textContent =
    "تم ضبط المنبه بعد " + minutes + " دقيقة";

  speak("حاضر، تم ضبط المنبه بعد " + minutes + " دقيقة");

  function updateClock() {
    const left = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
    const m = Math.floor(left / 60);
    const s = left % 60;

    clockEl.textContent =
      String(m).padStart(2, "0") + ":" +
      String(s).padStart(2, "0");
  }

  updateClock();
  tickInterval = setInterval(updateClock, 1000);

  alarmTimeout = setTimeout(() => {
    clearInterval(tickInterval);
    resultEl.textContent = "⏰ حان وقت الاستيقاظ!";
    clockEl.textContent = "00:00";
    speak("استيقظ، حان وقت المنبه");
    alert("⏰ حان وقت الاستيقاظ!");
    endTime = null;
  }, minutes * 60000);
}

function cancelAlarm() {
  clearTimeout(alarmTimeout);
  clearInterval(tickInterval);
  endTime = null;
  clockEl.textContent = "00:00";
  resultEl.textContent = "تم إلغاء المنبه";
  speak("تم إلغاء المنبه");
}

listenBtn.addEventListener("click", () => {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    statusEl.textContent = "المتصفح لا يدعم التعرف على الصوت";
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = "ar-DZ";
  recognition.interimResults = false;
  recognition.maxAlternatives = 3;

  statusEl.textContent = "أسمعك الآن...";

  recognition.onresult = (event) => {
    const text = event.results[0][0].transcript;
    statusEl.textContent = "سمعت: " + text;

    const minutes = getMinutes(text);

    if (minutes && minutes > 0) {
      setAlarm(minutes);
    } else {
      resultEl.textContent = "لم أفهم المدة، حاول مرة أخرى";
      speak("لم أفهم المدة، أعد الأمر من فضلك");
    }
  };

  recognition.onerror = () => {
    statusEl.textContent = "لم أتمكن من سماعك، حاول مجدداً";
  };

  recognition.onend = () => {
    listenBtn.disabled = false;
  };

  listenBtn.disabled = true;
  recognition.start();
});

cancelBtn.addEventListener("click", cancelAlarm);

permissionBtn.addEventListener("click", async () => {
  if (!("Notification" in window)) {
    statusEl.textContent = "الإشعارات غير مدعومة";
    return;
  }

  const permission = await Notification.requestPermission();

  statusEl.textContent =
    permission === "granted"
      ? "تم تفعيل الإشعارات"
      : "لم يتم السماح بالإشعارات";
});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js");
}

