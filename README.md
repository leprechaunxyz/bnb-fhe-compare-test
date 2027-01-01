# BNB FHE Compare Test

One-day technical test using the official Zama FHEVM Solidity pattern and Zama SDK on BNB Smart Chain Testnet (chain ID 97).

## Scope
- Deploy an EncryptedComparator contract from the browser wallet.
- Encrypt two uint32 values in the browser.
- Store both ciphertexts and compute left > right using FHE.
- Decrypt the boolean only after the user clicks Decrypt result and signs the EIP-712 permit.

## Implementation basis
- Solidity primitives and ZamaMultiChainConfig follow Zama's official FHEVM Hardhat template.
- Browser encryption/decryption uses @zama-fhe/sdk with the official bscTestnet chain preset and web() relayer.
- Solidity bytecode is compiled during the Vercel build and fetched by the browser for wallet-based deployment.
- No private key, seed phrase, wallet credential, or API key is included in this repository.

## Network
- BNB Smart Chain Testnet (chain ID 97)
- RPC: https://data-seed-prebsc-1-s1.bnbchain.org:8545
- Explorer: https://testnet.bscscan.com
- Native token: tBNB

## Build and wallet flow
Vercel runs npm install and npm run build. The build compiles Solidity using the pinned compiler and builds the static Vite app.
1. Open the deployed app in a browser wallet.
2. Connect and switch/add BNB Smart Chain Testnet.
3. Fund the wallet with testnet BNB from a faucet.
4. Click Deploy contract and confirm the deployment transaction.
5. Enter two values and click Encrypt & compare; confirm the transaction.
6. Click Decrypt result and sign the EIP-712 decryption permit.

Testnet-only, unaudited demonstration. Not suitable for production or real funds.
