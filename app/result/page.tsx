"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { 
  loadSubmissions, 
  getSubmissionById, 
  updateSubmissionTradeResult,
  updateAccountBalance,
  deleteSubmission,
  deleteAllSubmissions
} from "../hooks";
import type {
  Submission,
  EntryBullish,
  EntryBearish,
  WeeklyBullishStructure,
  WeeklyBearishStructure
} from "../types";

function SubmissionCard({
  submission,
  onClick,
  onDelete
}: {
  submission: Submission;
  onClick: () => void;
  onDelete: (e: React.MouseEvent) => void;
}) {
  const state = submission.data;
  const isBullish = state.weeklyBias === "bullish";
  const weekly = isBullish ? state.weeklyBullish : state.weeklyBearish;
  const daily = isBullish ? state.dailyBullish : state.dailyBearish;
  const entry = isBullish ? state.entryBullish : state.entryBearish;

  const timeframes = ["4h", "2h", "1h", "30m", "15m"] as const;
  const activeTfs = timeframes.filter((tf) => {
    const key =
      (isBullish ? "bull" : "bear") +
      (tf === "30m" || tf === "15m" ? tf : `${tf}`);
    const typedKey = key as keyof typeof entry;
    return entry[typedKey] === true;
  });

  const date = new Date(submission.timestamp);
  const dateStr = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
  const timeStr = date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit"
  });

  const hasImages =
    state.images.weeklyChart ||
    state.images.dailyChart ||
    state.images.entryChart;

  const tradeResult = submission.tradeResult;
  const isWin = tradeResult?.status === "win";
  const isLoss = tradeResult?.status === "loss";
  
  // Determine card background color based on trade result
  const cardBgClass = isWin 
    ? "bg-emerald-500/10 border-emerald-500/30" 
    : isLoss 
    ? "bg-red-500/10 border-red-500/30" 
    : "";

  return (
    <div className={`card group relative text-left transition-all hover:shadow-lg ${
      isWin 
        ? `${cardBgClass} hover:border-emerald-500/50 hover:shadow-emerald-500/10` 
        : isLoss 
        ? `${cardBgClass} hover:border-red-500/50 hover:shadow-red-500/10`
        : "hover:border-emerald-500/50 hover:shadow-emerald-500/10"
    }`}>
      {/* Delete Button */}
      <button
        onClick={onDelete}
        className="absolute right-2 top-2 z-10 rounded-full border border-red-500/50 bg-red-500/10 p-1.5 text-red-400 opacity-0 transition-all hover:bg-red-500/20 hover:border-red-500 group-hover:opacity-100"
        title="Delete this card"
      >
        <svg
          className="h-3.5 w-3.5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>
      
      <button
        onClick={onClick}
        className="w-full text-left active:scale-[0.98]"
      >
        <div className="card-header">
          <div className="flex items-start justify-between">
            <div className="card-title">
              <span
                className={`card-pill ${
                  isBullish ? "bg-emerald-400" : "bg-red-400"
                }`}
              />
              {isBullish ? "Bullish" : "Bearish"} Trade
            </div>
            <div className="text-[10px] text-slate-400">
              {dateStr} {timeStr}
            </div>
          </div>
        </div>
        <div className="card-meta">
          {weekly.tradeType === "aio" ? "AIO" : "CCT"} • Daily:{" "}
          {daily.tradeType === "aio" ? "AIO" : "CCT"}
        </div>
        <div className="space-y-2 text-[11px] text-slate-300">
        <div className="flex items-center gap-2">
          <span className="font-medium text-slate-200">Weekly:</span>
          <span className="text-slate-400">
            {weekly.bigStructure} / {weekly.smallStructure}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-medium text-slate-200">Daily:</span>
          <span className="text-slate-400">
            {daily.tradeType === "aio"
              ? daily.aioPosition || "—"
              : daily.cctPosition || "—"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-medium text-slate-200">Entry TFs:</span>
          <span className="text-emerald-300">
            {activeTfs.length > 0
              ? activeTfs.map((tf) => tf.toUpperCase()).join(", ")
              : "None"}
          </span>
        </div>
        {hasImages && (
          <div className="flex items-center gap-2 pt-1">
            <span className="text-emerald-400">📷 Has images</span>
          </div>
        )}
        </div>
        
        {/* Trade Result Display */}
        {tradeResult && (
          <div className={`mt-3 rounded-lg border p-2.5 ${
            isWin 
              ? "border-emerald-500/40 bg-emerald-500/5" 
              : "border-red-500/40 bg-red-500/5"
          }`}>
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <div className="flex items-center gap-1.5">
                <span className={`font-semibold uppercase tracking-wider ${
                  isWin ? "text-emerald-300" : "text-red-300"
                }`}>
                  {isWin ? "✓ Win" : "✗ Loss"}
                </span>
              </div>
              <div className="flex items-center gap-3 text-slate-300">
                {tradeResult.riskAmount !== undefined && (
                  <div className="flex items-center gap-1">
                    <span className="text-slate-400">Risk:</span>
                    <span className="font-medium">${tradeResult.riskAmount.toFixed(2)}</span>
                  </div>
                )}
                {tradeResult.profitLoss !== undefined && (
                  <div className={`flex items-center gap-1 font-semibold ${
                    tradeResult.profitLoss >= 0 ? "text-emerald-300" : "text-red-300"
                  }`}>
                    <span>{tradeResult.profitLoss >= 0 ? "+" : "-"}</span>
                    <span>${Math.abs(tradeResult.profitLoss).toFixed(2)}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
        
        <div className={`mt-3 flex items-center gap-1.5 text-[10px] ${
          isWin ? "text-emerald-400" : isLoss ? "text-red-400" : "text-emerald-400"
        } opacity-0 transition-opacity group-hover:opacity-100`}>
          Click to view full details →
        </div>
      </button>
    </div>
  );
}

function SubmissionDetail({
  submission,
  onClose,
  onUpdate
}: {
  submission: Submission;
  onClose: () => void;
  onUpdate?: () => void;
}) {
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (lightboxImage) {
          setLightboxImage(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [onClose, lightboxImage]);
  const state = submission.data;
  const isBullish = state.weeklyBias === "bullish";
  const weekly = isBullish ? state.weeklyBullish : state.weeklyBearish;
  const daily = isBullish ? state.dailyBullish : state.dailyBearish;
  const entry = isBullish ? state.entryBullish : state.entryBearish;

  const timeframes = ["4h", "2h", "1h", "30m", "15m"] as const;

  const tfLabel = (tf: (typeof timeframes)[number]) =>
    tf === "30m" || tf === "15m" ? tf : tf.toUpperCase();

  const activeTfs = timeframes.filter((tf) => {
    const key =
      (isBullish ? "bull" : "bear") +
      (tf === "30m" || tf === "15m" ? tf : `${tf}`);
    const typedKey = key as keyof typeof entry;
    return entry[typedKey] === true;
  });

  const inactiveTfs = timeframes.filter((tf) => {
    const key =
      (isBullish ? "bull" : "bear") +
      (tf === "30m" || tf === "15m" ? tf : `${tf}`);
    const typedKey = key as keyof typeof entry;
    return entry[typedKey] === false;
  });

  const hlTfs = [
    (isBullish ? (entry as EntryBullish).cleanHl1h : (entry as EntryBearish).cleanLh1h) ? "1H" : null,
    (isBullish ? (entry as EntryBullish).cleanHl2h : (entry as EntryBearish).cleanLh2h) ? "2H" : null
  ].filter(Boolean);

  const engulfTfs = [
    (isBullish ? (entry as EntryBullish).engulfHl1h : (entry as EntryBearish).engulfLh1h) ? "1H" : null,
    (isBullish ? (entry as EntryBullish).engulfHl2h : (entry as EntryBearish).engulfLh2h) ? "2H" : null
  ].filter(Boolean);

  const date = new Date(submission.timestamp);
  const dateStr = date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric"
  });
  const timeStr = date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit"
  });

  const [riskAmount, setRiskAmount] = useState<string>(
    submission.tradeResult?.riskAmount?.toString() || ""
  );
  const [profitLoss, setProfitLoss] = useState<string>(
    submission.tradeResult?.profitLoss?.toString() || ""
  );
  const [status, setStatus] = useState<"win" | "loss" | undefined>(
    submission.tradeResult?.status
  );

  // Sync state when submission prop changes (e.g., after saving)
  useEffect(() => {
    setRiskAmount(submission.tradeResult?.riskAmount?.toString() || "");
    // For losses, show absolute value in input (user enters positive, we save as negative)
    const profitLossValue = submission.tradeResult?.profitLoss;
    if (profitLossValue !== undefined) {
      // Display absolute value in input field
      setProfitLoss(Math.abs(profitLossValue).toString());
    } else {
      setProfitLoss("");
    }
    setStatus(submission.tradeResult?.status);
  }, [submission.id, submission.tradeResult]);

  const handleSaveTradeResult = () => {
    const risk = parseFloat(riskAmount) || 0;
    let profit = parseFloat(profitLoss) || 0;
    
    if (!status) {
      alert("Please select Win or Loss");
      return;
    }
    
    if (risk <= 0) {
      alert("Please enter a valid risk amount");
      return;
    }
    
    // For losses: if profitLoss is entered, use it (should be negative or will be made negative)
    // If not entered, use negative risk amount
    if (status === "loss") {
      if (profitLoss && profit !== 0) {
        // User entered a value, ensure it's negative
        profit = Math.abs(profit) * -1;
      } else {
        // No value entered, use risk amount as loss
        profit = -risk;
      }
    }
    
    // Calculate the net change: profit/loss amount
    const netChange = profit;
    
    // Update account balance
    updateAccountBalance(netChange);
    
    // Save trade result to submission (save the actual profit/loss value)
    updateSubmissionTradeResult(submission.id, {
      status,
      riskAmount: risk,
      profitLoss: profit
    });
    
    // Trigger events to update balance on other pages
    window.dispatchEvent(new Event("storage"));
    window.dispatchEvent(new CustomEvent("accountBalanceUpdate"));
    
    // Refresh submissions if callback provided (this will trigger re-render with updated data)
    if (onUpdate) {
      onUpdate();
    }
    
    alert(`Trade result saved! ${profit >= 0 ? `+$${profit.toFixed(2)}` : `$${profit.toFixed(2)}`} ${profit >= 0 ? "added to" : "subtracted from"} account balance.`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative max-h-[90vh] w-full max-w-6xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-950 p-6 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full border border-slate-600 bg-slate-900/80 p-2 text-slate-400 transition-colors hover:border-slate-500 hover:text-slate-200"
        >
          <svg
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>

        <div className="mb-6 space-y-1">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/80 px-3 py-1 text-[11px] tracking-[0.16em] uppercase text-slate-300">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isBullish ? "bg-emerald-400" : "bg-red-400"
              } shadow-[0_0_0_4px_rgba(16,185,129,0.25)]`}
            />
            Submission Details
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-50">
            {isBullish ? "Bullish" : "Bearish"} Trading Checklist
          </h2>
          <p className="text-xs text-slate-400">
            Submitted on {dateStr} at {timeStr}
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <section className="card">
              <div className="card-header">
                <div className="card-title">
                  <span className="card-pill" />
                  Weekly Overview
                </div>
                <div className="card-meta">
                  {weekly.tradeType === "aio" ? "AIO" : "CCT"} trade
                </div>
              </div>
              <div className="space-y-2 text-[11px] text-slate-200 md:text-xs">
                <p>
                  Weekly is{" "}
                  <span className="font-semibold text-emerald-300">
                    {isBullish ? "Bullish" : "Bearish"}
                  </span>{" "}
                  with a{" "}
                  <span className="font-semibold">
                    {weekly.tradeType === "aio" ? "AIO" : "CCT"} trade
                  </span>
                  .
                </p>
                <p>
                  Big structure:{" "}
                  <span className="font-medium text-slate-100">
                    {weekly.bigStructure}
                  </span>{" "}
                  | Small structure:{" "}
                  <span className="font-medium text-slate-100">
                    {weekly.smallStructure}
                  </span>
                  .
                </p>
                {weekly.tradeType === "aio" ? (
                  <p>
                    AIO target is {" "}
                    <span className="font-medium">
                      {isBullish
                        ? (weekly as WeeklyBullishStructure).aioTargetNearDoubleTop
                          ? "near the Weekly Double Top"
                          : (weekly as WeeklyBullishStructure).aioTargetNearDoubleTop === false
                          ? "not near the Weekly Double Top"
                          : "not specified"
                        : (weekly as WeeklyBearishStructure).aioTargetNearDoubleBottom
                        ? "near the Weekly Double Bottom"
                        : (weekly as WeeklyBearishStructure).aioTargetNearDoubleBottom === false
                        ? "not near the Weekly Double Bottom"
                        : "not specified"}
                    </span>
                    .
                  </p>
                ) : (
                  <p>
                    CCT price is{" "}
                    <span className="font-medium">
                      {isBullish
                        ? (weekly as WeeklyBullishStructure).cctNearDailyDoubleBottomOrPrev
                          ? "near Daily Double Bottom or previous structure"
                          : (weekly as WeeklyBullishStructure).cctNearDailyDoubleBottomOrPrev === false
                          ? "not near Daily Double Bottom or previous structure"
                          : "not specified"
                        : (weekly as WeeklyBearishStructure).cctNearDailyDoubleTopOrPrev
                        ? "near Daily Double Top or previous structure"
                        : (weekly as WeeklyBearishStructure).cctNearDailyDoubleTopOrPrev === false
                        ? "not near Daily Double Top or previous structure"
                        : "not specified"}
                    </span>
                    .
                  </p>
                )}
              </div>
            </section>

            <section className="card">
              <div className="card-header">
                <div className="card-title">
                  <span className="card-pill" />
                  Daily Position
                </div>
                <div className="card-meta">
                  {daily.tradeType === "aio" ? "AIO" : "CCT"} daily view
                </div>
              </div>
              <div className="space-y-2 text-[11px] text-slate-200 md:text-xs">
                <p>
                  Daily trade type:{" "}
                  <span className="font-semibold">
                    {daily.tradeType === "aio" ? "AIO" : "CCT"}
                  </span>
                  .
                </p>
                <p>
                  Daily price sits{" "}
                  <span className="font-semibold">
                    {daily.tradeType === "aio"
                      ? daily.aioPosition
                      : daily.cctPosition}
                  </span>{" "}
                  relative to the higher timeframe structure.
                </p>
              </div>
            </section>

            <section className="card">
              <div className="card-header">
                <div className="card-title">
                  <span className="card-pill" />
                  Entry Confirmations
                </div>
                <div className="card-meta">Intraday alignment & 15m signal</div>
              </div>
              <div className="space-y-3 text-[11px] text-slate-200 md:text-xs">
                <div>
                  <div className="section-label">
                    {isBullish
                      ? "Bullish intraday structure"
                      : "Bearish intraday structure"}
                  </div>
                  <p>
                    Supporting timeframes:{" "}
                    {activeTfs.length ? (
                      <span className="font-semibold text-emerald-300">
                        {activeTfs.map(tfLabel).join(", ")}
                      </span>
                    ) : (
                      <span className="text-slate-400">none selected</span>
                    )}
                    .
                  </p>
                  {inactiveTfs.length > 0 && (
                    <p className="text-slate-400">
                      Not aligned:{" "}
                      <span className="font-medium">
                        {inactiveTfs.map(tfLabel).join(", ")}
                      </span>
                      .
                    </p>
                  )}
                </div>

                <div>
                  <div className="section-label">
                    Clean {isBullish ? "HL" : "LH"} &amp; engulfing
                  </div>
                  <p>
                    Clean {isBullish ? "HL" : "LH"} on:{" "}
                    {hlTfs.length ? (
                      <span className="font-semibold">{hlTfs.join(", ")}</span>
                    ) : (
                      <span className="text-slate-400">none</span>
                    )}
                    .
                  </p>
                  <p>
                    Engulfing at {isBullish ? "HL" : "LH"} on:{" "}
                    {engulfTfs.length ? (
                      <span className="font-semibold">
                        {engulfTfs.join(", ")}
                      </span>
                    ) : (
                      <span className="text-slate-400">none</span>
                    )}
                    .
                  </p>
                </div>

                <div>
                  <div className="section-label">15m confirmation</div>
                  <p>
                    15m engulfing{" "}
                    {isBullish
                      ? state.entryBullish.confirm15mBullish === true
                        ? "confirms bullish continuation."
                        : state.entryBullish.confirm15mBullish === false
                        ? "does not confirm bullish continuation."
                        : "confirmation not specified."
                      : state.entryBearish.confirm15mBearish === true
                      ? "confirms bearish continuation."
                      : state.entryBearish.confirm15mBearish === false
                      ? "does not confirm bearish continuation."
                      : "confirmation not specified."}
                  </p>
                </div>
              </div>
            </section>
          </div>

          <div className="space-y-4">
            <section className="card">
              <div className="card-header">
                <div className="card-title">
                  <span className="card-pill" />
                  Uploaded Images
                </div>
                <div className="card-meta">From localStorage (base64)</div>
              </div>
              <div className="space-y-3 text-[11px] text-slate-300">
                <div>
                  <div className="section-label">Weekly chart image</div>
                  <div className="image-preview">
                    {state.images.weeklyChart ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={state.images.weeklyChart}
                        alt="Weekly chart"
                        onClick={() => setLightboxImage(state.images.weeklyChart || null)}
                        className="cursor-pointer hover:opacity-80 transition-opacity"
                      />
                    ) : (
                      <span className="text-slate-500">
                        No weekly image saved
                      </span>
                    )}
                  </div>
                </div>
                <div>
                  <div className="section-label">Daily chart image</div>
                  <div className="image-preview">
                    {state.images.dailyChart ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img 
                        src={state.images.dailyChart} 
                        alt="Daily chart"
                        onClick={() => setLightboxImage(state.images.dailyChart || null)}
                        className="cursor-pointer hover:opacity-80 transition-opacity"
                      />
                    ) : (
                      <span className="text-slate-500">No daily image saved</span>
                    )}
                  </div>
                </div>
                <div>
                  <div className="section-label">Entry chart screenshot</div>
                  <div className="image-preview">
                    {state.images.entryChart ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={state.images.entryChart}
                        alt="Entry chart"
                        onClick={() => setLightboxImage(state.images.entryChart || null)}
                        className="cursor-pointer hover:opacity-80 transition-opacity"
                      />
                    ) : (
                      <span className="text-slate-500">
                        No entry image saved
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </section>

            <section className="card">
              <div className="card-header">
                <div className="card-title">
                  <span className="card-pill" />
                  Quick Tags
                </div>
                <div className="card-meta">Session labels</div>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[10px]">
                <span className="chip chip-positive">
                  {isBullish ? "Bullish bias" : "Bearish bias"}
                </span>
                <span className="chip chip-neutral">
                  Weekly {weekly.tradeType === "aio" ? "AIO" : "CCT"} trade
                </span>
                {hlTfs.length > 0 && (
                  <span className="chip chip-positive">
                    Clean {isBullish ? "HL" : "LH"} on {hlTfs.join(", ")}
                  </span>
                )}
                {engulfTfs.length > 0 && (
                  <span className="chip chip-positive">
                    Engulfing at {isBullish ? "HL" : "LH"} on{" "}
                    {engulfTfs.join(", ")}
                  </span>
                )}
                {activeTfs.length >= 3 && (
                  <span className="chip chip-positive">
                    Multi‑TF alignment ({activeTfs.length})
                  </span>
                )}
              </div>
            </section>
          </div>
        </div>

        {/* Trading Result Section */}
        <section className="card border-2 border-emerald-500/30 bg-emerald-500/5 mt-6">
          <div className="card-header">
            <div className="card-title">
              <span className="card-pill bg-emerald-400" />
              Trade Result
            </div>
            <div className="card-meta">Record win or loss</div>
          </div>
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="field-label">Amount Risked ($)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={riskAmount}
                  onChange={(e) => setRiskAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-full border border-slate-700 bg-slate-950/90 px-4 py-2 text-sm text-slate-100 outline-none focus:border-emerald-500/80 focus:ring-0"
                />
              </div>
              <div className="space-y-2">
                <label className="field-label">Profit/Loss ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={profitLoss}
                  onChange={(e) => setProfitLoss(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-full border border-slate-700 bg-slate-950/90 px-4 py-2 text-sm text-slate-100 outline-none focus:border-emerald-500/80 focus:ring-0"
                />
                <p className="field-hint">
                  {status === "win" 
                    ? "Enter profit amount (will be added to account)"
                    : status === "loss"
                    ? "Enter loss amount (will be subtracted from account, shown as negative)"
                    : "Enter profit amount for wins, loss amount for losses"}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label className="field-label">Trade Outcome</label>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStatus("win")}
                  className={`flex-1 rounded-full border-2 px-4 py-3 text-sm font-semibold transition-all ${
                    status === "win"
                      ? "border-emerald-500 bg-emerald-500/20 text-emerald-100 shadow-lg shadow-emerald-500/20"
                      : "border-slate-600 bg-slate-900/80 text-slate-400 hover:border-emerald-500/50 hover:text-slate-200"
                  }`}
                >
                  ✓ Win
                </button>
                <button
                  type="button"
                  onClick={() => setStatus("loss")}
                  className={`flex-1 rounded-full border-2 px-4 py-3 text-sm font-semibold transition-all ${
                    status === "loss"
                      ? "border-red-500 bg-red-500/20 text-red-100 shadow-lg shadow-red-500/20"
                      : "border-slate-600 bg-slate-900/80 text-slate-400 hover:border-red-500/50 hover:text-slate-200"
                  }`}
                >
                  ✗ Loss
                </button>
              </div>
            </div>

            {submission.tradeResult && (
              <div className="rounded-lg border border-slate-700 bg-slate-900/50 p-3 text-xs">
                <div className="section-label">Current Trade Result</div>
                <div className="space-y-1 text-slate-300">
                  <div>
                    Status:{" "}
                    <span
                      className={`font-semibold ${
                        submission.tradeResult.status === "win"
                          ? "text-emerald-300"
                          : "text-red-300"
                      }`}
                    >
                      {submission.tradeResult.status === "win" ? "Win" : "Loss"}
                    </span>
                  </div>
                  <div>
                    Risk Amount:{" "}
                    <span className="font-medium">
                      ${submission.tradeResult.riskAmount?.toFixed(2) || "0.00"}
                    </span>
                  </div>
                  {submission.tradeResult.profitLoss !== undefined && (
                    <div>
                      Profit/Loss:{" "}
                      <span
                        className={`font-medium ${
                          submission.tradeResult.profitLoss >= 0
                            ? "text-emerald-300"
                            : "text-red-300"
                        }`}
                      >
                        {submission.tradeResult.profitLoss >= 0 ? "+" : "-"}
                        ${Math.abs(submission.tradeResult.profitLoss).toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleSaveTradeResult}
              disabled={!status || !riskAmount || parseFloat(riskAmount) <= 0}
              className="w-full rounded-full border-2 border-emerald-500 bg-emerald-500/20 px-6 py-3 text-sm font-semibold text-emerald-100 transition-all hover:border-emerald-400 hover:bg-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/20 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-emerald-500 disabled:hover:bg-emerald-500/20"
            >
              Save Trade Result
            </button>
          </div>
        </section>
      </div>

      {/* Image Lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setLightboxImage(null)}
        >
          <button
            onClick={() => setLightboxImage(null)}
            className="absolute right-4 top-4 rounded-full border border-slate-600 bg-slate-900/80 p-2 text-slate-400 transition-colors hover:border-slate-500 hover:text-slate-200"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxImage}
            alt="Full size preview"
            className="max-h-[90vh] max-w-[90vw] object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}

export default function ResultPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const refreshSubmissions = React.useCallback(() => {
    const loaded = loadSubmissions();
    console.log("Refreshing submissions:", loaded.length, loaded);
    setSubmissions(loaded);
    setRefreshKey((prev) => prev + 1); // Force re-render of selected submission
  }, []);

  useEffect(() => {
    refreshSubmissions();
    setHydrated(true);
  }, [refreshSubmissions]);
  
  // Refresh submissions when page becomes visible (in case user navigates back)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refreshSubmissions();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [refreshSubmissions]);
  
  // Also refresh on focus (when user comes back to tab)
  useEffect(() => {
    const handleFocus = () => {
      refreshSubmissions();
    };
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [refreshSubmissions]);

  if (!hydrated) {
    return (
      <main className="min-h-screen flex items-center justify-center text-xs text-slate-400">
        Loading submissions…
      </main>
    );
  }

  const selectedSubmission =
    selectedId ? getSubmissionById(selectedId) : null;

  return (
    <main className="min-h-screen px-4 py-6 md:px-6 lg:px-10 lg:py-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-4">
        <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/80 px-3 py-1 text-[11px] tracking-[0.16em] uppercase text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_0_4px_rgba(16,185,129,0.25)]" />
              Submission History
            </div>
            <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-slate-50 md:text-2xl">
              <span className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-emerald-400 to-emerald-600 bg-clip-text text-transparent">
                Set and Relax
              </span>
              <span className="text-slate-400">•</span>
              <span className="text-slate-300">All Trading Checklists</span>
            </h1>
            <p className="max-w-xl text-xs text-slate-400">
              View all your submitted trading checklists. Click on any card to see
              full details.
            </p>
          </div>
          <div className="space-y-2 text-right text-[11px] text-slate-400">
            <div>
              Total submissions:{" "}
              <span className="font-medium text-emerald-300">
                {submissions.length}
              </span>
            </div>
            <div className="flex items-center justify-end gap-2 flex-wrap">
              <button
                onClick={() => {
                  if (confirm("Are you sure you want to delete ALL cards and reset account balance? This cannot be undone.")) {
                    deleteAllSubmissions();
                    window.dispatchEvent(new CustomEvent("accountBalanceUpdate"));
                    refreshSubmissions();
                    alert("All cards deleted and account balance reset.");
                  }
                }}
                className="inline-flex items-center justify-center rounded-full border border-red-500/50 bg-red-500/10 px-3 py-1.5 text-[11px] font-medium text-red-300 hover:border-red-500/70 hover:bg-red-500/20"
              >
                🗑️ Delete All
              </button>
              <button
                onClick={refreshSubmissions}
                className="inline-flex items-center justify-center rounded-full border border-slate-600 bg-slate-900/80 px-3 py-1.5 text-[11px] font-medium text-slate-100 hover:border-emerald-500/70 hover:bg-slate-900"
              >
                🔄 Refresh
              </button>
              <Link
                href="/"
                className="inline-flex items-center justify-center rounded-full border border-slate-600 bg-slate-900/80 px-3 py-1.5 text-[11px] font-medium text-slate-100 hover:border-emerald-500/70 hover:bg-slate-900"
              >
                Back to checklist
              </Link>
            </div>
          </div>
        </header>

        {submissions.length === 0 ? (
          <section className="card text-sm text-slate-300">
            <p>No submissions found.</p>
            <p className="mt-1 text-xs text-slate-400">
              Fill out the checklist on the main page and submit it to see your
              trading plans here. All data is stored only in your local browser
              (localStorage).
            </p>
          </section>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {submissions.map((submission) => (
              <SubmissionCard
                key={submission.id}
                submission={submission}
                onClick={() => setSelectedId(submission.id)}
                onDelete={(e) => {
                  e.stopPropagation();
                  if (confirm("Are you sure you want to delete this card? The account balance will be adjusted accordingly.")) {
                    deleteSubmission(submission.id);
                    window.dispatchEvent(new CustomEvent("accountBalanceUpdate"));
                    refreshSubmissions();
                    if (selectedId === submission.id) {
                      setSelectedId(null);
                    }
                  }
                }}
              />
            ))}
          </div>
        )}
      </div>

      {selectedSubmission && (
        <SubmissionDetail
          key={`${selectedSubmission.id}-${refreshKey}`}
          submission={selectedSubmission}
          onClose={() => setSelectedId(null)}
          onUpdate={refreshSubmissions}
        />
      )}
    </main>
  );
}
