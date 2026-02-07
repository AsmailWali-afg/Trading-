import { useEffect, useState } from "react";
import {
  ChecklistState,
  DEFAULT_STATE,
  STORAGE_KEY,
  SUBMISSIONS_KEY,
  ACCOUNT_BALANCE_KEY,
  Submission,
  WeeklyBias,
  TradeType,
  TradeResult
} from "./types";

const isBrowser = typeof window !== "undefined";

function loadFromStorage(): ChecklistState {
  if (!isBrowser) return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as ChecklistState;
    return {
      ...DEFAULT_STATE,
      ...parsed
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveToStorage(state: ChecklistState) {
  if (!isBrowser) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function useChecklistState() {
  const [state, setState] = useState<ChecklistState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const loaded = loadFromStorage();
    setState(loaded);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveToStorage(state);
  }, [state, hydrated]);

  const setWeeklyBias = (bias: WeeklyBias) =>
    setState((prev) => ({
      ...prev,
      weeklyBias: bias
    }));

  const setWeeklyTradeType = (bias: WeeklyBias, tradeType: TradeType) =>
    setState((prev) => ({
      ...prev,
      weeklyBullish:
        bias === "bullish" ? { ...prev.weeklyBullish, tradeType } : prev.weeklyBullish,
      weeklyBearish:
        bias === "bearish" ? { ...prev.weeklyBearish, tradeType } : prev.weeklyBearish
    }));

  const clearState = () => {
    setState(DEFAULT_STATE);
    saveToStorage(DEFAULT_STATE);
  };

  return {
    state,
    setState,
    setWeeklyBias,
    setWeeklyTradeType,
    clearState,
    hydrated
  };
}

export function loadChecklistOnce(): ChecklistState | null {
  return loadFromStorage();
}

export function loadSubmissions(): Submission[] {
  if (!isBrowser) return [];
  try {
    const raw = window.localStorage.getItem(SUBMISSIONS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Submission[];
  } catch {
    return [];
  }
}

export function saveSubmissions(submissions: Submission[]) {
  if (!isBrowser) return;
  try {
    const jsonString = JSON.stringify(submissions);
    const sizeInMB = new Blob([jsonString]).size / (1024 * 1024);
    
    // Check if data is too large (localStorage limit is usually 5-10MB)
    if (sizeInMB > 8) {
      throw new Error(`Data too large (${sizeInMB.toFixed(2)}MB). Please reduce image sizes or remove some submissions.`);
    }
    
    window.localStorage.setItem(SUBMISSIONS_KEY, jsonString);
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error("Failed to save submissions to localStorage. Data may be too large.");
  }
}

export function addSubmission(state: ChecklistState): Submission {
  if (!isBrowser) {
    console.error("addSubmission: Not in browser environment");
    throw new Error("Cannot add submission outside browser");
  }
  
  const submission: Submission = {
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    timestamp: Date.now(),
    data: JSON.parse(JSON.stringify(state)) // deep copy
  };
  
  const existing = loadSubmissions();
  const updated = [submission, ...existing]; // newest first
  
  console.log("Adding submission:", {
    id: submission.id,
    timestamp: new Date(submission.timestamp).toISOString(),
    existingCount: existing.length,
    newCount: updated.length
  });
  
  saveSubmissions(updated);
  
  // Verify it was saved
  const verify = loadSubmissions();
  console.log("Verification - submissions in storage:", verify.length);
  
  return submission;
}

export function getSubmissionById(id: string): Submission | null {
  const submissions = loadSubmissions();
  return submissions.find((s) => s.id === id) || null;
}

export function updateSubmissionTradeResult(
  submissionId: string,
  tradeResult: TradeResult
): boolean {
  if (!isBrowser) return false;
  try {
    const submissions = loadSubmissions();
    const index = submissions.findIndex((s) => s.id === submissionId);
    if (index === -1) return false;
    
    submissions[index] = {
      ...submissions[index],
      tradeResult
    };
    
    saveSubmissions(submissions);
    return true;
  } catch {
    return false;
  }
}

export function getAccountBalance(): number {
  if (!isBrowser) return 0;
  try {
    const raw = window.localStorage.getItem(ACCOUNT_BALANCE_KEY);
    if (!raw) return 0;
    const balance = parseFloat(raw);
    return isNaN(balance) ? 0 : balance;
  } catch {
    return 0;
  }
}

export function setAccountBalance(balance: number): void {
  if (!isBrowser) return;
  try {
    window.localStorage.setItem(ACCOUNT_BALANCE_KEY, balance.toString());
  } catch {
    // ignore
  }
}

export function updateAccountBalance(amount: number): number {
  const currentBalance = getAccountBalance();
  const newBalance = currentBalance + amount;
  setAccountBalance(newBalance);
  return newBalance;
}

export function deleteSubmission(submissionId: string): boolean {
  if (!isBrowser) return false;
  try {
    const submissions = loadSubmissions();
    const submission = submissions.find((s) => s.id === submissionId);
    
    if (!submission) return false;
    
    // If submission has a trade result, reverse the account balance change
    if (submission.tradeResult?.profitLoss !== undefined) {
      const profitLoss = submission.tradeResult.profitLoss;
      // Reverse the effect: if it was +100, subtract 100; if it was -50, add 50
      updateAccountBalance(-profitLoss);
    }
    
    // Remove submission
    const updated = submissions.filter((s) => s.id !== submissionId);
    saveSubmissions(updated);
    return true;
  } catch {
    return false;
  }
}

export function deleteAllSubmissions(): boolean {
  if (!isBrowser) return false;
  try {
    saveSubmissions([]);
    setAccountBalance(0);
    return true;
  } catch {
    return false;
  }
}


