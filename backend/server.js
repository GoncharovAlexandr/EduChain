import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import axios from "axios";
import { ethers } from "ethers";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

/**
 * =========================
 *  PROVIDER (HARDHAT LOCAL)
 * =========================
 */
const provider = new ethers.JsonRpcProvider(process.env.RPC_URL || "http://localhost:8545");

console.log("RPC:", process.env.RPC_URL);

/**
 * =========================
 *  WALLET (SERVER SIGNER)
 * =========================
 */
const wallet = new ethers.Wallet(
  process.env.PRIVATE_KEY,
  provider
);

console.log("SERVER WALLET:", wallet.address);

/**
 * =========================
 *  CONTRACT ABI
 * =========================
 */
const abi = [
  "function rewardStudent(address student,uint256 amount,string course) public",
  "function getHistory(address student) view returns(tuple(string course,uint256 amount,uint256 timestamp)[])",
  "function buyCourse(uint256 courseId, uint256 price) public",
  "function balanceOf(address owner) view returns(uint256)",
  "function owner() view returns(address)",
  "function getPurchases(address user) view returns(tuple(uint256 courseId, uint256 timestamp)[])"
];

/**
 * =========================
 *  CONTRACT ADDRESS
 * =========================
 */
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS;

if (!CONTRACT_ADDRESS) {
  throw new Error("❌ CONTRACT_ADDRESS is missing in .env");
}

const contract = new ethers.Contract(
  CONTRACT_ADDRESS,
  abi,
  wallet
);

console.log("CONTRACT:", CONTRACT_ADDRESS);

/**
 * =========================
 *  DEBUG ENDPOINT
 * =========================
 */
app.get("/debug", async (req, res) => {
  try {
    const owner = await contract.owner();

    res.json({
      contractOwner: owner,
      serverWallet: wallet.address,
      rpc: process.env.RPC_URL
    });

  } catch (e) {
    res.json({ error: e.message });
  }
});

/**
 * =========================
 *  COURSES
 * =========================
 */
const courses = [
  { id: 1, title: "Blockchain Basics", reward: 50, price: 10 },
  { id: 2, title: "AI Fundamentals", reward: 75, price: 15 },
  { id: 3, title: "Smart Contracts", reward: 100, price: 20 }
];

app.get("/courses", (req, res) => {
  res.json(courses);
});

/**
 * =========================
 *  REWARD STUDENT
 * =========================
 */
app.post("/reward", async (req, res) => {
  try {
    const { walletAddress, course, reward } = req.body;

    console.log("REQ BODY:", req.body);

    if (!walletAddress || !course || !reward) {
      return res.status(400).json({
        error: "Missing walletAddress / course / reward"
      });
    }

    const tx = await contract.rewardStudent(
      walletAddress,
      reward,
      course
    );

    console.log("TX SENT:", tx.hash);

    const receipt = await tx.wait();

    res.json({
      success: true,
      hash: tx.hash,
      status: receipt.status
    });

  } catch (err) {
    console.log("ERROR:", err);

    res.status(500).json({
      error: err.reason || err.message
    });
  }
});

/**
 * =========================
 *  HISTORY
 * =========================
 */
app.get("/history/:wallet", async (req, res) => {
  try {
    const data = await contract.getHistory(req.params.wallet);

    const formatted = data.map((x) => ({
      course: x.course,
      reward: Number(x.amount),
      time: new Date(Number(x.timestamp) * 1000)
    }));

    res.json(formatted);

  } catch (err) {
    res.status(500).json({
      error: err.message
    });
  }
});

/**
 * =========================
 *  BALANCE
 * =========================
 */
app.get("/balance/:wallet", async (req, res) => {
  try {
    const balance = await contract.balanceOf(req.params.wallet);

    res.json({
      balance: Number(ethers.formatUnits(balance, 18))
    });

  } catch (err) {
    res.status(500).json({
      error: err.message
    });
  }
});

/**
 * =========================
 *  PURCHASES
 * =========================
 */
app.get("/purchases/:wallet", async (req, res) => {
  try {
    const purchases = await contract.getPurchases(req.params.wallet);

    const formatted = purchases.map(p => ({
      courseId: Number(p.courseId),
      timestamp: new Date(Number(p.timestamp) * 1000)
    }));

    res.json(formatted);
  } catch (err) {
    res.status(500).json({
      error: err.message
    });
  }
});

/**
 * =========================
 *  AI ENDPOINT
 * =========================
 */
app.post("/ai/ask", async (req, res) => {
  try {
    const { question } = req.body;

    const response = await axios.post(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        model: "openrouter/auto",
        messages: [
          { role: "system", content: "You are a blockchain and Web3 tutor. Help students learn about blockchain, smart contracts, cryptocurrencies, and DeFi." },
          { role: "user", content: question }
        ]
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json"
        }
      }
    );

    res.json({
      answer: response.data.choices[0].message.content
    });

  } catch (err) {
    console.log(err);

    res.json({
      answer: "AI временно недоступен. Попробуйте позже."
    });
  }
});

/**
 * =========================
 *  START SERVER
 * =========================
 */
const PORT = process.env.PORT || 5174;

app.listen(PORT, async () => {
  console.log(`✅ Backend started on port ${PORT}`);

  try {
    const net = await provider.getNetwork();
    console.log("Network chainId:", net.chainId);
    console.log(`📍 Frontend should use: http://localhost:5173`);
  } catch (err) {
    console.error("Failed to connect to blockchain:", err.message);
  }
});