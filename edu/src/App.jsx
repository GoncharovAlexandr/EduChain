import { useEffect, useState } from "react";
import { ethers } from "ethers";
import axios from "axios";

function App() {

const [wallet,setWallet]=useState("");
const [balance,setBalance]=useState(100);

const [tab,setTab]=useState("courses");

const [history,setHistory]=useState([]);
const [completed,setCompleted]=useState([]);
const [ownedCourses,setOwnedCourses]=useState([]);

const [selectedAnswers,setSelectedAnswers]=useState({});

// AI States
const [aiQuestion, setAiQuestion] = useState("");
const [aiAnswer, setAiAnswer] = useState("");
const [aiLoading, setAiLoading] = useState(false);
const [aiSource, setAiSource] = useState("");

const defaultCourses=[
{
id:1,
title:"Blockchain Basics",
reward:50,
question:"Что хранится в блоке?",
options:["Фотографии","Транзакции","Музыка"],
answer:"Транзакции"
},
{
id:2,
title:"AI Fundamentals",
reward:75,
question:"Что означает AI?",
options:["Artificial Intelligence","Auto Internet","Advanced Input"],
answer:"Artificial Intelligence"
},
{
id:3,
title:"Smart Contracts",
reward:100,
question:"Где выполняется смарт-контракт?",
options:["Blockchain","Photoshop","Excel"],
answer:"Blockchain"
}
];

const premiumCourses=[
{
id:101,
title:"Solidity Advanced",
reward:150,
price:150,
question:"Что такое Solidity?",
options:["Язык","Браузер","ОС"],
answer:"Язык"
},
{
id:102,
title:"AI + Blockchain",
reward:250,
price:300,
question:"AI может использоваться для?",
options:["Аналитики","Печати","Монитора"],
answer:"Аналитики"
},
{
id:110,

title:
"AI",

reward:250,

price:300,

question:
"в каком году OpenAI представили первую модель CHATGPT?",

options:[
"2020",
"2023",
"2022"
],

answer:
"Аналитики"

}
];

useEffect(()=>{
const b= localStorage.getItem("eduBalance");
const h= localStorage.getItem("eduHistory");
const c= localStorage.getItem("eduCompleted");
const o= localStorage.getItem("eduOwned");

if(b) setBalance(Number(b));
if(h) setHistory(JSON.parse(h));
if(c) setCompleted(JSON.parse(c));
if(o) setOwnedCourses(JSON.parse(o));
},[]);

async function connectWallet(){
if(!window.ethereum){
alert("Install MetaMask");
return;
}
const provider= new ethers.BrowserProvider(window.ethereum);
await provider.send("eth_requestAccounts", []);
const signer= await provider.getSigner();
const address= await signer.getAddress();
setWallet(address);
}

async function askAI() {
  if (!aiQuestion.trim()) {
    alert("Введите вопрос!");
    return;
  }

  setAiLoading(true);
  setAiAnswer("");
  setAiSource("");

  try {
    const res = await axios.post("http://localhost:5174/ai/ask", {
      question: aiQuestion.trim()
    }, {
      timeout: 30000
    });

    setAiAnswer(res.data.answer);
    setAiSource(res.data.source || "OpenRouter AI");

  } catch (err) {
    console.error("AI request failed:", err);
    setAiAnswer("❌ Извините, AI временно недоступен. Пожалуйста, попробуйте позже.");
    setAiSource("Error");
  } finally {
    setAiLoading(false);
  }
}

const handleAiKeyPress = (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    askAI();
  }
};

const allCourses=[...defaultCourses, ...ownedCourses];

function completeCourse(course){
if(completed.includes(course.id)) return;

if(selectedAnswers[course.id] !== course.answer){
alert("Неправильный ответ");
return;
}

const newBalance= balance + course.reward;
const newCompleted=[...completed, course.id];
const newHistory=[{
title: course.title,
reward: course.reward
}, ...history];

setBalance(newBalance);
setCompleted(newCompleted);
setHistory(newHistory);

localStorage.setItem("eduBalance", newBalance);
localStorage.setItem("eduCompleted", JSON.stringify(newCompleted));
localStorage.setItem("eduHistory", JSON.stringify(newHistory));
}

function buyCourse(course){
if(balance < course.price){
alert("Недостаточно EDU");
return;
}

const burn= Math.floor(course.price*0.1);
const newBalance= balance - course.price;
const newOwned=[...ownedCourses, course];

setOwnedCourses(newOwned);
setBalance(newBalance);

localStorage.setItem("eduBalance", newBalance);
localStorage.setItem("eduOwned", JSON.stringify(newOwned));

alert(`Курс куплен\nСожжено: ${burn} EDU`);
}

return(
<div style={{
background:"#111",
minHeight:"100vh",
color:"white",
padding:"30px",
fontFamily:"Arial"
}}>

<h1>🎓 EduChain AI</h1>

<div style={{
display:"flex",
justifyContent:"space-between",
marginBottom:"30px"
}}>
<div>
<button onClick={connectWallet} style={{
padding:"10px",
borderRadius:"10px",
background:"#4f46e5",
color:"white",
border:"none",
cursor:"pointer"
}}>
Connect Wallet
</button>
<p>{
wallet ? `${wallet.slice(0,6)}...${wallet.slice(-4)}` : "Wallet not connected"
}</p>
</div>
<div>
<h2>💰 {balance} EDU</h2>
</div>
</div>

<div style={{
display:"flex",
gap:"10px",
marginBottom:"20px"
}}>
<button onClick={()=> setTab("courses")} style={{
padding:"10px 20px",
background: tab === "courses" ? "#4f46e5" : "#333",
border:"none",
color:"white",
borderRadius:"8px",
cursor:"pointer"
}}>Courses</button>

<button onClick={()=> setTab("market")} style={{
padding:"10px 20px",
background: tab === "market" ? "#4f46e5" : "#333",
border:"none",
color:"white",
borderRadius:"8px",
cursor:"pointer"
}}>Marketplace</button>

<button onClick={()=> setTab("ai")} style={{
padding:"10px 20px",
background: tab === "ai" ? "#4f46e5" : "#333",
border:"none",
color:"white",
borderRadius:"8px",
cursor:"pointer"
}}>🤖 AI Tutor</button>

<button onClick={()=> setTab("about")} style={{
padding:"10px 20px",
background: tab === "about" ? "#4f46e5" : "#333",
border:"none",
color:"white",
borderRadius:"8px",
cursor:"pointer"
}}>About</button>
</div>

{/* Вкладка Courses */}
{tab === "courses" && allCourses.map(course => (
<div key={course.id} style={{
background:"#1e1e1e",
padding:"20px",
marginBottom:"15px",
borderRadius:"15px"
}}>
<h2>{course.title}</h2>
<p>Reward: {course.reward} EDU</p>
<p>{course.question}</p>
<div style={{ display:"flex", gap:"10px" }}>
{course.options.map(option => (
<button key={option} onClick={() => setSelectedAnswers(prev => ({
...prev,
[course.id]: option
}))} style={{
padding:"8px 15px",
background: selectedAnswers[course.id] === option ? "#4f46e5" : "#333",
border:"none",
color:"white",
borderRadius:"6px",
cursor:"pointer"
}}>
{option}
</button>
))}
</div>
<br/>
<button disabled={completed.includes(course.id)} onClick={() => completeCourse(course)} style={{
padding:"10px 20px",
background: completed.includes(course.id) ? "#555" : "#4f46e5",
border:"none",
color:"white",
borderRadius:"6px",
cursor: completed.includes(course.id) ? "not-allowed" : "pointer"
}}>
{completed.includes(course.id) ? "✅ Completed" : "Submit"}
</button>
</div>
))}

{/* Вкладка Marketplace */}
{tab === "market" && premiumCourses.filter(x => !ownedCourses.some(o => o.id === x.id)).map(course => (
<div key={course.id} style={{
background:"#1e1e1e",
padding:"20px",
marginBottom:"15px",
borderRadius:"15px"
}}>
<h2>🔥 {course.title}</h2>
<p>Price: {course.price} EDU</p>
<p>Reward: {course.reward} EDU</p>
<button onClick={() => buyCourse(course)} style={{
padding:"10px 20px",
background:"#4f46e5",
border:"none",
color:"white",
borderRadius:"6px",
cursor:"pointer"
}}>
Buy course
</button>
</div>
))}

{/* Вкладка AI Tutor */}
{tab === "ai" && (
<div style={{
background:"#1e1e1e",
padding:"25px",
borderRadius:"15px",
marginBottom:"20px"
}}>
<div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"20px" }}>
<h2>🤖 AI Tutor Assistant</h2>
{aiSource && <span style={{
background:"#4f46e5",
padding:"4px 12px",
borderRadius:"20px",
fontSize:"12px"
}}>{aiSource}</span>}
</div>

<p style={{ color:"#aaa", marginBottom:"15px" }}>
Ask anything about blockchain, smart contracts, Web3, cryptocurrencies or AI!
</p>

<textarea
style={{
width:"100%",
padding:"12px",
background:"#222",
border:"1px solid #333",
borderRadius:"8px",
color:"white",
fontSize:"14px",
fontFamily:"Arial",
resize:"vertical",
marginBottom:"15px"
}}
placeholder="Example: What is a smart contract? How does blockchain work? Объясни на русском, что такое смарт-контракт?"
rows={3}
value={aiQuestion}
onChange={(e) => setAiQuestion(e.target.value)}
onKeyPress={handleAiKeyPress}
disabled={aiLoading}
/>

<button onClick={askAI} disabled={aiLoading} style={{
padding:"10px 20px",
background: aiLoading ? "#555" : "#4f46e5",
border:"none",
color:"white",
borderRadius:"8px",
cursor: aiLoading ? "not-allowed" : "pointer",
width:"100%"
}}>
{aiLoading ? "🤔 Thinking..." : "Ask AI"}
</button>

{aiLoading && (
<div style={{
marginTop:"20px",
padding:"15px",
background:"#0a0a0a",
borderRadius:"8px",
textAlign:"center"
}}>
Getting answer from AI...
</div>
)}

{aiAnswer && !aiLoading && (
<div style={{
marginTop:"20px",
padding:"15px",
background:"#0a0a0a",
borderRadius:"8px",
borderLeft:"3px solid #4f46e5"
}}>
<div style={{
display:"flex",
justifyContent:"space-between",
alignItems:"center",
marginBottom:"10px"
}}>
<strong style={{ color:"#4f46e5" }}>🤖 AI Response</strong>
<button onClick={() => navigator.clipboard.writeText(aiAnswer)} style={{
padding:"5px 10px",
background:"#333",
border:"none",
color:"white",
borderRadius:"4px",
cursor:"pointer",
fontSize:"12px"
}}>
📋 Copy
</button>
</div>
<div style={{
lineHeight:"1.6",
whiteSpace:"pre-wrap"
}}>
{aiAnswer}
</div>
</div>
)}
</div>
)}

{/* Вкладка About - КРАСИВАЯ ВЕРСИЯ */}
{tab === "about" && (
  <div style={{
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    borderRadius: "20px",
    padding: "80px",
    marginBottom: "40px",
    boxShadow: "0 10px 40px rgba(0,0,0,0.3)"
  }}>
    {/* Hero секция */}
    <div style={{
      textAlign: "center",
      marginBottom: "70px"
    }}>
      <div style={{
        fontSize: "60px",
        marginBottom: "0px"
      }}></div>
      <h1 style={{
        fontSize: "2.5em",
        margin: "0 0 15px 0",
        background: "linear-gradient(135deg, #fff 0%, #e0d4ff 100%)",
        WebkitBackgroundClip: "text",
        WebkitTextFillColor: "transparent"
      }}>EduChain AI</h1>
      <p style={{
        fontSize: "1.2em",
        opacity: 0.8,
        margin: 20
      }}>Learn-to-Earn платформа нового поколения</p>
    </div>

    {/* Основная информация */}
    <div style={{
      background: "rgba(255,255,255,0.1)",
      backdropFilter: "blur(10px)",
      borderRadius: "15px",
      padding: "30px",
      marginBottom: "30px"
    }}>
      <h2 style={{
        margin: "0 0 20px 0",
        fontSize: "1.8em"
      }}>🚀 Что такое EduChain?</h2>
      <p style={{
        lineHeight: "1.8",
        fontSize: "1.1em",
        margin: 0
      }}>
        EduChain — это инновационная образовательная платформа, построенная на принципах Web3.
        Мы объединяем качественное обучение с технологией блокчейн, чтобы вы не только получали знания,
        но и зарабатывали реальную ценность за свои успехи.
      </p>
    </div>

    {/* Преимущества */}
    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
      gap: "20px",
      marginBottom: "30px"
    }}>
      <div style={{
        background: "rgba(255,255,255,0.1)",
        backdropFilter: "blur(10px)",
        borderRadius: "15px",
        padding: "20px",
        textAlign: "center"
      }}>
        <div style={{ fontSize: "40px", marginBottom: "10px" }}>💰</div>
        <h3 style={{ margin: "0 0 10px 0" }}>Learn & Earn</h3>
        <p style={{ margin: 0, opacity: 0.9 }}>Проходи курсы и получай EDU токены за правильные ответы</p>
      </div>

      <div style={{
        background: "rgba(255,255,255,0.1)",
        backdropFilter: "blur(10px)",
        borderRadius: "15px",
        padding: "20px",
        textAlign: "center"
      }}>
        <div style={{ fontSize: "40px", marginBottom: "10px" }}>🔗</div>
        <h3 style={{ margin: "0 0 10px 0" }}>Web3 Native</h3>
        <p style={{ margin: 0, opacity: 0.9 }}>Полная интеграция с MetaMask и блокчейн технологиями</p>
      </div>

      <div style={{
        background: "rgba(255,255,255,0.1)",
        backdropFilter: "blur(10px)",
        borderRadius: "15px",
        padding: "20px",
        textAlign: "center"
      }}>
        <div style={{ fontSize: "40px", marginBottom: "10px" }}>🤖</div>
        <h3 style={{ margin: "0 0 10px 0" }}>AI Tutor</h3>
        <p style={{ margin: 0, opacity: 0.9 }}>Искусственный интеллект поможет ответить на любые вопросы</p>
      </div>

      <div style={{
        background: "rgba(255,255,255,0.1)",
        backdropFilter: "blur(10px)",
        borderRadius: "15px",
        padding: "20px",
        textAlign: "center"
      }}>
        <div style={{ fontSize: "40px", marginBottom: "10px" }}>🎯</div>
        <h3 style={{ margin: "0 0 10px 0" }}>Реальные знания</h3>
        <p style={{ margin: 0, opacity: 0.9 }}>Практические курсы по блокчейну, AI и современным технологиям</p>
      </div>
    </div>

    {/* Токеномика */}
    <div style={{
      background: "rgba(255,255,255,0.1)",
      backdropFilter: "blur(10px)",
      borderRadius: "15px",
      padding: "30px",
      marginBottom: "30px"
    }}>
      <h2 style={{
        margin: "0 0 20px 0",
        fontSize: "1.8em",
        textAlign: "center"
      }}>📊 Токеномика EDU</h2>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
        gap: "15px"
      }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "28px", fontWeight: "bold", color: "#ffd700" }}>1,000,000</div>
          <div style={{ opacity: 0.9 }}>Макс. эмиссия</div>
        </div>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "28px", fontWeight: "bold", color: "#ffd700" }}>10%</div>
          <div style={{ opacity: 0.9 }}>Сжигание токенов</div>
        </div>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "28px", fontWeight: "bold", color: "#ffd700" }}>50-150</div>
          <div style={{ opacity: 0.9 }}>EDU за курс</div>
        </div>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "28px", fontWeight: "bold", color: "#ffd700" }}>DAO</div>
          <div style={{ opacity: 0.9 }}>Управление</div>
        </div>
      </div>
    </div>

    {/* Как начать */}
    <div style={{
      background: "rgba(255,255,255,0.1)",
      backdropFilter: "blur(10px)",
      borderRadius: "15px",
      padding: "30px"
    }}>
      <h2 style={{
        margin: "0 0 20px 0",
        fontSize: "1.8em",
        textAlign: "center"
      }}>🚀 Как начать зарабатывать?</h2>

      <div style={{
        display: "flex",
        flexDirection: "column",
        gap: "15px"
      }}>
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "15px",
          padding: "10px",
          background: "rgba(255,255,255,0.05)",
          borderRadius: "10px"
        }}>
          <div style={{
            width: "40px",
            height: "40px",
            background: "#4f46e5",
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: "bold"
          }}>1</div>
          <div>
            <strong>Установите MetaMask</strong>
            <p style={{ margin: "5px 0 0 0", fontSize: "0.9em", opacity: 0.9 }}>Подключите кошелек к платформе</p>
          </div>
        </div>

        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "15px",
          padding: "10px",
          background: "rgba(255,255,255,0.05)",
          borderRadius: "10px"
        }}>
          <div style={{
            width: "40px",
            height: "40px",
            background: "#4f46e5",
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: "bold"
          }}>2</div>
          <div>
            <strong>Выберите курс</strong>
            <p style={{ margin: "5px 0 0 0", fontSize: "0.9em", opacity: 0.9 }}>Начните с бесплатных курсов или купите премиум</p>
          </div>
        </div>

        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "15px",
          padding: "10px",
          background: "rgba(255,255,255,0.05)",
          borderRadius: "10px"
        }}>
          <div style={{
            width: "40px",
            height: "40px",
            background: "#4f46e5",
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: "bold"
          }}>3</div>
          <div>
            <strong>Отвечайте на вопросы</strong>
            <p style={{ margin: "5px 0 0 0", fontSize: "0.9em", opacity: 0.9 }}>Проверьте знания и получите EDU токены</p>
          </div>
        </div>

        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "15px",
          padding: "10px",
          background: "rgba(255,255,255,0.05)",
          borderRadius: "10px"
        }}>
          <div style={{
            width: "40px",
            height: "40px",
            background: "#4f46e5",
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: "bold"
          }}>4</div>
          <div>
            <strong>Используйте AI Tutor</strong>
            <p style={{ margin: "5px 0 0 0", fontSize: "0.9em", opacity: 0.9 }}>Получайте ответы на любые вопросы от искусственного интеллекта</p>
          </div>
        </div>
      </div>
    </div>

    {/* CTA кнопка */}
    <div style={{
      textAlign: "center",
      marginTop: "30px"
    }}>
      <button onClick={() => setTab("courses")} style={{
        background: "white",
        color: "#667eea",
        border: "none",
        padding: "15px 40px",
        fontSize: "1.1em",
        fontWeight: "bold",
        borderRadius: "50px",
        cursor: "pointer",
        transition: "transform 0.2s"
      }}>
        Начать обучение →
      </button>
    </div>
  </div>
)}

<hr style={{ margin:"30px 0" }}/>

<h2>History</h2>
{history.map((item,index) => (
<p key={index}>+{item.reward} EDU — {item.title}</p>
))}
</div>
);
}

export default App;