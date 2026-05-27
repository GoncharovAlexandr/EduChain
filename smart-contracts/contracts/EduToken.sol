// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract EduToken is ERC20, Ownable {

    struct RewardRecord {
        string course;
        uint256 amount;
        uint256 timestamp;
    }

    struct CoursePurchase {
        uint256 courseId;
        uint256 timestamp;
    }

    mapping(address => RewardRecord[]) private rewardHistory;

    mapping(address => mapping(string => bool)) public completedCourses;

    // 🔥 NEW: покупка курсов
    mapping(address => mapping(uint256 => bool)) public purchasedCourses;

    mapping(address => CoursePurchase[]) private purchaseHistory;

    uint256 public burnPercent = 10;

    constructor()
        ERC20("EduChain Token", "EDU")
        Ownable(msg.sender)
    {
        _mint(msg.sender, 1000000 * 10**18);
    }

    // =========================
    // REWARD (backend only)
    // =========================
    function rewardStudent(
        address student,
        uint256 amount,
        string memory course
    ) public onlyOwner {

        require(
            !completedCourses[student][course],
            "Reward already received"
        );

        completedCourses[student][course] = true;

        uint256 reward = amount * 10**18;

        _mint(student, reward);

        rewardHistory[student].push(
            RewardRecord(course, amount, block.timestamp)
        );
    }

    // =========================
    // BUY COURSE (FIXED)
    // =========================
    function buyCourse(
        uint256 courseId,
        uint256 price
    ) public {

        require(
            !purchasedCourses[msg.sender][courseId],
            "Already purchased"
        );

        uint256 fullPrice = price * 10**18;

        require(
            balanceOf(msg.sender) >= fullPrice,
            "Not enough EDU"
        );

        uint256 burnAmount = (fullPrice * burnPercent) / 100;
        uint256 payment = fullPrice - burnAmount;

        _burn(msg.sender, burnAmount);
        _transfer(msg.sender, owner(), payment);

        purchasedCourses[msg.sender][courseId] = true;

        purchaseHistory[msg.sender].push(
            CoursePurchase(courseId, block.timestamp)
        );
    }

    // =========================
    // READ FUNCTIONS
    // =========================

    function getHistory(address student)
        public
        view
        returns (RewardRecord[] memory)
    {
        return rewardHistory[student];
    }

    function getPurchases(address user)
        public
        view
        returns (CoursePurchase[] memory)
    {
        return purchaseHistory[user];
    }
}