import { useEffect, useState } from "react";
import {
Chip, Empty, ErrText, GhostBtn, PrimaryBtn, SectionTitle,
fmtDate, moduleRecords, recData, todayStr, useDeleteRecord, useSaveRecord,
type Data, type TabId,
} from "./lib";

/* ---------------- 角色房间 ---------------- */

const BUBBLE_LINES = [
  "今天想做点什么？我陪你慢慢来。",
  "先扭一颗蛋，看看今天的奖励？",
  "团队那边有任务卡等着记账哦。",
  "喝口水，眼睛休息一下。",
  "衣橱里换套新造型，心情会不一样。",
  "想到什么先发到灵感动态里，别让它跑掉。",
];
const GACHA_POOL = [
  "奖励：休息 10 分钟", "奖励：给自己点杯喝的", "奖励：夸夸自己一句",
  "奖励：散步一圈再回来", "奖励：今天可以早收工半小时", "奖励：听一首喜欢的歌",
  "隐藏奖励：把最难的任务拆成三步", "奖励：整理桌面 5 分钟",
];
const OUTFIT_COLORS = ["#f2b8c6", "#a8c8ec", "#f6d186", "#b5ddb0", "#d3b8ec", "#f4a261", "#90d4c5", "#e76f7a"];

interface OutfitData { color?: string; note?: string }
interface SnsData { likes?: number }

export function RoomView({ data, go }: { data: Data; go: (t: TabId) => void }) {
  const [now, setNow] = useState(new Date());
  const [bubble, setBubble] = useState(0);
  const [weather, setWeather] = useState("");
  const [outfitForm, setOutfitForm] = useState({ name: "", color: OUTFIT_COLORS[0] ?? "#f2b8c6", note: "" });
  const [postText, setPostText] = useState("");
  const [gachaMsg, setGachaMsg] = useState("");
  const save = useSaveRecord();
  const del = useDeleteRecord();
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);
  const outfits = moduleRecords(data, "outfit");
  const posts = moduleRecords(data, "sns_post");
  const checkins = moduleRecords(data, "gacha");
  const checkedToday = checkins.some((c) => c.date === todayStr());
  const pendingTasks = moduleRecords(data, "team_task").filter((t) => t.status === "待执行");
  const wearing = outfits.find((o) => o.status === "穿着中");
  const wearColor = wearing ? recData<OutfitData>(wearing).color ?? "#f2b8c6" : "#f2b8c6";
  const companion = data.profile.companionName || "小伙伴";
  const nickname = data.profile.nickname;

  const doGacha = () => {
    const reward = GACHA_POOL[Math.floor(Math.random() * GACHA_POOL.length)] ?? GACHA_POOL[0] ?? "";
    save.mutate({
      module: "gacha", title: reward, status: "已打卡", date: todayStr(), amount: null, data: "{}",
    }, { onSuccess: () => setGachaMsg(`扭蛋开启：${reward}`) });
  };

  const shortcuts: { label: string; tab: TabId }[] = [
    { label: "团队", tab: "team" }, { label: "空间", tab: "spaces" },
    { label: "诊断", tab: "diagnostics" }, { label: "S3", tab: "s3" },
    { label: "小应用", tab: "charm" }, { label: "房间", tab: "room" },
  ];

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-3xl border-2 border-[#e8c9d4] bg-gradient-to-b from-[#fdf0f3] to-[#fbe3ea] p-4 text-[#4a2b36] dark:border-[#5a3a44] dark:from-[#2c1e24] dark:to-[#24161c] dark:text-[#f3dde4]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-serif-cn text-4xl font-black tabular-nums">
              {String(now.getHours()).padStart(2, "0")}:{String(now.getMinutes()).padStart(2, "0")}
            </p>
            <p className="text-sm opacity-70">
              {fmtDate(todayStr())}{nickname ? ` · ${nickname} 的房间` : ""}
            </p>
          </div>
          <label className="block text-right">
            <span className="text-xs opacity-70">天气（手动填）</span>
            <input aria-label="天气手动填写" value={weather} onChange={(e) => setWeather(e.target.value)}
              placeholder="如 晴 18°"
              className="mt-0.5 w-28 rounded-full border border-current/30 bg-white/50 px-3 py-1 text-right text-sm dark:bg-black/20" />
          </label>
        </div>

        <div className="relative mx-auto mt-2 h-56 max-w-sm">
          {/* 房间场景：内置图形绘制，不使用任何外部图片 */}
          <svg viewBox="0 0 360 220" className="h-full w-full" role="img" aria-label={`${companion} 的房间插画`}>
            <rect x="0" y="150" width="360" height="70" fill="#e9c39a" opacity="0.55" />
            <rect x="24" y="34" width="86" height="96" rx="8" fill="#bfe0f2" />
            <rect x="24" y="34" width="86" height="96" rx="8" fill="none" stroke="#ffffff" strokeWidth="5" />
            <line x1="67" y1="34" x2="67" y2="130" stroke="#ffffff" strokeWidth="4" />
            <circle cx="46" cy="56" r="11" fill="#ffd66e" />
            <rect x="252" y="96" width="84" height="54" rx="10" fill="#c9a7d8" />
            <rect x="252" y="84" width="84" height="22" rx="10" fill="#b58cc9" />
            <rect x="140" y="168" width="92" height="14" rx="7" fill="#f2b8c6" />
            {/* 角色 */}
            <circle cx="186" cy="86" r="30" fill="#ffe3d3" />
            <path d="M156 86 a30 30 0 0 1 60 0 l0 -6 a30 24 0 0 0 -60 0 z" fill="#5b4232" />
            <circle cx="175" cy="88" r="3.2" fill="#333" />
            <circle cx="197" cy="88" r="3.2" fill="#333" />
            <path d="M179 99 q7 6 14 0" stroke="#c96f7a" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <circle cx="165" cy="96" r="5" fill="#f6b8c4" opacity="0.8" />
            <circle cx="207" cy="96" r="5" fill="#f6b8c4" opacity="0.8" />
            <path d="M162 116 q24 -10 48 0 l8 52 q-32 10 -64 0 z" fill={wearColor} />
            <circle cx="186" cy="128" r="5" fill="#ffffff" opacity="0.85" />
            <rect x="44" y="150" width="10" height="26" fill="#8a6a4a" />
            <circle cx="49" cy="140" r="17" fill="#7fb069" />
          </svg>
          <button type="button" aria-label="换一句气泡语" onClick={() => setBubble((bubble + 1) % BUBBLE_LINES.length)}
            className="absolute right-0 top-6 max-w-[180px] rounded-2xl bg-white/90 px-3 py-2 text-left text-sm leading-5 text-[#4a2b36] shadow dark:bg-[#3a2830] dark:text-[#f3dde4]">
            {BUBBLE_LINES[bubble]}
          </button>
        </div>
        <p className="text-center text-xs opacity-70">
          {companion}{wearing ? ` · 今日造型：${wearing.title}` : " · 还没换装，去衣橱挑一套"}
        </p>

        <div className="mt-3 flex flex-wrap justify-center gap-2.5">
          {shortcuts.map((s) => (
            <button key={s.tab} type="button" onClick={() => go(s.tab)}
              aria-label={`快捷入口：${s.label}`}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-white/80 text-sm font-semibold shadow active:scale-95 dark:bg-[#3a2830]">
              {s.label}
            </button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="rounded-2xl bg-white/60 p-3 dark:bg-black/20">
            <p className="text-sm font-semibold">今日概览</p>
            <ul className="mt-1 space-y-0.5 text-sm opacity-90">
              <li>· 扭蛋打卡：{checkedToday ? "今天已打卡" : "今天还没扭"}</li>
              <li>· 团队待执行任务卡：{pendingTasks.length} 张</li>
              <li>· 私人灵感动态：{posts.length} 条</li>
            </ul>
            {pendingTasks.length > 0 && (
              <button type="button" onClick={() => go("team")}
                className="mt-2 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold shadow dark:bg-[#3a2830]">
                去团队控制台 →
              </button>
            )}
          </div>
          <div className="rounded-2xl bg-white/60 p-3 dark:bg-black/20">
            <p className="text-sm font-semibold">扭蛋打卡</p>
            <p className="mt-1 text-sm opacity-70">累计打卡 {checkins.length} 天</p>
            {checkedToday
              ? <p className="mt-1 text-sm">今天已打卡：{checkins.find((c) => c.date === todayStr())?.title}</p>
              : <button type="button" disabled={save.isPending} onClick={doGacha}
                  className="mt-2 rounded-full bg-[#e76f7a] px-4 py-1.5 text-sm font-semibold text-white">
                  扭一颗蛋
                </button>}
            {gachaMsg && <p className="mt-1 text-sm">{gachaMsg}</p>}
          </div>
        </div>
        <ErrText error={save.error} />
      </section>

      <section>
        <SectionTitle>衣橱 · 造型收藏</SectionTitle>
        <div className="flex flex-wrap items-end gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
          <input aria-label="造型名称" className="field w-44" value={outfitForm.name}
            onChange={(e) => setOutfitForm({ ...outfitForm, name: e.target.value })} placeholder="造型名，如 粉裙日常" />
          <div className="flex gap-1.5" role="group" aria-label="选择颜色">
            {OUTFIT_COLORS.map((c) => (
              <button key={c} type="button" aria-label={`颜色 ${c}`} aria-pressed={outfitForm.color === c}
                onClick={() => setOutfitForm({ ...outfitForm, color: c })}
                className={`h-9 w-9 rounded-full border-2 ${outfitForm.color === c ? "border-[var(--ink)]" : "border-transparent"}`}
                style={{ background: c }} />
            ))}
          </div>
          <PrimaryBtn disabled={save.isPending || !outfitForm.name.trim()} onClick={() => save.mutate({
            module: "outfit", title: outfitForm.name.trim(), status: "收藏", date: todayStr(), amount: null,
            data: JSON.stringify({ color: outfitForm.color, note: outfitForm.note }),
          }, { onSuccess: () => setOutfitForm({ ...outfitForm, name: "" }) })}>收藏造型</PrimaryBtn>
        </div>
        {outfits.length === 0 ? <div className="mt-3"><Empty text="衣橱还空着，收藏第一套造型，点「穿上」换到房间角色身上。" /></div> : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {outfits.map((o) => {
              const d = recData<OutfitData>(o);
              return (
                <li key={o.id} className="flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] py-1.5 pl-2 pr-1.5">
                  <span className="h-6 w-6 rounded-full" style={{ background: d.color ?? "#f2b8c6" }} />
                  <span className="text-sm font-medium">{o.title}</span>
                  {o.status === "穿着中"
                    ? <Chip tone="accent">穿着中</Chip>
                    : <GhostBtn onClick={() => {
                        for (const other of outfits.filter((x) => x.status === "穿着中")) {
                          void save.mutateAsync({ id: other.id, module: "outfit", title: other.title, status: "收藏", date: other.date, amount: null, data: other.data });
                        }
                        save.mutate({ id: o.id, module: "outfit", title: o.title, status: "穿着中", date: o.date, amount: null, data: o.data });
                      }}>穿上</GhostBtn>}
                  <GhostBtn danger onClick={() => del.mutate(o.id)}>删</GhostBtn>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <SectionTitle>私人灵感流</SectionTitle>
        <div className="flex gap-2">
          <input aria-label="发一条灵感动态" className="field flex-1" value={postText}
            onChange={(e) => setPostText(e.target.value)} placeholder="随手发一条，只给自己看" />
          <PrimaryBtn disabled={save.isPending || !postText.trim()} onClick={() => save.mutate({
            module: "sns_post", title: postText.trim(), status: "", date: todayStr(), amount: null,
            data: JSON.stringify({ likes: 0 }),
          }, { onSuccess: () => setPostText("") })}>发布</PrimaryBtn>
        </div>
        {posts.length === 0 ? <div className="mt-3"><Empty text="还没有动态。想到什么先发在这里，回头慢慢整理。" /></div> : (
          <ul className="mt-3 space-y-2">
            {posts.map((p) => {
              const d = recData<SnsData>(p);
              return (
                <li key={p.id} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
                  <p className="text-sm leading-6">{p.title}</p>
                  <div className="mt-1.5 flex items-center gap-2 text-xs text-[var(--dim)]">
                    <span>{fmtDate(p.date)}</span>
                    <button type="button" aria-label={`给动态点赞：${p.title}`} className="rounded-full border border-[var(--border)] px-2.5 py-1 text-sm"
                      onClick={() => save.mutate({
                        id: p.id, module: "sns_post", title: p.title, status: p.status, date: p.date, amount: null,
                        data: JSON.stringify({ likes: (d.likes ?? 0) + 1 }),
                      })}>♥ {d.likes ?? 0}</button>
                    <GhostBtn danger onClick={() => del.mutate(p.id)}>删除</GhostBtn>
                  </div>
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
