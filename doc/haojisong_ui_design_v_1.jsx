import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart3,
  FileText,
  Image,
  Video,
  Users,
  Store,
  Target,
  MessageSquare,
  Download,
  Sparkles,
  LayoutDashboard,
  ClipboardList,
  Bell,
  Search,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Smartphone,
  Monitor,
  BookOpen,
  UserRoundCheck,
} from "lucide-react";

const brand = {
  red: "#E51C23",
  dark: "#1F2329",
  softRed: "#FFF1F1",
  line: "#EEF0F3",
};

const navItems = [
  { key: "dashboard", name: "工作台", icon: LayoutDashboard },
  { key: "materials", name: "增长素材中心", icon: Image },
  { key: "cases", name: "案例中心", icon: FileText },
  { key: "ai", name: "AI 内容生成", icon: Sparkles },
  { key: "docs", name: "资料下载区", icon: Download },
  { key: "enable", name: "渠道赋能", icon: BookOpen },
  { key: "channels", name: "渠道管理", icon: Users },
  { key: "stores", name: "门店管理", icon: Store },
  { key: "performance", name: "销售绩效", icon: Target },
  { key: "feedback", name: "问题反馈", icon: MessageSquare },
];

const kpis = [
  { label: "本月上线门店", value: "37 / 220", rate: "16.8%", trend: "较昨日 +2" },
  { label: "本月签约门店", value: "58 / 450", rate: "12.9%", trend: "较昨日 +9" },
  { label: "本月签约渠道", value: "6 / 25", rate: "24.0%", trend: "较昨日 +1" },
  { label: "待处理问题", value: "12", rate: "4 紧急", trend: "平均 3.2h 响应" },
];

const bdRows = [
  { name: "李仪航", region: "华北", online: 8, target: 60, stores: 15, channels: 1, score: 4.8 },
  { name: "陈子豪", region: "东北", online: 5, target: 30, stores: 10, channels: 0, score: 4.6 },
  { name: "雷园", region: "山东", online: 10, target: 80, stores: 20, channels: 1, score: 4.9 },
  { name: "李函澈", region: "华东", online: 4, target: 25, stores: 7, channels: 1, score: 4.7 },
];

const storeRows = [
  { name: "鑫旺生活超市", channel: "北京创新易通", bd: "李仪航", city: "北京", status: "已上线", date: "05-17" },
  { name: "金奥社区超市", channel: "菏泽金奥", bd: "雷园", city: "菏泽", status: "已签约", date: "05-16" },
  { name: "骏恺便利店", channel: "沈阳峻恺", bd: "陈子豪", city: "沈阳", status: "资料待补", date: "05-15" },
  { name: "昆闫生鲜超市", channel: "山东昆闫", bd: "李仪航", city: "济南", status: "已出单", date: "05-14" },
];

const materialCards = [
  { type: "招商素材", title: "有超市资源的人，正在做即时零售增量", desc: "朋友圈文案 + 海报，可生成专属二维码", icon: Image, tag: "今日推荐" },
  { type: "拓店素材", title: "门店不只等客上门，也可以线上接单", desc: "门店老板版案例海报 + 私聊话术", icon: Store, tag: "高转化" },
  { type: "案例素材", title: "XX 超市上线 20 天，日均 50+ 单", desc: "门店案例图、短视频脚本、群发文案", icon: Video, tag: "案例" },
];

const docs = ["门店服务协议模板 V2.0", "门店资料收集表", "渠道合作政策", "服务费报价说明", "商品信息表模板"];

function Sidebar({ active, setActive }) {
  return (
    <aside className="hidden lg:flex w-64 flex-col border-r bg-white">
      <div className="h-20 flex items-center gap-3 px-6 border-b">
        <div className="h-10 w-10 rounded-2xl flex items-center justify-center text-white font-bold shadow-lg" style={{ background: brand.red }}>豪</div>
        <div>
          <div className="font-bold text-lg text-slate-900">豪急送</div>
          <div className="text-xs text-slate-500">销售赋能中台</div>
        </div>
      </div>
      <nav className="flex-1 p-3 space-y-1 overflow-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const on = active === item.key;
          return (
            <button
              key={item.key}
              onClick={() => setActive(item.key)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition ${
                on ? "text-white shadow-md" : "text-slate-600 hover:bg-slate-50"
              }`}
              style={on ? { background: brand.red } : {}}
            >
              <Icon size={18} />
              <span>{item.name}</span>
            </button>
          );
        })}
      </nav>
      <div className="p-4 border-t">
        <div className="rounded-2xl bg-slate-50 p-4">
          <div className="text-sm font-semibold text-slate-900">AI 自动化</div>
          <p className="mt-1 text-xs text-slate-500 leading-relaxed">每日生成素材、案例海报、视频脚本，审核后发布。</p>
        </div>
      </div>
    </aside>
  );
}

function Topbar() {
  return (
    <header className="h-20 flex items-center justify-between px-4 lg:px-8 bg-white border-b">
      <div>
        <div className="text-xl lg:text-2xl font-bold text-slate-900">销售赋能工作台</div>
        <div className="text-sm text-slate-500 mt-1">今日重点：上店推进、素材发布、问题处理</div>
      </div>
      <div className="flex items-center gap-3">
        <div className="hidden md:flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 text-slate-500 text-sm">
          <Search size={16} />
          <span>搜索门店 / 渠道 / 素材</span>
        </div>
        <button className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-600"><Bell size={18} /></button>
        <div className="h-10 w-10 rounded-xl bg-slate-900 text-white flex items-center justify-center font-semibold">天</div>
      </div>
    </header>
  );
}

function KpiCard({ item, index }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="bg-white rounded-2xl p-5 border shadow-sm"
    >
      <div className="flex items-start justify-between">
        <div>
          <div className="text-sm text-slate-500">{item.label}</div>
          <div className="mt-3 text-2xl font-bold text-slate-900">{item.value}</div>
        </div>
        <div className="px-2.5 py-1 rounded-full text-xs font-semibold" style={{ background: brand.softRed, color: brand.red }}>{item.rate}</div>
      </div>
      <div className="mt-4 text-xs text-slate-400">{item.trend}</div>
    </motion.div>
  );
}

function Dashboard() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((item, i) => <KpiCard key={item.label} item={item} index={i} />)}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white rounded-2xl border shadow-sm overflow-hidden">
          <div className="p-5 flex items-center justify-between border-b">
            <div>
              <div className="font-bold text-slate-900">BD 绩效排行</div>
              <div className="text-sm text-slate-500 mt-1">目标、完成、完成率、门店明细可下钻</div>
            </div>
            <button className="text-sm font-semibold" style={{ color: brand.red }}>查看全部</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="text-left px-5 py-3">人员</th>
                  <th className="text-left px-5 py-3">大区</th>
                  <th className="text-left px-5 py-3">上线</th>
                  <th className="text-left px-5 py-3">签约门店</th>
                  <th className="text-left px-5 py-3">签约渠道</th>
                  <th className="text-left px-5 py-3">评分</th>
                </tr>
              </thead>
              <tbody>
                {bdRows.map((r) => (
                  <tr key={r.name} className="border-t hover:bg-slate-50">
                    <td className="px-5 py-4 font-semibold text-slate-900">{r.name}</td>
                    <td className="px-5 py-4 text-slate-500">{r.region}</td>
                    <td className="px-5 py-4">
                      <div className="font-semibold">{r.online}/{r.target}</div>
                      <div className="mt-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${Math.min(100, (r.online / r.target) * 100)}%`, background: brand.red }} />
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-700">{r.stores}</td>
                    <td className="px-5 py-4 text-slate-700">{r.channels}</td>
                    <td className="px-5 py-4 text-slate-700">{r.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-2xl border shadow-sm p-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-bold text-slate-900">AI 待审核</div>
              <div className="text-sm text-slate-500 mt-1">素材自动生成后统一审核</div>
            </div>
            <Sparkles size={22} style={{ color: brand.red }} />
          </div>
          <div className="mt-5 space-y-3">
            {["招商朋友圈文案 6 条", "门店案例海报 3 张", "短视频脚本 4 条", "BD 周战报 1 份"].map((x) => (
              <div key={x} className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
                <span className="text-sm text-slate-700">{x}</span>
                <ChevronRight size={16} className="text-slate-400" />
              </div>
            ))}
          </div>
          <button className="mt-5 w-full h-11 rounded-xl text-white font-semibold" style={{ background: brand.red }}>进入审核</button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
          <div className="p-5 border-b flex items-center justify-between">
            <div>
              <div className="font-bold text-slate-900">门店明细支撑</div>
              <div className="text-sm text-slate-500 mt-1">每个完成数都能看到具体门店</div>
            </div>
            <Store size={20} className="text-slate-400" />
          </div>
          <div className="divide-y">
            {storeRows.map((s) => (
              <div key={s.name} className="p-4 flex items-center justify-between hover:bg-slate-50">
                <div>
                  <div className="font-semibold text-slate-900">{s.name}</div>
                  <div className="mt-1 text-xs text-slate-500">{s.channel} · {s.bd} · {s.city}</div>
                </div>
                <div className="text-right">
                  <div className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${s.status === "资料待补" ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>{s.status}</div>
                  <div className="mt-1 text-xs text-slate-400">{s.date}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border shadow-sm p-5">
          <div className="font-bold text-slate-900">今日推荐素材</div>
          <div className="text-sm text-slate-500 mt-1">销售和渠道打开即用</div>
          <div className="mt-5 space-y-3">
            {materialCards.map((m) => {
              const Icon = m.icon;
              return (
                <div key={m.title} className="p-4 rounded-2xl border hover:shadow-sm transition flex gap-3">
                  <div className="h-11 w-11 rounded-xl flex items-center justify-center" style={{ background: brand.softRed, color: brand.red }}><Icon size={20} /></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <div className="text-xs text-slate-500">{m.type}</div>
                      <div className="text-[10px] px-2 py-0.5 rounded-full text-white" style={{ background: brand.red }}>{m.tag}</div>
                    </div>
                    <div className="mt-1 font-semibold text-slate-900 truncate">{m.title}</div>
                    <div className="mt-1 text-xs text-slate-500">{m.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function MaterialsPage() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {["招商素材", "拓店素材", "赋能素材", "案例素材"].map((x, i) => (
          <div key={x} className="bg-white rounded-2xl p-5 border shadow-sm">
            <div className="flex items-center justify-between">
              <div className="font-bold text-slate-900">{x}</div>
              <div className="h-9 w-9 rounded-xl flex items-center justify-center" style={{ background: i === 0 ? brand.red : brand.softRed, color: i === 0 ? "#fff" : brand.red }}>
                {i === 0 ? <Users size={18} /> : i === 1 ? <Store size={18} /> : i === 2 ? <BookOpen size={18} /> : <FileText size={18} />}
              </div>
            </div>
            <div className="mt-4 text-3xl font-bold">{[128, 96, 42, 31][i]}</div>
            <div className="mt-1 text-sm text-slate-500">已发布素材</div>
          </div>
        ))}
      </div>
      <div className="bg-white rounded-2xl border shadow-sm p-5">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-bold text-slate-900">素材生产流程</div>
            <div className="text-sm text-slate-500 mt-1">AI 生成 → 人工审核 → 发布 → BD/渠道使用 → 数据反馈</div>
          </div>
          <button className="px-4 py-2 rounded-xl text-white text-sm font-semibold" style={{ background: brand.red }}>新建 AI 素材</button>
        </div>
        <div className="mt-6 grid grid-cols-1 md:grid-cols-5 gap-3">
          {[
            ["选择对象", "渠道 / 门店老板"],
            ["选择模板", "招商 / 拓店 / 案例"],
            ["填写数据", "门店、渠道、订单截图"],
            ["AI 生成", "文案、海报、脚本"],
            ["审核发布", "前端推荐使用"],
          ].map(([a, b], i) => (
            <div key={a} className="rounded-2xl bg-slate-50 p-4 relative">
              <div className="h-8 w-8 rounded-full text-white flex items-center justify-center text-sm font-bold" style={{ background: brand.red }}>{i + 1}</div>
              <div className="mt-3 font-semibold text-slate-900">{a}</div>
              <div className="mt-1 text-xs text-slate-500">{b}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function DocsPage() {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      <div className="xl:col-span-2 bg-white rounded-2xl border shadow-sm p-5">
        <div className="font-bold text-slate-900">资料下载区</div>
        <div className="text-sm text-slate-500 mt-1">合同、政策、报价、门店上线资料统一版本管理</div>
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-3">
          {docs.map((d, i) => (
            <div key={d} className="p-4 rounded-2xl border hover:shadow-sm transition flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl flex items-center justify-center" style={{ background: brand.softRed, color: brand.red }}><Download size={18} /></div>
              <div className="flex-1">
                <div className="font-semibold text-slate-900">{d}</div>
                <div className="text-xs text-slate-500 mt-1">{i === 0 ? "合同模板 · 最新版" : "业务资料 · 可下载"}</div>
              </div>
              <ChevronRight size={16} className="text-slate-400" />
            </div>
          ))}
        </div>
      </div>
      <div className="bg-white rounded-2xl border shadow-sm p-5">
        <div className="font-bold text-slate-900">版本提醒</div>
        <div className="mt-4 space-y-3">
          <div className="p-3 rounded-xl bg-amber-50 text-amber-800 text-sm flex gap-2"><AlertTriangle size={18} /> 门店服务协议 V1.0 已过期</div>
          <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-sm flex gap-2"><CheckCircle2 size={18} /> 渠道政策 V2.0 已发布</div>
        </div>
      </div>
    </div>
  );
}

function PerformancePage() {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border shadow-sm p-5">
        <div className="font-bold text-slate-900">本周目标完成</div>
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            ["签约门店", 10, 13, "130%"],
            ["签约渠道", 1, 0, "0%"],
            ["上线门店", 5, 3, "60%"],
          ].map(([label, target, done, rate]) => (
            <div key={label} className="rounded-2xl bg-slate-50 p-5">
              <div className="text-sm text-slate-500">{label}</div>
              <div className="mt-3 text-2xl font-bold text-slate-900">{done} / {target}</div>
              <div className="mt-2 text-sm font-semibold" style={{ color: brand.red }}>完成率 {rate}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="bg-white rounded-2xl border shadow-sm p-5">
        <div className="font-bold text-slate-900">销售会议看板</div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500"><tr><th className="text-left p-3">BD</th><th className="text-left p-3">今日拜访</th><th className="text-left p-3">今日签约</th><th className="text-left p-3">今日上线</th><th className="text-left p-3">重点问题</th></tr></thead>
            <tbody>
              {[["李仪航",5,2,1,"资料待补"],["陈子豪",3,1,0,"服务费犹豫"],["雷园",6,4,2,"无"]].map((r) => (
                <tr key={r[0]} className="border-t"><td className="p-3 font-semibold">{r[0]}</td><td className="p-3">{r[1]}</td><td className="p-3">{r[2]}</td><td className="p-3">{r[3]}</td><td className="p-3 text-slate-500">{r[4]}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Placeholder({ title }) {
  return (
    <div className="bg-white rounded-2xl border shadow-sm p-10 text-center">
      <div className="mx-auto h-14 w-14 rounded-2xl flex items-center justify-center" style={{ background: brand.softRed, color: brand.red }}><ClipboardList size={26} /></div>
      <div className="mt-4 text-xl font-bold text-slate-900">{title}</div>
      <div className="mt-2 text-slate-500">该模块沿用统一中台设计规范：列表、筛选、详情、状态流转、数据下钻。</div>
    </div>
  );
}

function AdminContent({ active }) {
  if (active === "dashboard") return <Dashboard />;
  if (active === "materials" || active === "ai" || active === "cases") return <MaterialsPage />;
  if (active === "docs") return <DocsPage />;
  if (active === "performance") return <PerformancePage />;
  const found = navItems.find((x) => x.key === active);
  return <Placeholder title={found?.name || "模块页面"} />;
}

function BDPreview() {
  const tabs = [
    { name: "今日素材", icon: Image },
    { name: "我的门店", icon: Store },
    { name: "每日填报", icon: ClipboardList },
    { name: "我的绩效", icon: Target },
  ];
  return (
    <div className="bg-slate-950 p-3 rounded-[2.5rem] shadow-2xl w-[340px] max-w-full">
      <div className="bg-slate-50 rounded-[2rem] overflow-hidden h-[680px] flex flex-col">
        <div className="px-5 pt-5 pb-4 text-white" style={{ background: `linear-gradient(135deg, ${brand.red}, #B90013)` }}>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-bold">BD 工作台</div>
              <div className="text-xs opacity-80 mt-1">李仪航 · 华北大区</div>
            </div>
            <div className="h-10 w-10 rounded-xl bg-white/20 flex items-center justify-center"><Smartphone size={18} /></div>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-2">
            {[["上线", "8/60"], ["签约", "15"], ["渠道", "1/5"]].map(([a,b]) => (
              <div key={a} className="bg-white/15 rounded-2xl p-3 text-center">
                <div className="text-xs opacity-80">{a}</div>
                <div className="mt-1 font-bold">{b}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="p-4 flex-1 overflow-auto">
          <div className="grid grid-cols-2 gap-3">
            {tabs.map((t) => {
              const Icon = t.icon;
              return (
                <div key={t.name} className="bg-white rounded-2xl p-4 border shadow-sm">
                  <div className="h-9 w-9 rounded-xl flex items-center justify-center" style={{ background: brand.softRed, color: brand.red }}><Icon size={18} /></div>
                  <div className="mt-3 font-semibold text-sm text-slate-900">{t.name}</div>
                </div>
              );
            })}
          </div>
          <div className="mt-5 bg-white rounded-2xl p-4 border shadow-sm">
            <div className="font-bold text-slate-900">今天发什么</div>
            <div className="mt-3 p-3 rounded-xl" style={{ background: brand.softRed }}>
              <div className="text-xs font-semibold" style={{ color: brand.red }}>拓店素材</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">门店不只等客上门，也可以线上接单</div>
              <div className="mt-2 flex gap-2">
                <button className="flex-1 h-9 rounded-xl text-white text-xs font-semibold" style={{ background: brand.red }}>复制文案</button>
                <button className="flex-1 h-9 rounded-xl bg-white text-xs font-semibold text-slate-700">下载海报</button>
              </div>
            </div>
          </div>
          <div className="mt-5 bg-white rounded-2xl p-4 border shadow-sm">
            <div className="flex items-center justify-between">
              <div className="font-bold text-slate-900">待办门店</div>
              <span className="text-xs" style={{ color: brand.red }}>3 家</span>
            </div>
            <div className="mt-3 space-y-2">
              {storeRows.slice(0,3).map((s) => (
                <div key={s.name} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div>
                    <div className="text-sm font-semibold text-slate-800">{s.name}</div>
                    <div className="text-xs text-slate-400 mt-0.5">{s.channel}</div>
                  </div>
                  <span className="text-xs text-slate-500">{s.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="h-14 bg-white border-t grid grid-cols-4 text-[11px] text-slate-500">
          {[LayoutDashboard, Image, Store, UserRoundCheck].map((Icon, i) => (
            <div key={i} className={`flex flex-col items-center justify-center gap-1 ${i === 0 ? "font-semibold" : ""}`} style={i === 0 ? { color: brand.red } : {}}><Icon size={18} />{["首页","素材","门店","我的"][i]}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ChannelPreview() {
  const items = [
    ["今天发什么", "总部推荐拓店朋友圈", Image],
    ["怎么跟老板讲", "开场、报价、异议处理", MessageSquare],
    ["我的门店", "8 家签约，3 家上线", Store],
    ["资料下载", "合同、报价、上线表", Download],
    ["反馈问题", "直达负责 BD", AlertTriangle],
    ["学习课程", "选店、谈店、上线 SOP", BookOpen],
  ];
  return (
    <div className="bg-slate-950 p-3 rounded-[2.5rem] shadow-2xl w-[340px] max-w-full">
      <div className="bg-slate-50 rounded-[2rem] overflow-hidden h-[680px] flex flex-col">
        <div className="px-5 pt-5 pb-5 text-white" style={{ background: `linear-gradient(135deg, ${brand.red}, #B90013)` }}>
          <div className="text-lg font-bold">渠道工作台</div>
          <div className="text-xs opacity-80 mt-1">北京创新易通 · 负责 BD：李仪航</div>
          <div className="mt-5 bg-white/15 rounded-2xl p-4">
            <div className="text-xs opacity-80">我的门店进度</div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              {[["已签约","10"],["已上线","5"],["待处理","2"]].map(([a,b]) => <div key={a}><div className="text-xl font-bold">{b}</div><div className="text-[11px] opacity-80">{a}</div></div>)}
            </div>
          </div>
        </div>
        <div className="p-4 flex-1 overflow-auto">
          <div className="grid grid-cols-2 gap-3">
            {items.map(([name, desc, Icon]) => (
              <div key={name} className="bg-white rounded-2xl p-4 border shadow-sm">
                <div className="h-9 w-9 rounded-xl flex items-center justify-center" style={{ background: brand.softRed, color: brand.red }}><Icon size={18} /></div>
                <div className="mt-3 font-semibold text-sm text-slate-900">{name}</div>
                <div className="mt-1 text-[11px] text-slate-500 leading-relaxed">{desc}</div>
              </div>
            ))}
          </div>
          <div className="mt-5 bg-white rounded-2xl p-4 border shadow-sm">
            <div className="font-bold text-slate-900">总部今日推荐</div>
            <div className="mt-3 rounded-xl p-3" style={{ background: brand.softRed }}>
              <div className="text-xs font-semibold" style={{ color: brand.red }}>门店老板版</div>
              <div className="mt-1 text-sm font-semibold">同样一批货，多一个线上销售渠道</div>
              <div className="mt-2 flex gap-2"><button className="flex-1 h-9 rounded-xl text-white text-xs font-semibold" style={{ background: brand.red }}>复制发圈</button><button className="flex-1 h-9 rounded-xl bg-white text-xs font-semibold">生成海报</button></div>
            </div>
          </div>
          <div className="mt-5 bg-white rounded-2xl p-4 border shadow-sm">
            <div className="font-bold text-slate-900">待我配合</div>
            <div className="mt-3 space-y-2 text-sm">
              <div className="p-3 bg-slate-50 rounded-xl">骏恺便利店：补充商品信息表</div>
              <div className="p-3 bg-slate-50 rounded-xl">鑫旺生活超市：确认外卖提货点</div>
            </div>
          </div>
        </div>
        <div className="h-14 bg-white border-t grid grid-cols-4 text-[11px] text-slate-500">
          {[LayoutDashboard, Image, Store, MessageSquare].map((Icon, i) => (
            <div key={i} className={`flex flex-col items-center justify-center gap-1 ${i === 0 ? "font-semibold" : ""}`} style={i === 0 ? { color: brand.red } : {}}><Icon size={18} />{["首页","素材","门店","反馈"][i]}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ChatPreview() {
  return (
    <div className="bg-white rounded-[2rem] border shadow-xl overflow-hidden w-full max-w-5xl min-h-[680px] grid grid-cols-1 lg:grid-cols-[320px_1fr]">
      <div className="border-r bg-slate-50 p-4">
        <div className="font-bold text-slate-900">AI 销售助手</div>
        <div className="text-sm text-slate-500 mt-1">用对话完成素材、案例、日报、问题处理</div>
        <div className="mt-5 space-y-3">
          {["生成朋友圈素材", "生成门店案例海报", "查本周绩效", "写今日销售日报", "查合同模板", "处理代理商问题"].map((x, i) => (
            <div key={x} className={`p-3 rounded-2xl border ${i === 0 ? "text-white" : "bg-white"}`} style={i === 0 ? { background: brand.red, borderColor: brand.red } : {}}>
              <div className="text-sm font-semibold">{x}</div>
              <div className={`mt-1 text-xs ${i === 0 ? "text-white/75" : "text-slate-500"}`}>点击直接进入对话模板</div>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-col">
        <div className="h-16 border-b px-5 flex items-center justify-between">
          <div>
            <div className="font-bold text-slate-900">对话模式：生成拓店素材</div>
            <div className="text-xs text-slate-500 mt-0.5">适合不想填复杂表单的 BD / 市场部</div>
          </div>
          <Sparkles size={22} style={{ color: brand.red }} />
        </div>
        <div className="flex-1 p-6 space-y-5 bg-slate-50 overflow-auto">
          <div className="max-w-[75%] bg-white rounded-2xl p-4 border shadow-sm">
            <div className="text-sm text-slate-700 leading-relaxed">你想生成什么内容？可以直接说：帮我用“鑫旺生活超市”的案例，生成一条发给门店老板看的朋友圈和一张海报。</div>
          </div>
          <div className="ml-auto max-w-[75%] rounded-2xl p-4 text-white" style={{ background: brand.red }}>
            <div className="text-sm leading-relaxed">用鑫旺生活超市，已上线 20 天，日均 50 单，生成门店老板版朋友圈和海报标题。</div>
          </div>
          <div className="max-w-[82%] bg-white rounded-2xl p-4 border shadow-sm">
            <div className="text-sm font-semibold text-slate-900">已生成 3 个版本，可直接审核发布</div>
            <div className="mt-3 p-3 rounded-xl bg-slate-50 text-sm text-slate-700 leading-relaxed">版本 A：门店不只等客上门，也可以线上接单。鑫旺生活超市上线 20 天，日均订单稳定增长，同样一批货，多了一个线上销售入口……</div>
            <div className="mt-3 grid grid-cols-3 gap-2"><button className="h-9 rounded-xl text-white text-xs font-semibold" style={{ background: brand.red }}>生成海报</button><button className="h-9 rounded-xl bg-slate-100 text-xs font-semibold">改得更接地气</button><button className="h-9 rounded-xl bg-slate-100 text-xs font-semibold">发布到素材库</button></div>
          </div>
        </div>
        <div className="p-4 border-t bg-white">
          <div className="flex gap-3"><input className="flex-1 h-12 rounded-2xl bg-slate-50 px-4 text-sm outline-none" placeholder="输入：帮我生成招商朋友圈 / 查李仪航本周上线门店 / 生成日报..." /><button className="px-5 rounded-2xl text-white font-semibold" style={{ background: brand.red }}>发送</button></div>
        </div>
      </div>
    </div>
  );
}

export default function HaojisongUIDesignV1() {
  const [active, setActive] = useState("dashboard");
  const [mode, setMode] = useState("admin");

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <div className="p-4 lg:p-6">
        <div className="mb-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="text-2xl lg:text-3xl font-bold">豪急送销售赋能中台 UI 设计 V1</div>
            <div className="text-slate-500 mt-1">红色品牌主视觉 · 中台后台 + H5/小程序端 · AI 素材自动化导向</div>
          </div>
          <div className="bg-white rounded-2xl p-1 flex gap-1 border shadow-sm">
            <button onClick={() => setMode("admin")} className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 ${mode === "admin" ? "text-white" : "text-slate-600"}`} style={mode === "admin" ? { background: brand.red } : {}}><Monitor size={16} /> Web 后台</button>
            <button onClick={() => setMode("bd")} className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 ${mode === "bd" ? "text-white" : "text-slate-600"}`} style={mode === "bd" ? { background: brand.red } : {}}><Smartphone size={16} /> BD 端</button>
            <button onClick={() => setMode("channel")} className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 ${mode === "channel" ? "text-white" : "text-slate-600"}`} style={mode === "channel" ? { background: brand.red } : {}}><Users size={16} /> 渠道端</button>
            <button onClick={() => setMode("chat")} className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 ${mode === "chat" ? "text-white" : "text-slate-600"}`} style={mode === "chat" ? { background: brand.red } : {}}><MessageSquare size={16} /> 对话模式</button>
          </div>
        </div>

        {mode === "admin" ? (
          <div className="h-[calc(100vh-120px)] min-h-[760px] bg-white rounded-[2rem] shadow-xl overflow-hidden flex border">
            <Sidebar active={active} setActive={setActive} />
            <main className="flex-1 flex flex-col min-w-0 bg-slate-50">
              <Topbar />
              <div className="p-4 lg:p-8 overflow-auto">
                <AdminContent active={active} />
              </div>
            </main>
          </div>
        ) : mode === "bd" ? (
          <div className="min-h-[760px] rounded-[2rem] bg-white border shadow-xl p-6 flex flex-col lg:flex-row gap-8 items-center justify-center">
            <BDPreview />
            <div className="max-w-xl"><div className="inline-flex px-3 py-1 rounded-full text-sm font-semibold" style={{ background: brand.softRed, color: brand.red }}>BD 端设计重点</div><h2 className="mt-4 text-3xl font-bold text-slate-900">围绕上店目标和每日动作</h2><p className="mt-4 text-slate-600 leading-relaxed">BD 端重点是今日素材、我的渠道、我的门店、每日填报、我的绩效、问题处理。数据尽量由门店状态自动汇总，减少重复填报。</p></div>
          </div>
        ) : mode === "channel" ? (
          <div className="min-h-[760px] rounded-[2rem] bg-white border shadow-xl p-6 flex flex-col lg:flex-row gap-8 items-center justify-center">
            <ChannelPreview />
            <div className="max-w-xl"><div className="inline-flex px-3 py-1 rounded-full text-sm font-semibold" style={{ background: brand.softRed, color: brand.red }}>渠道端设计重点</div><h2 className="mt-4 text-3xl font-bold text-slate-900">让代理商知道今天怎么拓店</h2><p className="mt-4 text-slate-600 leading-relaxed">渠道端不展示复杂管理后台，只保留：今天发什么、怎么跟老板讲、我的门店进度、资料下载、反馈问题、学习课程、联系 BD。</p><div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">{["总部推荐素材", "老板话术", "门店进度", "待配合事项", "合同资料", "反馈问题"].map((x) => <div key={x} className="flex items-center gap-2 text-sm text-slate-700"><CheckCircle2 size={16} style={{ color: brand.red }} /> {x}</div>)}</div></div>
          </div>
        ) : (
          <div className="min-h-[760px] rounded-[2rem] bg-white border shadow-xl p-6 flex items-center justify-center"><ChatPreview /></div>
        )}
      </div>
    </div>
  );
}
