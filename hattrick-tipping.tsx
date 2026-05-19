import { useState, useEffect } from "react";

// ── Storage key ───────────────────────────────────────
const STORAGE_KEY = "kupong-kaos-v1";

// ── Design tokens ────────────────────────────────────
const C = {
  gold:      "#F5C518",
  goldDark:  "#C9A000",
  goldLight: "#FFF8D6",
  royal:     "#1A3A8F",
  royalDark: "#0F2460",
  white:     "#FFFFFF",
  offwhite:  "#FFFDF0",
  surface:   "#FFFFFF",
  border:    "#E8DFB0",
  text:      "#0F1E3C",
  textMid:   "#4A5878",
  textLight: "#8A96B0",
  red:       "#DC2626",
  green:     "#16A34A",
  bg:        "#F5F0DC",
};

// ── Scoring defaults ──────────────────────────────────
const DEFAULT_SCORING = { correctOutcome: 3, correctHomeGoals: 1, correctAwayGoals: 1, bonus: 2 };

const EMPTY = { tippers: [], rounds: [], startPoints: {}, currentSeason: 1, seasonHistory: [], scoring: DEFAULT_SCORING, lag: [] };

// ── Scoring logic ─────────────────────────────────────
function calcScore(tip, result, scoring = DEFAULT_SCORING) {
  if (!result || result.home === "" || result.away === "") return null;
  let p = 0;
  const tH = parseInt(tip.home), tA = parseInt(tip.away);
  const rH = parseInt(result.home), rA = parseInt(result.away);
  if ((tH > tA && rH > rA) || (tH < tA && rH < rA) || (tH === tA && rH === rA)) p += scoring.correctOutcome;
  if (tH === rH) p += scoring.correctHomeGoals;
  if (tA === rA) p += scoring.correctAwayGoals;
  return p;
}
function getRoundPoints(tipper, round, scoring = DEFAULT_SCORING) {
  let total = 0;
  (round.matches || []).forEach((m) => {
    const tip = round.tips?.[tipper.id]?.[m.id];
    if (!tip) return;
    const s = calcScore(tip, m.result, scoring);
    if (s !== null) total += s;
  });
  if (round.bonuses?.[tipper.id]) total += scoring.bonus;
  return total;
}
function getTotalPoints(tipper, rounds, startPoints = {}, scoring = DEFAULT_SCORING) {
  return (parseInt(startPoints[tipper.id] || 0)) +
    (rounds || []).reduce((sum, r) => sum + getRoundPoints(tipper, r, scoring), 0);
}
function getMissingTips(round, tippers) {
  return (tippers || []).filter((t) =>
    (round.matches || []).some((m) => { const tip = round.tips?.[t.id]?.[m.id]; return !tip || tip.home === ""; })
  ).map((t) => t.name);
}

// ── Shared styles ─────────────────────────────────────
const S = {
  input: {
    background: C.white, border: `1.5px solid ${C.border}`, borderRadius: 8,
    padding: "10px 14px", color: C.text, fontFamily: "inherit",
    fontSize: 14, outline: "none", width: "100%", boxSizing: "border-box",
  },
  btnGold: {
    background: C.gold, color: C.royalDark, border: "none", borderRadius: 8,
    padding: "10px 20px", fontWeight: 700, fontFamily: "inherit",
    fontSize: 13, cursor: "pointer", whiteSpace: "nowrap",
  },
  btnBlue: {
    background: C.royal, color: C.white, border: "none", borderRadius: 8,
    padding: "10px 20px", fontWeight: 700, fontFamily: "inherit",
    fontSize: 13, cursor: "pointer", whiteSpace: "nowrap",
  },
  btnOutline: {
    background: "transparent", color: C.royal, border: `1.5px solid ${C.border}`,
    borderRadius: 8, padding: "9px 16px", fontFamily: "inherit",
    fontSize: 13, cursor: "pointer", whiteSpace: "nowrap",
  },
  btnDanger: {
    background: "transparent", color: C.red, border: `1.5px solid #FCA5A5`,
    borderRadius: 8, padding: "9px 16px", fontFamily: "inherit", fontSize: 13, cursor: "pointer",
  },
  card: {
    background: C.surface, border: `1px solid ${C.border}`,
    borderRadius: 12, padding: 18, marginBottom: 12,
    boxShadow: "0 1px 4px rgba(15,30,60,0.06)",
  },
};

function SecTitle({ children }) {
  return <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 2, color: C.textLight, textTransform: "uppercase", marginBottom: 14 }}>{children}</div>;
}
function FLabel({ children }) {
  return <div style={{ fontSize: 11, fontWeight: 600, color: C.textMid, marginBottom: 6 }}>{children}</div>;
}
function Empty({ children }) {
  return <div style={{ textAlign: "center", padding: "48px 20px", color: C.textLight, fontSize: 14, background: C.surface, borderRadius: 12, border: `1px dashed ${C.border}` }}>{children}</div>;
}
function Chip({ children, color = C.textLight }) {
  return <span style={{ fontSize: 10, fontWeight: 600, padding: "2px 8px", borderRadius: 20, background: color + "20", color, letterSpacing: 0.3 }}>{children}</span>;
}

// ─────────────────────────────────────────────────────
export default function App() {
  const [data, setData] = useState(EMPTY);
  const [loaded, setLoaded] = useState(false);

  // Load from window.storage on mount
  useEffect(() => {
    (async () => {
      try {
        const result = await window.storage.get(STORAGE_KEY);
        if (result && result.value) {
          const parsed = JSON.parse(result.value);
          setData({ ...EMPTY, ...parsed });
        }
      } catch {}
      setLoaded(true);
    })();
  }, []);

  // Save whenever data changes (after initial load)
  useEffect(() => {
    if (!loaded) return;
    (async () => {
      try { await window.storage.set(STORAGE_KEY, JSON.stringify(data)); } catch {}
    })();
  }, [data, loaded]);

  // Nav
  const [mainTab, setMainTab] = useState("stilling");
  const [subTab, setSubTab] = useState("tippere");
  const [roundSubTab, setRoundSubTab] = useState("rediger");

  // Forms
  const [newTipperName, setNewTipperName] = useState("");
  const [renamingId, setRenamingId] = useState(null);
  const [renameVal, setRenameVal] = useState("");
  const [selectedRound, setSelectedRound] = useState(null);
  const [newMatchHome, setNewMatchHome] = useState("");
  const [newMatchAway, setNewMatchAway] = useState("");
  const [newRoundName, setNewRoundName] = useState("");
  const [newLagName, setNewLagName] = useState("");
  const [editingTips, setEditingTips] = useState({});
  const [editingResults, setEditingResults] = useState({});
  const [editingStart, setEditingStart] = useState({});
  const [scoringDraft, setScoringDraft] = useState(DEFAULT_SCORING);

  // Update scoringDraft when data loads
  useEffect(() => {
    if (loaded) setScoringDraft({ ...DEFAULT_SCORING, ...(data.scoring || {}) });
  }, [loaded]);

  // Publish / AI
  const [aiText, setAiText] = useState({ intro: "", outro: "" });
  const [aiLoading, setAiLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // Season
  const [confirmReset, setConfirmReset] = useState(false);
  const [historyView, setHistoryView] = useState(null);

  // Toast
  const [notif, setNotif] = useState({ msg: "", type: "ok" });
  const notify = (msg, type = "ok") => {
    setNotif({ msg, type });
    setTimeout(() => setNotif({ msg: "", type: "ok" }), 2600);
  };

  // Derived
  const sp = data.startPoints || {};
  const sc = { ...DEFAULT_SCORING, ...(data.scoring || {}) };
  const sortedStandings = [...(data.tippers || [])].sort(
    (a, b) => getTotalPoints(b, data.rounds, sp, sc) - getTotalPoints(a, data.rounds, sp, sc)
  );

  // ── Tippers ──────────────────────────────────────────
  const addTipper = () => {
    const name = newTipperName.trim();
    if (!name) return;
    if ((data.tippers || []).find((t) => t.name.toLowerCase() === name.toLowerCase())) {
      notify("Finnes allerede!", "warn"); return;
    }
    setData((d) => ({ ...d, tippers: [...(d.tippers || []), { id: Date.now().toString(), name }] }));
    setNewTipperName("");
    notify(`${name} lagt til`);
  };

  const removeTipper = (id) =>
    setData((d) => ({ ...d, tippers: (d.tippers || []).filter((t) => t.id !== id) }));

  const renameTipper = (id) => {
    const val = renameVal.trim();
    if (!val) return;
    setData((d) => ({ ...d, tippers: (d.tippers || []).map((t) => t.id === id ? { ...t, name: val } : t) }));
    setRenamingId(null); setRenameVal(""); notify("Navn oppdatert");
  };

  const saveStartPoints = () => {
    const merged = { ...(data.startPoints || {}) };
    Object.entries(editingStart).forEach(([id, val]) => { merged[id] = parseInt(val) || 0; });
    setData((d) => ({ ...d, startPoints: merged }));
    setEditingStart({});
    notify("Startpoeng lagret!");
  };

  // ── Lag ──────────────────────────────────────────────
  const addLag = () => {
    const name = newLagName.trim();
    if (!name) return;
    if ((data.lag || []).find((l) => l.toLowerCase() === name.toLowerCase())) {
      notify("Laget finnes allerede!", "warn"); return;
    }
    setData((d) => ({ ...d, lag: [...(d.lag || []), name].sort() }));
    setNewLagName("");
    notify(`${name} lagt til`);
  };
  const removeLag = (name) =>
    setData((d) => ({ ...d, lag: (d.lag || []).filter((l) => l !== name) }));

  // ── Rounds ───────────────────────────────────────────
  const getRound = (id) => (data.rounds || []).find((r) => r.id === id);

  const addRound = () => {
    const name = newRoundName.trim() || `Runde ${(data.rounds || []).length + 1}`;
    const round = { id: Date.now().toString(), name, matches: [], tips: {}, bonuses: {}, bonusDesc: "", locked: false };
    setData((d) => ({ ...d, rounds: [...(d.rounds || []), round] }));
    setSelectedRound(round.id);
    setNewRoundName("");
    setMainTab("runde");
    setRoundSubTab("rediger");
    notify(`${name} opprettet`);
  };

  const updateRound = (id, patch) =>
    setData((d) => ({ ...d, rounds: (d.rounds || []).map((r) => r.id === id ? { ...r, ...patch } : r) }));

  const addMatch = () => {
    const home = newMatchHome.trim(), away = newMatchAway.trim();
    if (!home || !away || !selectedRound) return;
    const match = { id: Date.now().toString(), home, away, result: { home: "", away: "" } };
    setData((d) => ({ ...d, rounds: (d.rounds || []).map((r) => r.id === selectedRound ? { ...r, matches: [...(r.matches || []), match] } : r) }));
    setNewMatchHome(""); setNewMatchAway("");
  };

  const removeMatch = (roundId, matchId) =>
    setData((d) => ({ ...d, rounds: (d.rounds || []).map((r) => r.id === roundId ? { ...r, matches: (r.matches || []).filter((m) => m.id !== matchId) } : r) }));

  const saveTips = (roundId) => {
    setData((d) => {
      const rounds = (d.rounds || []).map((r) => {
        if (r.id !== roundId) return r;
        const newTips = { ...(r.tips || {}) };
        Object.entries(editingTips).forEach(([key, val]) => {
          const [tipperId, matchId] = key.split("__");
          if (!newTips[tipperId]) newTips[tipperId] = {};
          newTips[tipperId][matchId] = val;
        });
        return { ...r, tips: newTips };
      });
      return { ...d, rounds };
    });
    setEditingTips({});
    notify("Tips lagret!");
  };

  const saveResults = (roundId) => {
    const round = getRound(roundId);
    if (round?.locked) { notify("Runden er låst!", "warn"); return; }
    const missing = getMissingTips(round, data.tippers);
    setData((d) => ({
      ...d,
      rounds: (d.rounds || []).map((r) => r.id !== roundId ? r :
        { ...r, matches: (r.matches || []).map((m) => editingResults[m.id] ? { ...m, result: editingResults[m.id] } : m) })
    }));
    setEditingResults({});
    notify(missing.length > 0 ? `⚠ Lagret – mangler tips fra: ${missing.join(", ")}` : "Resultater lagret!", missing.length > 0 ? "warn" : "ok");
  };

  const toggleBonus = (roundId, tipperId) => {
    if (getRound(roundId)?.locked) { notify("Runden er låst!", "warn"); return; }
    setData((d) => ({
      ...d,
      rounds: (d.rounds || []).map((r) => r.id === roundId ? { ...r, bonuses: { ...(r.bonuses || {}), [tipperId]: !r.bonuses?.[tipperId] } } : r)
    }));
  };

  const toggleLock = (roundId) => {
    const locked = !getRound(roundId)?.locked;
    updateRound(roundId, { locked });
    notify(locked ? "Runde låst 🔒" : "Runde låst opp");
  };

  // ── Publish / AI ──────────────────────────────────────
  const generateScoreText = () => {
    if (!(data.tippers?.length) || !(data.rounds?.length)) return "";
    const sorted = [...data.tippers].sort((a, b) => getTotalPoints(b, data.rounds, sp, sc) - getTotalPoints(a, data.rounds, sp, sc));
    const lr = data.rounds[data.rounds.length - 1];
    let t = `🎟 KUPONG & KAOS – V.146 · Sesong ${data.currentSeason || 1}\n${"━".repeat(32)}\n\n🏆 SAMMENLAGT:\n`;
    sorted.forEach((tp, i) => {
      const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}.`;
      t += `${medal} ${tp.name} — ${getTotalPoints(tp, data.rounds, sp, sc)} poeng\n`;
    });
    t += `\n📋 ${lr.name.toUpperCase()}`;
    if (lr.bonusDesc) t += ` · Bonus: ${lr.bonusDesc}`;
    t += ":\n";
    [...data.tippers].sort((a, b) => getRoundPoints(b, lr, sc) - getRoundPoints(a, lr, sc))
      .forEach((tp) => { t += `  ${tp.name}: ${getRoundPoints(tp, lr, sc)} poeng${lr.bonuses?.[tp.id] ? " ⭐" : ""}\n`; });
    return t;
  };

  const generateAiText = async () => {
    if (!(data.tippers?.length) || !(data.rounds?.length)) return;
    setAiLoading(true); setAiText({ intro: "", outro: "" });
    const lr = data.rounds[data.rounds.length - 1];
    const sorted = [...data.tippers].sort((a, b) => getTotalPoints(b, data.rounds, sp, sc) - getTotalPoints(a, data.rounds, sp, sc));
    const roundSorted = [...data.tippers].sort((a, b) => getRoundPoints(b, lr, sc) - getRoundPoints(a, lr, sc));
    const prompt = `Du er kommentator for fotball-tippekonkurransen "Kupong & Kaos" i Hattrick-serien V.146. Skriv en engasjerende forumpost på norsk.

Data:
- Siste runde: ${lr.name}${lr.bonusDesc ? ` (bonus: ${lr.bonusDesc})` : ""}
- Ukens beste: ${roundSorted[0]?.name}
- Sammenlagtleder: ${sorted[0]?.name}
- Poengtavle siste runde:\n${roundSorted.map((t) => `${t.name}: ${getRoundPoints(t, lr, sc)} poeng${lr.bonuses?.[t.id] ? " (bonus)" : ""}`).join("\n")}
- Sammenlagt:\n${sorted.map((t, i) => `${i + 1}. ${t.name}: ${getTotalPoints(t, data.rounds, sp, sc)} poeng`).join("\n")}

Skriv KUN to seksjoner adskilt av nøyaktig denne linjen: ---SCORE---

Del 1 (INTRO, maks 3 setninger): Engasjerende innledning, gratulerer ukens vinner, si noe morsomt om lederkampen. Avslutt med: "Slik ser stillingen ut etter ${lr.name}:"
Del 2 (OUTRO, maks 3 setninger): Pep-talk til neste runde, litt humoristisk og folkelig. Ingen overskrifter.`;

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 1000, messages: [{ role: "user", content: prompt }] }),
      });
      const json = await res.json();
      const full = (json.content || []).map((b) => b.text || "").join("");
      const parts = full.split("---SCORE---");
      setAiText({ intro: (parts[0] || "").trim(), outro: (parts[1] || "").trim() });
    } catch {
      setAiText({ intro: "Kunne ikke generere tekst. Prøv igjen.", outro: "" });
    }
    setAiLoading(false);
  };

  const copyFullText = () => {
    const score = generateScoreText();
    const full = [aiText.intro, score, aiText.outro].filter(Boolean).join("\n\n");
    navigator.clipboard.writeText(full || score).then(() => {
      setCopied(true); setTimeout(() => setCopied(false), 2000);
    });
  };

  // ── Season ────────────────────────────────────────────
  const newSeason = () => {
    const snapshot = { season: data.currentSeason || 1, tippers: data.tippers, rounds: data.rounds, startPoints: sp, scoring: sc };
    setData((d) => ({
      ...d, rounds: [], startPoints: {},
      currentSeason: (d.currentSeason || 1) + 1,
      seasonHistory: [...(d.seasonHistory || []), snapshot],
    }));
    setSelectedRound(null); setConfirmReset(false); setMainTab("stilling");
    notify(`Sesong ${(data.currentSeason || 1) + 1} startet! 🎉`);
  };

  // ── Stats ─────────────────────────────────────────────
  const computeStats = () => (data.tippers || []).map((t) => {
    let correctOutcome = 0, correctGoals = 0, bonusCount = 0, roundsPlayed = 0, totalMatches = 0;
    (data.rounds || []).forEach((r) => {
      let played = false;
      (r.matches || []).forEach((m) => {
        const tip = r.tips?.[t.id]?.[m.id];
        if (!tip || m.result.home === "") return;
        played = true; totalMatches++;
        const tH = parseInt(tip.home), tA = parseInt(tip.away);
        const rH = parseInt(m.result.home), rA = parseInt(m.result.away);
        if ((tH > tA && rH > rA) || (tH < tA && rH < rA) || (tH === tA && rH === rA)) correctOutcome++;
        if (tH === rH) correctGoals++;
        if (tA === rA) correctGoals++;
      });
      if (played) roundsPlayed++;
      if (r.bonuses?.[t.id]) bonusCount++;
    });
    return { ...t, total: getTotalPoints(t, data.rounds, sp, sc), correctOutcome, correctGoals, bonusCount, roundsPlayed, totalMatches };
  }).sort((a, b) => b.total - a.total);

  const activeRound = selectedRound ? getRound(selectedRound) : null;

  // ── Nav ───────────────────────────────────────────────
  const MAIN_TABS = [
    { id: "stilling", label: "Stilling" },
    { id: "admin",    label: "Administrer" },
    { id: "runde",    label: "Runde" },
    { id: "publiser", label: "Publiser" },
    { id: "sesong",   label: "Sesong" },
  ];
  const ADMIN_SUBS = [{ id: "tippere", label: "Tippere" }, { id: "lag", label: "Lag" }, { id: "runder", label: "Runder" }, { id: "regler", label: "Regler" }];
  const RUNDE_SUBS = [{ id: "rediger", label: "Rediger" }, { id: "statistikk", label: "Statistikk" }];

  if (!loaded) return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "inherit" }}>
      <div style={{ textAlign: "center", color: C.textMid }}>
        <div style={{ fontSize: 32, marginBottom: 12 }}>🎟</div>
        <div style={{ fontSize: 14 }}>Laster Kupong & Kaos...</div>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif", color: C.text }}>

      {/* ── TOP BAR ── */}
      <div style={{ background: `linear-gradient(135deg, ${C.royalDark} 0%, #0F2460 100%)`, boxShadow: "0 2px 16px rgba(10,20,60,0.25)" }}>
        <div style={{ maxWidth: 680, margin: "0 auto", padding: "0 16px" }}>

          {/* Brand row */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "16px 0 0" }}>
            <div style={{
              width: 44, height: 44, borderRadius: 10, flexShrink: 0,
              background: `linear-gradient(135deg, ${C.gold}, ${C.goldDark})`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 22, boxShadow: "0 2px 10px rgba(197,160,0,0.45)",
            }}>🎟</div>
            <div>
              <div style={{ fontSize: 20, fontWeight: 900, color: C.white, letterSpacing: -0.5, lineHeight: 1.1 }}>
                Kupong <span style={{ color: C.gold }}>&</span> Kaos
              </div>
              <div style={{ fontSize: 10, color: C.gold, opacity: 0.8, letterSpacing: 0.4, marginTop: 2, fontStyle: "italic" }}>
                by Real Lohne CF · V.146 · Sesong {data.currentSeason || 1}
              </div>
            </div>
            {(data.rounds || []).length > 0 && (
              <div style={{ marginLeft: "auto", background: "rgba(245,197,24,0.15)", border: "1px solid rgba(245,197,24,0.3)", borderRadius: 8, padding: "6px 14px", textAlign: "center" }}>
                <div style={{ fontSize: 18, fontWeight: 900, color: C.gold }}>{data.rounds.length}</div>
                <div style={{ fontSize: 8, color: C.gold, opacity: 0.7, letterSpacing: 1.5 }}>RUNDER</div>
              </div>
            )}
          </div>

          {/* Main tabs */}
          <div style={{ display: "flex", marginTop: 14, overflowX: "auto" }}>
            {MAIN_TABS.map((t) => (
              <button key={t.id} onClick={() => setMainTab(t.id)} style={{
                flex: "0 0 auto", padding: "10px 15px", background: "transparent", border: "none",
                borderBottom: mainTab === t.id ? `3px solid ${C.gold}` : "3px solid transparent",
                color: mainTab === t.id ? C.gold : "rgba(255,255,255,0.55)",
                cursor: "pointer", fontSize: 13, fontFamily: "inherit",
                fontWeight: mainTab === t.id ? 700 : 400, whiteSpace: "nowrap",
              }}>{t.label}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Sub-tab bar */}
      {(mainTab === "admin" || mainTab === "runde") && (
        <div style={{ background: C.white, borderBottom: `1px solid ${C.border}`, boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}>
          <div style={{ maxWidth: 680, margin: "0 auto", padding: "0 16px", display: "flex" }}>
            {(mainTab === "admin" ? ADMIN_SUBS : RUNDE_SUBS).map((t) => {
              const active = mainTab === "admin" ? subTab === t.id : roundSubTab === t.id;
              return (
                <button key={t.id} onClick={() => mainTab === "admin" ? setSubTab(t.id) : setRoundSubTab(t.id)} style={{
                  flex: "0 0 auto", padding: "10px 16px", background: "transparent", border: "none",
                  borderBottom: active ? `2px solid ${C.royal}` : "2px solid transparent",
                  color: active ? C.royal : C.textLight,
                  cursor: "pointer", fontSize: 13, fontFamily: "inherit", fontWeight: active ? 600 : 400,
                }}>{t.label}</button>
              );
            })}
          </div>
        </div>
      )}

      {/* Toast */}
      {notif.msg && (
        <div style={{
          position: "fixed", top: 80, left: "50%", transform: "translateX(-50%)",
          background: notif.type === "warn" ? "#FEF3C7" : C.royalDark,
          color: notif.type === "warn" ? "#92400E" : C.white,
          border: notif.type === "warn" ? "1px solid #FCD34D" : "none",
          padding: "10px 24px", borderRadius: 24, fontWeight: 600, fontSize: 13,
          zIndex: 999, boxShadow: "0 4px 20px rgba(0,0,0,0.15)", maxWidth: "90vw", textAlign: "center",
        }}>{notif.msg}</div>
      )}

      {/* ── PAGE CONTENT ── */}
      <div style={{ maxWidth: 680, margin: "0 auto", padding: "20px 16px 64px" }}>

        {/* ══ STILLING ══ */}
        {mainTab === "stilling" && (
          <div>
            <SecTitle>Sammenlagt — Sesong {data.currentSeason || 1}</SecTitle>
            {sortedStandings.length === 0
              ? <Empty>Ingen tippere ennå.<br />Gå til Administrer → Tippere.</Empty>
              : sortedStandings.map((t, i) => {
                const total = getTotalPoints(t, data.rounds, sp, sc);
                const lr = (data.rounds || [])[data.rounds.length - 1];
                const lastPts = lr ? getRoundPoints(t, lr, sc) : null;
                return (
                  <div key={t.id} style={{
                    ...S.card,
                    display: "flex", alignItems: "center", gap: 14,
                    border: i === 0 ? `2px solid ${C.gold}` : `1px solid ${C.border}`,
                    background: i === 0 ? C.goldLight : C.white,
                  }}>
                    <div style={{
                      width: 42, height: 42, borderRadius: 10, flexShrink: 0,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      background: i === 0 ? C.gold : i === 1 ? "#E8EDF8" : i === 2 ? "#F5EFE6" : C.bg,
                      fontSize: i < 3 ? 20 : 14, fontWeight: 700, color: C.textMid,
                    }}>
                      {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>{t.name}</div>
                      {lastPts !== null && <div style={{ fontSize: 11, color: C.textLight, marginTop: 2 }}>+{lastPts} siste runde</div>}
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 26, fontWeight: 900, color: i === 0 ? C.goldDark : C.royal, lineHeight: 1 }}>{total}</div>
                      <div style={{ fontSize: 11, color: C.textLight }}>poeng</div>
                    </div>
                  </div>
                );
              })}

            {(data.rounds || []).length > 0 && (() => {
              const lr = data.rounds[data.rounds.length - 1];
              const rs = [...(data.tippers || [])].sort((a, b) => getRoundPoints(b, lr, sc) - getRoundPoints(a, lr, sc));
              return (
                <div style={{ marginTop: 24 }}>
                  <SecTitle>Siste runde — {lr.name}</SecTitle>
                  {lr.bonusDesc && (
                    <div style={{ ...S.card, padding: "10px 14px", background: "#EFF6FF", border: "1px solid #BFDBFE", fontSize: 13, color: C.royal }}>
                      ⭐ Bonus: {lr.bonusDesc}
                    </div>
                  )}
                  <div style={S.card}>
                    {rs.map((t, i) => (
                      <div key={t.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: i < rs.length - 1 ? `1px solid ${C.border}` : "none" }}>
                        <span style={{ fontSize: 14, fontWeight: i === 0 ? 700 : 400 }}>{i === 0 ? "🏅 " : ""}{t.name}{lr.bonuses?.[t.id] ? " ⭐" : ""}</span>
                        <span style={{ fontWeight: 700, fontSize: 16, color: i === 0 ? C.goldDark : C.royal }}>{getRoundPoints(t, lr, sc)} <span style={{ fontWeight: 400, fontSize: 11, color: C.textLight }}>p</span></span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* ══ ADMIN: TIPPERE ══ */}
        {mainTab === "admin" && subTab === "tippere" && (
          <div>
            <SecTitle>Tippere</SecTitle>
            <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
              <input
                value={newTipperName}
                onChange={(e) => setNewTipperName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addTipper()}
                placeholder="Navn på tipper..."
                style={S.input}
              />
              <button onClick={addTipper} style={S.btnGold}>+ Legg til</button>
            </div>

            {!(data.tippers?.length) ? <Empty>Ingen tippere ennå.</Empty> :
              (data.tippers || []).map((t) => (
                <div key={t.id} style={{ ...S.card, padding: "12px 16px" }}>
                  {renamingId === t.id ? (
                    <div style={{ display: "flex", gap: 8 }}>
                      <input value={renameVal} onChange={(e) => setRenameVal(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && renameTipper(t.id)}
                        autoFocus style={{ ...S.input, flex: 1 }} />
                      <button onClick={() => renameTipper(t.id)} style={S.btnGold}>OK</button>
                      <button onClick={() => setRenamingId(null)} style={S.btnOutline}>✕</button>
                    </div>
                  ) : (
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ flex: 1, fontWeight: 600, fontSize: 14 }}>{t.name}</span>
                      <span style={{ fontSize: 12, color: C.textLight, marginRight: 4 }}>{getTotalPoints(t, data.rounds, sp, sc)} p</span>
                      <button onClick={() => { setRenamingId(t.id); setRenameVal(t.name); }} style={{ ...S.btnOutline, padding: "6px 12px", fontSize: 12 }}>Endre</button>
                      <button onClick={() => removeTipper(t.id)} style={{ ...S.btnDanger, padding: "6px 12px", fontSize: 12 }}>Fjern</button>
                    </div>
                  )}
                </div>
              ))}

            {(data.tippers?.length > 0) && (
              <div style={{ ...S.card, border: "1px solid #BFDBFE", background: "#EFF6FF", marginTop: 20 }}>
                <div style={{ fontWeight: 700, fontSize: 14, color: C.royal, marginBottom: 4 }}>Startpoeng fra tidligere runder</div>
                <div style={{ fontSize: 12, color: C.textMid, marginBottom: 16, lineHeight: 1.6 }}>
                  Poeng hver tipper hadde før du begynte å bruke denne appen.
                </div>
                {(data.tippers || []).map((t) => {
                  const saved = sp[t.id] || 0;
                  const cur = editingStart[t.id] !== undefined ? editingStart[t.id] : saved;
                  return (
                    <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                      <span style={{ flex: 1, fontSize: 14, fontWeight: 600 }}>{t.name}</span>
                      <input type="number" min="0" value={cur}
                        onChange={(e) => setEditingStart((p) => ({ ...p, [t.id]: e.target.value }))}
                        style={{ ...S.input, width: 80, textAlign: "center" }} />
                      <span style={{ fontSize: 12, color: C.textLight }}>poeng</span>
                    </div>
                  );
                })}
                <button onClick={saveStartPoints} style={{ ...S.btnGold, marginTop: 8 }}>Lagre startpoeng</button>
              </div>
            )}
          </div>
        )}

        {/* ══ ADMIN: LAG ══ */}
        {mainTab === "admin" && subTab === "lag" && (
          <div>
            <SecTitle>Lag i serien</SecTitle>
            <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
              <input
                value={newLagName}
                onChange={(e) => setNewLagName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addLag()}
                placeholder="Lagnavn..."
                style={S.input}
              />
              <button onClick={addLag} style={S.btnGold}>+ Legg til</button>
            </div>
            {!(data.lag?.length)
              ? <Empty>Ingen lag lagt til ennå.<br />Legg til lagene i serien for å bruke nedtrekksmeny ved kampregistrering.</Empty>
              : (
                <div style={S.card}>
                  {(data.lag || []).map((name, i, arr) => (
                    <div key={name} style={{ display: "flex", alignItems: "center", padding: "10px 0", borderBottom: i < arr.length - 1 ? `1px solid ${C.border}` : "none" }}>
                      <span style={{ flex: 1, fontSize: 14, fontWeight: 500 }}>⚽ {name}</span>
                      <button onClick={() => removeLag(name)} style={{ background: "none", border: "none", color: C.red, cursor: "pointer", fontSize: 15, padding: "0 4px" }}>✕</button>
                    </div>
                  ))}
                </div>
              )}
            <div style={{ fontSize: 12, color: C.textLight, marginTop: 8, lineHeight: 1.6 }}>
              Lagene brukes som nedtrekksmeny når du legger til kamper i en runde.
            </div>
          </div>
        )}

        {/* ══ ADMIN: RUNDER ══ */}
        {mainTab === "admin" && subTab === "runder" && (
          <div>
            <SecTitle>Runder</SecTitle>
            <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
              <input
                value={newRoundName}
                onChange={(e) => setNewRoundName(e.target.value)}
                placeholder={`Runde ${(data.rounds || []).length + 1}`}
                onKeyDown={(e) => e.key === "Enter" && addRound()}
                style={S.input}
              />
              <button onClick={addRound} style={S.btnGold}>+ Ny runde</button>
            </div>
            {!(data.rounds?.length) ? <Empty>Ingen runder opprettet.</Empty> :
              [...(data.rounds || [])].reverse().map((r) => {
                const done = r.matches?.length > 0 && r.matches.every((m) => m.result.home !== "");
                const missing = r.matches?.length > 0 ? getMissingTips(r, data.tippers) : [];
                return (
                  <div key={r.id} onClick={() => { setSelectedRound(r.id); setMainTab("runde"); setRoundSubTab("rediger"); }}
                    style={{ ...S.card, cursor: "pointer", display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 14, display: "flex", alignItems: "center", gap: 8 }}>
                        {r.name} {r.locked && <Chip color={C.textLight}>🔒 Låst</Chip>}
                      </div>
                      <div style={{ fontSize: 12, color: C.textLight, marginTop: 4, display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <span>{r.matches?.length || 0} kamper</span>
                        {done ? <Chip color={C.green}>✓ Ferdig</Chip> : <Chip color={C.royal}>Pågår</Chip>}
                        {missing.length > 0 && <Chip color="#D97706">⚠ {missing.length} mangler tips</Chip>}
                      </div>
                    </div>
                    <span style={{ color: C.textLight, fontSize: 20 }}>›</span>
                  </div>
                );
              })}
          </div>
        )}

        {/* ══ ADMIN: REGLER ══ */}
        {mainTab === "admin" && subTab === "regler" && (
          <div>
            <SecTitle>Poengreglement</SecTitle>
            <div style={S.card}>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>Juster poengene</div>
              <div style={{ fontSize: 12, color: C.textMid, marginBottom: 20, lineHeight: 1.7 }}>
                Maks per kamp: <strong>{scoringDraft.correctOutcome + scoringDraft.correctHomeGoals + scoringDraft.correctAwayGoals} p</strong>
                {" · "}Eks. 2–0 → 2–1: {scoringDraft.correctOutcome + scoringDraft.correctHomeGoals} p
                {" · "}Eks. 2–0 → 2–0: {scoringDraft.correctOutcome + scoringDraft.correctHomeGoals + scoringDraft.correctAwayGoals} p
              </div>
              {[
                { key: "correctOutcome",   label: "Riktig vinner / uavgjort",  desc: "Riktig utfall" },
                { key: "correctHomeGoals", label: "Riktig antall hjemmemål",   desc: "Eksakt mål hjemme" },
                { key: "correctAwayGoals", label: "Riktig antall bortemål",    desc: "Eksakt mål borte" },
                { key: "bonus",            label: "Bonustipp",                 desc: "Treffer ukens bonus" },
              ].map((r) => (
                <div key={r.key} style={{ marginBottom: 20 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{r.label}</div>
                      <div style={{ fontSize: 11, color: C.textLight, marginTop: 2 }}>{r.desc}</div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0, marginLeft: 16 }}>
                      <button onClick={() => setScoringDraft((p) => ({ ...p, [r.key]: Math.max(0, (p[r.key] || 0) - 1) }))}
                        style={{ ...S.btnOutline, width: 36, height: 36, padding: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>−</button>
                      <span style={{ fontSize: 22, fontWeight: 900, color: C.royal, minWidth: 28, textAlign: "center" }}>{scoringDraft[r.key]}</span>
                      <button onClick={() => setScoringDraft((p) => ({ ...p, [r.key]: (p[r.key] || 0) + 1 }))}
                        style={{ ...S.btnOutline, width: 36, height: 36, padding: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>+</button>
                    </div>
                  </div>
                  <div style={{ height: 4, background: C.border, borderRadius: 2, marginTop: 10, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${Math.min(100, (scoringDraft[r.key] / 5) * 100)}%`, background: C.gold, borderRadius: 2, transition: "width 0.2s" }} />
                  </div>
                </div>
              ))}
              {JSON.stringify(scoringDraft) !== JSON.stringify(sc) && (
                <div style={{ background: "#FEF3C7", border: "1px solid #FCD34D", borderRadius: 8, padding: "10px 14px", marginBottom: 14, fontSize: 12, color: "#92400E" }}>
                  ⚠ Ikke lagret — trykk Lagre for at endringene skal gjelde.
                </div>
              )}
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => { setData((d) => ({ ...d, scoring: scoringDraft })); notify("Regler lagret!"); }}
                  style={{ ...S.btnGold, flex: 1, padding: "11px 0" }}>Lagre regler</button>
                <button onClick={() => setScoringDraft(DEFAULT_SCORING)} style={{ ...S.btnOutline, padding: "11px 16px" }}>Nullstill</button>
              </div>
            </div>

            <SecTitle>Forhåndsvisning</SecTitle>
            <div style={S.card}>
              {[
                { tip: "2–0", res: "2–0", label: "Eksakt treff" },
                { tip: "2–0", res: "2–1", label: "Riktig utfall + hjemmemål" },
                { tip: "2–0", res: "1–0", label: "Riktig utfall + bortemål" },
                { tip: "2–0", res: "3–1", label: "Kun riktig utfall" },
                { tip: "1–1", res: "0–0", label: "Kun riktig utfall (uavgjort)" },
                { tip: "2–0", res: "0–1", label: "Ingen treff" },
              ].map(({ tip, res, label }, i, arr) => {
                const [tH, tA] = tip.split("–").map(Number);
                const [rH, rA] = res.split("–").map(Number);
                const pts = calcScore({ home: tH, away: tA }, { home: rH, away: rA }, scoringDraft);
                return (
                  <div key={label} style={{ display: "flex", alignItems: "center", padding: "10px 0", borderBottom: i < arr.length - 1 ? `1px solid ${C.border}` : "none" }}>
                    <span style={{ width: 48, fontSize: 13, fontWeight: 600, color: C.royal }}>{tip}</span>
                    <span style={{ fontSize: 11, color: C.textLight, marginRight: 8 }}>→</span>
                    <span style={{ width: 48, fontSize: 13, fontWeight: 600, color: C.green }}>{res}</span>
                    <span style={{ flex: 1, fontSize: 12, color: C.textMid }}>{label}</span>
                    <span style={{ fontWeight: 800, fontSize: 16, color: pts > 0 ? C.royal : C.textLight }}>{pts} <span style={{ fontWeight: 400, fontSize: 11 }}>p</span></span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ══ RUNDE: REDIGER ══ */}
        {mainTab === "runde" && roundSubTab === "rediger" && (
          <div>
            <div style={{ marginBottom: 16 }}>
              <FLabel>Velg runde</FLabel>
              <select value={selectedRound || ""} onChange={(e) => { setSelectedRound(e.target.value); setEditingTips({}); setEditingResults({}); }}
                style={{ ...S.input, maxWidth: 300 }}>
                <option value="">— Velg runde —</option>
                {(data.rounds || []).map((r) => <option key={r.id} value={r.id}>{r.name}{r.locked ? " 🔒" : ""}</option>)}
              </select>
            </div>

            {!(data.rounds?.length) && !activeRound && <Empty>Ingen runder ennå.<br />Gå til Administrer → Runder for å opprette.</Empty>}

            {activeRound && (
              <>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 18 }}>{activeRound.name}</div>
                    <div style={{ fontSize: 12, color: C.textLight, marginTop: 2, display: "flex", gap: 6, alignItems: "center" }}>
                      {activeRound.matches?.length || 0} kamper
                      {activeRound.locked && <Chip color={C.textLight}>🔒 Låst</Chip>}
                    </div>
                  </div>
                  <button onClick={() => toggleLock(activeRound.id)} style={{ ...S.btnOutline, fontSize: 12, padding: "7px 14px", color: activeRound.locked ? C.green : C.textMid, borderColor: activeRound.locked ? "#BBF7D0" : C.border }}>
                    {activeRound.locked ? "🔒 Lås opp" : "🔓 Lås"}
                  </button>
                </div>

                {activeRound.locked && (
                  <div style={{ background: "#F9FAFB", border: `1px solid ${C.border}`, borderRadius: 8, padding: "10px 14px", marginBottom: 14, fontSize: 13, color: C.textMid }}>
                    Runden er låst. Lås opp for å gjøre endringer.
                  </div>
                )}

                {/* Bonus desc */}
                <div style={S.card}>
                  <FLabel>⭐ Bonustipp — beskriv</FLabel>
                  <input value={activeRound.bonusDesc || ""} disabled={activeRound.locked}
                    onChange={(e) => !activeRound.locked && updateRound(activeRound.id, { bonusDesc: e.target.value })}
                    placeholder="Hva går bonustippet ut på? (vises ved publisering)"
                    style={{ ...S.input, opacity: activeRound.locked ? 0.6 : 1 }} />
                </div>

                {/* Add match */}
                {!activeRound.locked && (
                  <div style={S.card}>
                    <FLabel>Legg til kamp</FLabel>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {(data.lag?.length > 0) ? (
                        <>
                          <select value={newMatchHome} onChange={(e) => setNewMatchHome(e.target.value)}
                            style={{ ...S.input, flex: 1, minWidth: 110 }}>
                            <option value="">Hjemmelag...</option>
                            {(data.lag || []).map((l) => <option key={l} value={l}>{l}</option>)}
                          </select>
                          <span style={{ color: C.textLight, alignSelf: "center" }}>–</span>
                          <select value={newMatchAway} onChange={(e) => setNewMatchAway(e.target.value)}
                            style={{ ...S.input, flex: 1, minWidth: 110 }}>
                            <option value="">Bortelag...</option>
                            {(data.lag || []).map((l) => <option key={l} value={l}>{l}</option>)}
                          </select>
                        </>
                      ) : (
                        <>
                          <input value={newMatchHome} onChange={(e) => setNewMatchHome(e.target.value)} placeholder="Hjemmelag" style={{ ...S.input, flex: 1, minWidth: 110 }} />
                          <span style={{ color: C.textLight, alignSelf: "center" }}>–</span>
                          <input value={newMatchAway} onChange={(e) => setNewMatchAway(e.target.value)} placeholder="Bortelag" style={{ ...S.input, flex: 1, minWidth: 110 }}
                            onKeyDown={(e) => e.key === "Enter" && addMatch()} />
                        </>
                      )}
                      <button onClick={addMatch} style={S.btnGold}>+</button>
                    </div>
                    {!(data.lag?.length) && (
                      <div style={{ fontSize: 11, color: C.textLight, marginTop: 8 }}>
                        Tips: legg til lag under Administrer → Lag for å få nedtrekksmeny her.
                      </div>
                    )}
                  </div>
                )}

                {/* Match list */}
                {(activeRound.matches?.length > 0) && (
                  <div style={S.card}>
                    <FLabel>Kamper</FLabel>
                    {activeRound.matches.map((m, i) => (
                      <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 0", borderBottom: i < activeRound.matches.length - 1 ? `1px solid ${C.border}` : "none" }}>
                        <span style={{ flex: 1, fontSize: 14 }}>{m.home} <span style={{ color: C.textLight }}>–</span> {m.away}</span>
                        <span style={{ fontSize: 13, fontWeight: 700, color: m.result.home !== "" ? C.green : C.textLight }}>
                          {m.result.home !== "" ? `${m.result.home}–${m.result.away}` : "?–?"}
                        </span>
                        {!activeRound.locked && (
                          <button onClick={() => removeMatch(activeRound.id, m.id)} style={{ background: "none", border: "none", color: C.red, cursor: "pointer", fontSize: 16, padding: "0 4px" }}>✕</button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Missing tips alert */}
                {(activeRound.matches?.length > 0) && (data.tippers?.length > 0) && (() => {
                  const missing = getMissingTips(activeRound, data.tippers);
                  return missing.length > 0
                    ? <div style={{ background: "#FEF3C7", border: "1px solid #FCD34D", borderRadius: 8, padding: "10px 14px", marginBottom: 12, fontSize: 13, color: "#92400E" }}>⚠ Mangler tips fra: <strong>{missing.join(", ")}</strong></div>
                    : <div style={{ background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: 8, padding: "10px 14px", marginBottom: 12, fontSize: 13, color: C.green }}>✓ Alle tippere har registrert tips</div>;
                })()}

                {/* Results */}
                {(activeRound.matches?.length > 0) && !activeRound.locked && (
                  <div style={S.card}>
                    <FLabel>Legg inn resultater</FLabel>
                    {activeRound.matches.map((m) => {
                      const res = editingResults[m.id] || m.result;
                      return (
                        <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                          <span style={{ flex: 1, fontSize: 13 }}>{m.home} – {m.away}</span>
                          <input type="number" min="0" value={res.home}
                            onChange={(e) => setEditingResults((p) => ({ ...p, [m.id]: { ...res, home: e.target.value } }))}
                            style={{ ...S.input, width: 54, textAlign: "center", padding: "8px 4px" }} placeholder="H" />
                          <span style={{ color: C.textLight, fontWeight: 600 }}>–</span>
                          <input type="number" min="0" value={res.away}
                            onChange={(e) => setEditingResults((p) => ({ ...p, [m.id]: { ...res, away: e.target.value } }))}
                            style={{ ...S.input, width: 54, textAlign: "center", padding: "8px 4px" }} placeholder="B" />
                        </div>
                      );
                    })}
                    <button onClick={() => saveResults(activeRound.id)} style={S.btnGold}>Lagre resultater</button>
                  </div>
                )}

                {/* Tips */}
                {(activeRound.matches?.length > 0) && (data.tippers?.length > 0) && !activeRound.locked && (
                  <div style={S.card}>
                    <FLabel>Registrer tips</FLabel>
                    {(data.tippers || []).map((t) => {
                      const hasMissing = (activeRound.matches || []).some((m) => { const tip = activeRound.tips?.[t.id]?.[m.id]; return !tip || tip.home === ""; });
                      return (
                        <div key={t.id} style={{ marginBottom: 20 }}>
                          <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8, display: "flex", alignItems: "center", gap: 8 }}>
                            {t.name}
                            {hasMissing ? <Chip color="#D97706">Mangler</Chip> : <Chip color={C.green}>✓</Chip>}
                          </div>
                          {(activeRound.matches || []).map((m) => {
                            const key = `${t.id}__${m.id}`;
                            const saved = activeRound.tips?.[t.id]?.[m.id];
                            const cur = editingTips[key] || saved || { home: "", away: "" };
                            return (
                              <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                                <span style={{ flex: 1, fontSize: 12, color: C.textMid }}>{m.home} – {m.away}</span>
                                <input type="number" min="0" value={cur.home}
                                  onChange={(e) => setEditingTips((p) => ({ ...p, [key]: { ...cur, home: e.target.value } }))}
                                  style={{ ...S.input, width: 50, textAlign: "center", padding: "7px 4px" }} />
                                <span style={{ color: C.textLight, fontWeight: 600 }}>–</span>
                                <input type="number" min="0" value={cur.away}
                                  onChange={(e) => setEditingTips((p) => ({ ...p, [key]: { ...cur, away: e.target.value } }))}
                                  style={{ ...S.input, width: 50, textAlign: "center", padding: "7px 4px" }} />
                                {saved?.home !== "" && saved && <span style={{ color: C.green, fontSize: 13 }}>✓</span>}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                    <button onClick={() => saveTips(activeRound.id)} style={S.btnGold}>Lagre tips</button>
                  </div>
                )}

                {/* Bonus toggles */}
                {(data.tippers?.length > 0) && !activeRound.locked && (
                  <div style={S.card}>
                    <FLabel>⭐ Hvem traff bonustippet?</FLabel>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                      {(data.tippers || []).map((t) => {
                        const has = activeRound.bonuses?.[t.id];
                        return (
                          <button key={t.id} onClick={() => toggleBonus(activeRound.id, t.id)} style={{
                            padding: "9px 18px", borderRadius: 8, fontSize: 13, fontFamily: "inherit", cursor: "pointer", fontWeight: has ? 700 : 400,
                            background: has ? C.gold : C.bg,
                            color: has ? C.royalDark : C.textMid,
                            border: `1.5px solid ${has ? C.goldDark : C.border}`,
                          }}>
                            {has ? "⭐ " : ""}{t.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Round score summary */}
                {(activeRound.matches?.length > 0) && (data.tippers?.length > 0) && (
                  <div style={S.card}>
                    <FLabel>Poeng denne runden</FLabel>
                    {[...(data.tippers || [])].sort((a, b) => getRoundPoints(b, activeRound, sc) - getRoundPoints(a, activeRound, sc)).map((t, i) => {
                      const pts = getRoundPoints(t, activeRound, sc);
                      return (
                        <div key={t.id} style={{
                          display: "flex", justifyContent: "space-between", alignItems: "center",
                          padding: "10px 12px", borderRadius: 8, marginBottom: 6,
                          background: i === 0 ? C.goldLight : C.bg,
                          border: `1px solid ${i === 0 ? C.gold : C.border}`,
                        }}>
                          <span style={{ fontSize: 14, fontWeight: i === 0 ? 700 : 400 }}>{i === 0 ? "🏅 " : ""}{t.name}{activeRound.bonuses?.[t.id] ? " ⭐" : ""}</span>
                          <span style={{ fontWeight: 800, fontSize: 17, color: i === 0 ? C.goldDark : C.royal }}>{pts} <span style={{ fontWeight: 400, fontSize: 11, color: C.textLight }}>p</span></span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ══ RUNDE: STATISTIKK ══ */}
        {mainTab === "runde" && roundSubTab === "statistikk" && (
          <div>
            <SecTitle>Statistikk — Sesong {data.currentSeason || 1}</SecTitle>
            {!(data.tippers?.length) || !(data.rounds?.length)
              ? <Empty>Ingen data å vise ennå.</Empty>
              : computeStats().map((t, i) => {
                const outcomeRate = t.totalMatches > 0 ? Math.round((t.correctOutcome / t.totalMatches) * 100) : 0;
                const goalRate = t.totalMatches > 0 ? Math.round((t.correctGoals / (t.totalMatches * 2)) * 100) : 0;
                return (
                  <div key={t.id} style={{ ...S.card, border: i === 0 ? `2px solid ${C.gold}` : `1px solid ${C.border}`, background: i === 0 ? C.goldLight : C.white }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
                      <span style={{ fontSize: 20 }}>{i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}.`}</span>
                      <span style={{ flex: 1, fontWeight: 800, fontSize: 15 }}>{t.name}</span>
                      <span style={{ fontSize: 22, fontWeight: 800, color: C.royal }}>{t.total} <span style={{ fontSize: 12, fontWeight: 400, color: C.textLight }}>p</span></span>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 8, marginBottom: 14 }}>
                      {[
                        { label: "Runder", val: t.roundsPlayed },
                        { label: "Utfall %", val: `${outcomeRate}%` },
                        { label: "Mål %", val: `${goalRate}%` },
                        { label: "Bonus", val: t.bonusCount },
                      ].map((s) => (
                        <div key={s.label} style={{ background: C.bg, borderRadius: 8, padding: "10px 6px", textAlign: "center", border: `1px solid ${C.border}` }}>
                          <div style={{ fontSize: 18, fontWeight: 800, color: C.royal }}>{s.val}</div>
                          <div style={{ fontSize: 10, color: C.textLight, marginTop: 2 }}>{s.label.toUpperCase()}</div>
                        </div>
                      ))}
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: C.textLight, marginBottom: 4 }}>Utfall-treff</div>
                      <div style={{ height: 6, background: C.border, borderRadius: 3, overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${outcomeRate}%`, background: `linear-gradient(90deg, ${C.royal}, #2952C4)`, borderRadius: 3 }} />
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        )}

        {/* ══ PUBLISER ══ */}
        {mainTab === "publiser" && (
          <div>
            <SecTitle>Publiser til forum</SecTitle>
            <button onClick={generateAiText} disabled={aiLoading || !(data.rounds?.length)} style={{
              width: "100%", padding: "13px 0", marginBottom: 16, borderRadius: 8,
              background: aiLoading ? C.textLight : C.royal, color: C.white, border: "none",
              fontWeight: 700, fontFamily: "inherit", fontSize: 14,
              cursor: aiLoading || !(data.rounds?.length) ? "not-allowed" : "pointer",
              opacity: !(data.rounds?.length) ? 0.5 : 1,
            }}>
              ✦ {aiLoading ? "Genererer AI-tekst..." : "Generer AI-tekst"}
            </button>

            <div style={{ marginBottom: 10 }}>
              <FLabel>Innledning</FLabel>
              <textarea value={aiText.intro} onChange={(e) => setAiText((p) => ({ ...p, intro: e.target.value }))}
                placeholder="Trykk «Generer AI-tekst» eller skriv din egen innledning her..."
                rows={4} style={{ ...S.input, resize: "vertical", lineHeight: 1.7, borderColor: aiText.intro ? C.royal : C.border }} />
            </div>

            <div style={{ marginBottom: 10 }}>
              <FLabel>Poengtavle</FLabel>
              <div style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8, padding: "14px 16px", fontFamily: "'Courier New', monospace", fontSize: 12, lineHeight: 1.9, color: C.textMid, whiteSpace: "pre-wrap" }}>
                {generateScoreText() || <span style={{ color: C.textLight }}>Ingen data tilgjengelig ennå.</span>}
              </div>
            </div>

            <div style={{ marginBottom: 20 }}>
              <FLabel>Avslutning</FLabel>
              <textarea value={aiText.outro} onChange={(e) => setAiText((p) => ({ ...p, outro: e.target.value }))}
                placeholder="Trykk «Generer AI-tekst» eller skriv din egen avslutning her..."
                rows={4} style={{ ...S.input, resize: "vertical", lineHeight: 1.7, borderColor: aiText.outro ? C.royal : C.border }} />
            </div>

            <button onClick={copyFullText} style={{ ...S.btnGold, width: "100%", padding: "14px 0", fontSize: 14 }}>
              {copied ? "✓ Kopiert!" : "Kopier alt"}
            </button>
            <div style={{ fontSize: 11, color: C.textLight, marginTop: 10, textAlign: "center" }}>Lim inn direkte på Hattrick-forumet</div>
          </div>
        )}

        {/* ══ SESONG ══ */}
        {mainTab === "sesong" && (
          <div>
            <SecTitle>Sesong {data.currentSeason || 1}</SecTitle>

            <div style={{ ...S.card, display: "flex" }}>
              {[
                { label: "Sesong", val: data.currentSeason || 1, hi: true },
                { label: "Runder", val: (data.rounds || []).length },
                { label: "Tippere", val: (data.tippers || []).length },
              ].map((s, i, arr) => (
                <div key={s.label} style={{ flex: 1, textAlign: "center", borderRight: i < arr.length - 1 ? `1px solid ${C.border}` : "none", padding: "8px 0" }}>
                  <div style={{ fontSize: 28, fontWeight: 900, color: s.hi ? C.royal : C.text }}>{s.val}</div>
                  <div style={{ fontSize: 11, color: C.textLight, marginTop: 2 }}>{s.label}</div>
                </div>
              ))}
            </div>

            {(data.tippers?.length > 0) && (data.rounds?.length > 0) && (
              <div style={{ marginBottom: 20 }}>
                <SecTitle>Endelig stilling</SecTitle>
                <div style={S.card}>
                  {[...(data.tippers || [])].sort((a, b) => getTotalPoints(b, data.rounds, sp, sc) - getTotalPoints(a, data.rounds, sp, sc))
                    .map((t, i, arr) => (
                      <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: i < arr.length - 1 ? `1px solid ${C.border}` : "none" }}>
                        <span style={{ fontSize: 18, width: 26 }}>{i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : <span style={{ color: C.textLight, fontSize: 13 }}>{i + 1}</span>}</span>
                        <span style={{ flex: 1, fontWeight: i === 0 ? 700 : 400, fontSize: 14 }}>{t.name}</span>
                        <span style={{ fontWeight: 800, fontSize: 17, color: i === 0 ? C.goldDark : C.royal }}>{getTotalPoints(t, data.rounds, sp, sc)} <span style={{ fontWeight: 400, fontSize: 11, color: C.textLight }}>p</span></span>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {(data.seasonHistory?.length > 0) && (
              <div style={{ marginBottom: 20 }}>
                <SecTitle>Tidligere sesonger</SecTitle>
                {[...(data.seasonHistory || [])].reverse().map((snap, idx) => {
                  const snapSp = snap.startPoints || {};
                  const snapSc = { ...DEFAULT_SCORING, ...(snap.scoring || {}) };
                  const winner = [...(snap.tippers || [])].sort((a, b) => getTotalPoints(b, snap.rounds, snapSp, snapSc) - getTotalPoints(a, snap.rounds, snapSp, snapSc))[0];
                  const isOpen = historyView === idx;
                  return (
                    <div key={idx} style={{ marginBottom: 8 }}>
                      <div onClick={() => setHistoryView(isOpen ? null : idx)} style={{ ...S.card, cursor: "pointer", display: "flex", alignItems: "center", marginBottom: 0, borderRadius: isOpen ? "12px 12px 0 0" : 12 }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 700, fontSize: 14 }}>Sesong {snap.season}</div>
                          <div style={{ fontSize: 12, color: C.textLight, marginTop: 2 }}>{(snap.rounds || []).length} runder · 🥇 {winner?.name || "—"}</div>
                        </div>
                        <span style={{ color: C.textLight, fontSize: 16 }}>{isOpen ? "▲" : "▼"}</span>
                      </div>
                      {isOpen && (
                        <div style={{ background: C.bg, border: `1px solid ${C.border}`, borderTop: "none", borderRadius: "0 0 12px 12px", padding: "0 18px" }}>
                          {[...(snap.tippers || [])].sort((a, b) => getTotalPoints(b, snap.rounds, snapSp, snapSc) - getTotalPoints(a, snap.rounds, snapSp, snapSc))
                            .map((t, i, arr) => (
                              <div key={t.id} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: i < arr.length - 1 ? `1px solid ${C.border}` : "none" }}>
                                <span style={{ fontSize: 13 }}>{i === 0 ? "🥇 " : i === 1 ? "🥈 " : i === 2 ? "🥉 " : `${i + 1}. `}{t.name}</span>
                                <span style={{ fontWeight: 700, color: i === 0 ? C.goldDark : C.royal }}>{getTotalPoints(t, snap.rounds, snapSp, snapSc)} p</span>
                              </div>
                            ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <SecTitle>Start ny sesong</SecTitle>
            <div style={{ ...S.card, border: "1px solid #FCA5A5" }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: C.red, marginBottom: 6 }}>Avslutt og nullstill</div>
              <div style={{ fontSize: 13, color: C.textMid, marginBottom: 16, lineHeight: 1.7 }}>
                Sletter alle runder og nullstiller poeng. <strong>Tipperne beholdes.</strong><br />Sesongen arkiveres automatisk.
              </div>
              {!confirmReset ? (
                <button onClick={() => setConfirmReset(true)} style={{ ...S.btnDanger, width: "100%", padding: "12px 0", fontSize: 13 }}>
                  Avslutt sesong {data.currentSeason || 1} og start ny
                </button>
              ) : (
                <div>
                  <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 8, padding: "12px 14px", marginBottom: 12, fontSize: 13, color: C.red, textAlign: "center" }}>
                    Er du sikker? Sesong {data.currentSeason || 1} avsluttes og arkiveres.
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={() => setConfirmReset(false)} style={{ ...S.btnOutline, flex: 1, padding: "11px 0" }}>Avbryt</button>
                    <button onClick={newSeason} style={{ background: C.red, color: C.white, border: "none", borderRadius: 8, flex: 1, padding: "11px 0", fontFamily: "inherit", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
                      Ja, start sesong {(data.currentSeason || 1) + 1}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
