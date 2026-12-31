
function getMinutes(text) {
  let t = text.toLowerCase()
    .replace(/[ًٌٍَُِّْـ]/g, "")
    .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
    .replace(/[،,.!?؟]/g, " ")
    .trim();

  // أوامر خاصة بالمخبزة
  const customCommands = [
    { words: ["كرواسو", "كرواصو"], minutes: 10 },
    { words: ["نقطع كوفار", "نقطع كوفر"], minutes: 5 },
    { words: ["كوفار مقطعا", "كوفار مقطع", "كوڤار مقطعا"], minutes: 15 },
    { words: ["ليفاي", "لي فاي"], minutes: 20 },
    { words: ["ليزوراي", "لي زوراي"], minutes: 20 },
    { words: ["طوماطيش", "طماطيش"], minutes: 60 }
  ];

  for (const command of customCommands) {
    if (command.words.some(word => t.includes(word))) {
      return command.minutes;
    }
  }

  const numbers = {
    "واحد": 1, "واحدة": 1,
    "زوج": 2, "اثنين": 2, "اثنتين": 2,
    "ثلاثة": 3, "ثلاث": 3,
    "اربعة": 4, "أربعة": 4,
    "خمسة": 5, "خمس": 5,
    "ستة": 6, "سبعة": 7,
    "ثمانية": 8, "ثمان": 8,
    "تسعة": 9, "عشرة": 10,
    "عشر": 10, "احد عشر": 11,
    "اثنا عشر": 12,
    "ثلاثة عشر": 13,
    "اربعة عشر": 14,
    "خمسة عشر": 15,
    "عشرين": 20, "عشرون": 20,
    "ثلاثين": 30, "أربعين": 40,
    "خمسين": 50, "ستين": 60,
    "نصف": 0.5, "نص": 0.5
  };

  const numberPattern =
    Object.keys(numbers).sort((a, b) => b.length - a.length)
      .map(x => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .join("|");

  const unitPattern =
    "(?:ساعة|ساعات|ساعه|دقيقة|دقائق|دقيقه|دقايق|ثانية|ثواني|ثانيه|ثانية)";

  const regex = new RegExp(
    "(\\d+(?:\\.\\d+)?|" + numberPattern + ")\\s*(" + unitPattern + ")",
    "g"
  );

  let total = 0;
  let found = false;
  let match;

  while ((match = regex.exec(t)) !== null) {
    const value = numbers[match[1]] ?? Number(match[1]);
    const unit = match[2];

    if (unit.startsWith("ساعة") || unit.startsWith("ساع")) {
      total += value * 60;
    } else if (unit.startsWith("ثان")) {
      total += value / 60;
    } else {
      total += value;
    }

    found = true;
  }

  // أرقام بدون وحدة
  if (!found) {
    const digit = t.match(/\d+(?:\.\d+)?/);
    if (digit) return Number(digit[0]);
  }

  return found ? total : null;
}
