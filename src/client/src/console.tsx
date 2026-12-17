import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import {
Chip, CopyBtn, Empty, ErrText, GhostBtn, Labeled, MODULES, PrimaryBtn, SectionTitle,
fmtDate, moduleRecords, recData, todayStr, useAct, useDeleteRecord, useSaveRecord,
type Data, type ModuleId, type TabId,
} from "./lib";

/* ---------------- AI 团队控制台 ---------------- */

const TEAM_MEMBERS = ["Gemini", "ChatGPT", "DeepSeek", "豆包", "Fal", "MiniMax", "Codex"];
interface TeamTaskData { member?: string; prompt?: string; result?: string}
interface CompareData { prompt?: string; results?: Record<string, string>}

export function TeamView({ data}: { data: Data}) {
const [form, setForm] = useState({ member: "ChatGPT", title: "", prompt: "", result: "", cost: ""});
const [comparePrompt, setComparePrompt] = useState("");
const [compareForm, setCompareForm] = useState({ member: "Gemini", text: ""});
const save = useSaveRecord(() => setForm({ member: "ChatGPT", title: "", prompt: "", result: "", cost: ""}));
const saveCompare = useSaveRecord();
const del = useDeleteRecord();
const tasks = moduleRecords(data, "team_task");
const compares = moduleRecords(data, "team_compare");
const totalCost = tasks.reduce((s, r) => s + (r.amount?? 0), 0);
const members = useMemo(() => {
const extra = tasks
.map((t) => recData<TeamTaskData>(t).member?? "")
.filter((m) => m &&!TEAM_MEMBERS.includes(m));
return [...TEAM_MEMBERS,...new Set(extra)];
}, [tasks]);

return (
<div className="space-y-6">
<section>
<SectionTitle>AI 团队控制台</SectionTitle>
<p className="text-sm leading-6 text-[var(--dim)]">
多模型任务卡记账与成果归档：你在各模型处跑完，把提示词与成果原文粘贴回来统一管理。
本空间不内置、不保存任何 API Key；成员一律「待连接」。
</p>
<div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
{members.map((m) => {
const mine = tasks.filter((t) => recData<TeamTaskData>(t).member === m);
return (
<div key={m} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
<p className="font-serif-cn font-bold">{m}</p>
<p className="mt-1"><Chip tone="warn">待连接</Chip></p>
<p className="mt-1 text-xs text-[var(--dim)]">任务 {mine.length} · 记账 ¥{mine.reduce((s, r) => s + (r.amount?? 0), 0).toFixed(2)}</p>
</div>
);
})}
<div className="rounded-lg border-2 border-[var(--ink)] bg-[var(--surface)] p-3">
<p className="font-serif-cn font-bold">总记账</p>
<p className="font-serif-cn mt-1 text-xl font-black text-[var(--accent)]">¥{totalCost.toFixed(2)}</p>
<p className="text-xs text-[var(--dim)]">{tasks.length} 张任务卡</p>
</div>
</div>
<details className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
<summary className="cursor-pointer text-sm font-medium">安全连接说明（需要接入时看）</summary>
<ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-[var(--dim)]">
<li>不要把 API Key 粘贴到本空间任何输入框，也不要写进代码或聊天记录。</li>
<li>真要接入时，走 Muse 的安全连接流程（连接器/保险库）单独授权，并给每个模型设额度上限。</li>
<li>在此之前，用任务卡手动记账：提示词、成果原文、花费都留档可查。</li>
</ul>
</details>
</section>

<section>
<SectionTitle>新建任务卡</SectionTitle>
<div className="grid grid-cols-1 gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 sm:grid-cols-2">
<input aria-label="执行成员" className="field" value={form.member} list="team-members"
onChange={(e) => setForm({...form, member: e.target.value})} placeholder="执行成员（可填自定义模型名）" />
<datalist id="team-members">
{members.map((m) => <option key={m} value={m} />)}
</datalist>
<input aria-label="任务标题" className="field" value={form.title}
onChange={(e) => setForm({...form, title: e.target.value})} placeholder="任务标题（必填）" />
<textarea aria-label="提示词原文" className="field sm:col-span-2" rows={2} value={form.prompt}
onChange={(e) => setForm({...form, prompt: e.target.value})} placeholder="发给模型的提示词原文" />
<textarea aria-label="成果原文" className="field sm:col-span-2" rows={3} value={form.result}
onChange={(e) => setForm({...form, result: e.target.value})} placeholder="模型返回的成果原文（粘贴）" />
<input aria-label="花费元" type="number" min={0} step="0.01" className="field" value={form.cost}
onChange={(e) => setForm({...form, cost: e.target.value})} placeholder="花费 ¥（可选）" />
<div className="flex items-center">
<PrimaryBtn disabled={save.isPending ||!form.title.trim() ||!form.member.trim()} onClick={() => save.mutate({
module: "team_task", title: form.title.trim(), status: form.result? "已完成": "待执行",
date: todayStr(), amount: form.cost? Number(form.cost): null,
data: JSON.stringify({ member: form.member.trim(), prompt: form.prompt, result: form.result}),
})}>保存任务卡</PrimaryBtn>
</div>
<ErrText error={save.error} />
</div>
{tasks.length === 0? <div className="mt-3"><Empty text="还没有任务卡。跑完一个模型，把成果粘贴回来记账归档。" /></div>: (
<ul className="mt-3 space-y-2">
{tasks.map((r) => {
const d = recData<TeamTaskData>(r);
return (
<li key={r.id} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
<div className="flex flex-wrap items-center gap-1.5">
<Chip tone="teal">{d.member}</Chip>
<Chip>{r.status}</Chip>
{r.amount!= null && <span className="text-xs text-[var(--dim)]">¥{r.amount.toFixed(2)}</span>}
<span className="text-xs text-[var(--dim)]">{fmtDate(r.date)}</span>
</div>
<p className="mt-1.5 text-sm font-semibold">{r.title}</p>
{d.prompt && <p className="mt-1 whitespace-pre-wrap rounded bg-[var(--surface2)] p-2 text-xs leading-5">提示词：{d.prompt}</p>}
{d.result && <p className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap text-sm leading-6">{d.result}</p>}
<div className="mt-2 flex gap-2">
{d.result && <CopyBtn text={d.result} label="复制成果" />}
<GhostBtn danger onClick={() => del.mutate(r.id)}>删除</GhostBtn>
</div>
</li>
);
})}
</ul>
)}
</section>

<section>
<SectionTitle>同一提示词 · 多模型对比</SectionTitle>
<div className="space-y-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
<textarea aria-label="对比提示词" className="field" rows={2} value={comparePrompt}
onChange={(e) => setComparePrompt(e.target.value)} placeholder="要对比的同一条提示词" />
<PrimaryBtn disabled={saveCompare.isPending ||!comparePrompt.trim()} onClick={() => {
saveCompare.mutate({
module: "team_compare", title: comparePrompt.trim().slice(0, 80), status: "对比中",
date: todayStr(), amount: null,
data: JSON.stringify({ prompt: comparePrompt.trim(), results: {}}),
}, { onSuccess: () => setComparePrompt("")});
}}>建对比表</PrimaryBtn>
<ErrText error={saveCompare.error} />
</div>
{compares.length === 0 && (
<div className="mt-3"><Empty text="还没有对比表。同一条提示词发给几个模型，把成果逐个录进来横向看。" /></div>
)}
{compares.map((r) => {
const d = recData<CompareData>(r);
const results = d.results?? {};
const rows = [...new Set([...members,...Object.keys(results)])];
return (
<div key={r.id} className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
<p className="text-sm"><strong>提示词：</strong>{d.prompt}</p>
<ul className="mt-2 divide-y divide-[var(--border)]">
{rows.map((m) => (
<li key={m} className="flex gap-3 py-2 text-sm">
<span className="w-24 shrink-0 font-medium">{m}</span>
<span className="whitespace-pre-wrap text-[var(--dim)]">{results[m] || "未录入"}</span>
</li>
))}
</ul>
<div className="mt-2 flex flex-wrap gap-2">
<input aria-label="录入成员" className="field w-32" value={compareForm.member} list="team-members"
onChange={(e) => setCompareForm({...compareForm, member: e.target.value})} />
<input aria-label="该模型成果" className="field min-w-40 flex-1" value={compareForm.text}
onChange={(e) => setCompareForm({...compareForm, text: e.target.value})} placeholder="粘贴该模型成果" />
<PrimaryBtn disabled={!compareForm.text.trim() ||!compareForm.member.trim()} onClick={() => {
saveCompare.mutate({
id: r.id, module: "team_compare", title: r.title, status: r.status, date: r.date, amount: null,
data: JSON.stringify({ prompt: d.prompt, results: {...results, [compareForm.member.trim()]: compareForm.text}}),
}, { onSuccess: () => setCompareForm({...compareForm, text: ""})});
}}>录入</PrimaryBtn>
<GhostBtn danger onClick={() => del.mutate(r.id)}>删除对比</GhostBtn>
</div>
</div>
);
})}
<ErrText error={del.error} />
</section>
</div>
);
}

/* ---------------- 空间管理 · 只读盘点 ---------------- */

const RECORD_MODULES: { module: ModuleId; name: string; tab: TabId}[] = [
{ module: "outfit", name: "衣橱造型", tab: "room"},
{ module: "sns_post", name: "私人灵感动态", tab: "room"},
{ module: "gacha", name: "扭蛋打卡", tab: "room"},
{ module: "team_task", name: "团队任务卡", tab: "team"},
{ module: "team_compare", name: "模型对比表", tab: "team"},
{ module: "s3_object", name: "S3 对象登记", tab: "s3"},
];

export function SpacesView({ data, go}: { data: Data; go: (t: TabId) => void}) {
const [msg, setMsg] = useState("");
const [profileForm, setProfileForm] = useState<null | { nickname: string; companionName: string; purpose: string}>(null);
const seed = useAct(() => api.seedExamples({}),
(res) => setMsg(res.added? `已载入 ${res.added} 条示例：数据，去各模块看看。`: "示例数据已经在了，没有重复载入。"));
const clear = useAct(() => api.clearExamples({}),
(res) => setMsg(res.removed? `已清空 ${res.removed} 条示例数据，你自己的内容不受影响。`: "没有找到示例数据。"));
const saveProfile = useAct(
(args: Parameters<typeof api.saveProfile>[0]) => api.saveProfile(args),
() => { setProfileForm(null); setMsg("资料已保存。");},
);
const exampleCount = data.records.filter((r) => r.title.startsWith("示例：")).length;
const form = profileForm?? data.profile;

return (
<div className="space-y-7">
<section>
<SectionTitle>空间管理 · 只读盘点</SectionTitle>
<div className="rounded-lg border-2 border-[var(--ink)] bg-[var(--surface)] p-3">
<p className="font-serif-cn font-bold">角色房间与 AI 团队（本空间）</p>
<p className="mt-1 text-sm text-[var(--dim)]">
六个模块：角色房间、AI 团队控制台、空间管理、系统诊断、S3 控制台、Charm 小应用。
任何人装到自己的 Muse 里填上自己的资料即可用；涉及账号密钥一律手动录入或自行连接。
</p>
<ul className="mt-2 divide-y divide-[var(--border)]">
{MODULES.map((m) => (
<li key={m.id} className="flex items-center gap-2 py-1.5 text-sm">
<span className="flex-1">
{m.label}
<span className="block text-xs text-[var(--dim)]">{m.desc}</span>
</span>
<button type="button" className="font-medium text-[var(--accent)] underline" onClick={() => go(m.id)}>打开</button>
</li>
))}
</ul>
</div>
<ul className="mt-3 divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--surface)]">
{RECORD_MODULES.map((r) => (
<li key={r.module} className="flex items-center gap-2 px-3 py-2 text-sm">
<span className="flex-1">{r.name}</span>
<span className="font-serif-cn font-bold">{moduleRecords(data, r.module).length}</span>
<button type="button" className="text-[var(--accent)] underline" onClick={() => go(r.tab)}>打开</button>
</li>
))}
</ul>
<p className="mt-3 text-sm leading-6 text-[var(--dim)]">
本面板只做盘点，不删除、不修改任何空间。空间之间不能直接互通数据，跨空间靠复制与手动转手。
</p>
</section>

<section>
<SectionTitle>我的资料</SectionTitle>
<div className="grid grid-cols-1 gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 sm:grid-cols-3">
<Labeled label="你的昵称">
<input aria-label="你的昵称" className="field" value={form.nickname}
onChange={(e) => setProfileForm({...form, nickname: e.target.value})} placeholder="例如：小林" />
</Labeled>
<Labeled label="陪伴角色名">
<input aria-label="陪伴角色名" className="field" value={form.companionName}
onChange={(e) => setProfileForm({...form, companionName: e.target.value})} placeholder="例如：小暖" />
</Labeled>
<Labeled label="主要用途">
<input aria-label="主要用途" className="field" value={form.purpose}
onChange={(e) => setProfileForm({...form, purpose: e.target.value})} placeholder="例如：记多模型成果与花费" />
</Labeled>
</div>
<div className="mt-2">
<PrimaryBtn disabled={saveProfile.isPending ||!profileForm}
onClick={() => profileForm && saveProfile.mutate(profileForm)}>保存资料</PrimaryBtn>
<ErrText error={saveProfile.error} />
</div>
</section>

<section>
<SectionTitle>示例数据</SectionTitle>
<p className="text-sm leading-6 text-[var(--dim)]">
新用户可以先载入标题以示例：开头的演示数据看懂各模块用法，看完一键清空。
{exampleCount > 0? `当前空间里有 ${exampleCount} 条示例条目。`: "当前空间里没有示例数据。"}
</p>
<div className="mt-2 flex flex-wrap gap-2">
<GhostBtn disabled={seed.isPending} onClick={() => seed.mutate(undefined)}>
{seed.isPending? "载入中…": "载入示例数据"}
</GhostBtn>
<GhostBtn danger disabled={clear.isPending} onClick={() => clear.mutate(undefined)}>
{clear.isPending? "清空中…": "一键清空示例"}
</GhostBtn>
</div>
{msg && <p className="mt-2 rounded-lg bg-[var(--surface2)] px-3 py-2 text-sm">{msg}</p>}
<ErrText error={seed.error || clear.error} />
</section>
</div>
);
}

/* ---------------- 系统诊断 · 只读 ---------------- */

export function DiagnosticsView({ data, go}: { data: Data; go: (t: TabId) => void}) {
const pendingTasks = moduleRecords(data, "team_task").filter((t) => t.status === "待执行").length;
const exampleCount = data.records.filter((r) => r.title.startsWith("示例：")).length;
const checkedToday = moduleRecords(data, "gacha").some((c) => c.date === todayStr());
const health: { label: string; ok: boolean; note: string}[] = [
{ label: "密钥与账号", ok: true, note: "本空间不存任何 API Key / token，外部账号一律待连接"},
{ label: "AI 团队成员", ok: true, note: "成员均为待连接状态，成果与花费靠任务卡手动记账"},
{ label: "S3 存储", ok: true, note: `未连接真实存储，已手动登记 ${moduleRecords(data, "s3_object").length} 个对象`},
{
label: "待执行任务卡", ok: pendingTasks === 0,
note: pendingTasks? `${pendingTasks} 张任务卡待执行，跑完记得把成果粘贴回来`: "没有待执行任务卡",
},
{ label: "今日扭蛋打卡", ok: checkedToday, note: checkedToday? "今天已打卡": "今天还没扭蛋，去角色房间扭一颗"},
{
label: "示例数据", ok: exampleCount === 0,
note: exampleCount? `空间里还有 ${exampleCount} 条示例：数据，可在空间管理页一键清空`: "没有示例数据残留",
},
{ label: "备份提醒", ok: true, note: "数据保存在本空间数据库；重要成果建议复制留档到你自己的文件里"},
];
return (
<div className="space-y-6">
<section>
<SectionTitle>系统诊断 · 只读</SectionTitle>
<p className="text-sm text-[var(--dim)]">只展示状态，不修改任何核心设置文件。</p>
<ul className="mt-3 space-y-2">
{health.map((h) => (
<li key={h.label} className="flex items-start gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
<span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${h.ok? "bg-[var(--teal)]": "bg-[var(--warn)]"}`} />
<div>
<p className="text-sm font-semibold">{h.label}</p>
<p className="text-sm text-[var(--dim)]">{h.note}</p>
</div>
</li>
))}
</ul>
</section>
<section>
<SectionTitle>模块数据量</SectionTitle>
<ul className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--surface)]">
{RECORD_MODULES.map((r) => (
<li key={r.module} className="flex items-center gap-2 px-3 py-2 text-sm">
<span className="flex-1">{r.name}</span>
<span className="font-serif-cn font-bold">{moduleRecords(data, r.module).length}</span>
<button type="button" className="text-[var(--accent)] underline" onClick={() => go(r.tab)}>打开</button>
</li>
))}
</ul>
</section>
</div>
);
}

/* ---------------- S3 控制台（说明 + 手动登记） ---------------- */

interface S3Data { bucket?: string; key?: string; size?: string; storageClass?: string; note?: string}

export function S3View({ data}: { data: Data}) {
const [form, setForm] = useState({ bucket: "", key: "", size: "", storageClass: "标准", note: ""});
const save = useSaveRecord(() => setForm({ bucket: "", key: "", size: "", storageClass: "标准", note: ""}));
const del = useDeleteRecord();
const items = moduleRecords(data, "s3_object");
return (
<div className="space-y-6">
<section>
<SectionTitle>S3 存储控制台</SectionTitle>
<div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 text-sm leading-6">
<p><Chip tone="warn">未连接</Chip> <span className="text-[var(--dim)]">本页只做配置说明与对象手动登记，不存任何 token、不连真实云存储。</span></p>
<ul className="mt-2 list-disc space-y-1 pl-5 text-[var(--dim)]">
<li>接入前先想清用途：备份素材、托管大文件，还是给空间做附件仓。</li>
<li>密钥只走 Muse 安全连接/保险库，绝不粘贴到本空间或写进代码。</li>
<li>给桶设最小权限（只读或限定前缀）、开版本控制与生命周期规则防误删。</li>
<li>在此之前，把重要对象登记在下方清单里，知道东西都在哪。</li>
</ul>
</div>
</section>
<section>
<SectionTitle>对象清单 · 手动登记</SectionTitle>
<div className="grid grid-cols-2 gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
<input aria-label="桶名" className="field" value={form.bucket}
onChange={(e) => setForm({...form, bucket: e.target.value})} placeholder="桶名 bucket" />
<input aria-label="对象键" className="field" value={form.key}
onChange={(e) => setForm({...form, key: e.target.value})} placeholder="对象键 key（必填）" />
<input aria-label="大小" className="field" value={form.size}
onChange={(e) => setForm({...form, size: e.target.value})} placeholder="大小，如 128 MB" />
<select aria-label="存储类别" className="field" value={form.storageClass}
onChange={(e) => setForm({...form, storageClass: e.target.value})}>
{["标准", "低频访问", "归档", "深度归档"].map((c) => <option key={c} value={c}>{c}</option>)}
</select>
<input aria-label="备注" className="field col-span-2" value={form.note}
onChange={(e) => setForm({...form, note: e.target.value})} placeholder="备注" />
<div className="col-span-2">
<PrimaryBtn disabled={save.isPending ||!form.key.trim()} onClick={() => save.mutate({
module: "s3_object", title: form.key.trim(), status: "", date: todayStr(), amount: null,
data: JSON.stringify(form),
})}>登记对象</PrimaryBtn>
<ErrText error={save.error} />
</div>
</div>
{items.length === 0? <div className="mt-3"><Empty text="还没有登记对象。示例：桶名 my-backup，对象键 videos/2026-12/final.mp4。" /></div>: (
<ul className="mt-3 divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--surface)]">
{items.map((r) => {
const d = recData<S3Data>(r);
return (
<li key={r.id} className="flex items-center gap-2 px-3 py-2.5 text-sm">
<div className="flex-1">
<p className="font-mono text-[13px] font-semibold">{d.bucket? `${d.bucket}/`: ""}{r.title}</p>
<p className="text-xs text-[var(--dim)]">{[d.size, d.storageClass, d.note].filter(Boolean).join(" · ")}</p>
</div>
<GhostBtn danger onClick={() => del.mutate(r.id)}>删除</GhostBtn>
</li>
);
})}
</ul>
)}
<ErrText error={del.error} />
</section>
</div>
);
}

/* ---------------- Charm 小应用 ---------------- */

export function CharmView({ data}: { data: Data}) {
const [seconds, setSeconds] = useState(25 * 60);
const [running, setRunning] = useState(false);
const [drawn, setDrawn] = useState("");
const [dice, setDice] = useState("");
const [text, setText] = useState("");
useEffect(() => {
if (!running) return;
const t = setInterval(() => setSeconds((s) => {
if (s <= 1) { setRunning(false); return 0;}
return s - 1;
}), 1000);
return () => clearInterval(t);
}, [running]);
const pool = [
...moduleRecords(data, "team_task").filter((t) => t.status === "待执行").map((t) => t.title),
...moduleRecords(data, "sns_post").map((p) => p.title),
];
const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
const ss = String(seconds % 60).padStart(2, "0");
return (
<div className="space-y-6">
<section>
<SectionTitle>Charm 小应用区</SectionTitle>
<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
<div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-center">
<p className="text-sm font-semibold">番茄钟</p>
<p className="font-serif-cn my-2 text-5xl font-black tabular-nums">{mm}:{ss}</p>
<div className="flex flex-wrap justify-center gap-2">
<PrimaryBtn onClick={() => setRunning(!running)}>{running? "暂停": "开始"}</PrimaryBtn>
<GhostBtn onClick={() => { setRunning(false); setSeconds(25 * 60);}}>25 分钟</GhostBtn>
<GhostBtn onClick={() => { setRunning(false); setSeconds(5 * 60);}}>休息 5 分</GhostBtn>
</div>
{seconds === 0 && <p className="mt-2 text-sm text-[var(--teal)]">时间到，休息一下。</p>}
</div>
<div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
<p className="text-sm font-semibold">灵感抽签</p>
<p className="mt-2 min-h-10 text-sm leading-6">
{drawn || (pool.length
? `池子里有 ${pool.length} 条待执行任务与灵感动态，抽一条开工。`
: "池子空着，先去房间发条灵感，或在团队控制台建一张待执行任务卡。")}
</p>
<PrimaryBtn disabled={!pool.length} onClick={() => setDrawn(pool[Math.floor(Math.random() * pool.length)]?? "")}>
抽一条
</PrimaryBtn>
</div>
<div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
<p className="text-sm font-semibold">决策骰子</p>
<p className="font-serif-cn my-2 text-3xl font-black">{dice || "?"}</p>
<div className="flex gap-2">
<GhostBtn onClick={() => setDice(String(1 + Math.floor(Math.random() * 6)))}>掷骰子</GhostBtn>
<GhostBtn onClick={() => setDice(Math.random() < 0.5? "正面": "反面")}>抛硬币</GhostBtn>
</div>
</div>
<div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
<p className="text-sm font-semibold">字数统计</p>
<textarea aria-label="字数统计文本" className="field mt-2" rows={3} value={text}
onChange={(e) => setText(e.target.value)} placeholder="粘贴文案数一数" />
<p className="mt-1 text-sm text-[var(--dim)]">
共 {text.length} 字 · 去空格 {text.replace(/\s/g, "").length} 字 · 约读 {(text.replace(/\s/g, "").length / 240).toFixed(1)} 分钟
</p>
</div>
</div>
</section>
</div>
);
}
