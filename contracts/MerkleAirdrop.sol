// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

contract MerkleAirdrop is Ownable(msg.sender), ReentrancyGuard, Pausable {
    using SafeERC20 for IERC20;

    IERC20 public immutable TOKEN;
    bytes32 public merkleRoot;

    mapping(address => bool) public hasClaimed;

    uint256 public totalClaimed;
    uint256 public totalDistributed;

    error AlreadyClaimed();
    error InvalidProof();
    error InvalidAmount();
    error ZeroAddress();
    error ClaimNotStarted();
    error NoTokensAvailable();

    event Claimed(address indexed user, uint256 amount);
    event RootUpdated(bytes32 indexed newRoot);
    event TokensDeposited(address indexed from, uint256 amount);
    event TokensRecovered(address indexed to, uint256 amount);
    event AirdropConfigured(uint256 startTime, uint256 endTime);

    uint256 public airdropStartTime;
    uint256 public airdropEndTime;

    modifier whenAirdropActive() {
        if (block.timestamp < airdropStartTime) revert ClaimNotStarted();
        if (block.timestamp > airdropEndTime) revert ClaimNotStarted();
        _;
    }

    modifier onlyNonZeroAddress(address addr) {
        if (addr == address(0)) revert ZeroAddress();
        _;
    }

    constructor(address token_, bytes32 merkleRoot_) {
        if (token_ == address(0)) revert ZeroAddress();
        TOKEN = IERC20(token_);
        merkleRoot = merkleRoot_;
    }

    function configureAirdrop(
        uint256 startTime,
        uint256 endTime
    ) external onlyOwner onlyNonZeroAddress(msg.sender) {
        if (endTime <= startTime) revert InvalidAmount();
        airdropStartTime = startTime;
        airdropEndTime = endTime;
        emit AirdropConfigured(startTime, endTime);
    }

    function claim(
        uint256 amount,
        bytes32[] calldata proof
    )
        external
        nonReentrant
        whenNotPaused
        whenAirdropActive
        onlyNonZeroAddress(msg.sender)
    {
        if (amount == 0) revert InvalidAmount();
        if (hasClaimed[msg.sender]) revert AlreadyClaimed();

        bytes32 leaf = keccak256(abi.encodePacked(msg.sender, amount));

        if (!MerkleProof.verify(proof, merkleRoot, leaf)) revert InvalidProof();

        hasClaimed[msg.sender] = true;
        totalClaimed += amount;

        if (totalClaimed > totalDistributed) revert NoTokensAvailable();

        emit Claimed(msg.sender, amount);

        TOKEN.safeTransfer(msg.sender, amount);
    }

    function updateRoot(
        bytes32 newRoot
    ) external onlyOwner onlyNonZeroAddress(msg.sender) {
        merkleRoot = newRoot;
        emit RootUpdated(newRoot);
    }

    function depositTokens(
        uint256 amount
    ) external onlyOwner nonReentrant whenNotPaused {
        if (amount == 0) revert InvalidAmount();

        totalDistributed += amount;

        emit TokensDeposited(msg.sender, amount);

        TOKEN.safeTransferFrom(msg.sender, address(this), amount);
    }

    function recoverTokens(
        uint256 amount
    ) external onlyOwner nonReentrant whenPaused {
        if (amount == 0) revert InvalidAmount();
        if (amount > TOKEN.balanceOf(address(this)) - totalClaimed)
            revert InvalidAmount();

        emit TokensRecovered(msg.sender, amount);

        TOKEN.safeTransfer(msg.sender, amount);
    }

    function getClaimStatus(address user) external view returns (bool) {
        return hasClaimed[user];
    }

    function getAirdropStatus()
        external
        view
        returns (bool isActive, uint256 remainingTime)
    {
        isActive = block.timestamp >= airdropStartTime &&
            block.timestamp <= airdropEndTime;
        if (block.timestamp < airdropStartTime) {
            remainingTime = airdropStartTime - block.timestamp;
        } else if (block.timestamp > airdropEndTime) {
            remainingTime = 0;
        } else {
            remainingTime = airdropEndTime - block.timestamp;
        }
    }
}
