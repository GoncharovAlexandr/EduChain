import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import axios from "axios";
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const courses = [
  { id: 1, title: "Blockchain Basics", reward: 50 },
  { id: 2, title: "AI Fundamentals", reward: 75 },
  { id: 3, title: "Smart Contracts", reward: 100 }
];

app.get("/courses", (req, res) => {
  res.json(courses);
});

// 🤖 AI через OpenRouter (простой рабочий вариант без SDK)
app.post("/ai/ask", async (req, res) => {
  try {
    const { question } = req.body;

    if (!question) {
      return res.status(400).json({ error: "Question is required" });
    }

    console.log("🤔 Вопрос к OpenRouter:", question);

    // Используем прямой axios запрос вместо SDK
    const response = await axios.post(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        model: "openrouter/auto", // Автоматически выбирает лучшую бесплатную модель
        messages: [
          {
            role: "system",
            content: "You are a helpful blockchain tutor. Explain concepts simply and clearly. Answer in Russian if the user asks in Russian, otherwise in English."
          },
          {
            role: "user",
            content: question
          }
        ],
        temperature: 0.7,
        max_tokens: 1000
      },
      {
        headers: {
          "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json"
        },
        timeout: 30000
      }
    );

    const answer = response.data.choices[0].message.content;
    console.log("✅ OpenRouter ответил успешно");

    res.json({
      answer,
      source: "OpenRouter AI",
      model: response.data.model
    });

  } catch (err) {
    console.error("❌ OpenRouter Error:", err.response?.data || err.message);

    // Fallback ответы (работают всегда)
    const answers = {
      "блокчейн": "🔗 **Блокчейн (blockchain)** - это распределенная база данных, где информация хранится в блоках, связанных цепочкой. 📦 Каждый блок содержит данные и ссылку на предыдущий блок. 🔒 Данные нельзя изменить задним числом, что обеспечивает прозрачность и безопасность. \n\n📌 **Пример:** Как цифровой журнал, который хранится на тысячах компьютеров одновременно. Если кто-то попытается изменить один журнал, остальные компьютеры не подтвердят это изменение.",

      "смарт контракт": "📝 **Смарт-контракт** - это программа на блокчейне, которая автоматически выполняется при выполнении условий. \n\n🏗️ **Как работает:**\n1. Вы отправляете 1 ETH на контракт\n2. Контракт проверяет: пришли ли деньги?\n3. Если да - автоматически отправляет вам NFT\n4. Если нет - возвращает деньги\n\n✨ **Преимущества:** Без посредников, прозрачность, автоматизация, безопасность.",

      "ethereum": "💎 **Ethereum** - это платформа для смарт-контрактов и децентрализованных приложений (dApps). \n\n🔧 **Особенности:**\n- Язык программирования: Solidity\n- Своя криптовалюта: ETH (Ether)\n- Виртуальная машина: EVM (Ethereum Virtual Machine)\n- Множество приложений: DeFi, NFT, DAO, игры",

      "web3": "🌐 **Web3** - это новая версия интернета на блокчейне, где пользователи владеют своими данными и активами. \n\n🚀 **Отличия от Web2:**\n- Децентрализация (нет единого сервера)\n- Пользователи владеют своими данными\n- Транзакции прозрачны\n- Криптокошельки вместо паролей\n- Смарт-контракты вместо посредников"
    };

    // Ищем ответ в базе знаний
    let answer = "🎓 **EduChain AI Tutor**\n\nЯ помогу вам изучить блокчейн и смарт-контракты! Задайте конкретный вопрос, например:\n- Что такое смарт-контракт?\n- Как работает блокчейн?\n- Что такое Web3?\n- Как создать NFT?\n\nЧем могу помочь сегодня?";

    for (const [key, value] of Object.entries(answers)) {
      if (question.toLowerCase().includes(key)) {
        answer = value;
        break;
      }
    }

    res.json({ answer, source: "EduChain Knowledge Base" });
  }
});

// Эндпоинт для проверки статуса API
app.get("/ai/status", async (req, res) => {
  try {
    const response = await axios.get("https://openrouter.ai/api/v1/auth/key", {
      headers: {
        "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`
      }
    });
    res.json({ status: "ok", data: response.data });
  } catch (err) {
    res.json({ status: "error", message: err.message });
  }
});

const PORT = 5174;
app.listen(PORT, () => {
  console.log(`✅ Backend running on http://localhost:${PORT}`);
  console.log("🤖 OpenRouter AI готов (с fallback базой знаний)");
  console.log("📡 API Key:", process.env.OPENROUTER_API_KEY ? "✓ Установлен" : "✗ Не установлен");
});