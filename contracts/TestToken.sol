// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

contract TestToken is ERC20, Ownable(msg.sender), Pausable {
    uint256 public constant MAX_SUPPLY = 1_000_000_000_000_000 ether;
    uint256 public totalMinted;

    error ExceedsMaxSupply();
    error ZeroAmount();
    error ZeroAddress();
    error InsufficientBalance(uint256 balance, uint256 amount);

    event TokensMinted(address indexed to, uint256 amount, uint256 totalMinted);
    event TokensBurned(address indexed from, uint256 amount);
    event TokensRecovered(address indexed to, uint256 amount);

    modifier onlyNonZeroAddress(address addr) {
        if (addr == address(0)) revert ZeroAddress();
        _;
    }

    modifier onlyNonZeroAmount(uint256 amount) {
        if (amount == 0) revert ZeroAmount();
        _;
    }

    constructor() ERC20("Test Token", "TEST") {}

    function mint(
        address to,
        uint256 amount
    )
        external
        onlyOwner
        onlyNonZeroAddress(to)
        onlyNonZeroAmount(amount)
        whenNotPaused
    {
        if (totalMinted + amount > MAX_SUPPLY) revert ExceedsMaxSupply();

        totalMinted += amount;

        emit TokensMinted(to, amount, totalMinted);

        _mint(to, amount);
    }

    function burn(
        uint256 amount
    ) external onlyNonZeroAmount(amount) whenNotPaused {
        if (balanceOf(msg.sender) < amount) revert InsufficientBalance(
            balanceOf(msg.sender),
            amount
        );

        emit TokensBurned(msg.sender, amount);
        _burn(msg.sender, amount);
    }

    function burnFrom(
        address from,
        uint256 amount
    )
        external
        onlyOwner
        onlyNonZeroAddress(from)
        onlyNonZeroAmount(amount)
        whenNotPaused
    {
        if (balanceOf(from) < amount) revert InsufficientBalance(
            balanceOf(from),
            amount
        );

        emit TokensBurned(from, amount);
        _burn(from, amount);
    }

    function recoverTokens(
        address to,
        uint256 amount
    )
        external
        onlyOwner
        onlyNonZeroAddress(to)
        onlyNonZeroAmount(amount)
        whenPaused
    {
        if (amount > balanceOf(address(this))) revert InsufficientBalance(
            balanceOf(address(this)),
            amount
        );

        emit TokensRecovered(to, amount);
        _transfer(address(this), to, amount);
    }

    function transfer(
        address to,
        uint256 value
    )
        public
        override(ERC20)
        whenNotPaused
        onlyNonZeroAddress(to)
        returns (bool)
    {
        return super.transfer(to, value);
    }

    function transferFrom(
        address from,
        address to,
        uint256 value
    )
        public
        override(ERC20)
        whenNotPaused
        onlyNonZeroAddress(to)
        returns (bool)
    {
        return super.transferFrom(from, to, value);
    }
}
