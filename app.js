
function getMinutes(text) {
  let t = text.toLowerCase()
    .replace(/[إأآ]/g, "ا")
    .replace(/[،,.؟?!]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const numbers = {
    "واحد": 1, "واحدة": 1, "وحدة": 1,
    "زوج": 2, "اثنين": 2, "ثنين": 2,
    "ثلاثة": 3, "ثلاث": 3,
    "اربعة": 4, "ربعة": 4,
    "خمسة": 5, "خمسه": 5,
    "ستة": 6, "سته": 6,
    "سبعة": 7, "سبعه": 7,
    "ثمانية": 8, "تمانية": 8,
    "تسعة": 9, "تسعه": 9,
    "عشرة": 10, "عشر": 10,
    "حداش": 11, "احداش": 11,
    "اثناش": 12, "طناش": 12,
    "ثلاثطاش": 13, "اربعتاش": 14,
    "خمستاش": 15, "عشرين": 20,
    "ثلاثين": 30, "اربعين": 40,
    "خمسين": 50, "ستين": 60
  };

  const tokens = t.split(" ").map(word =>
    numbers[word] !== undefined ? String(numbers[word]) : word
  );

  let total = 0;
  let found = false;

  for (let i = 0; i < tokens.length; i++) {
    let amount = 1;
    const previous = tokens[i - 1];

    if (/^\d+$/.test(previous || "")) {
      amount = Number(previous);
    }

    const word = tokens[i];

    if (
      ["ساعة", "ساعات", "ساعتين", "ساعتان",
       "ساعه", "ساعت"].includes(word)
    ) {
      if (word === "ساعتين" || word === "ساعتان") amount = 2;
      total += amount * 60;
      found = true;
    }

    else if (
      ["دقيقة", "دقائق", "دقايق", "دقيقه",
       "دقيقةً"].includes(word)
    ) {
      total += amount;
      found = true;
    }

    else if (
      ["ثانية", "ثواني", "ثانيه"].includes(word)
    ) {
      total += amount / 60;
      found = true;
    }

    if (word === "نصف" || word === "نص") {
      if (tokens[i + 1] === "ساعة" ||
          tokens[i + 1] === "ساعات") {
        total += 30;
        found = true;
      }
    }

    if (word === "ربع") {
      if (tokens[i + 1] === "ساعة" ||
          tokens[i + 1] === "ساعات") {
        total += 15;
        found = true;
      }
    }

    if (word === "ساعة" && 
        (tokens[i + 1] === "ونصف" ||
         tokens[i + 1] === "ونص")) {
      total += 30;
    }
  }

  if (!found) return null;

  return Math.ceil(total);
}
