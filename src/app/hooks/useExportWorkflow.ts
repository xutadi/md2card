import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { LayoutConfig, PagePlan } from "../../domain/document";

import { checkCards } from "../../export/check-cards";

export type ExportState = {
  status: "idle" | "running" | "done" | "error";
  message: string;
};

export type ExportPreflight = {
  status: "idle" | "checking" | "ready" | "error";
  message: string;
};

function safeFilename(title: string): string {
  return (
    title
      .replace(/[\\/:*?"<>|]/g, "-")
      .trim()
      .slice(0, 64) || "md2card-cards"
  );
}

function readCardNodes(
  pagePlan: PagePlan,
  cardRefs: { current: Record<string, HTMLElement | null> },
): HTMLElement[] {
  return pagePlan.pages
    .map((page) => cardRefs.current[page.id])
    .filter((card): card is HTMLElement => Boolean(card));
}

/** Keeps export readiness and PNG archive creation independent from the UI. */
export function useExportWorkflow({
  pagePlan,
  config,
  filename,
  cardRefs,
}: {
  pagePlan: PagePlan;
  config: LayoutConfig;
  filename: string;
  cardRefs: { current: Record<string, HTMLElement | null> };
}) {
  const [exportState, setExportState] = useState<ExportState>({
    status: "idle",
    message: "",
  });
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [prepared, setPrepared] = useState<{ files: File[]; pagePlan: PagePlan; config: LayoutConfig; filename: string }>();
  const busy = useRef(false);
  const shareSupported = window.isSecureContext && typeof navigator.share === "function" && typeof navigator.canShare === "function";
  const preparedFiles = prepared?.pagePlan === pagePlan && prepared.config === config && prepared.filename === filename
    ? prepared.files : undefined;
  const [exportPreflight, setExportPreflight] = useState<ExportPreflight>({
    status: "idle",
    message: "",
  });
  const exportHasErrors = useMemo(
    () => pagePlan.diagnostics.some((item) => item.level === "error"),
    [pagePlan.diagnostics],
  );
  const diagnosticWarningCount = useMemo(
    () => pagePlan.diagnostics.filter((item) => item.level === "warning").length,
    [pagePlan.diagnostics],
  );

  const inspectExportReadiness = async () => {
    setExportPreflight({
      status: "checking",
      message: "正在检查字体、图片和卡片边界…",
    });
    try {
      if (exportHasErrors)
        throw new Error("Markdown 存在解析错误，请先处理页面提示。");
      const cards = readCardNodes(pagePlan, cardRefs);
      if (!cards.length) throw new Error("卡片仍在生成，请稍后重试。");
      if (cards.length !== pagePlan.pages.length) throw new Error('分页尚未完成，请稍后重试。');
      await checkCards(cards);
      setExportPreflight({
        status: "ready",
        message: "字体、图片与卡片边界检查通过。",
      });
      return true;
    } catch (error) {
      setExportPreflight({
        status: "error",
        message:
          error instanceof Error ? error.message : `检查失败：${String(error)}`,
      });
      return false;
    }
  };

  useEffect(() => { if (exportDialogOpen) void inspectExportReadiness(); }, [pagePlan, config, exportDialogOpen]);

  const openExportDialog = () => {
    if (exportState.status !== "running")
      setExportState({ status: "idle", message: "" });
    setExportDialogOpen(true);
  };

  const closeExportDialog = () => {
    setPrepared(undefined);
    setExportDialogOpen(false);
  };

  const handleExport = async (destination: "zip" | "photos") => {
    if (busy.current) return;
    busy.current = true;
    try {
      if (!await inspectExportReadiness()) return;
      const cards = readCardNodes(pagePlan, cardRefs);
      setExportState({ status: "running", message: `正在生成 0 / ${cards.length} 张 PNG…` });
      const { renderCardFiles, downloadCardFiles } = await import("../../export/export-cards");
      const files = preparedFiles ?? await renderCardFiles({
        cards,
        pixelRatio: config.exportScale,
        onProgress: (completed, total) =>
          setExportState({ status: "running", message: `正在生成 ${completed} / ${total} 张 PNG…` }),
      });
      if (destination === "photos") {
        setPrepared({ files, pagePlan, config, filename });
        if (!navigator.canShare?.({ files })) {
          setExportState({ status: "error", message: "系统无法分享这批图片。可下载 ZIP 保存全部卡片。" });
          return;
        }
        setExportState({ status: "done", message: `已准备 ${files.length} 张 PNG。打开系统分享后，选择「存储图像」。` });
      } else {
        await downloadCardFiles(files, safeFilename(filename));
        setExportState({ status: "done", message: `已下载 ${files.length} 张 PNG 的 ZIP。` });
      }
    } catch (error) {
      setExportState({ status: "error", message: error instanceof Error ? error.message : `导出失败：${String(error)}` });
    } finally {
      busy.current = false;
    }
  };

  const sharePhotos = async () => {
    if (!preparedFiles) return;
    try {
      // Call from the button click, before awaiting anything that could consume user activation.
      await navigator.share({ files: preparedFiles });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setExportState({ status: "error", message: "未能打开系统分享。请重试，或下载 ZIP。" });
    }
  };

  return {
    diagnosticWarningCount,
    exportDialogOpen,
    exportHasErrors,
    exportPreflight,
    exportState,
    handleExport,
    inspectExportReadiness,
    openExportDialog,
    closeExportDialog,
    shareSupported,
    photosReady: Boolean(preparedFiles && navigator.canShare?.({ files: preparedFiles })),
    sharePhotos,
    setExportState,
  };
}
