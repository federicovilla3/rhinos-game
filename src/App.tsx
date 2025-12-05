import React, { useState, useEffect, useRef } from "react";
import {
  Share2,
  Instagram,
  RotateCcw,
  Wind,
  Trophy,
  Zap,
  MessageSquareQuote,
} from "lucide-react";

export default function App() {
  // Stati del gioco
  const [gameState, setGameState] = useState("menu"); // menu, aiming, flying, result_good, result_bad
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0); // Yards totali
  const [wind, setWind] = useState(0); // Da -5 (sinistra) a 5 (destra)

  // Stati AI Gemini
  const [aiCommentary, setAiCommentary] = useState("");
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Logica della barra di mira
  const [aimPosition, setAimPosition] = useState(50); // 0 a 100
  const [aimDirection, setAimDirection] = useState(1); // 1 destra, -1 sinistra
  const [ballStyle, setBallStyle] = useState({}); // Per l'animazione del calcio

  const requestRef = useRef();

  // DIFFICOLTA': La barra diventa più veloce e la zona verde più piccola
  const barSpeed = 0.6 + level * 0.2; // Velocità aumenta del 20% ogni livello
  const targetZoneWidth = Math.max(5, 30 - (level - 1) * 3);
  const hitTolerance = targetZoneWidth / 1.8;

  // --- AUTO-CONFIGURAZIONE GRAFICA PER CODESANDBOX ---
  useEffect(() => {
    // Questo pezzo di codice carica la grafica (Tailwind) automaticamente
    // così non devi configurare nulla su CodeSandbox!
    if (!document.querySelector('script[src="https://cdn.tailwindcss.com"]')) {
      const script = document.createElement("script");
      script.src = "https://cdn.tailwindcss.com";
      document.head.appendChild(script);
    }
  }, []);

  // --- INTEGRAZIONE GEMINI API ---
  const generateCommentary = async (outcome, currentLevel, currentWind) => {
    setIsAiLoading(true);
    setAiCommentary("");

    const distance = 30 + currentLevel * 5;
    const windDesc =
      currentWind === 0
        ? "assente"
        : Math.abs(currentWind) > 3
        ? "fortissimo e traditore"
        : "leggero";
    const outcomeText = outcome === "good" ? "SEGNATO" : "SBAGLIATO";

    const apiKey = ""; // La chiave viene iniettata a runtime dall'ambiente
    const prompt = `Sei lo speaker ufficiale allo stadio dei Rhinos Milano. Parla in italiano.
    Situazione: Il kicker ha appena ${outcomeText} un calcio da ${distance} yards.
    Vento: ${windDesc}.
    
    ${
      outcome === "good"
        ? "Esulta con passione per la 'Orange Nation'! Usa frasi epiche da football americano."
        : "Sii drammatico ma trova una scusa divertente (colpa del vento, del terreno, sfortuna)."
    }
    
    Scrivi massimo 2 frasi brevi ed energiche. Usa emoji a tema football/rinoceronte.`;

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );
      const data = await response.json();
      const text =
        data.candidates?.[0]?.content?.parts?.[0]?.text ||
        (outcome === "good" ? "Grande calcio Rhinos!" : "Peccato, riprovaci!");
      setAiCommentary(text);
    } catch (error) {
      console.error("Errore Gemini:", error);
      setAiCommentary(
        outcome === "good"
          ? "GOAL! I Rhinos dominano il campo! 🏈🦏"
          : "Fuori di un soffio! Il vento ci è contro oggi. 🌬️"
      );
    } finally {
      setIsAiLoading(false);
    }
  };

  // Game Loop
  const animateAim = () => {
    setAimPosition((prev) => {
      let next = prev + aimDirection * barSpeed;
      if (next >= 100) {
        setAimDirection(-1);
        return 100;
      }
      if (next <= 0) {
        setAimDirection(1);
        return 0;
      }
      return next;
    });
    requestRef.current = requestAnimationFrame(animateAim);
  };

  useEffect(() => {
    if (gameState === "aiming") {
      requestRef.current = requestAnimationFrame(animateAim);
    } else {
      cancelAnimationFrame(requestRef.current);
    }
    return () => cancelAnimationFrame(requestRef.current);
  }, [gameState, aimDirection, barSpeed]);

  // Gestione del Calcio
  const kickBall = () => {
    setGameState("flying");
    const error = aimPosition - 50;
    const windEffect = wind * 2;
    const totalDeviation = error + windEffect;
    const isGood = Math.abs(totalDeviation) < hitTolerance;

    // Animazione CSS
    setTimeout(() => {
      setBallStyle({
        transform: `translate(${
          totalDeviation * 3
        }px, -400px) scale(0.5) rotate(720deg)`,
        transition: "transform 1s cubic-bezier(0.25, 0.46, 0.45, 0.94)",
      });
    }, 50);

    setTimeout(() => {
      if (isGood) {
        handleSuccess();
      } else {
        handleFail();
      }
    }, 1100);
  };

  const handleSuccess = () => {
    generateCommentary("good", level, wind); // Chiama Gemini
    setScore((prev) => prev + (30 + level * 5));
    setLevel((prev) => prev + 1);
    setGameState("result_good");
  };

  const handleFail = () => {
    generateCommentary("bad", level, wind); // Chiama Gemini
    setGameState("result_bad");
  };

  const nextLevel = () => {
    setBallStyle({ transform: "translate(0, 0) scale(1) rotate(0deg)" });
    setWind(Math.floor(Math.random() * 10) - 5);
    setGameState("aiming");
    setAiCommentary(""); // Reset commento
  };

  const resetGame = () => {
    setScore(0);
    setLevel(1);
    setBallStyle({ transform: "translate(0, 0) scale(1) rotate(0deg)" });
    setWind(0);
    setGameState("aiming");
    setAiCommentary(""); // Reset commento
  };

  // --- CONDIVISIONE NATIVA MOBILE 2.0 ---
  const shareScore = async () => {
    const shareData = {
      title: "Rhinos Kicker Challenge",
      text: `Ho fatto ${score} punti al Rhinos Kicker! 🦏🏈 Riesci a battermi? #GoRhinos`,
      url: window.location.href,
    };

    // Prova a usare la condivisione nativa del cellulare (iOS/Android)
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        console.log("Errore condivisione o annullata:", err);
      }
    } else {
      // Fallback con messaggio personalizzato per screenshot
      navigator.clipboard
        .writeText(`${shareData.text} Gioca qui: ${shareData.url}`)
        .then(() => {
          alert(
            "Link copiato! 📸 Fai uno screenshot del tuo record e taggaci! Il punteggio più alto verrà repostato!"
          );
        });
    }
  };

  const openInstagram = () => {
    window.open("https://www.instagram.com/rhinosmilano/", "_blank");
  };

  // --- COMPONENTI GRAFICI ---

  const GoalPost = () => (
    <div className="absolute top-[20%] left-1/2 -translate-x-1/2 w-64 h-48 flex items-end justify-center pointer-events-none z-10">
      {/* Pali */}
      <div className="w-2 h-full bg-yellow-400 absolute left-0 bottom-24 shadow-md border-l border-yellow-600"></div>
      <div className="w-2 h-full bg-yellow-400 absolute right-0 bottom-24 shadow-md border-r border-yellow-600"></div>
      <div className="w-full h-2 bg-yellow-400 absolute bottom-24 shadow-md border-b border-yellow-600"></div>
      <div className="w-4 h-24 bg-gray-800 absolute bottom-0 shadow-md border border-gray-900"></div>

      {/* Imbottitura di protezione - RIPRISTINATA SCRITTA RHINOS */}
      <div className="w-16 h-24 bg-[#F58025] absolute bottom-0 border-2 border-black rounded-sm flex flex-col items-center justify-center shadow-lg overflow-hidden">
        <span className="font-black text-black text-[10px] -rotate-90 tracking-widest">
          RHINOS
        </span>
      </div>

      {/* Zona Validità */}
      <div className="absolute bottom-24 w-full h-[500px] bg-yellow-400/5 border-x border-yellow-400/10"></div>
    </div>
  );

  return (
    <div className="flex flex-col h-screen bg-gray-900 font-sans overflow-hidden select-none touch-none relative text-white">
      {/* BACKGROUND SCENERY */}
      <div className="absolute inset-0 z-0 flex flex-col justify-end overflow-hidden">
        {/* Cielo Notturno Profondo */}
        <div className="flex-1 bg-gradient-to-b from-[#050510] via-[#1a1a2e] to-[#2d1b0e] relative">
          {/* Stelle */}
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRaPSI0MDAiIGhlaWdodD0iNDAwIj48Y2lyY2xlIGN4PSI1MCIgY3k9IjUwIiByPSIxIiBmaWxsPSJ3aGl0ZSIgb3BhY2l0eT0iMC41Ii8+PGNpcmNsZSBjeD0iMjUwIiBjeT0iMTUwIiByPSIxLjUiIGZpbGw9IndoaXRlIiBvcGFjaXR5PSIwLjMiLz48Y2lyY2xlIGN4PSIzNTAiIGN5PSI1MCIgcj0iMSIgZmlsbD0id2hpdGUiIG9wYWNpdHk9IjAuNCIvPjxjaXJjbGUgY3g9IjE1MCIgY3k9IjMwMCIgcj0iMSIgZmlsbD0id2hpdGUiIG9wYWNpdHk9IjAuNiIvPjwvc3ZnPg==')] opacity-50"></div>

          {/* Riflettori Stadio Animati (Beams) */}
          <div className="absolute top-[-50px] left-[-50px] w-40 h-[600px] bg-white/5 blur-3xl rotate-[25deg] origin-top animate-spotlight-left"></div>
          <div className="absolute top-[-50px] right-[-50px] w-40 h-[600px] bg-white/5 blur-3xl rotate-[-25deg] origin-top animate-spotlight-right"></div>

          {/* Skyline Milano (Stilizzato) */}
          <div className="absolute bottom-[110px] w-full h-32 z-0 opacity-60 pointer-events-none flex items-end justify-center">
            <svg
              viewBox="0 0 600 150"
              className="w-full h-full text-black fill-current opacity-80"
              preserveAspectRatio="none"
            >
              {/* Skyline generico + Duomo al centro */}
              <path d="M0 150 L0 120 L20 120 L20 80 L40 80 L40 110 L80 110 L80 50 L120 50 L120 130 L160 130 L160 90 L200 90 L200 150 Z" />
              <path d="M600 150 L600 100 L550 100 L550 60 L520 60 L520 110 L480 110 L480 70 L440 70 L440 140 Z" />
              {/* Duomo Stilizzato Centrale */}
              <path d="M220 150 L220 100 L240 80 L250 40 L260 80 L280 60 L290 20 L300 60 L320 80 L330 40 L340 80 L360 100 L360 150 Z" />
            </svg>
          </div>
        </div>

        {/* Pubblico "Orange Nation" con Flash */}
        <div className="h-28 bg-[#111] w-full flex items-end justify-center overflow-hidden relative border-t-4 border-[#F58025] shadow-[0_-10px_40px_rgba(245,128,37,0.2)] z-10">
          {/* Folla stilizzata */}
          <div className="flex items-end h-full opacity-90 w-full justify-center">
            {[...Array(120)].map((_, i) => (
              <div
                key={i}
                className={`w-1 mx-[1px] rounded-t-full ${
                  Math.random() > 0.6
                    ? "bg-[#d1600a]"
                    : Math.random() > 0.8
                    ? "bg-white"
                    : "bg-[#222]"
                }`}
                style={{ height: `${Math.random() * 50 + 20}px` }}
              ></div>
            ))}
          </div>

          {/* Flash Fotocamere Animati */}
          {[...Array(8)].map((_, i) => (
            <div
              key={`flash-${i}`}
              className="absolute w-1 h-1 bg-white rounded-full shadow-[0_0_10px_white] animate-flash"
              style={{
                top: `${Math.random() * 60 + 10}%`,
                left: `${Math.random() * 90 + 5}%`,
                animationDelay: `${Math.random() * 2}s`,
              }}
            ></div>
          ))}

          {/* Striscioni Tifosi */}
          <div className="absolute top-6 left-5 bg-white text-black px-2 py-1 -rotate-3 text-[10px] font-black border-2 border-black shadow-lg transform hover:scale-110 transition-transform">
            MILANO SIAMO NOI
          </div>
          <div className="absolute top-10 right-8 bg-[#F58025] text-black px-2 py-1 rotate-2 text-[10px] font-black border-2 border-black shadow-lg transform hover:scale-110 transition-transform">
            FORZA RHINOS!
          </div>
        </div>

        {/* Campo da Gioco Brandizzato */}
        <div className="h-[45%] bg-[#0a4d0a] relative overflow-hidden perspective-field border-t-2 border-white/30 shadow-[inset_0_20px_50px_rgba(0,0,0,0.5)] z-20">
          {/* Texture Erba e Vignettatura */}
          <div className="absolute inset-0 opacity-30 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#1a6d1a] via-[#0a4d0a] to-[#002200]"></div>

          {/* Nebbia (Scighera) */}
          <div className="absolute inset-0 bg-gradient-to-t from-transparent to-white/5 pointer-events-none"></div>

          {/* SCRITTA GIGANTE SUL CAMPO */}
          <div className="absolute top-[60%] left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center opacity-20 pointer-events-none transform skew-x-12">
            <span className="text-white font-black text-8xl tracking-tighter scale-y-[3]">
              RHINOS
            </span>
            <span className="text-[#F58025] font-black text-6xl tracking-widest scale-y-[2] mt-4">
              MILANO
            </span>
          </div>

          {[...Array(5)].map((_, i) => {
            const yPos = i * 22;
            return (
              <div
                key={i}
                className="w-full h-0.5 bg-white/40 absolute flex justify-between items-center px-6"
                style={{ top: `${yPos}%` }}
              >
                <span className="text-xs text-white/50 font-mono font-bold transform scale-y-150 shadow-sm">
                  {(5 - i) * 10}
                </span>
                <span className="text-xs text-white/50 font-mono font-bold transform scale-y-150 shadow-sm">
                  {(5 - i) * 10}
                </span>
              </div>
            );
          })}
          <div className="absolute inset-0 flex justify-between px-20 pointer-events-none">
            <div className="h-full border-r-4 border-dashed border-white/10"></div>
            <div className="h-full border-l-4 border-dashed border-white/10"></div>
          </div>
        </div>
      </div>

      {/* ELEMENTI DI GIOCO */}
      <div className="relative z-30 w-full h-full flex flex-col justify-between max-w-md mx-auto">
        {/* Header HUD */}
        <div className="bg-black/90 backdrop-blur-md text-white p-2 flex justify-between items-center m-2 rounded-lg border-2 border-[#F58025] shadow-[0_0_15px_rgba(245,128,37,0.3)]">
          <div className="flex items-center gap-2">
            <div className="bg-[#F58025] px-2 py-1 rounded-md border border-black font-black text-black text-xs">
              RM
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-[10px] text-[#F58025] uppercase font-bold tracking-wider">
                Rhinos Milano
              </span>
              <span className="font-black text-sm italic">
                KICKER CHALLENGE
              </span>
            </div>
          </div>
          <div className="flex gap-4 text-center">
            <div>
              <div className="text-[9px] text-gray-400 uppercase font-bold">
                Livello
              </div>
              <div className="font-bold text-lg leading-none">{level}</div>
            </div>
            <div>
              <div className="text-[9px] text-gray-400 uppercase font-bold">
                Punti
              </div>
              <div className="font-bold text-lg text-[#F58025] leading-none">
                {score}
              </div>
            </div>
          </div>
        </div>

        {/* Zona Pali e Palla */}
        <div className="relative flex-1">
          <GoalPost />

          {/* Indicatore Vento */}
          {gameState === "aiming" && (
            <div className="absolute top-10 right-4 flex flex-col items-center bg-black/60 p-2 rounded-lg border border-white/20 backdrop-blur-sm animate-in fade-in slide-in-from-right duration-500">
              <span className="text-[9px] text-gray-300 uppercase mb-1 flex items-center gap-1">
                <Wind size={10} /> Vento
              </span>
              <div className="flex items-center gap-2 font-mono font-bold text-sm">
                {wind === 0 ? (
                  <span className="text-white">CALMO</span>
                ) : (
                  <>
                    <span className="text-[#F58025]">{Math.abs(wind)}</span>
                    {wind > 0 ? (
                      <Wind size={16} className="text-white" />
                    ) : (
                      <Wind size={16} className="text-white rotate-180" />
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* Palla - Z-INDEX AUMENTATO A 20 PER STARE SOPRA AI PALI */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-full flex justify-center pointer-events-none z-20">
            <div
              className="w-20 h-28 bg-gradient-to-br from-[#8B4513] to-[#5D2906] rounded-[50%] border-[3px] border-white/20 shadow-2xl relative transition-transform"
              style={ballStyle}
            >
              <div className="absolute top-3 w-full h-[2px] bg-white/50 blur-[0.5px]"></div>
              <div className="absolute bottom-3 w-full h-[2px] bg-white/50 blur-[0.5px]"></div>
              <div className="absolute top-5 left-1/2 -translate-x-1/2 w-2 h-16 bg-white border-x border-black/20 flex flex-col justify-evenly py-1 shadow-sm">
                {[...Array(7)].map((_, i) => (
                  <div
                    key={i}
                    className="w-5 -ml-1.5 h-[2px] bg-white border-b border-black/10"
                  ></div>
                ))}
              </div>
              {/* Texture Pelle */}
              <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRaPSI0IiBoZWlnaHQ9IjQiPjxjaXJjbGUgY3g9IjIiIGN5PSIyIiByPSIxIiBmaWxsPSJibGFjayIgb3BhY2l0eT0iMC4xIi8+PC9zdmc+')] opacity-30 rounded-[50%]"></div>
            </div>
            {gameState === "aiming" && (
              <div className="absolute -bottom-5 w-16 h-4 bg-black/60 rounded-full blur-md"></div>
            )}
          </div>
        </div>

        {/* UI CONTROLLI E RISULTATI - Z-INDEX 50 AGGIUNTO */}
        <div className="relative z-50 bg-black/95 backdrop-blur-md p-5 rounded-t-3xl shadow-[0_-5px_25px_rgba(245,128,37,0.4)] border-t-2 border-[#F58025]">
          {/* Barra della Mira */}
          {gameState !== "menu" &&
            gameState !== "result_bad" &&
            gameState !== "result_good" && (
              <div className="mb-4">
                <div className="flex justify-between text-[10px] font-bold uppercase text-gray-400 mb-2 tracking-wider">
                  <span>Sinistra</span>
                  <span className="text-[#F58025] flex items-center gap-1 animate-pulse">
                    <Trophy size={10} /> ZONA GOAL
                  </span>
                  <span>Destra</span>
                </div>
                <div className="h-8 w-full bg-gray-800 rounded-full overflow-hidden relative border-2 border-gray-600 shadow-inner">
                  <div
                    className="absolute top-0 bottom-0 bg-gradient-to-r from-green-600/80 via-green-500 to-green-600/80 left-1/2 -translate-x-1/2 shadow-[0_0_10px_rgba(34,197,94,0.5)] transition-all duration-500"
                    style={{ width: `${targetZoneWidth}%` }}
                  ></div>
                  <div className="absolute top-0 bottom-0 w-0.5 bg-white/30 left-1/2 -translate-x-1/2"></div>
                  <div
                    className="absolute top-[-2px] bottom-[-2px] w-4 bg-[#F58025] border-2 border-white rounded-sm shadow-[0_0_5px_#F58025] flex items-center justify-center"
                    style={{
                      left: `${aimPosition}%`,
                      transform: "translateX(-50%)",
                    }}
                  >
                    <div className="w-0.5 h-full bg-white/50"></div>
                  </div>
                </div>
                <div className="text-center text-[10px] text-gray-500 mt-1">
                  Difficoltà: Livello {level} (Zona{" "}
                  {Math.floor(targetZoneWidth)}%)
                </div>
              </div>
            )}

          {/* Menu */}
          {gameState === "menu" && (
            <button
              onClick={resetGame}
              className="w-full bg-gradient-to-r from-[#F58025] to-orange-600 text-white font-black text-xl py-5 rounded-xl shadow-[0_5px_15px_rgba(245,128,37,0.4)] hover:scale-[1.02] active:scale-95 transition-all uppercase italic tracking-wider flex items-center justify-center gap-2 border-b-4 border-orange-800 relative overflow-hidden group"
            >
              <span className="absolute inset-0 w-full h-full bg-white/20 -skew-x-12 -translate-x-full group-hover:animate-[shimmer_1s_infinite]"></span>
              <Zap size={24} fill="white" /> SCENDI IN CAMPO!
            </button>
          )}

          {/* Pulsante Calcio */}
          {gameState === "aiming" && (
            <button
              onPointerDown={kickBall}
              className="w-full bg-gradient-to-r from-green-600 to-green-700 text-white font-black text-3xl py-6 rounded-xl shadow-[0_5px_15px_rgba(34,197,94,0.4)] active:scale-95 transition-all uppercase tracking-[0.2em] border-b-4 border-green-900 relative overflow-hidden"
            >
              <span className="relative z-10 drop-shadow-md">CALCIA!</span>
              <div className="absolute bottom-0 left-0 w-full h-2 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRaPSIxMCIgaGVpZ2h0PSIxMCI+PHBhdGggZD0iTTAgMTBwMiAtN2wyIDdwMiAtN2wyIDdwMiAtN2wyIDdaIiBmaWxsPSIjMDY0ZDA2Ii8+PC9zdmc+')] opacity-30 bg-repeat-x"></div>
            </button>
          )}

          {/* RISULTATO: PAT + GOOD / NO GOOD + AI COMMENTARY */}
          {(gameState === "result_good" || gameState === "result_bad") && (
            <div className="text-center animate-in slide-in-from-bottom duration-300">
              <div className="mx-auto mb-2 flex items-center justify-center bg-gray-800 w-24 h-12 rounded-lg border border-gray-600">
                <span className="text-gray-400 font-black text-2xl tracking-widest">
                  PAT
                </span>
              </div>

              <h2
                className={`text-5xl font-black uppercase italic mb-1 ${
                  gameState === "result_good"
                    ? "text-green-500 drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]"
                    : "text-red-500 drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]"
                }`}
              >
                {gameState === "result_good" ? "GOOD!" : "NO GOOD"}
              </h2>

              <div className="w-20 h-1 bg-[#F58025] mx-auto mb-3 rounded-full"></div>

              {/* SEZIONE AI COMMENTARY */}
              <div className="bg-gray-800/80 p-3 rounded-xl border border-gray-600 mb-4 min-h-[80px] flex items-center justify-center relative overflow-hidden">
                <div className="absolute top-1 left-2 flex items-center gap-1 opacity-50">
                  <MessageSquareQuote size={12} className="text-[#F58025]" />
                  <span className="text-[10px] uppercase font-bold text-white">
                    Commento Tecnico AI ✨
                  </span>
                </div>
                {isAiLoading ? (
                  <div className="flex gap-1 items-center animate-pulse text-gray-400 text-sm mt-3">
                    <div className="w-1.5 h-1.5 bg-[#F58025] rounded-full"></div>
                    <div className="w-1.5 h-1.5 bg-[#F58025] rounded-full animation-delay-200"></div>
                    <div className="w-1.5 h-1.5 bg-[#F58025] rounded-full animation-delay-400"></div>
                  </div>
                ) : (
                  <p className="text-sm font-medium text-white italic mt-3 px-2 leading-tight">
                    "{aiCommentary}"
                  </p>
                )}
              </div>

              <p className="text-gray-300 mb-4 font-medium text-sm">
                {gameState === "result_good" ? (
                  <>
                    Punti guadagnati:{" "}
                    <span className="text-[#F58025] font-bold">
                      +{30 + level * 5}
                    </span>
                    .
                  </>
                ) : (
                  <>
                    Punteggio finale:{" "}
                    <span className="text-[#F58025] font-bold text-lg">
                      {score}
                    </span>
                  </>
                )}
                <br />
                <span className="block mt-3 text-white font-bold animate-pulse text-sm uppercase tracking-wider bg-black/50 p-2 rounded border border-[#F58025]/50">
                  📸 Fai uno screenshot del tuo record e taggaci! Il punteggio
                  più alto verrà repostato!
                </span>
              </p>

              <div className="flex flex-col gap-3">
                {gameState === "result_good" ? (
                  <button
                    onClick={nextLevel}
                    className="w-full bg-white text-black font-black py-3 rounded-lg uppercase tracking-wider hover:bg-gray-200 transition-colors"
                  >
                    Prossimo Livello
                  </button>
                ) : (
                  <button
                    onClick={shareScore}
                    className="w-full bg-[#F58025] text-white font-black py-4 rounded-lg shadow-[0_0_15px_rgba(245,128,37,0.5)] hover:bg-orange-600 transition-colors flex items-center justify-center gap-2 uppercase tracking-wider text-sm sm:text-base animate-pulse"
                  >
                    <Share2 size={20} /> CONDIVIDI IL RISULTATO SU IG
                  </button>
                )}

                <div className="flex gap-3">
                  <button
                    onClick={resetGame}
                    className="flex-1 bg-gray-800 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 border border-gray-700 hover:bg-gray-700 uppercase text-xs"
                  >
                    <RotateCcw size={16} /> Riprova
                  </button>
                  <button
                    onClick={openInstagram}
                    className="flex-1 bg-gradient-to-tr from-purple-600 to-pink-600 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 hover:opacity-90 uppercase text-xs"
                  >
                    <Instagram size={16} /> @rhinosmilano
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        .perspective-field {
            transform: perspective(600px) rotateX(25deg);
        }
        @keyframes shimmer {
            100% { transform: translateX(100%); }
        }
        @keyframes spotlight-left {
            0%, 100% { transform: rotate(25deg); opacity: 0.3; }
            50% { transform: rotate(35deg); opacity: 0.6; }
        }
        @keyframes spotlight-right {
            0%, 100% { transform: rotate(-25deg); opacity: 0.3; }
            50% { transform: rotate(-35deg); opacity: 0.6; }
        }
        @keyframes flash {
            0%, 100% { opacity: 0; transform: scale(0.5); }
            50% { opacity: 1; transform: scale(1.5); }
        }
        .animate-spotlight-left { animation: spotlight-left 4s ease-in-out infinite; }
        .animate-spotlight-right { animation: spotlight-right 5s ease-in-out infinite; }
        .animate-flash { animation: flash 0.5s ease-out infinite; }
        .animation-delay-200 { animation-delay: 200ms; }
        .animation-delay-400 { animation-delay: 400ms; }
      `}</style>
    </div>
  );
}
