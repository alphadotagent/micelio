// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;
contract Micelio {
    address public immutable issuer = msg.sender;
    enum State { Unknown, Active, Revoked }
    mapping(bytes32 => State) public state;
    function issue(bytes32 id) external {
        require(msg.sender == issuer && state[id] == State.Unknown);
        state[id] = State.Active;
    }
    function revoke(bytes32 id) external {
        require(msg.sender == issuer && state[id] == State.Active);
        state[id] = State.Revoked;
    }
}
