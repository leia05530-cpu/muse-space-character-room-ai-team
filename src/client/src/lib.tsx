import { useState, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ApiResponse } from "./api";
import { api } from "./api";

export type Data = ApiResponse<typeof api, "bootstrap">;
export type Rec = Data["records"][number];
export type ModuleId = "outfit" | "sns_post" | "gacha" | "team_task" | "team_compare" | "s3_object";
export type TabId = "room" | "team" | "spaces" | "diagnostics" | "s3" | "charm";

export const MODULES: { id: TabId; label: string; short: string; desc: string }[] = [
  { id: "room", label: "角色房间", short: "房间", desc: "陪伴角色、换装收藏、扭蛋打卡与私人灵感动态" },
  { id: "team", label: "AI 团队控制台", short: "团队", desc: "多模型任务卡记账与同一提示词对比（不存密钥）" },
  { id: "spaces", label: "空间管理", short: "空间", desc: "本空间六个模块的数据量只读盘点" },
  { id: "diagnostics", label: "系统诊断", short: "诊断", desc: "健康状态与模块数据量只读盘点" },
  { id: "s3", label: "S3 控制台", short: "S3", desc: "配置说明与对象手动登记（未连接状态）" },
  { id: "charm", label: "Charm 小应用", short: "小应用", desc: "番茄钟、抽签、决策骰子、字数统计" },
];

export function recData<T>(r: Rec): T {
  try { return JSON.parse(r.data) as T; } catch { return {} as T; }
}

export function moduleRecords(data: Data, module: ModuleId): Rec[] {
  return data.records.filter((r) => r.module === module);
}

export function todayStr(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function fmtDate(dateStr: string): string {
  if (!dateStr) return "";
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  const week = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][d.getDay()] ?? "";
  return `${d.getMonth() + 1}月${d.getDate()}日 ${week}`;
}

export function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["bootstrap"] });
}

/** Mutation that refreshes bootstrap data and surfaces a readable error string. */
export function useAct<TArgs, TRes>(
  fn: (args: TArgs) => Promise<TRes>,
  onDone?: (res: TRes) => void,
) {
  const invalidate = useInvalidate();
  const [error, setError] = useState("");
  const mut = useMutation({
    mutationFn: fn,
    onSuccess: (res) => { setError(""); invalidate(); onDone?.(res); },
    onError: (e) => setError(e instanceof Error ? e.message : "保存失败，请重试"),
  });
  return { ...mut, error, setError };
}

export function useSaveRecord(onDone?: () => void) {
  return useAct((args: Parameters<typeof api.saveRecord>[0]) => api.saveRecord(args), onDone);
}
export function useDeleteRecord() {
  return useAct((id: number) => api.deleteRecord({ id }));
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

export function CopyBtn({ text, label = "复制" }: { text: string; label?: string }) {
  const [state, setState] = useState("");
  return (
    <button
      type="button"
      className="rounded-md border border-[var(--border)] px-2.5 py-1 text-xs font-medium text-[var(--text)] active:bg-[var(--surface2)]"
      onClick={async () => {
        const ok = await copyText(text);
        setState(ok ? "已复制" : "复制失败，请长按选中");
        setTimeout(() => setState(""), 2000);
      }}
    >
      {state || label}
    </button>
  );
}

export function SectionTitle({ children, extra }: { children: ReactNode; extra?: ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3 border-b-2 border-[var(--ink)] pb-1.5">
      <h2 className="font-serif-cn text-lg font-bold tracking-wide">{children}</h2>
      {extra}
    </div>
  );
}

export function Chip({ children, tone = "dim" }: { children: ReactNode; tone?: "dim" | "accent" | "teal" | "danger" | "warn" }) {
  const colors: Record<string, string> = {
    dim: "border-[var(--border)] text-[var(--dim)]",
    accent: "border-[var(--accent)] text-[var(--accent)]",
    teal: "border-[var(--teal)] text-[var(--teal)]",
    danger: "border-[var(--danger)] text-[var(--danger)]",
    warn: "border-[var(--warn)] text-[var(--warn)]",
  };
  return (
    <span className={`inline-block rounded-full border px-2 py-0.5 text-[11px] leading-4 ${colors[tone]}`}>
      {children}
    </span>
  );
}

export function Empty({ text }: { text: string }) {
  return (
    <p className="rounded-lg border border-dashed border-[var(--border)] px-4 py-6 text-center text-sm text-[var(--dim)]">
      {text}
    </p>
  );
}

export function Labeled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-[var(--dim)]">{label}</span>
      {children}
    </label>
  );
}

export function PrimaryBtn({
  children, onClick, disabled,
}: { children: ReactNode; onClick?: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-50"
    >
      {children}
    </button>
  );
}

export function GhostBtn({
  children, onClick, disabled, danger,
}: { children: ReactNode; onClick?: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm disabled:opacity-50 ${danger ? "text-[var(--danger)]" : "text-[var(--text)]"}`}
    >
      {children}
    </button>
  );
}

export function ErrText({ error }: { error: string }) {
  if (!error) return null;
  return <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{error}</p>;
}
