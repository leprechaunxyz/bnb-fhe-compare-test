// SPDX-License-Identifier: BSD-3-Clause-Clear
pragma solidity ^0.8.27;

import {FHE, euint32, ebool, externalEuint32} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaMultiChainConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title Encrypted Comparator
/// @notice Stores two encrypted uint32 values and compares them without revealing either input.
contract EncryptedComparator is ZamaMultiChainConfig {
    mapping(address => euint32) private _left;
    mapping(address => euint32) private _right;
    mapping(address => ebool) private _leftIsGreater;

    event ComparisonSubmitted(address indexed user);

    function compare(
        externalEuint32 leftInput,
        externalEuint32 rightInput,
        bytes calldata inputProof
    ) external {
        euint32 leftValue = FHE.fromExternal(leftInput, inputProof);
        euint32 rightValue = FHE.fromExternal(rightInput, inputProof);
        ebool comparison = FHE.gt(leftValue, rightValue);

        _left[msg.sender] = leftValue;
        _right[msg.sender] = rightValue;
        _leftIsGreater[msg.sender] = comparison;

        FHE.allowThis(leftValue);
        FHE.allow(leftValue, msg.sender);
        FHE.allowThis(rightValue);
        FHE.allow(rightValue, msg.sender);
        FHE.allowThis(comparison);
        FHE.allow(comparison, msg.sender);

        emit ComparisonSubmitted(msg.sender);
    }

    function getLeft(address user) external view returns (euint32) { return _left[user]; }
    function getRight(address user) external view returns (euint32) { return _right[user]; }
    function getLeftIsGreater(address user) external view returns (ebool) { return _leftIsGreater[user]; }
}
