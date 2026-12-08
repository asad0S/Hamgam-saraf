import { sendTelegramMessage } from "./telegram.mjs";

try {
  await sendTelegramMessage(
    "✅ سیستم حواله همگام با موفقیت به تلگرام متصل شد."
  );
} catch (error) {
  console.error(error.message);
}