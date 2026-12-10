import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Package,
  RefreshCw,
} from "lucide-react";

import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import type { WarehouseReturn, WarehouseReturnMutationResponse } from "../types";
import { cn } from "../../../lib/utils";
import scanIcon from "@/assets/icons/navigation/ic_scan.svg";
import scanErrorIcon from "@/assets/icons/navigation/ic_scan_error.svg";
import searchIcon from "@/assets/icons/navigation/ic_search_outlined.svg";
import emptyProductsIcon from "@/assets/icons/navigation/ic_gallery_vertical.png";

type ReturnTab = "awaiting" | "received";
type PendingScan = { queueId: number; barcode: string; operationId: string; quantity: number };

const RETURN_ERROR_MESSAGES_UZ: Record<string, string> = {
  invalid_payload: "Skan ma’lumotlari noto‘g‘ri. Qaytadan skanerlang.",
  invalid_barcode: "Shtrix-kod noto‘g‘ri. Uni qaytadan skanerlang.",
  invalid_operation_id: "Skan so‘rovini tayyorlab bo‘lmadi. Qaytadan urinib ko‘ring.",
  invalid_scan_quantity: "Mahsulot miqdori noto‘g‘ri.",
  invalid_return_id: "Qaytarim vazifasi topilmadi.",
  invalid_return_response: "Serverdan qaytgan javobni o‘qib bo‘lmadi. Ma’lumotni yangilang.",
  return_not_found: "Qaytarim vazifasi topilmadi yoki u endi faol emas.",
  unknown_return_barcode: "Bu shtrix-kod ushbu qaytarimdagi mahsulotlarga mos kelmadi.",
  return_already_received: "Bu qaytarim avval qabul qilingan. Ma’lumotni yangilang.",
  return_barcode_ambiguous: "Bu shtrix-kod bir nechta mahsulotga mos. Ombor mas’uliga murojaat qiling.",
  return_fractional_quantity_required: "Bu mahsulot kasrli miqdorda qabul qilinishi kerak. Miqdorni aniqlashtiring.",
  return_quantity_exceeded: "Skan qilingan miqdor kutilgan miqdordan oshib ketdi.",
  return_scan_incomplete: "Barcha mahsulotlar skan qilinmagan. Qolganlarini skanerlang.",
  operation_id_already_used: "Skan ID serverda boshqa ma’lumot bilan ishlatilgan. Ma’lumotni yangilang.",
  unauthorized: "Sessiya tugagan. Qaytadan tizimga kiring.",
  forbidden: "Qaytarimlarni ko‘rish yoki qabul qilish huquqi yo‘q.",
};

const RETURN_ERROR_MESSAGES_RU: Record<string, string> = {
  invalid_payload: "Данные сканирования неверны. Отсканируйте товар ещё раз.",
  invalid_barcode: "Штрих-код неверен. Отсканируйте товар ещё раз.",
  invalid_operation_id: "Не удалось подготовить запрос сканирования. Повторите попытку.",
  invalid_scan_quantity: "Указано неверное количество товара.",
  invalid_return_id: "Задача возврата не найдена.",
  invalid_return_response: "Не удалось прочитать ответ сервера. Обновите данные.",
  return_not_found: "Задача возврата не найдена или уже не активна.",
  unknown_return_barcode: "Этот штрих-код не относится к товарам в данном возврате.",
  return_already_received: "Этот возврат уже принят. Обновите данные.",
  return_barcode_ambiguous: "Штрих-код подходит к нескольким товарам. Обратитесь к ответственному сотруднику склада.",
  return_fractional_quantity_required: "Этот товар нужно принимать дробным количеством. Уточните количество.",
  return_quantity_exceeded: "Отсканированное количество превышает ожидаемое.",
  return_scan_incomplete: "Отсканированы не все товары. Просканируйте оставшиеся.",
  operation_id_already_used: "Идентификатор сканирования уже использован с другими данными. Обновите список.",
  unauthorized: "Сессия завершена. Войдите снова.",
  forbidden: "Нет прав на просмотр или приём возвратов.",
};

function readErrorCode(error: unknown): string {
  const value = error instanceof Error ? error.message : String(error ?? "");
  const message = value.replace(/^Error invoking remote method [^:]+:\s*/i, "").replace(/^Error:\s*/i, "").trim();
  const match = message.match(/\b(invalid_[a-z_]+|return_[a-z_]+|operation_id_already_used|unauthorized|forbidden)\b/i);
  return match?.[1]?.toLowerCase() ?? "";
}

function returnErrorMessage(error: unknown, action: "load" | "scan" | "accept"): string {
  const code = readErrorCode(error);
  const messages = navigator.language.toLowerCase().startsWith("uz") ? RETURN_ERROR_MESSAGES_UZ : RETURN_ERROR_MESSAGES_RU;
  if (code && messages[code]) return messages[code];
  if (code.startsWith("return_scan_failed_")) return navigator.language.toLowerCase().startsWith("uz") ? "Skan serverga yetib bormadi. Aloqani tekshirib, shu skanni qayta yuboring." : "Скан не дошёл до сервера. Проверьте соединение и повторите этот скан.";
  if (code.startsWith("return_accept_failed_")) return navigator.language.toLowerCase().startsWith("uz") ? "Qabul qilish tasdiqlanmadi. Aloqani tekshirib, qaytadan urinib ko‘ring." : "Приём возврата не подтверждён. Проверьте соединение и повторите попытку.";
  if (code.includes("unauthorized")) return messages.unauthorized;
  if (code.includes("forbidden")) return messages.forbidden;
  return action === "load"
    ? (navigator.language.toLowerCase().startsWith("uz") ? "Qaytarimlarni yuklab bo‘lmadi. Internet aloqasini tekshirib, qayta urinib ko‘ring." : "Не удалось загрузить возвраты. Проверьте подключение к интернету и повторите попытку.")
    : action === "scan"
      ? (navigator.language.toLowerCase().startsWith("uz") ? "Skan natijasi noma’lum. Xuddi shu skanni qayta yuboring yoki ma’lumotni yangilang." : "Результат сканирования неизвестен. Повторите тот же скан или обновите данные.")
      : (navigator.language.toLowerCase().startsWith("uz") ? "Qabul qilish natijasi noma’lum. Holatni yangilang yoki qaytadan urinib ko‘ring." : "Результат приёма неизвестен. Обновите данные или повторите попытку.");
}

function isComplete(item: WarehouseReturn): boolean {
  return item.lines.length > 0 && item.lines.every((line) =>
    Number.isFinite(line.scanned_quantity)
      && Number.isFinite(line.expected_quantity)
      && line.scanned_quantity + 1e-9 >= line.expected_quantity,
  );
}

function isReceived(item: WarehouseReturn): boolean {
  return item.status === "pending_sync" || item.status === "synced" || item.status === "sync_failed";
}

function statusLabel(item: WarehouseReturn): string {
  const isUzbek = navigator.language.toLowerCase().startsWith("uz");
  switch (item.status) {
    case "awaiting_receipt": return isUzbek ? "Qabul qilish kutilmoqda" : "Ожидает приёмки";
    case "pending_sync": return isUzbek ? "Sinxronizatsiya kutilmoqda" : "Ожидает синхронизации";
    case "synced": return isUzbek ? "Tasdiqlandi" : "Подтверждено";
    case "sync_failed": return isUzbek ? "Sinxronizatsiya xatosi" : "Ошибка синхронизации";
    default: return isUzbek ? "Holat yangilanmoqda" : "Статус обновляется";
  }
}

function formatPositionCount(value: number, isUzbek: boolean): string {
  if (isUzbek) return `${value} ta pozitsiya`;
  const plural = new Intl.PluralRules("ru-RU").select(value);
  const noun = plural === "one" ? "позиция" : plural === "few" ? "позиции" : "позиций";
  return `${new Intl.NumberFormat("ru-RU").format(value)} ${noun}`;
}

function formatQuantity(value: number): string {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 3 }).format(value);
}

function progressPercent(item: WarehouseReturn): number {
  const expected = item.lines.reduce((sum, line) => sum + Number(line.expected_quantity || 0), 0);
  if (expected <= 0) return 0;
  const scanned = item.lines.reduce((sum, line) => sum + Math.min(Number(line.scanned_quantity || 0), Number(line.expected_quantity || 0)), 0);
  return Math.round(scanned / expected * 100);
}

function isDefinitiveScanError(error: unknown): boolean {
  const code = readErrorCode(error);
  return [
    "invalid_payload", "invalid_barcode", "invalid_operation_id", "invalid_scan_quantity",
    "return_not_found", "unknown_return_barcode", "return_already_received",
    "return_barcode_ambiguous", "return_fractional_quantity_required",
    "return_quantity_exceeded", "operation_id_already_used", "unauthorized", "forbidden",
  ].includes(code);
}

function formatAcceptedAt(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function applyReturnResponse(
  items: WarehouseReturn[],
  response: WarehouseReturnMutationResponse,
): WarehouseReturn[] {
  return items.map((item) => item.queue_id === response.return.queue_id ? response.return : item);
}

export function WarehouseReturnsPage() {
  const [items, setItems] = React.useState<WarehouseReturn[]>([]);
  const [selectedQueueId, setSelectedQueueId] = React.useState<number | null>(null);
  const [activeTab, setActiveTab] = React.useState<ReturnTab>("awaiting");
  const [query, setQuery] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [scanError, setScanError] = React.useState<string | null>(null);
  const [scanBusy, setScanBusy] = React.useState(false);
  const [acceptBusy, setAcceptBusy] = React.useState(false);
  const [pendingScan, setPendingScan] = React.useState<PendingScan | null>(null);
  const [scanCode, setScanCode] = React.useState("");
  const [scanInputFocused, setScanInputFocused] = React.useState(false);
  const [scanQuantity, setScanQuantity] = React.useState("1");
  const [fractionalQuantityNeeded, setFractionalQuantityNeeded] = React.useState(false);
  const scanInputRef = React.useRef<HTMLInputElement | null>(null);
  const pendingScanRef = React.useRef<PendingScan | null>(null);
  const mutationBusyRef = React.useRef(false);
  const fetchingRef = React.useRef<number | null>(null);
  const requestSequenceRef = React.useRef(0);
  const mountedRef = React.useRef(false);
  const pollAttemptsRef = React.useRef(0);
  const hasLoadedRef = React.useRef(false);

  const selectedItem = items.find((item) => item.queue_id === selectedQueueId) ?? null;
  const awaitingItems = items.filter((item) => item.status === "awaiting_receipt");
  const receivedItems = items.filter(isReceived);
  const tabItems = activeTab === "awaiting" ? awaitingItems : receivedItems;
  const filteredItems = tabItems.filter((item) => {
    const normalized = query.trim().toLocaleLowerCase();
    return !normalized || [String(item.order_number ?? ""), String(item.queue_id)].some((value) => value.toLocaleLowerCase().includes(normalized));
  });

  const loadReturns = React.useCallback(async (manual = false, quiet = false) => {
    if (fetchingRef.current !== null) return;
    const fetchReturns = window.checkPrinter?.warehouseReturns;
    if (!fetchReturns) {
      setLoadError("Qaytarimlar funksiyasi ushbu ilova versiyasida mavjud emas.");
      setLoading(false);
      return;
    }

    const requestSequence = ++requestSequenceRef.current;
    fetchingRef.current = requestSequence;
    if (manual) setRefreshing(true);
    else if (!quiet && !hasLoadedRef.current) setLoading(true);
    if (!quiet) setLoadError(null);

    try {
      const response = await fetchReturns();
      if (!mountedRef.current || requestSequence !== requestSequenceRef.current) return;
      const nextItems = Array.isArray(response.items) ? response.items : [];
      hasLoadedRef.current = true;
      setItems(nextItems);
      setSelectedQueueId((current) => current != null && nextItems.some((item) => item.queue_id === current)
        ? current
        : (nextItems.find((item) => item.status === "awaiting_receipt") ?? nextItems[0])?.queue_id ?? null);
    } catch (error) {
      if (mountedRef.current && requestSequence === requestSequenceRef.current) {
        setLoadError(returnErrorMessage(error, "load"));
      }
    } finally {
      if (fetchingRef.current === requestSequence) fetchingRef.current = null;
      if (mountedRef.current && requestSequence === requestSequenceRef.current) {
        setLoading(false);
        if (manual) setRefreshing(false);
      }
    }
  }, []);

  React.useEffect(() => {
    mountedRef.current = true;
    void loadReturns();
    return () => {
      mountedRef.current = false;
      requestSequenceRef.current++;
      // StrictMode replays this effect; let the next setup start a fresh request.
      fetchingRef.current = null;
    };
  }, [loadReturns]);

  React.useEffect(() => {
    if (!items.some((item) => item.status === "pending_sync")) {
      pollAttemptsRef.current = 0;
      return;
    }
    const intervalId = window.setInterval(() => {
      if (pollAttemptsRef.current >= 20) {
        window.clearInterval(intervalId);
        return;
      }
      pollAttemptsRef.current++;
      void loadReturns(false, true);
    }, 15000);
    return () => window.clearInterval(intervalId);
  }, [items, loadReturns]);

  React.useEffect(() => {
    if (filteredItems.length === 0) {
      if (selectedQueueId !== null) setSelectedQueueId(null);
      return;
    }
    if (!filteredItems.some((item) => item.queue_id === selectedQueueId)) {
      setSelectedQueueId(filteredItems[0].queue_id);
    }
  }, [filteredItems, selectedQueueId]);

  React.useEffect(() => {
    if (selectedItem?.status !== "awaiting_receipt") {
      setScanInputFocused(false);
      return;
    }
    const focusScanner = (event: KeyboardEvent) => {
      if (event.key !== "F2") return;
      event.preventDefault();
      scanInputRef.current?.focus();
      setScanError(null);
    };
    window.addEventListener("keydown", focusScanner);
    return () => window.removeEventListener("keydown", focusScanner);
  }, [selectedItem?.queue_id, selectedItem?.status]);

  const submitScan = React.useCallback(async (retry = false) => {
    if (mutationBusyRef.current || acceptBusy || !selectedItem || selectedItem.status !== "awaiting_receipt") return;
    const scan = retry ? pendingScanRef.current : null;
    const barcode = (scan?.barcode ?? scanCode).trim();
    const quantity = scan?.quantity ?? Number(scanQuantity);
    if (!barcode) return;
    if (barcode.length > 128) {
      setScanError(navigator.language.toLowerCase().startsWith("uz") ? "Shtrix-kod 128 belgidan oshmasligi kerak." : "Штрих-код не должен превышать 128 символов.");
      return;
    }
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setScanError(navigator.language.toLowerCase().startsWith("uz") ? "Miqdor noldan katta musbat son bo‘lishi kerak." : "Количество должно быть положительным числом.");
      return;
    }

    const apiScan = window.checkPrinter?.warehouseReturnScan;
    if (!apiScan) {
      setScanError(navigator.language.toLowerCase().startsWith("uz") ? "Skan funksiyasi ushbu ilova versiyasida mavjud emas." : "Функция сканирования недоступна в этой версии приложения.");
      return;
    }

    const operation = scan ?? {
      queueId: selectedItem.queue_id,
      barcode,
      operationId: `scan-${crypto.randomUUID()}`,
      quantity,
    };
    if (operation.queueId !== selectedItem.queue_id) {
      setScanError(navigator.language.toLowerCase().startsWith("uz") ? "Oldingi skan boshqa buyurtmaga tegishli. Qaytadan yuklang." : "Предыдущий скан относится к другому заказу. Обновите список.");
      return;
    }

    mutationBusyRef.current = true;
    requestSequenceRef.current++;
    pendingScanRef.current = operation;
    setPendingScan(operation);
    setScanError(null);
    setScanBusy(true);
    const inputWasFocused = document.activeElement === scanInputRef.current;

    try {
      const response = await apiScan(operation.queueId, operation.barcode, operation.operationId, operation.quantity === 1 ? undefined : operation.quantity);
      setItems((current) => applyReturnResponse(current, response));
      pendingScanRef.current = null;
      setPendingScan(null);
      setScanCode("");
      setScanQuantity("1");
      setFractionalQuantityNeeded(false);
      if (inputWasFocused) requestAnimationFrame(() => scanInputRef.current?.focus());
    } catch (error) {
      setScanError(returnErrorMessage(error, "scan"));
      if (readErrorCode(error) === "return_fractional_quantity_required") setFractionalQuantityNeeded(true);
      if (isDefinitiveScanError(error)) {
        // These server responses confirm the operation was rejected; a new scan gets a new ID.
        pendingScanRef.current = null;
        setPendingScan(null);
      }
    } finally {
      mutationBusyRef.current = false;
      setScanBusy(false);
    }
  }, [acceptBusy, scanCode, selectedItem]);

  const acceptReturn = React.useCallback(async () => {
    if (!selectedItem || selectedItem.status !== "awaiting_receipt" || !isComplete(selectedItem)) return;
    if (mutationBusyRef.current || pendingScanRef.current) return;
    const apiAccept = window.checkPrinter?.warehouseReturnAccept;
    if (!apiAccept) {
      setScanError(navigator.language.toLowerCase().startsWith("uz") ? "Qabul qilish funksiyasi ushbu ilova versiyasida mavjud emas." : "Функция приёма недоступна в этой версии приложения.");
      return;
    }
    mutationBusyRef.current = true;
    requestSequenceRef.current++;
    setAcceptBusy(true);
    setScanError(null);
    try {
      const response = await apiAccept(selectedItem.queue_id);
      setItems((current) => applyReturnResponse(current, response));
      setActiveTab("received");
      pollAttemptsRef.current = 0;
    } catch (error) {
      setScanError(returnErrorMessage(error, "accept"));
    } finally {
      mutationBusyRef.current = false;
      setAcceptBusy(false);
    }
  }, [selectedItem]);

  const canScan = Boolean(selectedItem && selectedItem.status === "awaiting_receipt" && !scanBusy && !acceptBusy && !pendingScan);
  const complete = selectedItem ? isComplete(selectedItem) : false;
  const acceptedAt = formatAcceptedAt(selectedItem?.accepted_at ?? null);
  const isUzbek = navigator.language.toLowerCase().startsWith("uz");
  const remainingLines = selectedItem?.lines.filter((line) => line.expected_quantity - line.scanned_quantity > 1e-9) ?? [];
  const scannedLines = selectedItem?.lines.filter((line) => line.scanned_quantity > 0) ?? [];
  const formatPositions = (value: number) => formatPositionCount(value, isUzbek);
  const acceptDisabled = !complete || scanBusy || acceptBusy || Boolean(pendingScan);

  return (
    <section className="returns-page flex h-full min-h-0 bg-white text-[#0B0B0B]" aria-label={isUzbek ? "Ombor qaytarimlari" : "Возвраты на складе"}>
      <aside className="returns-list flex min-h-0 w-[368px] min-w-[320px] shrink-0 flex-col border-r border-[#EDEDED]" aria-label={isUzbek ? "Qaytarimlar ro‘yxati" : "Список возвратов"}>
        <header className="group flex h-[61px] shrink-0 items-center justify-between border-b border-[#EDEDED] px-4">
          <h1 className="text-[20px] font-semibold leading-6">{isUzbek ? "Qaytarimlar" : "Возвраты"}</h1>
          <button type="button" aria-label={isUzbek ? "Qaytarimlarni yangilash" : "Обновить возвраты"} title={isUzbek ? "Yangilash" : "Обновить"} className="inline-flex size-8 items-center justify-center rounded-md text-[#757575] opacity-0 transition-opacity hover:bg-[#F8F8F8] focus-visible:opacity-100 group-hover:opacity-100 disabled:cursor-not-allowed" onClick={() => void loadReturns(true)} disabled={loading || refreshing}><RefreshCw className={cn("size-4", refreshing && "animate-spin")} /></button>
        </header>
        {loadError ? <div className="flex shrink-0 items-center gap-2 border-b border-[#F1D5D5] bg-[#FFF5F5] px-4 py-2 text-xs text-[#8F3232]" role="alert"><AlertCircle className="size-4 shrink-0" /><span className="min-w-0 flex-1">{loadError}</span><button type="button" className="shrink-0 underline" onClick={() => void loadReturns(true)}>{isUzbek ? "Qayta urinish" : "Повторить"}</button></div> : null}
        <div className="shrink-0 border-b border-[#EDEDED] px-3 pb-3 pt-4">
          <div className="grid h-9 grid-cols-2 rounded-[18px] bg-[#F8F8F8] p-[2px]">
            <button type="button" disabled={Boolean(pendingScan)} onClick={() => setActiveTab("awaiting")} aria-pressed={activeTab === "awaiting"} className={cn("flex items-center justify-center gap-2 rounded-[16px] text-[14px] font-medium leading-5 transition-colors disabled:opacity-50", activeTab === "awaiting" ? "bg-white text-[#0B0B0B] shadow-[0_1px_3px_rgba(0,0,0,0.12)]" : "text-[#757575]")}>{isUzbek ? "Qabul qilish" : "К возврату"}<span className="text-[12px] text-[#757575]">{awaitingItems.length}</span></button>
            <button type="button" disabled={Boolean(pendingScan)} onClick={() => setActiveTab("received")} aria-pressed={activeTab === "received"} className={cn("flex items-center justify-center gap-2 rounded-[16px] text-[14px] font-medium leading-5 transition-colors disabled:opacity-50", activeTab === "received" ? "bg-white text-[#0B0B0B] shadow-[0_1px_3px_rgba(0,0,0,0.12)]" : "text-[#757575]")}>{isUzbek ? "Tasdiqlangan" : "Подтверждено"}<span className="text-[12px] text-[#757575]">{receivedItems.length}</span></button>
          </div>
          <label className="mt-3 flex h-[38px] items-center gap-2 rounded-[20px] bg-[#F8F8F8] px-3 text-[#7C7C7C]">
            <img src={searchIcon} alt="" aria-hidden="true" className="size-5 shrink-0 object-contain" />
            <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={isUzbek ? "Buyurtma raqami yoki ID bo‘yicha qidirish" : "Поиск по номеру или ID"} aria-label={isUzbek ? "Buyurtma bo‘yicha qidirish" : "Поиск по заказам"} className="h-full border-0 bg-transparent px-0 py-0 text-[16px] shadow-none placeholder:text-[#A3A3A3] focus-visible:ring-0" />
          </label>
          <div className="mt-4 text-[14px] font-semibold leading-4 text-[#757575]">{isUzbek ? "Qaytarimli buyurtmalar" : "Заказы с возвратом"}</div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2 py-1">
          {loading ? <div className="flex items-center justify-center gap-2 py-10 text-sm text-[#757575]" role="status"><Loader2 className="size-4 animate-spin" />{isUzbek ? "Yuklanmoqda…" : "Загрузка…"}</div> : filteredItems.length === 0 ? <div className="px-3 py-9 text-center text-sm text-[#757575]">{query ? (isUzbek ? "Buyurtmalar topilmadi" : "Заказы не найдены") : activeTab === "awaiting" ? (isUzbek ? "Qabul qilish uchun qaytarim yo‘q" : "Нет возвратов к приёмке") : (isUzbek ? "Tasdiqlangan qaytarimlar yo‘q" : "Подтверждённых возвратов пока нет")}</div> : filteredItems.map((item) => {
            const expected = item.lines.reduce((sum, line) => sum + Number(line.expected_quantity || 0), 0);
            const scanned = item.lines.reduce((sum, line) => sum + Number(line.scanned_quantity || 0), 0);
            const percent = progressPercent(item);
            const circumference = 2 * Math.PI * 20;
            return <button key={item.queue_id} type="button" disabled={Boolean(pendingScan) && selectedQueueId !== item.queue_id} onClick={() => { setSelectedQueueId(item.queue_id); setScanError(null); requestAnimationFrame(() => scanInputRef.current?.focus()); }} aria-current={selectedQueueId === item.queue_id ? "true" : undefined} className={cn("mb-2 w-full rounded-[16px] border px-3 py-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50", selectedQueueId === item.queue_id ? "border-[#F4F4F4] bg-[#F8F8F8]" : "border-transparent hover:bg-[#FAFAFA]")}>
              <div className="flex items-center justify-between gap-2"><span className="text-[16px] font-semibold leading-5">#{item.order_number || item.queue_id}</span><span role="progressbar" aria-label={isUzbek ? "Qaytarim skan foizi" : "Процент сканирования возврата"} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="relative grid size-12 shrink-0 place-items-center"><svg viewBox="0 0 48 48" className="absolute inset-0 size-full -rotate-90" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="white" stroke="#ECECEC" strokeWidth="1.5" /><circle cx="24" cy="24" r="20" fill="none" stroke="#0B0B0B" strokeWidth="1.5" strokeDasharray={`${circumference}`} strokeDashoffset={`${circumference * (1 - percent / 100)}`} strokeLinecap="round" className="transition-[stroke-dashoffset] duration-300 ease-out" /></svg><span className="relative text-[12px] leading-4 text-[#757575]">{percent}%</span></span></div>
              <div className="mt-1 flex items-center justify-between gap-2 text-[12px] leading-4 text-[#757575]"><span>{formatPositions(item.lines.length)}</span><span className="truncate text-right">{item.status === "awaiting_receipt" ? `${formatQuantity(scanned)} / ${formatQuantity(expected)}` : statusLabel(item)}</span></div>
            </button>;
          })}
        </div>
      </aside>

      <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-[61px] shrink-0 items-center justify-between border-b border-[#EDEDED] px-4">
          {selectedItem ? <h2 className="truncate text-[20px] font-semibold leading-6">{isUzbek ? "Buyurtma" : "Заказ"} #{selectedItem.order_number || selectedItem.queue_id}</h2> : <h2 className="text-[20px] font-semibold">{isUzbek ? "Qaytarimni tanlang" : "Выберите возврат"}</h2>}
        </header>
        {selectedItem?.status === "awaiting_receipt" ? <div className="shrink-0 border-b border-[#EDEDED] px-4 pt-[10px] pb-[10px]">
          <div className={cn("flex h-[38px] items-center gap-2 border-b", scanInputFocused ? "border-[#0B0B0B]" : "border-[#F06A71]")}>
            <img src={scanInputFocused ? scanIcon : scanErrorIcon} alt="" aria-hidden="true" className="size-4 shrink-0 object-contain" />
            <Input ref={scanInputRef} autoFocus value={scanCode} onFocus={() => setScanInputFocused(true)} onBlur={() => setScanInputFocused(false)} onChange={(event) => setScanCode(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void submitScan(); } }} disabled={!canScan} placeholder={scanInputFocused ? (isUzbek ? "Skanerlashga tayyor" : "Готово к сканированию") : (isUzbek ? "Skanerlash maydonini faollashtiring" : "Активируй поле для сканирования")} aria-label={isUzbek ? "Qaytarilayotgan mahsulot shtrix-kodi" : "Штрих-код возвращённого товара"} className="h-full border-0 bg-transparent px-0 text-[14px] shadow-none placeholder:text-[#757575] focus-visible:ring-0" />
            {scanBusy ? <Loader2 className="size-4 shrink-0 animate-spin text-[#757575]" aria-label={isUzbek ? "Skan yuborilmoqda" : "Отправка скана"} /> : null}
          </div>
          {!scanInputFocused ? <p className="mt-[6px] text-[12px] leading-4 text-[#F05B64]">{isUzbek ? "Skanerlashni davom ettirish uchun maydonga bosing yoki F2 tugmasini bosing." : "Кликните в поле или нажмите F2, чтобы продолжить сканирование"}</p> : null}
          {fractionalQuantityNeeded ? <label className="mt-2 flex items-center gap-3 text-[12px] text-[#666]">{isUzbek ? "Tarozi mahsuloti miqdori" : "Количество весового товара"}<Input type="number" min="0.001" step="any" value={scanQuantity} onChange={(event) => setScanQuantity(event.target.value)} disabled={!canScan} aria-label={isUzbek ? "Mahsulot miqdori" : "Количество товара"} className="h-8 w-24" /></label> : null}
          {scanError ? <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-[6px] bg-[#FFF6E5] px-3 py-2 text-[12px] text-[#74591A]" role="alert"><span>{scanError}</span>{pendingScan ? <Button type="button" variant="outline" size="sm" disabled={scanBusy} onClick={() => void submitScan(true)}>{isUzbek ? "Qayta yuborish" : "Повторить скан"}</Button> : null}</div> : pendingScan ? <div className="mt-2 flex items-center gap-2 text-[12px] text-[#757575]" role="status"><Loader2 className="size-3.5 animate-spin" />{isUzbek ? "Skan yuborilmoqda…" : "Отправляем скан…"}</div> : null}
        </div> : null}

        {selectedItem ? <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(300px,355px)] overflow-hidden max-[900px]:grid-cols-1">
          <section className="flex min-h-0 min-w-0 flex-col border-r border-[#EDEDED] max-[900px]:border-r-0" aria-label={isUzbek ? "Qaytariladigan mahsulotlar" : "Товары к возврату"}>
            <div className="flex h-[42px] shrink-0 items-center gap-2 border-b border-[#EDEDED] px-3"><h3 className="text-[15px] font-semibold leading-[18px]">{isUzbek ? "Qaytarish uchun" : "К возврату"}</h3><Badge variant="outline" className="grid size-[18px] place-items-center rounded-full border-0 bg-[#F8F8F8] p-0 text-[11px] font-medium leading-4 text-[#0B0B0B]">{remainingLines.length}</Badge></div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              {loading ? <div className="flex items-center justify-center gap-2 py-12 text-[13px] text-[#757575]"><Loader2 className="size-4 animate-spin" />{isUzbek ? "Yuklanmoqda…" : "Загрузка…"}</div> : selectedItem.lines.length === 0 ? <div className="grid h-full min-h-[180px] place-items-center p-6 text-center text-[14px] text-[#757575]">{isUzbek ? "Bu qaytarimda mahsulot yo‘q" : "В возврате нет товаров"}</div> : remainingLines.length === 0 ? <div className="grid min-h-[180px] flex-1 place-items-center p-6 text-center"><div className="flex max-w-[282px] flex-col items-center gap-1"><img src={emptyProductsIcon} alt="" aria-hidden="true" className="size-8" /><span className="text-center text-[12px] leading-[14px] text-[#757575]">{isUzbek ? "Qaytarish uchun mahsulot qolmadi" : "В сборке не осталось товаров"}</span></div></div> : remainingLines.map((line, index) => {
                const remaining = Math.max(line.expected_quantity - line.scanned_quantity, 0);
                return <div key={`${line.position_id}-${index}`} className="flex min-h-[72px] items-center gap-4 border-b border-[#F4F4F4] px-3 py-3">
                  <span className="grid size-12 shrink-0 place-items-center rounded-[6px] bg-[#F6F6F6] text-[#757575]"><Package className="size-5" aria-hidden="true" /></span>
                  <div className="min-w-0 flex-1"><div className="truncate text-[18px] font-medium leading-6">{line.name || (isUzbek ? "Mahsulot" : "Товар")}</div>{line.sku ? <div className="mt-1 truncate text-[12px] leading-[14px] text-[#757575]">{isUzbek ? "Artikul" : "Артикул"}: {line.sku}</div> : null}</div>
                  <div className="shrink-0 text-right"><Badge variant="outline" className="rounded-[6px] border-0 bg-[#FFE9D6] px-[6px] py-[2px] text-[12px] font-medium leading-[14px] text-[#FD9334]">{isUzbek ? "Qoldi" : "Осталось"} {formatQuantity(remaining)}</Badge><div className="mt-1 text-[12px] leading-[14px] text-[#757575]">{isUzbek ? "Skanlandi" : "Собрано"}: {formatQuantity(line.scanned_quantity)} / {formatQuantity(line.expected_quantity)}</div></div>
                </div>;
              })}
            </div>
          </section>

          <aside className="flex min-h-0 min-w-0 flex-col" aria-label={isUzbek ? "Skan qilingan" : "Подтверждено"}>
            <div className="flex h-[42px] shrink-0 items-center border-b border-[#EDEDED] px-4"><h3 className="text-[15px] font-semibold leading-[18px]">{isUzbek ? "Skan qilingan" : "Подтверждено"}</h3></div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              {scannedLines.length === 0 ? <div className="grid h-full min-h-[180px] place-items-center p-5 text-center"><div className="flex max-w-[282px] flex-col items-center gap-1"><img src={emptyProductsIcon} alt="" aria-hidden="true" className="size-8" /><p className="text-center text-[12px] leading-[14px] text-[#757575]">{isUzbek ? "Hali birorta mahsulot skanerlanmagan" : "Ещё не отсканировано ни одного продукта"}</p></div></div> : scannedLines.map((line, index) => <div key={`${line.position_id}-${index}`} className="flex min-h-[56px] items-center gap-3 border-b border-[#F4F4F4] px-4 py-2"><span className="grid size-10 shrink-0 place-items-center rounded-[5px] bg-[#F6F6F6] text-[#757575]"><Package className="size-4" aria-hidden="true" /></span><div className="min-w-0 flex-1"><div className="truncate text-[14px] font-medium leading-4">{line.name || (isUzbek ? "Mahsulot" : "Товар")}</div>{line.sku ? <div className="mt-0.5 truncate text-[11px] leading-4 text-[#757575]">{line.sku}</div> : null}<div className="mt-0.5 text-[11px] leading-4 text-[#757575]">{isUzbek ? "Miqdori" : "Кол-во"}: {formatQuantity(line.scanned_quantity)} / {formatQuantity(line.expected_quantity)} {isUzbek ? "dona" : "шт"}</div></div>{line.scanned_quantity + 1e-9 >= line.expected_quantity ? <CheckCircle2 className="size-4 shrink-0 text-[#36A35B]" aria-label={isUzbek ? "To‘liq skan qilingan" : "Полностью отсканировано"} /> : null}</div>)}
            </div>
            <div className="shrink-0 border-t border-[#EDEDED]">
              <div className="space-y-2 border-b border-[#EDEDED] px-3 py-3 text-[14px] leading-4">
                <div className="flex items-center justify-between gap-2"><span className="text-[#757575]">{isUzbek ? "Skan qilindi:" : "Отсканировано:"}</span><span className="font-medium">{formatPositions(scannedLines.length)}</span></div>
                <div className="flex items-center justify-between gap-2"><span className="text-[#757575]">{isUzbek ? "Qoldi:" : "Осталось:"}</span><span className="font-medium">{formatPositions(remainingLines.length)}</span></div>
                {selectedItem.status !== "awaiting_receipt" ? <div className="flex items-start justify-between gap-2 pt-1"><span className="text-[#757575]">{isUzbek ? "Holat:" : "Статус:"}</span><span className="max-w-[190px] text-right font-medium">{statusLabel(selectedItem)}</span></div> : null}
                {selectedItem.status === "sync_failed" && selectedItem.error_code ? <p className="text-[12px] leading-4 text-[#B33A3A]">{isUzbek ? "Sinxronizatsiya yakunlanmadi. Xatolik kodi administrator tekshirishi uchun yuborildi." : "Синхронизация не завершена. Код ошибки передан администратору."}</p> : null}
                {acceptedAt ? <div className="flex items-start justify-between gap-2"><span className="text-[#757575]">{isUzbek ? "Qabul qilindi:" : "Принят:"}</span><span className="text-right font-medium">{acceptedAt}</span></div> : null}
              </div>
              <div className="p-3">
                {selectedItem.status === "awaiting_receipt" && !complete && selectedItem.lines.length > 0 ? <p className="mb-2 text-center text-[11px] leading-4 text-[#757575]">{isUzbek ? "Qaytarimni qabul qilish uchun barcha mahsulotlarni skanerlang" : "Отсканируйте все товары, чтобы принять возврат"}</p> : null}
                {selectedItem.status === "awaiting_receipt" ? <Button type="button" className={cn("h-8 w-full rounded-[7px] text-[14px] font-medium", acceptDisabled ? "bg-[rgba(0,0,0,0.05)] text-[#C5C5C5] hover:bg-[rgba(0,0,0,0.05)]" : "bg-[#0B0B0B] text-white hover:bg-[#292929]")} disabled={acceptDisabled} onClick={() => void acceptReturn()}>{acceptBusy ? <><Loader2 className="size-4 animate-spin" />{isUzbek ? "Qaytarilyapti…" : "Оформляем возврат…"}</> : isUzbek ? "Qaytarimni rasmiylashtirish" : "Оформить возврат"}</Button> : null}
              </div>
            </div>
          </aside>
        </div> : <div className="grid min-h-0 flex-1 place-items-center p-8 text-center"><div className="grid justify-items-center gap-3">{loading ? <Loader2 className="size-7 animate-spin text-[#757575]" /> : <Package className="size-8 text-[#999]" aria-hidden="true" />}<p className="text-[14px] text-[#757575]">{loading ? (isUzbek ? "Qaytarimlar yuklanmoqda…" : "Загружаем возвраты…") : loadError ? (isUzbek ? "Ma’lumotni tekshirish uchun yangilang." : "Обновите список, чтобы проверить данные.") : isUzbek ? "Ro‘yxat bo‘sh" : "Список пуст"}</p>{loadError ? <Button type="button" variant="outline" size="sm" onClick={() => void loadReturns(true)} disabled={refreshing}>{isUzbek ? "Qayta urinish" : "Повторить"}</Button> : null}</div></div>}
      </main>
    </section>
  );
}
