import { toArabicDigits, type AyatItem } from "./equran";

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function downloadAyatShareCard(
  surahName: string,
  ayat: AyatItem,
  darkTheme: boolean
): Promise<void> {
  if ("fonts" in document) {
    await document.fonts.ready;
  }

  const width = 1080;
  const height = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Mushaf Editorial Palette
  const bg = darkTheme ? "#0C1412" : "#FAF8F4";
  const ink = darkTheme ? "#EFECE4" : "#142620";
  const muted = darkTheme ? "#98ABA3" : "#566860";
  const gold = darkTheme ? "#D4A955" : "#B58938";

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle double manuscript border
  ctx.strokeStyle = gold;
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, width - 96, height - 96);
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(64, 64, width - 128, height - 128);
  ctx.globalAlpha = 1;

  // Header Badge
  ctx.fillStyle = gold;
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText(`QS. ${surahName.toUpperCase()} : ${ayat.nomorAyat}`, width / 2, 160);

  // Arabic text (RTL wrapped)
  const maxTextWidth = width - 190;
  const arabicFontSize = ayat.teksArab.length > 220 ? 44 : ayat.teksArab.length > 120 ? 52 : 62;
  ctx.fillStyle = ink;
  ctx.font = `400 ${arabicFontSize}px "Amiri", serif`;
  ctx.direction = "rtl";
  const arabicWithNum = `${ayat.teksArab} ۝${toArabicDigits(ayat.nomorAyat)}`;
  const arabicLines = wrapText(ctx, arabicWithNum, maxTextWidth).slice(0, 7);

  let y = 300;
  const arabicLineHeight = Math.round(arabicFontSize * 1.75);
  for (const line of arabicLines) {
    ctx.fillText(line, width / 2, y);
    y += arabicLineHeight;
  }

  // Gold divider line
  ctx.direction = "ltr";
  y += 28;
  ctx.strokeStyle = gold;
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 80, y);
  ctx.lineTo(width / 2 + 80, y);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Indonesian translation
  y += 64;
  ctx.fillStyle = muted;
  ctx.font = '500 30px "Plus Jakarta Sans", sans-serif';
  const transLines = wrapText(ctx, `"${ayat.teksIndonesia}"`, maxTextWidth).slice(0, 8);
  for (const line of transLines) {
    ctx.fillText(line, width / 2, y);
    y += 48;
  }

  // Footer Brand
  ctx.fillStyle = gold;
  ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText("TADABBUR · AL-QUR'AN DIGITAL", width / 2, height - 108);

  const link = document.createElement("a");
  link.download = `tadabbur-${surahName.toLowerCase().replace(/\s+/g, "-")}-${ayat.nomorAyat}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
