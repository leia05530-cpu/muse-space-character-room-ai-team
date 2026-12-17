import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { desc, eq } from "drizzle-orm";
import * as schema from "./schema";

const str = (max: number) => z.string().trim().max(max).default("");
const okOnly = z.object({ ok: z.literal(true)});
const okId = z.object({ ok: z.literal(true), id: z.number()});

const profileRow = z.object({
nickname: z.string(),
companionName: z.string(),
purpose: z.string(),
});
const recordRow = z.object({
id: z.number(),
module: z.string(),
title: z.string(),
status: z.string(),
date: z.string(),
amount: z.number().nullable(),
data: z.string(),
createdAt: z.number(),
updatedAt: z.number(),
});

async function setMeta(ctx: Ctx, key: string, value: string) {
const db = ctx.db<typeof schema>();
const existing = await db.select().from(schema.meta).where(eq(schema.meta.key, key));
if (existing.length) await db.update(schema.meta).set({ value}).where(eq(schema.meta.key, key));
else await db.insert(schema.meta).values({ key, value});
}

function fmtDate(d: Date) {
return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export const Actions = {
bootstrap: defineAction({
description: "一次返回本空间全部数据：用户资料、引导状态与各模块记录（衣橱、灵感、扭蛋、团队任务、模型对比、S3 对象）。",
request: z.object({}),
response: z.object({
profile: profileRow,
records: z.array(recordRow),
meta: z.record(z.string(), z.string()),
}),
async handler(ctx) {
const db = ctx.db<typeof schema>();
const [profileRows, recordRows, metaRows] = await Promise.all([
db.select().from(schema.profile),
db.select().from(schema.records).orderBy(desc(schema.records.id)).limit(2000),
db.select().from(schema.meta),
]);
const p = profileRows[0];
return {
profile: p
? { nickname: p.nickname, companionName: p.companionName, purpose: p.purpose}
: { nickname: "", companionName: "", purpose: ""},
records: recordRows.map((r) => ({
...r,
createdAt: r.createdAt.getTime(),
updatedAt: r.updatedAt.getTime(),
})),
meta: Object.fromEntries(metaRows.map((r) => [r.key, r.value])),
};
},
}),

completeOnboarding: defineAction({
description: "完成首次使用引导：保存用户自己的昵称、陪伴角色名与主要用途，并标记已引导。",
request: z.object({
nickname: str(80),
companionName: str(40),
purpose: str(200),
}),
response: okOnly,
async handler(ctx, args): Promise<z.infer<typeof okOnly>> {
const db = ctx.db<typeof schema>();
const existing = await db.select().from(schema.profile);
const base = existing[0]
? { nickname: existing[0].nickname, companionName: existing[0].companionName, purpose: existing[0].purpose}
: { nickname: "", companionName: "", purpose: ""};
const merged = {
nickname: args.nickname || base.nickname,
companionName: args.companionName || base.companionName,
purpose: args.purpose || base.purpose,
};
if (existing.length) await db.update(schema.profile).set(merged).where(eq(schema.profile.id, 1));
else await db.insert(schema.profile).values({ id: 1,...merged});
await setMeta(ctx, "onboarded", "1");
ctx.invalidateQueries();
return { ok: true};
},
}),

saveProfile: defineAction({
description: "更新用户资料：昵称、陪伴角色名与主要用途。",
request: z.object({
nickname: str(80),
companionName: str(40),
purpose: str(200),
}),
response: okOnly,
async handler(ctx, args): Promise<z.infer<typeof okOnly>> {
const db = ctx.db<typeof schema>();
const existing = await db.select().from(schema.profile);
if (existing.length) await db.update(schema.profile).set(args).where(eq(schema.profile.id, 1));
else await db.insert(schema.profile).values({ id: 1,...args});
ctx.invalidateQueries();
return { ok: true};
},
}),

saveSetting: defineAction({
description: "保存可配置设置（目前仅引导完成标记）。",
request: z.object({
key: z.enum(["onboarded"]),
value: z.string().max(100),
}),
response: okOnly,
async handler(ctx, args): Promise<z.infer<typeof okOnly>> {
await setMeta(ctx, args.key, args.value);
ctx.invalidateQueries();
return { ok: true};
},
}),

saveRecord: defineAction({
description: "新增或更新一条模块记录（衣橱造型、私人灵感、扭蛋打卡、团队任务卡、模型对比、S3 对象共用，data 为 JSON 文本）。",
request: z.object({
id: z.number().optional(),
module: z.enum(["outfit", "sns_post", "gacha", "team_task", "team_compare", "s3_object"]),
title: str(500),
status: str(40),
date: str(30),
amount: z.number().nullable().default(null),
data: str(20000),
}),
response: okId,
async handler(ctx, args): Promise<z.infer<typeof okId>> {
const db = ctx.db<typeof schema>();
const { id,...values} = args;
if (id) {
await db.update(schema.records).set({...values, updatedAt: new Date()}).where(eq(schema.records.id, id));
ctx.invalidateQueries();
return { ok: true, id};
}
const [row] = await db.insert(schema.records).values(values).returning();
ctx.invalidateQueries();
return { ok: true, id: row?.id?? 0};
},
}),

deleteRecord: defineAction({
description: "删除一条模块记录。",
request: z.object({ id: z.number()}),
response: okOnly,
async handler(ctx, args): Promise<z.infer<typeof okOnly>> {
await ctx.db<typeof schema>().delete(schema.records).where(eq(schema.records.id, args.id));
ctx.invalidateQueries();
return { ok: true};
},
}),

seedExamples: defineAction({
description: "载入标题以示例：开头的演示数据，方便新用户看懂各模块用法；可用 clearExamples 一键清空。",
request: z.object({}),
response: z.object({ ok: z.literal(true), added: z.number()}),
async handler(ctx): Promise<{ ok: true; added: number}> {
const db = ctx.db<typeof schema>();
const today = new Date();
const yesterday = new Date(today);
yesterday.setDate(yesterday.getDate() - 1);
const existing = await db.select().from(schema.records);
if (existing.some((r) => r.title.startsWith("示例："))) {
return { ok: true, added: 0};
}
const rows = [
{
module: "outfit", title: "示例：粉裙日常", status: "穿着中", date: fmtDate(today), amount: null,
data: JSON.stringify({ example: true, color: "#f2b8c6", note: "示例造型，点衣橱里的「穿上」换装"}),
},
{
module: "outfit", title: "示例：晴空蓝", status: "收藏", date: fmtDate(today), amount: null,
data: JSON.stringify({ example: true, color: "#a8c8ec", note: "示例造型"}),
},
{
module: "sns_post", title: "示例：今天的灵感：把多模型对比做成一期内容", status: "", date: fmtDate(today), amount: null,
data: JSON.stringify({ example: true, likes: 3}),
},
{
module: "gacha", title: "示例：奖励：听一首喜欢的歌", status: "已打卡", date: fmtDate(yesterday), amount: null,
data: JSON.stringify({ example: true}),
},
{
module: "team_task", title: "示例：写一条产品介绍文案", status: "已完成", date: fmtDate(today), amount: 0.12,
data: JSON.stringify({
example: true, member: "ChatGPT",
prompt: "示例提示词：用一句话介绍一款番茄钟应用，语气轻松。",
result: "示例成果原文：专注 25 分钟，休息 5 分钟，节奏自己说了算。",
}),
},
{
module: "team_compare", title: "示例：同一提示词对比：取一个应用名", status: "对比中", date: fmtDate(today), amount: null,
data: JSON.stringify({
example: true,
prompt: "给一款角色房间应用取一个中文名，两个字以内。",
results: { ChatGPT: "示例：小窝", Gemini: "示例：暖房"},
}),
},
{
module: "s3_object", title: "示例：videos/2026-12/final.mp4", status: "", date: fmtDate(today), amount: null,
data: JSON.stringify({
example: true, bucket: "my-backup", key: "videos/2026-12/final.mp4",
size: "128 MB", storageClass: "标准", note: "示例对象登记",
}),
},
];
await db.insert(schema.records).values(rows);
ctx.invalidateQueries();
return { ok: true, added: rows.length};
},
}),

clearExamples: defineAction({
description: "一键清空全部示例：演示数据，不影响用户自己录入的内容。",
request: z.object({}),
response: z.object({ ok: z.literal(true), removed: z.number()}),
async handler(ctx): Promise<{ ok: true; removed: number}> {
const db = ctx.db<typeof schema>();
const recs = await db.select().from(schema.records);
let removed = 0;
for (const r of recs.filter((x) => x.title.startsWith("示例：") || x.data.includes('"example":true'))) {
await db.delete(schema.records).where(eq(schema.records.id, r.id));
removed++;
}
ctx.invalidateQueries();
return { ok: true, removed};
},
}),
} satisfies ActionsModule;
