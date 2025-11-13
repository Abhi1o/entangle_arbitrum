// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";

/**
 * @title MaliciousERC721
 * @dev NFT contract that attempts reentrancy during transfers
 */
contract MaliciousERC721 is ERC721 {
    address public targetMarketplace;
    bool public attacking;
    
    constructor(string memory name, string memory symbol) ERC721(name, symbol) {}
    
    function setTarget(address _marketplace) external {
        targetMarketplace = _marketplace;
    }
    
    function enableAttack() external {
        attacking = true;
    }
    
    function mint(address to, uint256 tokenId) external {
        _mint(to, tokenId);
    }
    
    /**
     * @dev Override transfer to attempt reentrancy
     */
    function _beforeTokenTransfer(
        address from,
        address to,
        uint256 tokenId,
        uint256 batchSize
    ) internal virtual override {
        super._beforeTokenTransfer(from, to, tokenId, batchSize);
        
        if (attacking && targetMarketplace != address(0) && from != address(0)) {
            // Attempt to call marketplace during transfer
            (bool success, ) = targetMarketplace.call(
                abi.encodeWithSignature("buyNow(uint256)", 1)
            );
            
            // This should fail due to nonReentrant modifier
            require(!success, "Reentrancy during transfer succeeded!");
        }
    }
}
