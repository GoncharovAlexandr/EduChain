// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract EduToken is ERC20 {

    constructor()
        ERC20(
            "EduChain Token",
            "EDU"
        )
    {
        _mint(
            msg.sender,
            1000000 * 10**18
        );
    }

    function rewardStudent(
        address student,
        uint256 amount
    ) public {

        _mint(
            student,
            amount * 10**18
        );

    }

}