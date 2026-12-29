"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import {
  AlertTriangle,
  Archive,
  Check,
  CloudUpload,
  Download,
  FileArchive,
  HardDrive,
  Image as ImageIcon,
  LayoutTemplate,
  Music2,
  Palette,
  Save,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Type,
  Upload,
  type LucideProps,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ColorField, SwitchRow } from "@/components/editor/EditorFields";
import { useSettings, useToast } from "@/components/providers/AppProviders";
import { usePwa } from "@/components/providers/PwaProvider";
import { db } from "@/lib/db";
import { getStorageEstimate } from "@/lib/assets";
import { THEME_LIST, BLOCK_FONT_OPTIONS } from "@/lib/themes";
import { clearAllLocalData } from "@/lib/repository";
import { withBasePath } from "@/lib/basePath";
import { exportFullBackup, importFullBackup } from "@/lib/export/backup";
import type { AppThemeId } from "@/lib/types";
import { cn, formatBytes } from "@/lib/utils";

const APP_THEMES: Array<{
  id: AppThemeId;
  name: string;
  description: string;
  swatches: string[];
  background: string;
  ink: string;
}> = [
  {
    id: "cream",
    name: "Cream",
    description: "奶油白、浅粉与暖纸色。默认的私人手账氛围。",
    swatches: ["#f5f0e6", "#d98a9b", "#7a6d61", "#2f2823"],
    background: "#f5f0e6",
    ink: "#2f2823",
  },
  {
    id: "midnight",
    name: "Midnight",
    description: "深色夜晚、雾粉与旧金。适合在深夜写故事。",
    swatches: ["#17161a", "#e9a5b7", "#d8c198", "#f2ece2"],
    background: "#17161a",
    ink: "#f2ece2",
  },
  {
    id: "meadow",
    name: "Meadow",
    description: "雾绿、薄荷与浅粉。像一间有阳光的小书房。",
    swatches: ["#edf0e4", "#d6929d", "#647364", "#27352a"],
    background: "#edf0e4",
    ink: "#27352a",
  },
];

function SettingsSection({
  id,
  icon: Icon,
  eyebrow,
  title,
  description,
  children,
}: {
  id?: string;
  icon: ComponentType<LucideProps>;
  eyebrow: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="panel scroll-mt-24 p-5 sm:p-7">
      <div className="mb-5 flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[var(--accent-soft)] text-[var(--accent-strong)]">
          <Icon className="h-4 w-4" />
        </span>
        <div>
          <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-strong)]">
            {eyebrow}
          </p>
          <h2 className="mt-0.5 font-display text-[27px] font-semibold leading-tight">{title}</h2>
          {description && (
            <p className="mt-1.5 max-w-2xl text-[12px] leading-relaxed text-[var(--muted)]">{description}</p>
          )}
        </div>
      </div>
      {children}
    </section>
  );
}

export default function SettingsPage() {
  const { settings, updateSettings } = useSettings();
  const { toast } = useToast();
  const pwa = usePwa();
  const projects = useLiveQuery(() => db.projects.toArray(), []);
  const assets = useLiveQuery(() => db.assets.toArray(), []);
  const fontCount = (assets ?? []).filter((asset) => asset.type === "font").length;
  const musicCount = (assets ?? []).filter((asset) => asset.type === "music").length;
  const imageCount = (assets ?? []).filter((asset) => ["image", "sticker", "background"].includes(asset.type)).length;
  const historyCount = useLiveQuery(() => db.history.count(), []);
  const [storage, setStorage] = useState({ usage: 0, quota: 0, persisted: false });
  const [busy, setBusy] = useState<string | null>(null);
  const [pendingRestoreFile, setPendingRestoreFile] = useState<File | null>(null);
  const [clearOpen, setClearOpen] = useState(false);
  const restoreInputRef = useRef<HTMLInputElement>(null);

  const refreshStorage = useCallback(async () => {
    setStorage(await getStorageEstimate());
  }, []);

  useEffect(() => {
    void refreshStorage();
  }, [refreshStorage, projects?.length, assets?.length]);

  const storagePercent = storage.quota > 0 ? Math.min(100, (storage.usage / storage.quota) * 100) : 0;

  const handleFullBackup = async () => {
    if (busy) return;
    setBusy("backup");
    try {
      const filename = await exportFullBackup();
      toast(`完整备份已导出：${filename}。请把它保存在安全的地方。`);
    } catch (error) {
      toast(error instanceof Error ? error.message : "导出完整备份失败。", "error");
    } finally {
      setBusy(null);
    }
  };

  const handleRestore = async () => {
    if (!pendingRestoreFile) return;
    setBusy("restore");
    try {
      const result = await importFullBackup(pendingRestoreFile);
      setPendingRestoreFile(null);
      toast(`备份已恢复：${result.projects} 个作品、${result.assets} 个素材。页面即将刷新。`);
      window.setTimeout(() => window.location.assign(withBasePath("/")), 600);
    } catch (error) {
      setBusy(null);
      toast(error instanceof Error ? error.message : "恢复备份失败。", "error");
    }
  };

  const handleClear = async () => {
    setBusy("clear");
    try {
      await clearAllLocalData();
      toast("本地数据已清除。页面即将刷新。");
      window.setTimeout(() => window.location.assign(withBasePath("/")), 500);
    } catch (error) {
      setBusy(null);
      setClearOpen(false);
      toast(error instanceof Error ? error.message : "清除数据失败。", "error");
    }
  };

  const requestPersistentStorage = async () => {
    try {
      if (!navigator.storage?.persist) {
        toast("当前浏览器不支持申请持久存储。", "info");
        return;
      }
      const granted = await navigator.storage.persist();
      await refreshStorage();
      toast(
        granted
          ? "已获得持久存储。浏览器在空间不足时会更不倾向于清理你的数据。"
          : "浏览器没有授予持久存储，但这不影响你正常使用与导出备份。",
        granted ? "success" : "info",
      );
    } catch {
      toast("申请持久存储失败。", "error");
    }
  };

  const lastBackupHint = useMemo(() => {
    if (!storage.quota) return "正在读取本地存储配额…";
    return `${formatBytes(storage.usage)} / ${formatBytes(storage.quota)} · ${storagePercent.toFixed(1)}%`;
  }, [storage, storagePercent]);

  return (
    <>
      <div className="mx-auto w-full max-w-[1260px] px-5 py-10 md:px-8 lg:py-14">
        <div className="mb-8">
          <p className="eyebrow mb-3">
            <Sparkles className="h-3 w-3" /> SETTINGS
          </p>
          <h1 className="font-display text-[46px] font-medium leading-none tracking-[-0.03em] sm:text-[58px]">
            Settings
          </h1>
          <p className="mt-3 max-w-2xl text-[13.5px] leading-relaxed text-[var(--muted)]">
            调整这个小小工作室的样子与保存方式。所有设置都保存在本地，只影响这台设备上的你。
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
          <div className="min-w-0 space-y-5">
            {/* Appearance */}
            <SettingsSection
              id="appearance"
              icon={Palette}
              eyebrow="APPEARANCE"
              title="界面外观"
              description="应用本身的颜色与气质。它只影响工作室界面，不会改变作品里的视觉主题。"
            >
              <div className="grid gap-3 sm:grid-cols-3">
                {APP_THEMES.map((theme) => {
                  const active = settings.appTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => void updateSettings({ appTheme: theme.id })}
                      className={cn(
                        "overflow-hidden rounded-[20px] border text-left transition",
                        active
                          ? "border-[var(--ink)] shadow-[0_0_0_1px_var(--ink)]"
                          : "border-[var(--line-soft)] hover:-translate-y-0.5 hover:border-[var(--line)]",
                      )}
                    >
                      <div className="relative flex h-[92px] items-center justify-center" style={{ background: theme.background, color: theme.ink }}>
                        <span className="font-display text-[33px]">✦</span>
                        <span className="absolute bottom-3 left-3 font-mono text-[8px] uppercase tracking-[0.18em] opacity-60">
                          {theme.name}
                        </span>
                        <div className="absolute right-3 top-3 flex gap-1">
                          {theme.swatches.slice(1).map((swatch) => (
                            <span
                              key={swatch}
                              className="h-3.5 w-3.5 rounded-full border border-black/10"
                              style={{ background: swatch }}
                            />
                          ))}
                        </div>
                        {active && (
                          <span className="absolute right-3 bottom-3 flex h-5 w-5 items-center justify-center rounded-full" style={{ background: theme.ink, color: theme.background }}>
                            <Check className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                      <div className="bg-[var(--surface)] p-3.5">
                        <p className="text-[12.5px] font-semibold">{theme.name}</p>
                        <p className="mt-1 text-[10.5px] leading-relaxed text-[var(--muted)]">{theme.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </SettingsSection>

            {/* Installable PWA */}
            <SettingsSection
              id="install"
              icon={Smartphone}
              eyebrow="INSTALL / OFFLINE"
              title="安装到主屏幕"
              description="作为独立 App 打开本作品工作室。安装后会去掉浏览器地址栏，界面采用整屏 100vh 外壳，壁纸一直铺到 Home Indicator；核心页面也会缓存到本地。"
            >
              <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
                <div className="rounded-[18px] border border-[var(--line-soft)] bg-[var(--surface-2)] p-4">
                  {pwa.installed ? (
                    <div>
                      <p className="text-[13px] font-semibold text-[var(--ink)]">已经安装到这台设备</p>
                      <p className="mt-2 text-[11px] leading-relaxed text-[var(--muted)]">
                        从主屏幕图标打开时，会使用独立窗口并隐藏浏览器工具栏。
                      </p>
                    </div>
                  ) : pwa.canInstall ? (
                    <div>
                      <p className="text-[13px] font-semibold text-[var(--ink)]">
                        把这个工作台装进设备的应用列表
                      </p>
                      <p className="mt-2 text-[11px] leading-relaxed text-[var(--muted)]">
                        安装后像普通 App 一样离线可用。不必重新登录，原有的作品、图片和字体都会继续从本地数据库读取。
                      </p>
                      <Button
                        variant="primary"
                        size="sm"
                        className="mt-4"
                        icon={<Download className="h-3.5 w-3.5" />}
                        onClick={() =>
                          void pwa.promptInstall().then((outcome) => {
                            if (outcome === "accepted") toast("已开始安装 MY LITTLE UNIVERSE。");
                            else if (outcome === "dismissed") toast("已取消安装。", "info");
                            else toast("请使用浏览器菜单中的安装选项。", "info");
                          })
                        }
                      >
                        安装 MY LITTLE UNIVERSE
                      </Button>
                    </div>
                  ) : pwa.isIOS ? (
                    <div>
                      <p className="text-[13px] font-semibold text-[var(--ink)]">
                        在 iPhone / iPad 上添加到主屏幕
                      </p>
                      <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-[11px] leading-relaxed text-[var(--muted)]">
                        <li>用 Safari 打开这个页面。</li>
                        <li>点击底部工具栏的分享按钮。</li>
                        <li>选择「添加到主屏幕」，然后确认添加。</li>
                      </ol>
                    </div>
                  ) : (
                    <div>
                      <p className="text-[13px] font-semibold text-[var(--ink)]">
                        从浏览器菜单安装
                      </p>
                      <p className="mt-2 text-[11px] leading-relaxed text-[var(--muted)]">
                        打开浏览器菜单，选择「安装应用」「添加到主屏幕」或「创建快捷方式」。
                        Windows、macOS、Android 与 iOS 都可以将本工作室作为独立 PWA 打开。
                      </p>
                    </div>
                  )}
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3 rounded-[15px] border border-[var(--line-soft)] bg-[var(--surface-2)] px-3 py-2.5">
                    <span className="text-[11px] text-[var(--muted)]">显示模式</span>
                    <span className="font-mono text-[9px] uppercase tracking-wider text-[var(--ink)]">
                      {pwa.installed ? "standalone" : "browser"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-[15px] border border-[var(--line-soft)] bg-[var(--surface-2)] px-3 py-2.5">
                    <span className="text-[11px] text-[var(--muted)]">离线缓存</span>
                    <span className="font-mono text-[9px] uppercase tracking-wider text-[var(--ink)]">
                      {pwa.offlineReady ? "ready" : "preparing"}
                    </span>
                  </div>
                  <p className="pt-1 text-[10px] leading-relaxed text-[var(--faint)]">
                    离线缓存只保存界面外壳；作品与素材一直保存在这台设备的 IndexedDB 中，不需要网络。
                  </p>
                </div>
              </div>
            </SettingsSection>

            {/* New project defaults */}
            <SettingsSection
              id="defaults"
              icon={LayoutTemplate}
              eyebrow="NEW PROJECT DEFAULTS"
              title="新作品默认值"
              description="创建新作品时的初始视觉主题、字体与文字颜色。你随时可以在作品里覆盖它们。"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="field-label" htmlFor="default-theme">
                    默认视觉主题
                  </label>
                  <select
                    id="default-theme"
                    className="select"
                    value={settings.defaultThemeId}
                    onChange={(event) => void updateSettings({ defaultThemeId: event.target.value as typeof settings.defaultThemeId })}
                  >
                    {THEME_LIST.map((theme) => (
                      <option key={theme.id} value={theme.id}>
                        {theme.name} · {theme.nameEn}
                      </option>
                    ))}
                  </select>
                  <p className="field-hint">新作品打开时的主题。之后可以在编辑器顶部随时切换。</p>
                </div>
                <div>
                  <label className="field-label" htmlFor="default-font">
                    默认页面字体
                  </label>
                  <select
                    id="default-font"
                    className="select"
                    value={settings.defaultFont}
                    onChange={(event) => void updateSettings({ defaultFont: event.target.value })}
                  >
                    {BLOCK_FONT_OPTIONS.slice(0, 5).map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <p className="field-hint">适用于新建页面。每个页面仍可单独选择字体。</p>
                </div>
                <ColorField
                  label="默认正文颜色"
                  value={settings.defaultTextColor}
                  onChange={(defaultTextColor) => void updateSettings({ defaultTextColor })}
                  fallback="#352b24"
                  hint="留空时跟随每套视觉主题的默认颜色。"
                />
                <ColorField
                  label="默认强调色"
                  value={settings.defaultAccentColor}
                  onChange={(defaultAccentColor) => void updateSettings({ defaultAccentColor })}
                  fallback="#b95f49"
                  hint="会影响新页面里的引用线、标签等强调元素。"
                />
              </div>
            </SettingsSection>

            {/* Saving & editor */}
            <SettingsSection
              id="editor"
              icon={Save}
              eyebrow="EDITOR & SAVING"
              title="编辑与自动保存"
              description="自动保存会把修改写入当前浏览器的 IndexedDB。你仍然可以随时手动保存。"
            >
              <div className="space-y-3">
                <SwitchRow
                  checked={settings.autosave}
                  onChange={(autosave) => void updateSettings({ autosave })}
                  label="开启自动保存"
                  description="停止输入后自动保存。关闭后需要点击保存按钮或按 Ctrl/Cmd + S。"
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="field-label" htmlFor="autosave-delay">
                      自动保存延迟
                    </label>
                    <select
                      id="autosave-delay"
                      className="select"
                      value={settings.autosaveDelay}
                      onChange={(event) => void updateSettings({ autosaveDelay: Number(event.target.value) })}
                    >
                      <option value={300}>0.3 秒 · 更及时</option>
                      <option value={600}>0.6 秒 · 推荐</option>
                      <option value={1200}>1.2 秒 · 更安静</option>
                      <option value={2000}>2 秒 · 省电模式</option>
                    </select>
                  </div>
                  <div className="flex items-end pb-0.5">
                    <div className="w-full">
                      <SwitchRow
                        checked={settings.showPageNumbers}
                        onChange={(showPageNumbers) => void updateSettings({ showPageNumbers })}
                        label="显示页码"
                        description="控制页面底部与目录里的自动页码。"
                      />
                    </div>
                  </div>
                </div>
                <SwitchRow
                  checked={settings.compactEditor}
                  onChange={(compactEditor) => void updateSettings({ compactEditor })}
                  label="紧凑编辑器布局"
                  description="缩窄左右侧栏，给页面预览留出更多空间。"
                />
              </div>
            </SettingsSection>

            {/* Export */}
            <SettingsSection
              id="export"
              icon={Download}
              eyebrow="EXPORT DEFAULTS"
              title="默认导出设置"
              description="导出窗口会优先使用这里的选项，但每次导出时你仍然可以修改。"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="field-label" htmlFor="default-export-format">
                    默认图片格式
                  </label>
                  <select
                    id="default-export-format"
                    className="select"
                    value={settings.exportFormat}
                    onChange={(event) => void updateSettings({ exportFormat: event.target.value as "png" | "jpeg" })}
                  >
                    <option value="png">PNG · 无损，文件较大</option>
                    <option value="jpeg">JPG · 文件较小</option>
                  </select>
                </div>
                <div>
                  <label className="field-label" htmlFor="default-export-scale">
                    默认清晰度
                  </label>
                  <select
                    id="default-export-scale"
                    className="select"
                    value={settings.exportScale}
                    onChange={(event) => void updateSettings({ exportScale: Number(event.target.value) as 2 | 3 | 4 })}
                  >
                    <option value={2}>2x · 高清</option>
                    <option value={3}>3x · 超高清</option>
                    <option value={4}>4x · 印刷级</option>
                  </select>
                </div>
              </div>
            </SettingsSection>

            {/* Storage & backup */}
            <SettingsSection
              id="storage"
              icon={HardDrive}
              eyebrow="LOCAL STORAGE & BACKUP"
              title="本地存储与备份"
              description="所有作品、图片、字体、音乐和历史版本都保存在这个浏览器的 IndexedDB 里。清理浏览器数据前，请务必先导出完整备份。"
            >
              <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
                <div className="rounded-[20px] border border-[var(--line-soft)] bg-[var(--surface-2)] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--muted)]">
                      Browser storage
                    </p>
                    <span className={cn("inline-flex items-center gap-1 text-[10px] font-medium", storage.persisted ? "text-[var(--ok)]" : "text-[var(--muted)]")}>
                      <ShieldCheck className="h-3 w-3" />
                      {storage.persisted ? "持久存储已开启" : "未开启持久存储"}
                    </span>
                  </div>
                  <p className="mt-3 font-display text-[27px] font-semibold leading-none">
                    {storage.quota > 0 ? `${storagePercent.toFixed(1)}%` : "—"}
                  </p>
                  <p className="mt-1.5 text-[10.5px] text-[var(--muted)]">{lastBackupHint}</p>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--line-soft)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent)]"
                      style={{ width: `${Math.max(storage.usage > 0 ? 2 : 0, storagePercent)}%` }}
                    />
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-4"
                    onClick={() => void requestPersistentStorage()}
                  >
                    申请持久存储
                  </Button>
                  <p className="mt-2 text-[10px] leading-relaxed text-[var(--faint)]">
                    即使开启持久存储，也建议定期导出备份。
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: "作品", value: projects?.length ?? 0, icon: FileArchive },
                    { label: "图片与贴纸", value: imageCount, icon: ImageIcon },
                    { label: "字体", value: fontCount, icon: Type },
                    { label: "音乐", value: musicCount, icon: Music2 },
                    { label: "历史快照", value: historyCount ?? 0, icon: Archive },
                    { label: "素材总数", value: assets?.length ?? 0, icon: CloudUpload },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.label} className="rounded-[16px] border border-[var(--line-soft)] bg-[var(--surface)] p-3">
                        <Icon className="mb-2 h-4 w-4 text-[var(--accent-strong)]" />
                        <p className="font-display text-[25px] font-semibold leading-none">{item.value}</p>
                        <p className="mt-1 text-[10px] text-[var(--muted)]">{item.label}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-[20px] border border-[var(--line)] bg-[var(--surface)] p-4">
                  <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-[var(--accent-strong)]">
                    FULL BACKUP
                  </p>
                  <h3 className="mt-1.5 font-display text-[21px] font-semibold">导出完整备份</h3>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--muted)]">
                    一个 ZIP 文件，包含全部作品、素材、字体、设置与历史版本。可以在另一台设备上恢复。
                  </p>
                  <Button
                    variant="primary"
                    size="sm"
                    className="mt-4"
                    icon={<Download className="h-3.5 w-3.5" />}
                    onClick={() => void handleFullBackup()}
                    loading={busy === "backup"}
                    disabled={Boolean(busy)}
                  >
                    导出完整备份
                  </Button>
                </div>
                <div className="rounded-[20px] border border-[var(--line)] bg-[var(--surface)] p-4">
                  <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-[var(--accent-strong)]">
                    RESTORE
                  </p>
                  <h3 className="mt-1.5 font-display text-[21px] font-semibold">从完整备份恢复</h3>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--muted)]">
                    恢复会用备份里的数据替换这台设备上的当前数据。导入前会自动校验文件路径与类型。
                  </p>
                  <input
                    ref={restoreInputRef}
                    type="file"
                    accept=".zip,application/zip"
                    className="sr-only"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) setPendingRestoreFile(file);
                      event.target.value = "";
                    }}
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-4"
                    icon={<Upload className="h-3.5 w-3.5" />}
                    onClick={() => restoreInputRef.current?.click()}
                    disabled={Boolean(busy)}
                  >
                    选择备份文件
                  </Button>
                </div>
              </div>

              <div className="mt-5 rounded-[20px] border border-[var(--danger)] bg-[var(--danger-soft)] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--danger)]">
                      <AlertTriangle className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="font-display text-[21px] font-semibold text-[var(--ink)]">危险区域</h3>
                      <p className="mt-1 max-w-xl text-[11.5px] leading-relaxed text-[var(--muted)]">
                        清除本地数据会删除这台设备上的所有作品、素材、设置与历史版本。这个操作无法撤销，请先导出完整备份。
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Trash2 className="h-3.5 w-3.5" />}
                    className="border-[var(--danger)] text-[var(--danger)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                    onClick={() => setClearOpen(true)}
                    disabled={Boolean(busy)}
                  >
                    清除本地数据
                  </Button>
                </div>
              </div>

              <p className="mt-4 text-[10px] leading-relaxed text-[var(--faint)]">
                小提示：导入单个项目请前往 <Link className="underline underline-offset-2 hover:text-[var(--ink)]" href="/projects">My Projects</Link>，
                在书架页面选择「导入备份」。项目 ZIP 与完整备份是两种不同的文件，请按对应入口导入。
              </p>
            </SettingsSection>
          </div>

          <aside className="hidden lg:block">
            <div className="sticky top-24 space-y-2 rounded-[24px] border border-[var(--line-soft)] bg-[var(--surface-2)] p-3">
              <p className="label px-2 pb-1 pt-2">ON THIS PAGE</p>
              {[
                { href: "#appearance", label: "界面外观" },
                { href: "#defaults", label: "新作品默认值" },
                { href: "#editor", label: "编辑与自动保存" },
                { href: "#export", label: "默认导出设置" },
                { href: "#storage", label: "本地存储与备份" },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="block rounded-xl px-2.5 py-2 text-[11.5px] text-[var(--muted)] transition hover:bg-[var(--surface)] hover:text-[var(--ink)]"
                >
                  {item.label}
                </a>
              ))}
              <div className="mt-3 rounded-[16px] bg-[var(--surface)] p-3">
                <p className="label mb-1.5">REMEMBER</p>
                <p className="text-[10.5px] leading-relaxed text-[var(--muted)]">
                  Local-first 的意思是：你的资料属于你，也由你负责备份。
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingRestoreFile)}
        onClose={() => {
          if (busy !== "restore") setPendingRestoreFile(null);
        }}
        onConfirm={handleRestore}
        tone="primary"
        title="恢复完整备份？"
        description={
          <div className="space-y-2">
            <p>
              将使用 <span className="font-semibold text-[var(--ink)]">{pendingRestoreFile?.name}</span> 里的数据
              替换当前浏览器的全部作品、素材、设置与历史版本。
            </p>
            <p className="text-[var(--ink)]">恢复前建议先导出一次当前的完整备份。</p>
          </div>
        }
        confirmLabel={busy === "restore" ? "正在恢复…" : "确认恢复"}
        loading={busy === "restore"}
      />

      <ConfirmDialog
        open={clearOpen}
        onClose={() => {
          if (busy !== "clear") setClearOpen(false);
        }}
        onConfirm={handleClear}
        title="清除所有本地数据？"
        description={
          <div className="space-y-2">
            <p>这台设备上的所有作品、页面、素材、设置与历史版本都会被永久删除，无法恢复。</p>
            <p className="text-[var(--ink)]">请确认你已经导出了完整备份。</p>
          </div>
        }
        confirmLabel={busy === "clear" ? "正在清除…" : "我确认清除"}
        loading={busy === "clear"}
      />
    </>
  );
}
