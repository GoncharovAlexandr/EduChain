import { useState } from "react";
import { ethers } from "ethers";
import axios from "axios";

const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

const CONTRACT_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function rewardStudent(address student,uint256 amount,string memory course)",
  "function buyCourse(uint256 courseId, uint256 price)",
  "function getHistory(address student) view returns (tuple(string course,uint256 amount,uint256 timestamp)[])",
  "function completedCourses(address,string) view returns (bool)",
  "function getPurchases(address user) view returns (tuple(uint256 courseId, uint256 timestamp)[])"
];

function App() {

  const [wallet, setWallet] = useState("");
  const [balance, setBalance] = useState("0");
  const [contract, setContract] = useState(null);
  const [tab, setTab] = useState("courses");
  const [history, setHistory] = useState([]);
  const [completed, setCompleted] = useState([]);
  const [purchasedCourseIds, setPurchasedCourseIds] = useState([]);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiAnswer, setAiAnswer] = useState("");
  const [aiLoading, setAiLoading] = useState(false);


  const allCourses = [
    {
      id: 1,
      title: "Blockchain Basics",
      reward: 50,
      price: 0,
      question: "Что хранится в блоке?",
      options: ["Фотографии", "Транзакции", "Музыка"],
      answer: "Транзакции",
      isFree: true
    },
    {
      id: 2,
      title: "AI Fundamentals",
      reward: 75,
      price: 0,
      question: "Что означает AI?",
      options: ["Artificial Intelligence", "Auto Internet", "Advanced Input"],
      answer: "Artificial Intelligence",
      isFree: true
    },
    {
      id: 3,
      title: "Smart Contracts",
      reward: 100,
      price: 0,
      question: "Где выполняется смарт-контракт?",
      options: ["Blockchain", "Photoshop", "Excel"],
      answer: "Blockchain",
      isFree: true
    },
    // ПЛАТНЫЕ КУРСЫ (price > 0)
    {
      id: 4,
      title: "DeFi Mastery",
      reward: 150,
      price: 30,
      question: "Что такое DeFi?",
      options: ["Decentralized Finance", "Digital Finance", "Direct Finance"],
      answer: "Decentralized Finance",
      isFree: false
    },
    {
      id: 5,
      title: "NFT Creation",
      reward: 200,
      price: 50,
      question: "Что означает NFT?",
      options: ["Non-Fungible Token", "New Finance Token", "Network Token"],
      answer: "Non-Fungible Token",
      isFree: false
    },
    {
      id: 6,
      title: "Web3 Development",
      reward: 250,
      price: 75,
      question: "Что такое Web3?",
      options: ["Decentralized Web", "Version 3.0", "Web Browser"],
      answer: "Decentralized Web",
      isFree: false
    }
  ];

  // 🔥 Доступные курсы для вкладки Courses:
  // - Бесплатные (price = 0) - доступны ВСЕМ
  // - Платные (price > 0) - только купленные
  const availableCourses = allCourses.filter(course => {
    if (course.price === 0) {
      return true;
    }
    return purchasedCourseIds.includes(course.id);
  });


  async function connectWallet() {
    if (!window.ethereum) return alert("Install MetaMask");

    const provider = new ethers.BrowserProvider(window.ethereum);
    await provider.send("eth_requestAccounts", []);

    const signer = await provider.getSigner();
    const address = await signer.getAddress();

    const contract = new ethers.Contract(
      CONTRACT_ADDRESS,
      CONTRACT_ABI,
      signer
    );

    setWallet(address);
    setContract(contract);

    await loadBalance(contract, address);
    await loadHistory(contract, address);
    await loadPurchasedCourses(contract, address);
  }


  async function loadBalance(contractInstance, address) {
    const raw = await contractInstance.balanceOf(address);
    setBalance(Number(ethers.formatUnits(raw, 18)).toFixed(2));
  }


  async function loadHistory(contractInstance, address) {
    const data = await contractInstance.getHistory(address);
    const formatted = data.map((i) => ({
      title: i.course,
      reward: ethers.formatUnits(i.amount, 18),
      time: new Date(Number(i.timestamp) * 1000).toLocaleString()
    }));
    setHistory(formatted);
    setCompleted(formatted.map(x => x.title));
  }


  async function loadPurchasedCourses(contractInstance, address) {
    if (!contractInstance || !address) return;

    try {
      const purchases = await contractInstance.getPurchases(address);
      const purchasedIds = purchases.map(p => Number(p.courseId));
      setPurchasedCourseIds(purchasedIds);

      console.log("Купленные курсы ID:", purchasedIds);
    } catch (err) {
      console.error("Error loading purchases:", err);
    }
  }


  async function completeCourse(course) {
    if (!wallet) return alert("Connect wallet");

    // 🔥 Проверка доступа: бесплатные всегда можно, платные только купленные
    if (course.price > 0 && !purchasedCourseIds.includes(course.id)) {
      return alert("❌ Сначала купите этот курс в Marketplace!");
    }

    if (selectedAnswers[course.id] !== course.answer) {
      return alert("❌ Неправильный ответ");
    }

    try {
      await axios.post("http://localhost:5174/reward", {
        walletAddress: wallet,
        reward: course.reward,
        course: course.title
      });

      await loadBalance(contract, wallet);
      await loadHistory(contract, wallet);

      alert(`✅ Поздравляю! Вы получили ${course.reward} EDU`);
    } catch (err) {
      console.error(err);
      alert("Ошибка при получении награды");
    }
  }


  async function buyCourse(course) {
    if (!wallet) return alert("Connect wallet first");

    if (course.price === 0) {
      alert("🎁 Этот курс бесплатный! Просто перейдите во вкладку Courses");
      return;
    }

    try {
      const tx = await contract.buyCourse(course.id, course.price);
      await tx.wait();

      await loadPurchasedCourses(contract, wallet);
      await loadBalance(contract, wallet);

      alert(`✅ Курс "${course.title}" успешно куплен! Теперь он доступен во вкладке Courses`);
    } catch (err) {
      console.error(err);
      alert("Ошибка покупки: " + (err.reason || err.message));
    }
  }


  async function askAI() {
    if (!aiQuestion.trim()) return;
    setAiLoading(true);
    try {
      const res = await axios.post("http://localhost:5174/ai/ask", {
        question: aiQuestion
      });
      setAiAnswer(res.data.answer);
    } catch (err) {
      setAiAnswer("AI временно недоступен");
    }
    setAiLoading(false);
  }

  return (
    <div style={{
      background: "#111",
      minHeight: "100vh",
      color: "white",
      padding: "30px",
      fontFamily: "Arial"
    }}>

      <h1>🎓 EduChain AI</h1>

      <button onClick={connectWallet} style={{
        padding: "10px 20px",
        background: "#4f46e5",
        border: "none",
        color: "white",
        borderRadius: "8px",
        cursor: "pointer"
      }}>
        Connect Wallet
      </button>

      <p>
        {wallet
          ? `${wallet.slice(0,6)}...${wallet.slice(-4)}`
          : "Wallet not connected"}
      </p>

      <h2>💰 {balance} EDU</h2>

      {/* NAV */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "25px", flexWrap: "wrap" }}>
        <button onClick={() => setTab("courses")} style={{
          padding: "10px 20px",
          background: tab === "courses" ? "#4f46e5" : "#333",
          border: "none",
          color: "white",
          borderRadius: "8px",
          cursor: "pointer"
        }}>
          📚 My Courses ({availableCourses.length})
        </button>
        <button onClick={() => setTab("market")} style={{
          padding: "10px 20px",
          background: tab === "market" ? "#4f46e5" : "#333",
          border: "none",
          color: "white",
          borderRadius: "8px",
          cursor: "pointer"
        }}>
          🛒 Marketplace
        </button>
        <button onClick={() => setTab("ai")} style={{
          padding: "10px 20px",
          background: tab === "ai" ? "#4f46e5" : "#333",
          border: "none",
          color: "white",
          borderRadius: "8px",
          cursor: "pointer"
        }}>
          🤖 AI Tutor
        </button>
        <button onClick={() => setTab("history")} style={{
          padding: "10px 20px",
          background: tab === "history" ? "#4f46e5" : "#333",
          border: "none",
          color: "white",
          borderRadius: "8px",
          cursor: "pointer"
        }}>
          📜 History
        </button>
      </div>

      {/* 🔥 COURSES - Бесплатные всегда + купленные платные */}
      {tab === "courses" && (
        <div>
          {availableCourses.length === 0 ? (
            <div style={{
              background: "#1e1e1e",
              padding: "40px",
              borderRadius: "15px",
              textAlign: "center"
            }}>
              <h3>📚 У вас пока нет курсов</h3>
              <p>Перейдите во вкладку Marketplace, чтобы купить платные курсы</p>
            </div>
          ) : (
            availableCourses.map(course => {
              const isCompleted = completed.includes(course.title);
              const isFree = course.price === 0;

              return (
                <div key={course.id} style={{
                  background: "#1e1e1e",
                  padding: "20px",
                  borderRadius: "15px",
                  marginBottom: "20px",
                  borderLeft: isFree ? "4px solid #10b981" : "4px solid #f59e0b"
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <h2>{course.title}</h2>
                    {isFree ? (
                      <span style={{
                        background: "#10b981",
                        padding: "4px 12px",
                        borderRadius: "20px",
                        fontSize: "12px"
                      }}>🎁 FREE</span>
                    ) : (
                      <span style={{
                        background: "#f59e0b",
                        padding: "4px 12px",
                        borderRadius: "20px",
                        fontSize: "12px"
                      }}>💰 Purchased</span>
                    )}
                  </div>
                  <p>🎁 Reward: {course.reward} EDU</p>
                  <p>❓ {course.question}</p>

                  <div style={{ display: "flex", gap: "10px", marginTop: "10px", flexWrap: "wrap" }}>
                    {course.options.map(opt => (
                      <button
                        key={opt}
                        onClick={() =>
                          setSelectedAnswers(prev => ({
                            ...prev,
                            [course.id]: opt
                          }))
                        }
                        style={{
                          padding: "10px",
                          background: selectedAnswers[course.id] === opt ? "#4f46e5" : "#333",
                          color: "white",
                          border: "none",
                          borderRadius: "8px",
                          cursor: "pointer"
                        }}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>

                  <button
                    disabled={isCompleted}
                    onClick={() => completeCourse(course)}
                    style={{
                      marginTop: "15px",
                      padding: "10px 20px",
                      background: isCompleted ? "#555" : "#10b981",
                      border: "none",
                      color: "white",
                      borderRadius: "8px",
                      cursor: isCompleted ? "not-allowed" : "pointer"
                    }}
                  >
                    {isCompleted ? "✅ Completed" : "Submit & Get Reward"}
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* MARKETPLACE - ВСЕ КУРСЫ */}
      {tab === "market" && (
        <div>
          <h3 style={{ marginBottom: "15px" }}>🎓 Все доступные курсы</h3>
          {allCourses.map(course => {
            const isBought = purchasedCourseIds.includes(course.id);
            const isFree = course.price === 0;

            return (
              <div key={course.id} style={{
                background: "#1e1e1e",
                padding: "20px",
                borderRadius: "15px",
                marginBottom: "20px"
              }}>
                <h2>{course.title}</h2>
                {isFree ? (
                  <p style={{ color: "#10b981" }}>🎁 БЕСПЛАТНЫЙ КУРС</p>
                ) : (
                  <>
                    <p>💰 Price: {course.price} EDU</p>
                    <p>🎁 Reward: {course.reward} EDU</p>
                    <p>💡 Profit: {course.reward - course.price} EDU</p>
                  </>
                )}

                <button
                  disabled={isBought || isFree}
                  onClick={() => buyCourse(course)}
                  style={{
                    marginTop: "10px",
                    padding: "10px 20px",
                    background: (isBought || isFree) ? "#555" : "#4f46e5",
                    border: "none",
                    color: "white",
                    borderRadius: "8px",
                    cursor: (isBought || isFree) ? "not-allowed" : "pointer"
                  }}
                >
                  {isFree ? "🎁 Free Course (in Courses tab)" :
                   isBought ? "✅ Already owned" : "Buy Course"}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* AI TUTOR */}
      {tab === "ai" && (
        <div style={{
          background: "#1e1e1e",
          padding: "25px",
          borderRadius: "15px"
        }}>
          <h3>🤖 AI Tutor</h3>

          <textarea
            rows={4}
            value={aiQuestion}
            onChange={(e) => setAiQuestion(e.target.value)}
            placeholder="Ask me anything about blockchain, smart contracts, or crypto..."
            style={{
              width: "100%",
              background: "#222",
              color: "white",
              padding: "12px",
              borderRadius: "10px",
              border: "1px solid #333",
              marginBottom: "10px"
            }}
          />

          <button onClick={askAI} style={{
            padding: "10px 20px",
            background: "#4f46e5",
            border: "none",
            color: "white",
            borderRadius: "8px",
            cursor: "pointer"
          }}>
            {aiLoading ? "Thinking..." : "Ask AI"}
          </button>

          {aiAnswer && (
            <div style={{
              marginTop: "20px",
              background: "#0a0a0a",
              padding: "15px",
              borderRadius: "10px",
              borderLeft: "4px solid #4f46e5"
            }}>
              <strong>🤖 AI Answer:</strong>
              <p>{aiAnswer}</p>
            </div>
          )}
        </div>
      )}

      {/* HISTORY */}
      {tab === "history" && (
        <div>
          <h3>📜 Reward History</h3>
          {history.length === 0 ? (
            <p>No rewards yet. Complete some courses!</p>
          ) : (
            history.map((h, i) => (
              <div key={i} style={{
                background: "#1e1e1e",
                padding: "15px",
                borderRadius: "10px",
                marginBottom: "10px"
              }}>
                <h3>{h.title}</h3>
                <p>+{h.reward} EDU</p>
                <p style={{ fontSize: "12px", color: "#888" }}>{h.time}</p>
              </div>
            ))
          )}
        </div>
      )}

    </div>
  );
}

export default App;