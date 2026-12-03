import { useEffect, useState } from "react";
import { INITIAL_STATE } from "../data/careerData";
import { CareerOSState } from "../types";

const STORAGE_KEY = "careeros_student_state_v1";

export function useCareerOSState() {
  const [state, setState] = useState<CareerOSState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<CareerOSState>;
        return {
          ...INITIAL_STATE,
          ...parsed,
          profile: {
            ...INITIAL_STATE.profile,
            ...(parsed.profile ?? {}),
          },
        };
      }
    } catch {
      // Fallback to initial state if storage is unreadable
    }
    return INITIAL_STATE;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors cleanly
    }
  }, [state]);

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_STATE);
  };

  return { state, setState, resetDemoData };
}
