// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IERC20 {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

/**
 * @title StarWorldArenaEscrow
 * @notice Holds 1 WLD entry fees from 8 human players on World Chain (Chain ID 480)
 *         and automatically distributes 6 WLD to the match winner and 2 WLD to devWallet.
 */
contract StarWorldArenaEscrow {
    uint256 public constant ENTRY_FEE = 1 ether;     // 1.00 WLD (18 decimals)
    uint256 public constant WINNER_PRIZE = 6 ether;  // 6.00 WLD
    uint256 public constant DEV_FEE = 2 ether;       // 2.00 WLD
    uint8 public constant MAX_PLAYERS = 8;

    address public immutable wldToken;
    address public immutable devWallet;
    address public oracle;
    address public owner;

    struct Match {
        address[] players;
        bool settled;
        bool refunded;
        address winner;
    }

    mapping(uint256 => Match) private matches;
    mapping(uint256 => mapping(address => bool)) public hasEntered;

    event PlayerEntered(uint256 indexed matchId, address indexed player, uint256 count);
    event MatchSettled(uint256 indexed matchId, address indexed winner, uint256 prize, uint256 devFee);
    event MatchRefunded(uint256 indexed matchId, uint256 playerCount);

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    modifier onlyOracle() {
        require(msg.sender == oracle, "Not oracle");
        _;
    }

    /**
     * @param _wldToken Official WLD on World Chain: 0x2cFc85d8E48F8EAB294be644d9E25C3030863003
     * @param _devWallet Developer fee recipient: 0x80ced0841852c5f7766a039b12f609b7cf23a7e0
     * @param _oracle Backend server wallet authorized to call settleMatch
     */
    constructor(address _wldToken, address _devWallet, address _oracle) {
        require(_wldToken != address(0) && _devWallet != address(0) && _oracle != address(0), "Zero address");
        wldToken = _wldToken;
        devWallet = _devWallet;
        oracle = _oracle;
        owner = msg.sender;
    }

    function setOracle(address _newOracle) external onlyOwner {
        require(_newOracle != address(0), "Zero address");
        oracle = _newOracle;
    }

    function enterMatch(uint256 matchId) external {
        Match storage m = matches[matchId];
        require(!m.settled && !m.refunded, "Match closed");
        require(m.players.length < MAX_PLAYERS, "Match full");
        require(!hasEntered[matchId][msg.sender], "Already entered");

        bool ok = IERC20(wldToken).transferFrom(msg.sender, address(this), ENTRY_FEE);
        require(ok, "WLD transfer failed");

        hasEntered[matchId][msg.sender] = true;
        m.players.push(msg.sender);

        emit PlayerEntered(matchId, msg.sender, m.players.length);
    }

    function settleMatch(uint256 matchId, address winner) external onlyOracle {
        Match storage m = matches[matchId];
        require(!m.settled && !m.refunded, "Match closed");
        require(m.players.length == MAX_PLAYERS, "Needs 8 players");
        require(hasEntered[matchId][winner], "Winner not in match");

        m.settled = true;
        m.winner = winner;

        require(IERC20(wldToken).transfer(winner, WINNER_PRIZE), "Prize transfer failed");
        require(IERC20(wldToken).transfer(devWallet, DEV_FEE), "Dev fee transfer failed");

        emit MatchSettled(matchId, winner, WINNER_PRIZE, DEV_FEE);
    }

    function refundMatch(uint256 matchId) external onlyOracle {
        Match storage m = matches[matchId];
        require(!m.settled && !m.refunded, "Match closed");
        require(m.players.length < MAX_PLAYERS, "Full match cannot refund");

        m.refunded = true;
        uint256 count = m.players.length;
        for (uint256 i = 0; i < count; i++) {
            address p = m.players[i];
            require(IERC20(wldToken).transfer(p, ENTRY_FEE), "Refund failed");
        }

        emit MatchRefunded(matchId, count);
    }

    function getMatchPlayers(uint256 matchId) external view returns (address[] memory) {
        return matches[matchId].players;
    }
}
