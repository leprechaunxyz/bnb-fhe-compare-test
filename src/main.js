import { BrowserProvider, Contract, ContractFactory } from "ethers";
import artifact from "../public/EncryptedComparator.json";
import "./style.css";

const CHAIN_HEX = "0x61";
const EXPLORER = "https://testnet.bscscan.com";
const app = document.querySelector("#app");
let provider, signer, account, sdk, contract, contractAddress = "";

app.innerHTML = '<main class="shell"><header class="topbar"><a class="brand" href="/">FHE<span>/</span>COMPARE</a><span class="network"><i></i> BNB SMART CHAIN TESTNET</span></header>' +
'<section class="hero"><p class="eyebrow">ZAMA FHEVM · TECHNICAL TEST</p><h1>Compare values.<br><em>Keep them encrypted.</em></h1><p class="intro">A minimal on-chain proof that two private numbers can be compared without exposing either input.</p><div class="hero-actions"><button id="connect" class="button button-primary">Connect wallet</button><span id="wallet-state" class="muted">Wallet not connected</span></div></section>' +
'<section class="panel"><div class="section-head"><div><p class="eyebrow">01 / CONTRACT</p><h2>Deploy to BNB testnet</h2></div><span class="step">01</span></div><p class="muted">Deployment is signed by your browser wallet. No private key is requested or stored by this app.</p><button id="deploy" class="button button-primary" disabled>Deploy contract</button><p id="contract-state" class="status">Connect your wallet to begin.</p><p id="contract-link" class="linkline"></p></section>' +
'<section class="panel"><div class="section-head"><div><p class="eyebrow">02 / ENCRYPTED INPUTS</p><h2>Submit a comparison</h2></div><span class="step">02</span></div><div class="fields"><label>First number<input id="left" type="number" min="0" max="4294967295" step="1" inputmode="numeric" placeholder="e.g. 120" /></label><div class="operator">&gt;</div><label>Second number<input id="right" type="number" min="0" max="4294967295" step="1" inputmode="numeric" placeholder="e.g. 90" /></label></div><p class="muted small">Inputs are encrypted in your browser as euint32. The transaction contains ciphertexts and a proof, not the numbers.</p><button id="compare" class="button button-secondary" disabled>Encrypt &amp; compare</button><p id="compare-state" class="status">Deploy the contract first.</p><p id="compare-link" class="linkline"></p></section>' +
'<section class="panel result-panel"><div class="section-head"><div><p class="eyebrow">03 / USER-AUTHORIZED DECRYPTION</p><h2>Reveal the answer</h2></div><span class="step">03</span></div><p class="muted">The comparison remains encrypted until you request decryption. The first request asks your wallet to sign a reusable EIP-712 permit.</p><button id="decrypt" class="button button-primary" disabled>Decrypt result</button><div id="result" class="result">Result is encrypted.</div></section>' +
'<footer><span>Built with Zama FHEVM · BSC Testnet · Chain ID 97</span><a href="https://github.com/leprechaunxyz/bnb-fhe-compare-test" target="_blank" rel="noreferrer">Source repository ↗</a></footer><p class="disclaimer">Testnet experiment only. Not audited. Do not use with real funds or sensitive production data.</p></main>';

const el = (id) => document.getElementById(id);
function status(id, message, kind = "") {
  const node = el(id); node.textContent = message; node.className = ("status " + kind).trim();
}
function txLink(hash, label = "View transaction") {
  return '<a href="' + EXPLORER + '/tx/' + hash + '" target="_blank" rel="noreferrer">' + label + ' ↗</a>';
}
async function ensureNetwork() {
  const current = await window.ethereum.request({ method: "eth_chainId" });
  if (current.toLowerCase() === CHAIN_HEX) return;
  try {
    await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: CHAIN_HEX }] });
  } catch (error) {
    if (error.code !== 4902) throw error;
    await window.ethereum.request({ method: "wallet_addEthereumChain", params: [{
      chainId: CHAIN_HEX, chainName: "BNB Smart Chain Testnet",
      nativeCurrency: { name: "tBNB", symbol: "tBNB", decimals: 18 },
      rpcUrls: ["https://data-seed-prebsc-1-s1.bnbchain.org:8545"],
      blockExplorerUrls: [EXPLORER]
    }] });
  }
  const switched = await window.ethereum.request({ method: "eth_chainId" });
  if (switched.toLowerCase() !== CHAIN_HEX) throw new Error("Wallet did not switch to BNB Smart Chain Testnet.");
}
async function connectWallet() {
  if (!window.ethereum) throw new Error("No browser wallet detected. Open this page in a browser with MetaMask or another EIP-1193 wallet.");
  await window.ethereum.request({ method: "eth_requestAccounts" });
  await ensureNetwork();
  provider = new BrowserProvider(window.ethereum);
  signer = await provider.getSigner();
  account = await signer.getAddress();
  const [ethersAdapter, coreSdk, webRelayer, chainPresets] = await Promise.all([
    import("@zama-fhe/sdk/ethers"),
    import("@zama-fhe/sdk"),
    import("@zama-fhe/sdk/web"),
    import("@zama-fhe/sdk/chains")
  ]);
  sdk?.terminate();
  sdk = new coreSdk.ZamaSDK(ethersAdapter.createConfig({
    chains: [chainPresets.bscTestnet], ethereum: window.ethereum,
    relayers: { [chainPresets.bscTestnet.id]: webRelayer.web() }
  }));
  el("wallet-state").textContent = account.slice(0, 6) + "…" + account.slice(-4) + " connected";
  el("connect").textContent = "Wallet connected";
  el("deploy").disabled = false;
  if (contractAddress) {
    contract = new Contract(contractAddress, artifact.abi, signer);
    status("contract-state", "Contract loaded for this wallet.", "success");
    el("compare").disabled = false; el("decrypt").disabled = false;
  } else status("contract-state", "Wallet ready. Deploy the contract.", "success");
}
async function deployContract() {
  if (!signer) await connectWallet();
  await ensureNetwork();
  status("contract-state", "Confirm the contract deployment in your wallet…");
  el("deploy").disabled = true;
  const factory = new ContractFactory(artifact.abi, artifact.bytecode, signer);
  const deployed = await factory.deploy();
  const tx = deployed.deploymentTransaction();
  if (tx) status("contract-state", "Deployment submitted: " + tx.hash);
  await deployed.waitForDeployment();
  contractAddress = await deployed.getAddress();
  contract = new Contract(contractAddress, artifact.abi, signer);
  el("contract-link").innerHTML = '<a href="' + EXPLORER + '/address/' + contractAddress + '" target="_blank" rel="noreferrer">' + contractAddress + ' ↗</a>' +
    (tx ? '<br>' + txLink(tx.hash, "View deployment transaction") : "");
  status("contract-state", "Contract deployed and confirmed on BNB testnet.", "success");
  el("compare").disabled = false; el("decrypt").disabled = false;
  el("deploy").textContent = "Contract deployed";
}
async function compareValues() {
  if (!contract || !sdk || !account) throw new Error("Connect wallet and deploy the contract first.");
  await ensureNetwork();
  const left = el("left").value.trim(), right = el("right").value.trim();
  const valid = (value) => /^(0|[1-9][0-9]*)$/.test(value) && BigInt(value) <= 4294967295n;
  if (!valid(left) || !valid(right)) throw new Error("Enter two whole numbers between 0 and 4,294,967,295.");
  el("compare").disabled = true;
  status("compare-state", "Encrypting both values in your browser…");
  const encrypted = await sdk.encrypt({
    values: [{ value: BigInt(left), type: "euint32" }, { value: BigInt(right), type: "euint32" }],
    contractAddress, userAddress: account
  });
  status("compare-state", "Confirm the encrypted comparison transaction in your wallet…");
  const tx = await contract.compare(encrypted.encryptedValues[0], encrypted.encryptedValues[1], encrypted.inputProof);
  status("compare-state", "Transaction submitted: " + tx.hash);
  await tx.wait();
  status("compare-state", "Encrypted comparison confirmed. Inputs were not revealed on-chain.", "success");
  el("compare-link").innerHTML = txLink(tx.hash);
  el("decrypt").disabled = false; el("compare").disabled = false;
}
async function decryptResult() {
  if (!contract || !sdk || !account) throw new Error("Connect wallet and deploy the contract first.");
  await ensureNetwork();
  el("decrypt").disabled = true;
  el("result").textContent = "Reading encrypted comparison…";
  const handle = await contract.getLeftIsGreater(account);
  if (handle === "0x" + "0".repeat(64)) throw new Error("No comparison result found. Submit a comparison first.");
  el("result").textContent = "Approve the EIP-712 decryption permit in your wallet…";
  const clearValues = await sdk.decryption.decryptValues([{ encryptedValue: handle, contractAddress }]);
  const answer = clearValues[handle];
  el("result").textContent = (answer === true || answer === 1n || answer === 1)
    ? "TRUE — first number is greater." : "FALSE — first number is not greater.";
  el("result").classList.add("revealed");
  el("decrypt").disabled = false;
}
async function run(action, target) {
  try { await action(); }
  catch (error) {
    status(target, error?.shortMessage || error?.reason || error?.message || String(error), "error");
    el("deploy").disabled = !signer; el("compare").disabled = !contract; el("decrypt").disabled = !contract;
  }
}
el("connect").addEventListener("click", () => run(connectWallet, "wallet-state"));
el("deploy").addEventListener("click", () => run(deployContract, "contract-state"));
el("compare").addEventListener("click", () => run(compareValues, "compare-state"));
el("decrypt").addEventListener("click", () => run(decryptResult, "result"));
if (window.ethereum) {
  window.ethereum.on?.("accountsChanged", () => window.location.reload());
  window.ethereum.on?.("chainChanged", () => window.location.reload());
}
