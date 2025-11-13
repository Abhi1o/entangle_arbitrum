// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC721/IERC721Receiver.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title MaliciousERC721Receiver
 * @dev Contract that attempts reentrancy attacks on NFTMarketplace
 */
contract MaliciousERC721Receiver is IERC721Receiver {
    address public marketplace;
    bool public attacking;
    uint256 public attackCount;
    
    constructor(address _marketplace) {
        marketplace = _marketplace;
    }
    
    /**
     * @dev Attempt to reenter marketplace during buyNow
     */
    function attackBuyNow(
        uint256 listingId,
        address token,
        uint256 amount
    ) external {
        attacking = true;
        attackCount = 0;
        
        // Approve marketplace to spend tokens
        IERC20(token).approve(marketplace, amount * 2);
        
        // Call buyNow - this will trigger onERC721Received
        (bool success, ) = marketplace.call(
            abi.encodeWithSignature("buyNow(uint256)", listingId)
        );
        
        require(success, "Initial buyNow failed");
    }
    
    /**
     * @dev ERC721 receiver hook - attempts reentrancy
     */
    function onERC721Received(
        address,
        address,
        uint256,
        bytes memory
    ) public override returns (bytes4) {
        if (attacking && attackCount < 1) {
            attackCount++;
            
            // Attempt to call buyNow again (reentrancy)
            (bool success, ) = marketplace.call(
                abi.encodeWithSignature("buyNow(uint256)", 1)
            );
            
            // This should fail due to nonReentrant modifier
            require(!success, "Reentrancy attack succeeded!");
        }
        
        return this.onERC721Received.selector;
    }
    
    /**
     * @dev Receive function to accept ETH
     */
    receive() external payable {}
}
