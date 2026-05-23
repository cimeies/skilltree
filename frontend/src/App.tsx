import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, shortAddr } from "./utils";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "addSkill", type: "function", stateMutability: "nonpayable", inputs: [{ name: "name", type: "string" }, { name: "category", type: "string" }, { name: "proof", type: "string" }], outputs: [] },
  { name: "endorse", type: "function", stateMutability: "nonpayable", inputs: [{ name: "person", type: "address" }, { name: "skillIndex", type: "uint256" }], outputs: [] },
  { name: "getSkillNames", type: "function", stateMutability: "view", inputs: [{ name: "person", type: "address" }], outputs: [{ name: "names", type: "string[]" }, { name: "categories", type: "string[]" }, { name: "endorsements", type: "uint256[]" }, { name: "timestamps", type: "uint256[]" }] },
  { name: "getSkill", type: "function", stateMutability: "view", inputs: [{ name: "person", type: "address" }, { name: "index", type: "uint256" }], outputs: [{ name: "name", type: "string" }, { name: "category", type: "string" }, { name: "proof", type: "string" }, { name: "addedAt", type: "uint256" }, { name: "endorsementCount", type: "uint256" }, { name: "iEndorsed", type: "bool" }] },
  { name: "getSkillCount", type: "function", stateMutability: "view", inputs: [{ name: "person", type: "address" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "getRecentMembers", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ name: "", type: "address[]" }] },
  { name: "hasProfile", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ name: "", type: "bool" }] },
  { name: "totalSkills", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#2dd4bf";
const CATEGORIES = ["Development", "Design", "Marketing", "DeFi", "Security", "Community", "Writing", "Other"];

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"explore" | "profile" | "add">("explore");
  const [lookupAddr, setLookupAddr] = useState("");
  const [skillName, setSkillName] = useState("");
  const [skillCategory, setSkillCategory] = useState("Development");
  const [skillProof, setSkillProof] = useState("");
  const [endorseIdx, setEndorseIdx] = useState<number | null>(null);
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: totalData } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalSkills" });
  const { data: recentMembers } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRecentMembers", args: [BigInt(20)] });
  const { data: mySkills, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "getSkillNames", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { data: lookupSkills } = useReadContract({ address: ADDR, abi: ABI, functionName: "getSkillNames", args: lookupAddr.length === 42 ? [lookupAddr as `0x${string}`] : undefined, query: { enabled: lookupAddr.length === 42 && lookupAddr !== address } });

  useEffect(() => { if (isSuccess) { refetch(); setSkillName(""); setSkillProof(""); setTxHash(undefined); setEndorseIdx(null); } }, [isSuccess]);

  function doAddSkill() {
    writeContract({ address: ADDR, abi: ABI, functionName: "addSkill", args: [skillName, skillCategory, skillProof] }, { onSuccess: h => setTxHash(h) });
  }

  function doEndorse(personAddr: `0x${string}`, idx: number) {
    setEndorseIdx(idx);
    writeContract({ address: ADDR, abi: ABI, functionName: "endorse", args: [personAddr, BigInt(idx)] }, { onSuccess: h => setTxHash(h) });
  }

  const myNames = (mySkills as any)?.[0] ?? [];
  const myCats = (mySkills as any)?.[1] ?? [];
  const myEndorsements = (mySkills as any)?.[2] ?? [];
  const myTimes = (mySkills as any)?.[3] ?? [];
  const lNames = (lookupSkills as any)?.[0] ?? [];
  const lCats = (lookupSkills as any)?.[1] ?? [];
  const lEndorsements = (lookupSkills as any)?.[2] ?? [];
  const members = (recentMembers as any) ?? [];

  function SkillList({ names, cats, endorsements, times, personAddr }: any) {
    return (
      <div>
        {names.map((_: any, i: number) => (
          <div key={i} style={{ background: "#0f172a", borderRadius: 8, padding: "10px 14px", marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ color: "#e2e8f0", fontWeight: 600, fontSize: 14 }}>{names[i]}</div>
              <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 10, background: ACCENT + "22", color: ACCENT }}>{cats[i]}</span>
                <span style={{ fontSize: 11, color: "#64748b" }}>{formatDistanceToNow(Number(times[i]))}</span>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 13, color: ACCENT, fontWeight: 700 }}>+{endorsements[i].toString()}</span>
              {personAddr && personAddr !== address && (
                <button onClick={() => doEndorse(personAddr, i)} disabled={isPending && endorseIdx === i} style={{ padding: "4px 10px", background: ACCENT, color: "#000", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 11, fontWeight: 700 }}>
                  Endorse
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🌳 SkillTree</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{totalData?.toString() ?? "0"} skills on-chain</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["explore", "profile", "add"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: tab === t ? "#000" : "#94a3b8", fontWeight: 600, fontSize: 13, textTransform: "capitalize" }}>
              {t === "profile" ? "My Skills" : t === "add" ? "Add Skill" : "Explore"}
            </button>
          ))}
        </div>

        {tab === "explore" && (
          <div>
            <div style={{ marginBottom: 14 }}>
              <input value={lookupAddr} onChange={e => setLookupAddr(e.target.value)} placeholder="0x... address to view skills" style={{ width: "100%", background: "#1e293b", border: "1px solid #334155", borderRadius: 8, padding: "8px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
            </div>
            {lookupAddr.length === 42 && lNames.length > 0 ? (
              <div>
                <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8 }}>Skills of {shortAddr(lookupAddr)}</div>
                <SkillList names={lNames} cats={lCats} endorsements={lEndorsements} times={(lookupSkills as any)?.[3] ?? []} personAddr={lookupAddr as `0x${string}`} />
              </div>
            ) : (
              <div>
                <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8 }}>Recent members ({members.length})</div>
                {members.map((a: string, i: number) => (
                  <div key={i} onClick={() => setLookupAddr(a)} style={{ background: "#1e293b", borderRadius: 8, padding: "10px 14px", marginBottom: 6, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                    <span>🌳</span>
                    <span style={{ color: ACCENT, fontSize: 13 }}>{shortAddr(a)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "profile" && (
          <div>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>Connect wallet to see your skills</div>
              : myNames.length === 0 ? <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No skills yet. Add your first one!</div>
              : <SkillList names={myNames} cats={myCats} endorsements={myEndorsements} times={myTimes} personAddr={null} />}
          </div>
        )}

        {tab === "add" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet first</div> : (
              <>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Skill name</div>
                  <input value={skillName} onChange={e => setSkillName(e.target.value)} placeholder="e.g. Solidity, UI Design, Token Economics" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Category</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {CATEGORIES.map(c => (
                      <button key={c} onClick={() => setSkillCategory(c)} style={{ padding: "5px 10px", borderRadius: 14, border: "none", background: skillCategory === c ? ACCENT : "#334155", color: skillCategory === c ? "#000" : "#94a3b8", cursor: "pointer", fontSize: 11, fontWeight: skillCategory === c ? 700 : 400 }}>{c}</button>
                    ))}
                  </div>
                </div>
                <div style={{ marginBottom: 18 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Proof / link (optional)</div>
                  <input value={skillProof} onChange={e => setSkillProof(e.target.value)} placeholder="GitHub, portfolio, project URL..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                <button onClick={doAddSkill} disabled={!skillName || isPending} style={{ width: "100%", padding: 12, background: skillName ? ACCENT : "#334155", color: "#000", border: "none", borderRadius: 8, cursor: skillName ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Adding..." : isSuccess ? "✅ Added!" : "Add Skill"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
