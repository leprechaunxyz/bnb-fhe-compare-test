import fs from "node:fs";
import path from "node:path";
import solc from "solc";

const contractPath = "contracts/EncryptedComparator.sol";
const source = fs.readFileSync(contractPath, "utf8");

function findImports(importPath) {
  const root = path.resolve("node_modules") + path.sep;
  const resolved = path.resolve("node_modules", importPath);
  if (!resolved.startsWith(root)) return { error: "Import outside node_modules is not allowed" };
  try { return { contents: fs.readFileSync(resolved, "utf8") }; }
  catch { return { error: "Unable to resolve Solidity import: " + importPath }; }
}

const input = {
  language: "Solidity",
  sources: { [contractPath]: { content: source } },
  settings: {
    optimizer: { enabled: true, runs: 200 },
    outputSelection: { "*": { "*": ["abi", "evm.bytecode.object", "evm.deployedBytecode.object"] } }
  }
};
const output = JSON.parse(solc.compile(JSON.stringify(input), { import: findImports }));
const errors = (output.errors || []).filter((entry) => entry.severity === "error");
for (const entry of output.errors || []) {
  if (entry.severity === "error") console.error(entry.formattedMessage);
  else console.warn(entry.formattedMessage);
}
if (errors.length) process.exit(1);
const compiled = output.contracts?.[contractPath]?.EncryptedComparator;
if (!compiled?.evm?.bytecode?.object) throw new Error("Solidity compiler produced no contract bytecode.");
fs.mkdirSync("public", { recursive: true });
fs.writeFileSync("public/EncryptedComparator.json", JSON.stringify({
  contractName: "EncryptedComparator",
  compiler: solc.version(),
  abi: compiled.abi,
  bytecode: "0x" + compiled.evm.bytecode.object,
  deployedBytecode: "0x" + compiled.evm.deployedBytecode.object
}, null, 2));
console.log("Compiled EncryptedComparator with " + solc.version());
