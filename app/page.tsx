"use client";



import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useChecklistState, addSubmission, loadSubmissions, getAccountBalance } from "./hooks";
import type {
  WeeklyBias,
  TradeType,
  WeeklyBullishStructure,
  WeeklyBearishStructure,
  DailyBullish,
  DailyBearish,
  EntryBullish,
  EntryBearish
} from "./types";

function BiasToggle({
  value,
  onChange
}: {
  value: WeeklyBias;
  onChange: (v: WeeklyBias) => void;
}) {
  return (
    <div className="toggle-group" aria-label="Weekly bias">
      <button
        type="button"
        className={`toggle-option ${
          value === "bullish" ? "active-yes" : ""
        }`}
        onClick={() => onChange("bullish")}
      >
        <span className="toggle-dot-yes" />
        Bullish
      </button>
      <button
        type="button"
        className={`toggle-option ${
          value === "bearish" ? "active-no" : ""
        }`}
        onClick={() => onChange("bearish")}
      >
        <span className="toggle-dot-no" />
        Bearish
      </button>
    </div>
  );
}

function TradeTypeSelect({
  label,
  value,
  onChange
}: {
  label: string;
  value: TradeType;
  onChange: (v: TradeType) => void;
}) {
  return (
    <div className="space-y-1">
      <span className="field-label">{label}</span>
      <select
        className="w-full rounded-full border border-slate-700 bg-slate-950/90 px-3 py-1.5 text-xs text-slate-100 outline-none focus:border-emerald-500/80 focus:ring-0"
        value={value}
        onChange={(e) => onChange(e.target.value as TradeType)}
      >
        <option value="aio">Weekly AIO trade</option>
        <option value="cct">Weekly CCT trade</option>
      </select>
    </div>
  );
}

function YesNoToggle({
  value,
  onChange
}: {
  value: boolean | undefined;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="toggle-group">
      <button
        type="button"
        className={`toggle-option ${value === true ? "active-yes" : ""}`}
        onClick={() => onChange(true)}
      >
        <span className="toggle-dot-yes" />
        Yes
      </button>
      <button
        type="button"
        className={`toggle-option ${value === false ? "active-no" : ""}`}
        onClick={() => onChange(false)}
      >
        <span className="toggle-dot-no" />
        No
      </button>
    </div>
  );
}

function ImageInput({
  label,
  value,
  onChange
}: {
  label: string;
  value?: string;
  onChange: (b64: string | undefined) => void;
}) {
  const [isProcessing, setIsProcessing] = React.useState(false);

  const compressImage = (file: File, maxWidth: number = 1920, maxHeight: number = 1080, quality: number = 0.8): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          // Calculate new dimensions
          let width = img.width;
          let height = img.height;
          
          if (width > maxWidth || height > maxHeight) {
            if (width > height) {
              height = (height * maxWidth) / width;
              width = maxWidth;
            } else {
              width = (width * maxHeight) / height;
              height = maxHeight;
            }
          }
          
          // Create canvas and compress
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          
          if (!ctx) {
            reject(new Error("Could not get canvas context"));
            return;
          }
          
          ctx.drawImage(img, 0, 0, width, height);
          
          // Convert to base64 with compression
          const compressedBase64 = canvas.toDataURL("image/jpeg", quality);
          resolve(compressedBase64);
        };
        img.onerror = reject;
        img.src = e.target?.result as string;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleFile = async (file: File | null) => {
    if (!file) {
      onChange(undefined);
      return;
    }
    
    // Check file size (warn if > 5MB)
    const fileSizeMB = file.size / (1024 * 1024);
    if (fileSizeMB > 5) {
      const proceed = confirm(`Image is large (${fileSizeMB.toFixed(2)}MB). It will be compressed. Continue?`);
      if (!proceed) {
        return;
      }
    }
    
    setIsProcessing(true);
    try {
      // Compress image before converting to base64
      const compressedBase64 = await compressImage(file);
      onChange(compressedBase64);
    } catch (error) {
      console.error("Error processing image:", error);
      alert("Failed to process image. Please try a different image or reduce its size.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <label className="field-label">{label}</label>
      <input
        type="file"
        accept="image/*"
        disabled={isProcessing}
        className="block w-full text-xs text-slate-300 file:mr-3 file:rounded-full file:border-0 file:bg-slate-700 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-100 hover:file:bg-slate-600 disabled:opacity-50"
        onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
      />
      {isProcessing && (
        <div className="text-[11px] text-emerald-400">
          ⏳ Processing image...
        </div>
      )}
      <div className="image-preview">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt={`${label} preview`} />
        ) : (
          <span className="text-[11px] text-slate-500">
            No image selected yet
          </span>
        )}
      </div>
    </div>
  );
}

export default function HomePage() {
  const router = useRouter();
  const { state, setState, setWeeklyBias, clearState, hydrated } = useChecklistState();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [accountBalance, setAccountBalance] = React.useState<number>(0);

  React.useEffect(() => {
    if (hydrated) {
      setAccountBalance(getAccountBalance());
      
      // Listen for storage changes to update balance when trades are recorded
      const handleStorageChange = () => {
        setAccountBalance(getAccountBalance());
      };
      window.addEventListener("storage", handleStorageChange);
      // Also listen for custom event from same window
      window.addEventListener("accountBalanceUpdate", handleStorageChange);
      
      return () => {
        window.removeEventListener("storage", handleStorageChange);
        window.removeEventListener("accountBalanceUpdate", handleStorageChange);
      };
    }
  }, [hydrated]);

  if (!hydrated) {
    return (
      <main className="min-h-screen flex items-center justify-center text-xs text-slate-400">
        Loading checklist from localStorage…
      </main>
    );
  }

  const bias = state.weeklyBias;
  const weekly = bias === "bullish" ? state.weeklyBullish : state.weeklyBearish;
  const daily = bias === "bullish" ? state.dailyBullish : state.dailyBearish;
  const entry = bias === "bullish" ? state.entryBullish : state.entryBearish;



  // Update Weekly state safely — accept a single updater and apply it to the
  // currently active side (bullish or bearish). This matches how the helper
  // is used across the UI (single updater passed to modify the active panel).
  const updateWeekly = (
    updater: (
      prev: WeeklyBullishStructure | WeeklyBearishStructure
    ) => WeeklyBullishStructure | WeeklyBearishStructure
  ) => {
    setState((prev) => ({
      ...prev,
      weeklyBullish:
        bias === "bullish"
          ? (updater(prev.weeklyBullish) as WeeklyBullishStructure)
          : prev.weeklyBullish,
      weeklyBearish:
        bias === "bearish"
          ? (updater(prev.weeklyBearish) as WeeklyBearishStructure)
          : prev.weeklyBearish,
    }));
  };

// Update Daily state safely — single-updater version that targets the
// currently active side.
const updateDaily = (
  updater: (prev: DailyBullish | DailyBearish) => DailyBullish | DailyBearish
) => {
  setState((prev) => ({
    ...prev,
    dailyBullish:
      bias === "bullish"
        ? (updater(prev.dailyBullish) as DailyBullish)
        : prev.dailyBullish,
    dailyBearish:
      bias === "bearish"
        ? (updater(prev.dailyBearish) as DailyBearish)
        : prev.dailyBearish,
  }));
};

// Update Entry state safely — single-updater that targets the active side.
const updateEntry = (
  updater: (prev: EntryBullish | EntryBearish) => EntryBullish | EntryBearish
) => {
  setState((prev) => ({
    ...prev,
    entryBullish:
      bias === "bullish"
        ? (updater(prev.entryBullish) as EntryBullish)
        : prev.entryBullish,
    entryBearish:
      bias === "bearish"
        ? (updater(prev.entryBearish) as EntryBearish)
        : prev.entryBearish,
  }));
};


  const updateImages = (field: "weeklyChart" | "dailyChart" | "entryChart", value?: string) => {
    setState((prev) => ({
      ...prev,
      images: {
        ...prev.images,
        [field]: value
      }
    }));
  };

  const isBullish = bias === "bullish";

  return (
    <main className="min-h-screen px-4 py-6 md:px-6 lg:px-10 lg:py-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-4">
        <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/80 px-3 py-1 text-[11px] tracking-[0.16em] uppercase text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_0_4px_rgba(16,185,129,0.25)]" />
              Trading checklist
            </div>
            <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-slate-50 md:text-2xl">
              <span className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-emerald-400 to-emerald-600 bg-clip-text text-transparent">
                Set and Relax
              </span>
              <span className="text-slate-400">•</span>
              <span className="text-slate-300">Asmail Durrani Checklist</span>
              <span className="rounded-full border border-emerald-500/60 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-200">
                it is just for client‑side 
              </span>
            </h1>
            <p className="max-w-xl text-xs text-slate-400">
              Select your weekly Structure, Daily Structure, daily position and entry
              confirmations. Everything is saved locally in your browser and
              summarized on the result page.
            </p>
          </div>
          <div className="space-y-2 text-right text-[11px] text-slate-400">
            <div className="flex items-center justify-end gap-2 flex-wrap">
              <button
                onClick={() => {
                  if (confirm("Are you sure you want to clear all fields and images? This will reset the entire form.")) {
                    clearState();
                  }
                }}
                className="inline-flex items-center justify-center rounded-full border border-slate-600 bg-slate-900/80 px-3 py-1.5 text-[11px] font-medium text-slate-100 hover:border-emerald-500/70 hover:bg-slate-900 transition-all"
                title="Clear all fields and images"
              >
                🔄 Refresh / Clear All
              </button>
              <Link
                href="/result"
                className="inline-flex items-center justify-center rounded-full border-2 border-emerald-500 bg-emerald-500/20 px-4 py-2 text-xs font-semibold text-emerald-100 transition-all hover:border-emerald-400 hover:bg-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/20 active:scale-[0.98]"
              >
                📊 View Results
              </Link>
            </div>
            <div>
              Weekly bias:{" "}
              <span className="font-medium text-emerald-300">
                {bias === "bullish" ? "Bullish mode" : "Bearish mode"}
              </span>
            </div>
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">
                Account Balance
              </div>
              <div className={`text-lg font-bold ${
                accountBalance >= 0 ? "text-emerald-300" : "text-red-300"
              }`}>
                ${accountBalance.toFixed(2)}
              </div>
            </div>
          </div>
        </header>

        <section className="card">
          <div className="card-header">
            <div className="card-title">
              <span className="card-pill" />
              Global Bias
            </div>
            <div className="card-meta">Controls bullish and bearish panels</div>
          </div>
          <div className="space-y-2">
            <p className="field-hint">
              If weekly is bullish, only bullish sections are visible. If weekly
              is bearish, only bearish sections are visible.
            </p>
            <BiasToggle value={bias} onChange={setWeeklyBias} />
          </div>
        </section>

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {/* Weekly */}
            <section className="card">
              <div className="card-header">
                <div className="card-title">
                  <span className="card-pill" />
                  Weekly Timeframe ({isBullish ? "Bullish" : "Bearish"})
                </div>
                <div className="card-meta">
                  {isBullish
                    ? "HL / Double Top structure"
                    : "LH / Double Bottom structure"}
                </div>
              </div>
              <div className="space-y-3">
                <TradeTypeSelect
                  label="Weekly timeframe trade type"
                  value={weekly.tradeType}
                  onChange={(v) =>
                    updateWeekly((prev) => ({
                      ...prev,
                      tradeType: v
                    }))
                  }
                />

                <div>
                  <div className="section-label">Weekly big structure</div>
                  <select
                    className="w-full rounded-full border border-slate-700 bg-slate-950/90 px-3 py-1.5 text-xs text-slate-100 outline-none focus:border-emerald-500/80"
                    value={weekly.bigStructure}
                    onChange={(e) =>
                        updateWeekly((prev) => ({
                          ...prev,
                          bigStructure: e.target.value as any
                        }))
                    }
                  >
                    {isBullish ? (
                      <>
                        <option value="hl">HL</option>
                        <option value="middle_to_double_top">
                          Middle move on the way to Double Top
                        </option>
                        <option value="at_double_top">
                          At HH or Double Top
                        </option>
                      </>
                    ) : (
                      <>
                        <option value="lh">LH</option>
                        <option value="middle_to_double_bottom">
                          middle on the way to double bottom
                        </option>
                        <option value="at_double_bottom">
                          at double bottom
                        </option>
                      </>
                    )}
                  </select>
                </div>

                <div>
                  <div className="section-label">Weekly small structure</div>
                  <select
                    className="w-full rounded-full border border-slate-700 bg-slate-950/90 px-3 py-1.5 text-xs text-slate-100 outline-none focus:border-emerald-500/80"
                    value={weekly.smallStructure}
                    onChange={(e) =>
                        updateWeekly((prev) => ({
                          ...prev,
                          smallStructure: e.target.value as any
                        }))
                    }
                  >
                    {isBullish ? (
                      <>
                        <option value="hl">HL</option>
                        <option value="middle_to_double_top">
                          Middle move on the way to Double Top
                        </option>
                        <option value="at_double_top">
                          At HH or Double Top
                        </option>
                      </>
                    ) : (
                      <>
                        <option value="lh">LH</option>
                        <option value="middle_to_double_bottom">
                          middle on the way to double bottom
                        </option>
                        <option value="at_double_bottom">
                          at double bottom
                        </option>
                      </>
                    )}
                  </select>
                </div>

                {weekly.tradeType === "aio" ? (
                  <div className="space-y-1.5">
                    <div className="section-label">AIO conditional</div>
                    <p className="field-hint">
                      {isBullish
                        ? "Is AIO target near the Weekly Double Top / Double Bottom?"
                        : "Is AIO target near the Weekly Double Bottom?"}
                    </p>
                    <YesNoToggle
                      value={
                        isBullish
                          ? (weekly as WeeklyBullishStructure).aioTargetNearDoubleTop
                          : (weekly as WeeklyBearishStructure).aioTargetNearDoubleBottom
                      }
                      onChange={(v) =>
                        updateWeekly((prev) => ({
                          ...prev,
                          ...(isBullish
                            ? { aioTargetNearDoubleTop: v }
                            : { aioTargetNearDoubleBottom: v })
                        }))
                      }
                    />
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="section-label">CCT conditional</div>
                    <p className="field-hint">
                      {isBullish
                        ? "Is price near Daily Double Bottom or previous structure?"
                        : "Is price near Daily Double Top or previous structure?"}
                    </p>
                    <YesNoToggle
                      value={
                        isBullish
                          ? (weekly as WeeklyBullishStructure).cctNearDailyDoubleBottomOrPrev
                          : (weekly as WeeklyBearishStructure).cctNearDailyDoubleTopOrPrev
                      }
                      onChange={(v) =>
                        updateWeekly((prev) => ({
                          ...prev,
                          ...(isBullish
                            ? { cctNearDailyDoubleBottomOrPrev: v }
                            : { cctNearDailyDoubleTopOrPrev: v })
                        }))
                      }
                    />
                  </div>
                )}
              </div>
            </section>

            {/* Daily */}
            <section className="card">
              <div className="card-header">
                <div className="card-title">
                  <span className="card-pill" />
                  Daily Timeframe ({isBullish ? "Bullish" : "Bearish"})
                </div>
                <div className="card-meta">Daily position relative to idea</div>
              </div>
              <div className="space-y-3">
                <TradeTypeSelect
                  label="Daily trade type"
                  value={daily.tradeType}
                  onChange={(v) =>
                    updateDaily((prev) => ({
                      ...prev,
                      tradeType: v
                    }))
                  }
                />

                {daily.tradeType === "aio" ? (
                  <div>
                    <div className="section-label">Daily position for AIO</div>
                    <select
                      className="w-full rounded-full border border-slate-700 bg-slate-950/90 px-3 py-1.5 text-xs text-slate-100 outline-none focus:border-emerald-500/80"
                      value={daily.aioPosition}
                      onChange={(e) =>
                        updateDaily((prev) => ({
                          ...prev,
                          aioPosition: e.target.value as any
                        }))
                      }
                    >
                      {isBullish ? (
                        <>
                          <option value="bottom">at the bottom</option>
                          <option value="middle">at the middle</option>
                          <option value="rejecting_prev">
                            rejecting previous structure
                          </option>
                        </>
                      ) : (
                        <>
                          <option value="top">at the top</option>
                          <option value="middle">at the middle</option>
                          <option value="rejecting_prev">
                            rejecting previous structure
                          </option>
                        </>
                      )}
                    </select>
                  </div>
                ) : (
                  <div>
                    <div className="section-label">Daily position for CCT</div>
                    <select
                      className="w-full rounded-full border border-slate-700 bg-slate-950/90 px-3 py-1.5 text-xs text-slate-100 outline-none focus:border-emerald-500/80"
                      value={daily.cctPosition}
                      onChange={(e) =>
                        updateDaily((prev) => ({
                          ...prev,
                          cctPosition: e.target.value as any
                        }))
                      }
                    >
                      {isBullish ? (
                        <>
                          <option value="top">at the top</option>
                          <option value="rejecting_prev">
                            rejecting previous structure point
                          </option>
                        </>
                      ) : (
                        <>
                          <option value="bottom">at the bottom</option>
                          <option value="rejecting_prev">
                            rejecting previous structure point
                          </option>
                        </>
                      )}
                    </select>
                  </div>
                )}
              </div>
            </section>

            {/* Entry */}
            <section className="card">
              <div className="card-header">
                <div className="card-title">
                  <span className="card-pill" />
                  Entry Part ({isBullish ? "Bullish" : "Bearish"})
                </div>
                <div className="card-meta">Intraday alignment & confirmation</div>
              </div>
              <div className="space-y-4 text-xs">
                <div className="space-y-2">
                  <div className="section-label">
                    {isBullish ? "Bullish or not" : "Bearish or not"}
                  </div>
                  {["4h", "2h", "1h", "30m", "15m"].map((tf) => {
                    const key =
                      (isBullish ? "bull" : "bear") +
                      (tf === "30m" || tf === "15m" ? tf : `${tf}`); // bull4h, bear4h etc.
                    const typedKey = key as keyof typeof entry;
                    return (
                      <div key={tf} className="flex items-center justify-between">
                        <span className="field-label">
                          {tf.toUpperCase()} is {isBullish ? "bullish" : "bearish"}?
                        </span>
                        <div className="toggle-group max-w-[160px]">
                          <button
                            type="button"
                            className={`toggle-option ${
                              entry[typedKey] === true ? "active-yes" : ""
                            }`}
                            onClick={() =>
                              updateEntry((prev) => ({
                                ...prev,
                                [typedKey]: true
                              }))
                            }
                          >
                            <span className="toggle-dot-yes" />
                            Yes
                          </button>
                          <button
                            type="button"
                            className={`toggle-option ${
                              entry[typedKey] === false ? "active-no" : ""
                            }`}
                            onClick={() =>
                              updateEntry((prev) => ({
                                ...prev,
                                [typedKey]: false
                              }))
                            }
                          >
                            <span className="toggle-dot-no" />
                            No
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  <div className="space-y-2">
                    <div className="section-label">
                      {isBullish ? "Clean HL" : "Clean LH"}
                    </div>
                    <label className="flex items-center gap-2 text-xs text-slate-100">
                      <input
                        type="checkbox"
                        className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-900 text-emerald-500"
                        checked={Boolean(
                          isBullish
                            ? (entry as EntryBullish).cleanHl1h
                            : (entry as EntryBearish).cleanLh1h
                        )}
                        onChange={(e) =>
                          updateEntry((prev) => ({
                            ...prev,
                            ...(isBullish
                              ? { cleanHl1h: e.target.checked }
                              : { cleanLh1h: e.target.checked })
                          }))
                        }
                      />
                      1H
                    </label>
                    <label className="flex items-center gap-2 text-xs text-slate-100">
                      <input
                        type="checkbox"
                        className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-900 text-emerald-500"
                        checked={Boolean(
                          isBullish
                            ? (entry as EntryBullish).cleanHl2h
                            : (entry as EntryBearish).cleanLh2h
                        )}
                        onChange={(e) =>
                          updateEntry((prev) => ({
                            ...prev,
                            ...(isBullish
                              ? { cleanHl2h: e.target.checked }
                              : { cleanLh2h: e.target.checked })
                          }))
                        }
                      />
                      2H
                    </label>
                  </div>

                  <div className="space-y-2">
                    <div className="section-label">
                      Engulfing candle at {isBullish ? "HL" : "LH"}
                    </div>
                    <label className="flex items-center gap-2 text-xs text-slate-100">
                      <input
                        type="checkbox"
                        className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-900 text-emerald-500"
                        checked={Boolean(
                          isBullish
                            ? (entry as EntryBullish).engulfHl1h
                            : (entry as EntryBearish).engulfLh1h
                        )}
                        onChange={(e) =>
                          updateEntry((prev) => ({
                            ...prev,
                            ...(isBullish
                              ? { engulfHl1h: e.target.checked }
                              : { engulfLh1h: e.target.checked })
                          }))
                        }
                      />
                      1H
                    </label>
                    <label className="flex items-center gap-2 text-xs text-slate-100">
                      <input
                        type="checkbox"
                        className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-900 text-emerald-500"
                        checked={Boolean(
                          isBullish
                            ? (entry as EntryBullish).engulfHl2h
                            : (entry as EntryBearish).engulfLh2h
                        )}
                        onChange={(e) =>
                          updateEntry((prev) => ({
                            ...prev,
                            ...(isBullish
                              ? { engulfHl2h: e.target.checked }
                              : { engulfLh2h: e.target.checked })
                          }))
                        }
                      />
                      2H
                    </label>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="section-label">Final confirmation (15m)</div>
                  <p className="field-hint">
                    Is 15m {isBullish ? "bullish" : "bearish"} when it gets an
                    engulfing candle?
                  </p>
                  <YesNoToggle
                    value={
                      isBullish
                        ? (entry as EntryBullish).confirm15mBullish
                        : (entry as EntryBearish).confirm15mBearish
                    }
                    onChange={(v) =>
                      updateEntry((prev) => ({
                        ...prev,
                        ...(isBullish
                          ? { confirm15mBullish: v }
                          : { confirm15mBearish: v })
                      }))
                    }
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Images + Quick summary */}
          <div className="space-y-4">
            <section className="card">
              <div className="card-header">
                <div className="card-title">
                  <span className="card-pill" />
                  Chart Images
                </div>
                <div className="card-meta">Saved in localStorage as base64</div>
              </div>
              <div className="space-y-3">
                <ImageInput
                  label="Weekly chart image"
                  value={state.images.weeklyChart}
                  onChange={(b64) => updateImages("weeklyChart", b64)}
                />
                <ImageInput
                  label="Daily chart image"
                  value={state.images.dailyChart}
                  onChange={(b64) => updateImages("dailyChart", b64)}
                />
                <ImageInput
                  label="Entry chart screenshot"
                  value={state.images.entryChart}
                  onChange={(b64) => updateImages("entryChart", b64)}
                />
              </div>
            </section>

            <section className="card">
              <div className="card-header">
                <div className="card-title">
                  <span className="card-pill" />
                  Session Snapshot
                </div>
                <div className="card-meta">Quick text summary</div>
              </div>
              <div className="space-y-2 text-[11px] text-slate-300">
                <p>
                  Weekly is{" "}
                  <span className="font-semibold text-emerald-300">
                    {bias.toUpperCase()}
                  </span>{" "}
                  with{" "}
                  <span className="font-semibold">
                    {weekly.tradeType === "aio" ? "AIO" : "CCT"} trade
                  </span>
                  .
                </p>
                <p>
                  Daily is{" "}
                  <span className="font-semibold">
                    {daily.tradeType === "aio"
                      ? daily.aioPosition
                      : daily.cctPosition}
                  </span>{" "}
                  relative to structure.
                </p>
                <p>
                  4H/2H/1H/30m/15m are wired with{" "}
                  <span className="font-semibold">
                    clean {isBullish ? "HL" : "LH"} &amp; engulfing options
                  </span>{" "}
                  for confirmation.
                </p>
              </div>
            </section>
          </div>
        </div>

        {/* Submit Button Section */}
        <section className="card border-2 border-emerald-500/30 bg-emerald-500/5">
          <div className="card-header">
            <div className="card-title">
              <span className="card-pill bg-emerald-400" />
              Ready to Submit
            </div>
            <div className="card-meta">Send data to result summary page</div>
          </div>
          <div className="space-y-3">
            <p className="text-xs text-slate-300">
              Click the button below to save your checklist data and view it on the
              result summary page. Your form will be cleared after submission.
            </p>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={async () => {
                if (isSubmitting) return;
                setIsSubmitting(true);
                
                try {
                  console.log("Submitting state:", state);
                  
                  // Add submission to history (stores old + new)
                  const submission = addSubmission(state);
                  console.log("Submission created:", submission.id);
                  
                  // Verify submission was saved before navigating
                  const verify = loadSubmissions();
                  if (!verify.find((s) => s.id === submission.id)) {
                    throw new Error("Submission was not saved correctly");
                  }
                  console.log("Submission verified in storage");
                  
                  // Wait a bit to ensure everything is written
                  await new Promise((resolve) => setTimeout(resolve, 100));
                  
                  // Clear the form state first
                  clearState();
                  
                  // Then navigate to result page
                  router.push("/result");
                  
                  setIsSubmitting(false);
                } catch (e) {
                  console.error("Failed to submit:", e);
                  const errorMessage = e instanceof Error ? e.message : String(e);
                  
                  // Provide helpful error messages
                  let userMessage = "Failed to save submission.";
                  if (errorMessage.includes("too large") || errorMessage.includes("Data too large")) {
                    userMessage = "Your submission is too large (likely due to large images). Please:\n" +
                      "1. Remove some images, or\n" +
                      "2. Use smaller/simpler images, or\n" +
                      "3. Delete old submissions to free up space.";
                  } else if (errorMessage.includes("localStorage")) {
                    userMessage = "Storage error. Your browser's storage may be full. Please:\n" +
                      "1. Clear some old submissions, or\n" +
                      "2. Clear browser data for this site.";
                  } else {
                    userMessage = errorMessage;
                  }
                  
                  alert(userMessage + "\n\nCheck browser console for details.");
                  setIsSubmitting(false);
                }
              }}
              className="w-full rounded-full border-2 border-emerald-500 bg-emerald-500/20 px-6 py-3 text-sm font-semibold text-emerald-100 transition-all hover:border-emerald-400 hover:bg-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/20 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-emerald-500 disabled:hover:bg-emerald-500/20"
            >
              {isSubmitting ? "Submitting..." : "Submit & View Result Summary"}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}