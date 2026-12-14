import { useState } from "preact/hooks";

type History = { past: string[]; present: string; future: string[] };

export function useMarkdownHistory(initial: string) {
  const [history, setHistory] = useState<History>({ past: [], present: initial, future: [] });
  return {
    markdown: history.present,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    resetMarkdown(present: string) {
      setHistory({ past: [], present, future: [] });
    },
    editMarkdown(present: string) {
      setHistory(previous => previous.present === present ? previous : {
        past: [...previous.past.slice(-49), previous.present],
        present,
        future: [],
      });
    },
    undo() {
      setHistory(previous => {
        const present = previous.past.at(-1);
        if (present === undefined) return previous;
        return { past: previous.past.slice(0, -1), present, future: [previous.present, ...previous.future] };
      });
    },
    redo() {
      setHistory(previous => {
        const [present, ...future] = previous.future;
        if (present === undefined) return previous;
        return { past: [...previous.past, previous.present], present, future };
      });
    },
  };
}
