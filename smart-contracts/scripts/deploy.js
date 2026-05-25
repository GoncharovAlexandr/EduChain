import { network } from "hardhat";

async function main() {

  const { ethers } =
    await network.connect();

  const EduToken =
    await ethers.getContractFactory(
      "EduToken"
    );

  const token =
    await EduToken.deploy();

  await token.waitForDeployment();

  console.log(
    "Contract:"
  );

  console.log(
    await token.getAddress()
  );

}

main().catch(console.error);