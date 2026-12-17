import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { api } from "./api";
import {
ErrText, GhostBtn, Labeled, MODULES, PrimaryBtn, useAct, type TabId,
} from "./lib";
import { RoomView } from "./room";
import { CharmView, DiagnosticsView, S3View, SpacesView, TeamView } from "./console";

export function App() {
const [tab, setTab] = useState<TabId>("room");
const query = useQuery({ queryKey: ["bootstrap"], queryFn: () => api.bootstrap({})});
const data = query.data;

const go = (t: TabId) => {
setTab(t);
window.scrollTo({ top: 0});
};

return (
<div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
<SafeAreaTopScrim backgroundColor="var(--bg)" />
<div className="mx-auto flex max-w-6xl">
{/* 桌面侧栏 */}
<aside className="sticky top-0 hidden h-screen w-52 shrink-0 flex-col overflow-y-auto border-r border-[var(--border)] px-3 py-6 md:flex">
<p className="font-serif-cn px-2 text-lg font-black leading-tight">角色房间<br />与 AI 团队</p>
<nav aria-label="模块导航" className="mt-5 space-y-0.5">
{MODULES.map((m) => (
<button
key={m.id} type="button" aria-current={tab === m.id? "page": undefined}
onClick={() => go(m.id)}
className={`block w-full rounded-lg px-3 py-2 text-left text-sm font-medium ${
tab === m.id? "bg-[var(--ink)] text-[var(--bg)]": "text-[var(--dim)] hover:bg-[var(--surface2)]"
}`}
>
{m.label}
</button>
))}
</nav>
<p className="mt-auto px-2 pt-4 text-xs leading-5 text-[var(--dim)]">
陪伴房间 + 多模型记账；数据只存你自己的空间，不存任何密钥。
</p>
</aside>

<main className="min-w-0 flex-1 px-4 pb-28 pt-5 md:px-8 md:pb-12">
{query.isPending && <p className="py-16 text-center text-sm text-[var(--dim)]">正在打开房间…</p>}
{query.error && (
<div className="py-16 text-center">
<p className="text-sm text-[var(--danger)]">数据加载失败：{String(query.error)}</p>
<button type="button" onClick={() => query.refetch()}
className="mt-3 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--on-accent)]">
重试
</button>
</div>
)}
{data && tab === "room" && <RoomView data={data} go={go} />}
{data && tab === "team" && <TeamView data={data} />}
{data && tab === "spaces" && <SpacesView data={data} go={go} />}
{data && tab === "diagnostics" && <DiagnosticsView data={data} go={go} />}
{data && tab === "s3" && <S3View data={data} />}
{data && tab === "charm" && <CharmView data={data} />}
</main>
</div>

{data && data.meta.onboarded!== "1" &&!data.profile.nickname &&!data.profile.companionName && (
<Onboarding />
)}

{/* 手机底部导航：六个模块一排 */}
<nav
aria-label="模块导航"
className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-[var(--border)] bg-[var(--surface)] md:hidden"
>
<div className="grid grid-cols-6">
{MODULES.map((m) => (
<button
key={m.id} type="button" aria-current={tab === m.id? "page": undefined}
aria-label={m.label}
onClick={() => go(m.id)}
className={`py-3 text-[13px] font-medium ${tab === m.id? "text-[var(--accent)]": "text-[var(--dim)]"}`}
>
{m.short}
</button>
))}
</div>
</nav>
</div>
);
}

/* ---------------- 首次使用引导 ---------------- */

function Onboarding() {
const [nickname, setNickname] = useState("");
const [companionName, setCompanionName] = useState("");
const [purpose, setPurpose] = useState("");
const [hint, setHint] = useState("");
const complete = useAct((args: Parameters<typeof api.completeOnboarding>[0]) => api.completeOnboarding(args));
const skip = useAct(() => api.saveSetting({ key: "onboarded", value: "1"}));
const seed = useAct(() => api.seedExamples({}));

const start = async (withExamples: boolean) => {
if (!nickname.trim() &&!companionName.trim() &&!purpose.trim()) {
setHint("至少填一项（昵称、角色名或主要用途），或者点「先逛逛」跳过。");
return;
}
setHint("");
if (withExamples) await seed.mutateAsync(undefined);
complete.mutate({
nickname: nickname.trim(),
companionName: companionName.trim(),
purpose: purpose.trim(),
});
};

return (
<div className="fixed inset-0 z-30 overflow-y-auto bg-black/45 p-4" role="dialog" aria-modal="true" aria-label="首次使用引导">
<div className="mx-auto my-8 w-full max-w-lg rounded-2xl border-2 border-[var(--ink)] bg-[var(--surface)] p-5 text-[var(--text)] shadow-xl">
<p className="text-sm text-[var(--dim)]">欢迎来到</p>
<h2 className="font-serif-cn mt-0.5 text-3xl font-black leading-tight">角色房间与 AI 团队</h2>
<p className="mt-2 text-sm leading-6 text-[var(--dim)]">
一个陪伴角色的房间，加上多模型团队的记账控制台：换装、扭蛋打卡、私人灵感，
以及任务卡记账与同一提示词对比。先花半分钟填你自己的信息，之后随时能在「空间管理」里改。
</p>
<div className="mt-4 space-y-3">
<Labeled label="你的昵称">
<input aria-label="你的昵称" className="field" value={nickname}
onChange={(e) => setNickname(e.target.value)} placeholder="例如：小林" />
</Labeled>
<Labeled label="陪伴角色名">
<input aria-label="陪伴角色名" className="field" value={companionName}
onChange={(e) => setCompanionName(e.target.value)} placeholder="例如：小暖" />
</Labeled>
<Labeled label="主要用途（一句话）">
<input aria-label="主要用途" className="field" value={purpose}
onChange={(e) => setPurpose(e.target.value)} placeholder="例如：记多模型成果与花费，顺便打卡" />
</Labeled>
</div>
{hint && <p role="alert" className="mt-3 text-sm text-[var(--danger)]">{hint}</p>}
<ErrText error={complete.error || skip.error || seed.error} />
<div className="mt-5 flex flex-wrap gap-2">
<PrimaryBtn disabled={complete.isPending || seed.isPending} onClick={() => void start(false)}>
保存并开始
</PrimaryBtn>
<GhostBtn disabled={complete.isPending || seed.isPending} onClick={() => void start(true)}>
{seed.isPending? "载入中…": "载入示例数据看看"}
</GhostBtn>
<GhostBtn disabled={skip.isPending} onClick={() => skip.mutate(undefined)}>
先逛逛，跳过
</GhostBtn>
</div>
<p className="mt-3 text-xs leading-5 text-[var(--dim)]">
示例数据标题都以示例：开头，看懂用法后可在「空间管理」页一键清空，不影响你自己的内容。
你的数据只存在你自己的空间里，本空间不保存任何 API Key。
</p>
</div>
</div>
);
}
