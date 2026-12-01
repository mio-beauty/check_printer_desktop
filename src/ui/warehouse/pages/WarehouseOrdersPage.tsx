import * as React from "react";

import { CheckCircle2, Clock, Loader2, Package, Phone, Search, TriangleAlert, User } from "lucide-react";
import { useAutoAnimate } from "@formkit/auto-animate/react";

import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { Skeleton } from "../../../components/ui/skeleton";

import { formatSum, hasPendingReceiptUpdate, percent } from "../ui";
import type { OrderItem } from "../types";
import type { WarehouseQueueState } from "../useWarehouseQueue";
import { cn } from "../../../lib/utils";
import { BoxCheckIcon, ProfileFilledIcon } from "@/components/icons";
import { useTitleBarActivity } from "../../components/titlebar-activity";


function StatusFilterChip(props: {
  active: boolean;
  label: string;
  srLabel?: string;
  icon: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      disabled={props.disabled}
      aria-label={props.srLabel ?? props.label}
      aria-pressed={props.active}
      className={cn(
        "warehouse-status-filter inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-[background-color,color,box-shadow] duration-150",
        props.active ? "bg-violet-100 text-violet-700" : "text-[#747479] hover:bg-[#F6F3FF] hover:text-[#5B21B6]",
        props.disabled && "opacity-60",
      )}
    >
      <span>{props.icon}</span>
      <span>{props.label}</span>
    </button>
  );
}

function safeToUpper(s: string | null | undefined): string {
  return String(s || "").toUpperCase();
}

function formatRuDateTime(input: string | null | undefined): string | null {
  const iso = String(input || "").trim();
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;

  const parts = new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(d);

  const day = parts.find((p) => p.type === "day")?.value;
  const monthRaw = parts.find((p) => p.type === "month")?.value;
  const hour = parts.find((p) => p.type === "hour")?.value;
  const minute = parts.find((p) => p.type === "minute")?.value;

  if (!day || !monthRaw || !hour || !minute) return null;
  const month = monthRaw.replace(/\.$/, "");
  return `${day} ${month}, ${hour}:${minute}`;
}

function ProgressCircle(props: { value: number; label: string }) {
  const r = 16;
  const cx = 18;
  const cy = 18;
  const circumference = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, Number(props.value) || 0));
  const dashoffset = circumference - (pct / 100) * circumference;

  return (
    <div className="relative grid h-12 w-12 place-items-center rounded-full bg-transparent">
      <svg viewBox="0 0 36 36" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <circle cx={18} cy={18} r={r} className="fill-none stroke-[#F0F0F0]" strokeWidth="3.5" />
        <circle
          cx={18}
          cy={18}
          r={r}
          className="warehouse-progress-ring fill-none stroke-emerald-500"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashoffset}
          transform="rotate(-90 18 18)"
        />
      </svg>
      <div className="text-xs font-semibold text-black">{props.label}</div>
    </div>
  );
}

function OrderStateMark() {
  return (
    <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#16C55B]" aria-label="Собрано">
      <BoxCheckIcon className="h-6 w-6 [filter:brightness(0)_invert(1)]" />
    </div>
  );
}

function OrderCardSkeleton() {
  return (
    <div className="warehouse-order-card-skeleton">
      <div className="flex items-start justify-between gap-3 border-b border-[#F0F0F0] pb-3">
        <div className="min-w-0 space-y-2">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-3.5 w-40 max-w-full" />
        </div>
        <Skeleton className="h-12 w-12 rounded-full" />
      </div>

      <div className="grid gap-1 pt-2">
        <div className="flex items-center justify-between gap-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <Skeleton className="h-4 w-4 shrink-0 rounded-full" />
            <Skeleton className="h-4 w-32 max-w-full" />
          </div>
          <Skeleton className="h-3.5 w-24 max-w-[35%]" />
        </div>
        <div className="flex items-center justify-between gap-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <Skeleton className="h-4 w-4 shrink-0 rounded" />
            <Skeleton className="h-4 w-32 max-w-full" />
          </div>
          <Skeleton className="h-4 w-28 max-w-[40%]" />
        </div>
      </div>
    </div>
  );
}

export function OrderCard(props: {
  it: OrderItem;
  mode: WarehouseQueueState["mode"];
  reasonLabel: string | null;
  forcedUpdate: boolean;
  actionsDisabled: boolean;
  compact?: boolean;
  className?: string;
  onOpen: () => void;
  onPrimary?: () => void;
  primaryLabel?: string | null;
}) {
  const pct = percent(props.it.progress?.picked ?? 0, props.it.progress?.ordered ?? 0);
  const update = props.it.ms_update;
  const receiptPending = hasPendingReceiptUpdate(props.it.printed, update);
  const hasUpdateWarning = update?.status_review_required || update?.picking_review_required || receiptPending;
  const statusUp = safeToUpper(props.it.picking_status);
  const printStatus = props.it.print_status ?? (props.it.printed === 1 ? "printed" : "not_printed");
  const orderStatusLabel =
    printStatus === "print_failed"
      ? "Ошибка печати"
      : statusUp === "PICK_FAILED"
        ? "Ошибка сборки"
        : statusUp === "PARTIALLY_PICKED"
          ? "Собрано частично"
          : null;
  const createdAtRaw =
    (props.it as any).created_at ??
    (props.it as any).createdAt ??
    (props.it as any).created ??
    (props.it as any).order_created_at ??
    (props.it as any).orderCreatedAt ??
    props.it.started_at ??
    null;
  const createdAt = formatRuDateTime(createdAtRaw);
  const finishedAt = formatRuDateTime(props.it.finished_at ?? null);
  const showFinishedMeta = (statusUp === "PICKED" || statusUp === "PARTIALLY_PICKED") && Boolean(finishedAt);
  const finisherLabel =
    (props.it.finished_by_display && String(props.it.finished_by_display).trim()) ||
    (props.it.finished_by_user_id != null ? `User #${props.it.finished_by_user_id}` : null);
  const isOrdersListCard = props.className?.split(/\s+/).includes("warehouse-order-list-card") ?? false;

  return (
    <div
      role="button"
      tabIndex={props.forcedUpdate ? -1 : 0}
      onClick={() => {
        if (props.forcedUpdate) return;
        props.onOpen();
      }}
      onKeyDown={(e) => {
        if (props.forcedUpdate) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          props.onOpen();
        }
      }}
      className={cn(
        "warehouse-queue-card group cursor-pointer rounded-2xl border p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        isOrdersListCard
          ? "border-[#E5E5E5] bg-white transition-[background-color,border-color,box-shadow] duration-150 hover:border-[#D9D9D9] hover:bg-white active:bg-[#FAFAFA]"
          : "border-[#F1F1F1] bg-[#F8F8F8] transition-[background-color,border-color,box-shadow,transform] duration-150 hover:-translate-y-px hover:border-[#E6E6E6] hover:bg-white active:translate-y-0",
        props.className,
        props.forcedUpdate && "cursor-not-allowed opacity-70",
      )}
    >
      <div className={cn("flex shrink-0 items-start justify-between gap-2 border-b", isOrdersListCard ? "border-[#ECECEC]" : "border-[#F4F4F4]")}>
        <div className={cn("min-w-0 p-3", props.compact && "flex-1")}>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <div className={cn("truncate font-semibold", props.compact ? "text-base" : "text-lg")}>{props.it.number ? `#${props.it.number}` : `#${props.it.id}`}</div>
            {orderStatusLabel ? (
              <Badge
                variant="outline"
                className={cn(
                  "max-w-full truncate rounded-md px-1.5 py-0 text-[11px] font-medium leading-4",
                  printStatus === "print_failed" || statusUp === "PICK_FAILED"
                    ? "border-red-200 bg-red-50 text-red-600"
                    : "border-emerald-200 bg-emerald-50 text-emerald-700",
                )}
              >
                {orderStatusLabel}
              </Badge>
            ) : null}
          </div>
          <div className={cn("mt-1 text-xs text-muted-foreground", props.compact && "text-[12px]")}>Заказ создан: {createdAt ?? "—"}</div>
          {update?.updated_at && hasUpdateWarning && (
            <div className={cn("mt-2 flex flex-wrap gap-1.5", props.compact && "mt-1 gap-1")}>
              <Badge variant="outline" className="max-w-full truncate border-amber-200 bg-amber-50 text-amber-800" title={update.fields.join(", ")}>
                Обновлён в МойСкладе · {formatRuDateTime(update.updated_at)}
              </Badge>
              {update.status_review_required && <Badge variant="secondary">Проверьте статус</Badge>}
              {update.picking_review_required && <Badge variant="destructive">Нужна сверка</Badge>}
              {receiptPending && <Badge variant="secondary">Нужен актуальный чек</Badge>}
            </div>
          )}
        </div>



        <div className="flex shrink-0 items-center gap-2 p-3">
          {statusUp === "PICKED" ? <OrderStateMark /> : <ProgressCircle value={pct} label={`${Math.round(pct)}%`} />}
        </div>

      </div>

      <div className={cn("warehouse-order-card-body grid py-2 text-[14px]", props.compact && "py-1 text-[12px]")}>

        <div className={cn("flex items-center justify-between gap-3 px-3 py-2", props.compact && "py-1.5")}>
          <div className={cn("flex min-w-0 items-center gap-2 text-black", props.compact ? "text-[13px]" : "text-[14px]")}>
            <ProfileFilledIcon className={cn("shrink-0 text-[#757575]", props.compact ? "h-4 w-4" : "h-5 w-5")} />
            <span className="truncate" title={props.it.client_name || "—"}>{props.it.client_name || "—"}</span>
          </div>
          <div className={cn("flex min-w-0 items-center justify-end text-[#757575]", props.compact ? "max-w-[104px] text-[12px]" : "gap-2 text-[14px]")}>
            <span className="truncate font-mono" title={props.it.client_phone || "—"}>{props.it.client_phone || "—"}</span>
          </div>
        </div>
        <div className={cn("flex items-center justify-between gap-3 px-3 py-2", props.compact && "py-1.5")}>
          <div className={cn("flex min-w-0 items-center gap-2 text-black", props.compact ? "text-[12px]" : "text-[14px]")}>
            <BoxCheckIcon className={cn("shrink-0 text-[#757575]", props.compact ? "h-4 w-4" : "h-5 w-5")} />
            <span>Товаров в заказе</span>
          </div>
          <div className={cn("flex shrink-0 items-center gap-2", props.compact && "gap-1.5")}>
            <Badge variant="secondary" className="rounded-full justify-center bg-[#757575] px-1.5 py-0 font-medium text-white">
              {props.it.items_count ?? "—"}
            </Badge>
            <div className={cn("border-l border-[#e5e5e5] pl-2 font-medium tabular-nums", isOrdersListCard && "whitespace-nowrap", props.compact ? "text-[12px]" : "text-[14px]")}>{formatSum(props.it.total)} сум</div>
          </div>
        </div>
      </div>
      {showFinishedMeta ? (
        <div className="shrink-0 border-t border-[#EDEDED] px-3 py-[10px] text-[13px] text-[#757575]">
          <div>Заказ собран: {finishedAt}</div>
          <div>Собирал: {finisherLabel ?? "—"}</div>
        </div>
      ) : null}

      {props.mode === "problems" && props.it.partial_reason_comment ? (
        <div className={cn("mt-3 line-clamp-2 text-xs text-muted-foreground", isOrdersListCard && "border-t border-[#EDEDED] px-3 py-2")}>
          Комментарий: {String(props.it.partial_reason_comment)}
        </div>
      ) : null}


    </div>
  );
}

export function WarehouseOrdersPage(props: {
  s: WarehouseQueueState;
  chromeTabs: React.ReactNode;
  offline: boolean;
  offlineReason?: string | null;
  forcedUpdate: boolean;
  authPhone?: string | null;
  actionsDisabled: boolean;
  partialReasons: Array<{ code: string; label: string }>;
}) {
  const s = props.s;
  const [listRef] = useAutoAnimate<HTMLDivElement>({ duration: 220, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  const { setActivity } = useTitleBarActivity();

  React.useEffect(() => {
    if (s.loading) {
      setActivity({
        label: "Загрузка",
        tone: "bg-[#F6F6F7] text-[#747479]",
        icon: <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />,
        title: "Загрузка списка заказов",
      });
      return;
    }
    if (s.refreshing) {
      setActivity({
        label: "Обновление",
        tone: "bg-[#F6F6F7] text-[#747479]",
        icon: <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />,
        title: "Обновление списка заказов",
      });
      return;
    }
    setActivity(null);
  }, [s.loading, s.refreshing, setActivity]);

  React.useEffect(() => {
    return () => setActivity(null);
  }, [setActivity]);

  const headerTitle = s.mode === "problems" ? "Проблемы" : "Очередь заказов";
  const searchPlaceholder =
    s.mode === "problems" ? "Поиск по номеру, ID, телефону, коду" : "Поиск по номеру, ID, телефону";

  const visibleItems = React.useMemo(() => {
    const items = Array.isArray(s.data?.items) ? s.data!.items : [];

    // Safety net: completed orders must live only inside the dedicated completed filter.
    const filtered =
      s.mode === "queue" && safeToUpper(s.statusFilter) !== "PICKED"
        ? items.filter((it) => {
            const statusUp = safeToUpper(it.picking_status);
            return statusUp !== "PICKED" && statusUp !== "PARTIALLY_PICKED";
          })
        : items;

    const score = (it: OrderItem) => percent(Number(it.progress?.picked ?? 0), Number(it.progress?.ordered ?? 0));

    return [...filtered].sort((a, b) => {
      const diff = score(b) - score(a);
      if (diff !== 0) return diff;
      return (b.id ?? 0) - (a.id ?? 0);
    });
  }, [s.data?.items, s.mode, s.statusFilter]);

  return (
    <div className="space-y-4">
      {props.chromeTabs}

      <div className="warehouse-orders-content overflow-hidden">
        <div className="bg-white px-4 py-4 text-black">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h1 className="text-[24px] font-semibold tracking-tight">{headerTitle}</h1>
          </div>
        </div>

        <div className="h-px bg-black/10" />

        <div className="bg-white px-4 py-4 text-black">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full min-w-[275px] max-w-[350px]">
              <Search
                className="pointer-events-none absolute left-2 top-1/2 h-[20px] w-[20px] -translate-y-1/2 text-[#747479]"
                color="#747479"
              />
              <Input
                value={s.q}
                onChange={(e) => s.setQ(e.target.value)}
                placeholder={searchPlaceholder}
                className="h-9 rounded-lg border-[#E5E5E5] bg-white pl-9 text-black shadow-[0_1px_2px_rgb(19_19_20_/_4%)] placeholder:text-[#747479]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
              {s.mode === "queue" ? (
                <>
                  <StatusFilterChip
                    active={s.statusFilter === "TO_PICK"}
                    label="К сборке"
                    srLabel="Фильтр 1"
                    icon={<CheckCircle2 className="h-4 w-4" />}
                    onClick={() => s.setStatusFilter("TO_PICK")}
                    disabled={s.loading}
                  />
                  <StatusFilterChip
                    active={s.statusFilter === "PICKING"}
                    label="Собирается"
                    srLabel="Фильтр 2"
                    icon={<Clock className="h-4 w-4" />}
                    onClick={() => s.setStatusFilter("PICKING")}
                    disabled={s.loading}
                  />
                  <StatusFilterChip
                    active={s.statusFilter === "PICKED"}
                    label="Собрано"
                    srLabel="Фильтр 3"
                    icon={<CheckCircle2 className="h-4 w-4" />}
                    onClick={() => s.setStatusFilter("PICKED")}
                    disabled={s.loading}
                  />
                </>
              ) : (
                <>
                  <StatusFilterChip
                    active={s.statusFilter === "PICK_FAILED"}
                    label="Ошибка"
                    srLabel="Фильтр A"
                    icon={<TriangleAlert className="h-5 w-5" />}
                    onClick={() => s.setStatusFilter("PICK_FAILED")}
                    disabled={s.loading}
                  />
                </>
              )}

            </div>
          </div>
        </div>
      </div>


      <section className="warehouse-orders-section" aria-label={s.mode === "problems" ? "Проблемные заказы" : "Очередь заказов"}>
          <div className="space-y-1">
            <h2 className="text-lg font-semibold leading-6">{s.mode === "problems" ? "Список проблемных заказов" : "Список"}</h2>
            <p className="text-sm leading-5 text-[#747479]">
              {s.mode === "problems"
                ? "PICK_FAILED. Можно открыть заказ и посмотреть причину и аудит."
                : "Заказы для сборки. Клик по заказу открывает экран сборки."}
            </p>
          </div>
          {s.error && <Badge role="alert" variant="destructive">{s.error}</Badge>}

          <div className="warehouse-orders-grid" ref={listRef}>
            {s.loading ? (
              <>
                {Array.from({ length: 6 }).map((_, idx) => (
                  <OrderCardSkeleton key={`sk-${idx}`} />
                ))}
              </>
            ) : (
              <>
                {visibleItems.length === 0 && <div className="warehouse-empty-state text-sm">Пусто.</div>}

                {visibleItems.map((it) => {
                  const statusUp = safeToUpper(it.picking_status);
                  const primaryCta =
                    it.active_session_id || statusUp === "PICKING"
                      ? "Продолжить"
                      : statusUp === "PICKED" || statusUp === "PARTIALLY_PICKED" || statusUp === "PICK_FAILED"
                        ? "Открыть"
                        : "Начать";
                  const ctaDisabled = props.actionsDisabled;
                  const reasonLabel = it.partial_reason_code
                    ? props.partialReasons.find((r) => r.code === it.partial_reason_code)?.label || it.partial_reason_code
                    : null;

                  return (
                    <OrderCard
                      key={it.id}
                      it={it}
                      mode={s.mode}
                      reasonLabel={reasonLabel}
                      forcedUpdate={props.forcedUpdate}
                      actionsDisabled={ctaDisabled}
                      onOpen={() => void s.openDetail(it.id)}
                      className="warehouse-order-list-card"
                      onPrimary={
                        s.mode === "queue"
                          ? () => (primaryCta === "Начать" ? void s.pickingStart(it.id) : void s.openDetail(it.id))
                          : undefined
                      }
                      primaryLabel={s.mode === "queue" ? primaryCta : null}
                    />
                  );
                })}
              </>
            )}
          </div>
      </section>
    </div>
  );
}
