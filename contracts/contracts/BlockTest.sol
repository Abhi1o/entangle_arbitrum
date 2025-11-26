// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title BlockTest
 * @dev Helper contract to get the actual L2 block number on Arbitrum
 */
contract BlockTest {
    uint256 public lastBlockNumber;

    function getBlockNumber() external view returns (uint256) {
        return block.number;
    }

    function recordBlock() external {
        lastBlockNumber = block.number;
    }
}
