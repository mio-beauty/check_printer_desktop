import React from "react";
import { HashRouter, Link, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { AlertCircle, CheckCircle2, ChevronRight, CircleX, Loader2, RefreshCw } from "lucide-react";
import { ConnectionState } from "../components/TitleBar";
import { Layout } from "../components/Layout";
import { WarehousePage } from "../pages/WarehousePage";
import { SettingsPage } from "../pages/SettingsPage";
import { LoginPage } from "../pages/LoginPage";
import { ForcedUpdatePage } from "../pages/ForcedUpdatePage";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import type { WarehouseReturn, WarehouseReturnsResponse } from "../warehouse/types";
import type { Settings, UpdateState, LogEntry, PrinterStatus } from "../types";

const CouriersPage = React.lazy(() => import("../pages/CouriersPage").then((module) => ({ default: module.CouriersPage })));

type AppRoutesProps = {
  connectionState: ConnectionState;
  status: PrinterStatus | null;
  forcedUpdate: boolean;
  settings: Settings | null;
  setSettings: React.Dispatch<React.SetStateAction<Settings | null>>;
  logs: LogEntry[];
  update: UpdateState;
  setUpdate: React.Dispatch<React.SetStateAction<UpdateState>>;
  warehouseHint?: string | null;
  courierAccess: "unknown" | "checking" | "allowed" | "denied" | "error";
  onCheckCourierAccess: () => Promise<void>;
  onTestPrint: () => Promise<void>;
  onCheckUpdates: () => Promise<void>;
  onStartUpdate: () => Promise<void>;
  onSaveSettings: () => Promise<void>;
  onMinimize: () => Promise<void>;
  onToggleMaximize: () => Promise<void>;
  onClose: () => Promise<void>;
};

export function AppRoutes(props: AppRoutesProps) {
  const authed = Boolean(props.status?.warehouseAuth?.hasToken);
  const online = Boolean(props.status?.backend?.httpOk);
  const defaultAuthedPath = "/warehouse";

  return (
    <HashRouter>
      <Routes>
        <Route
          path="/force-update"
          element={
            <Layout
              connectionState={props.connectionState}
              onMinimize={props.onMinimize}
              onToggleMaximize={props.onToggleMaximize}
              onClose={props.onClose}
              status={props.status}
              forcedUpdate={true}
              update={props.update}
              onStartUpdate={props.onStartUpdate}
              showSidebar={false}
            >
              <ForcedUpdatePage
                currentVersion={props.status?.appVersion ?? "—"}
                minSupportedVersion={props.status?.update?.policy?.minSupportedVersion ?? null}
                message={props.update.kind === "available" ? props.update.message : "Обновление обязательно."}
                notes={props.status?.update?.policy?.notes ?? null}
                downloadUrl={props.status?.update?.policy?.downloadUrl ?? null}
                downloading={props.update.kind === "downloading"}
                progress={props.update.kind === "downloading" ? props.update.progress ?? null : null}
                error={props.update.kind === "error" ? props.update.message : null}
                onUpdate={props.onStartUpdate}
                onDownloadInstaller={async () => {
                  const url = props.status?.update?.policy?.downloadUrl;
                  if (!url) return;
                  await window.checkPrinter?.openExternalUrl?.(url);
                }}
              />
            </Layout>
          }
        />

        <Route element={<RequireNoForceUpdate forcedUpdate={props.forcedUpdate} />}>
          <Route
            path="/login"
            element={
              <Layout
                connectionState={props.connectionState}
                onMinimize={props.onMinimize}
                onToggleMaximize={props.onToggleMaximize}
                onClose={props.onClose}
                status={props.status}
                forcedUpdate={props.forcedUpdate}
                update={props.update}
                onStartUpdate={props.onStartUpdate}
                showSidebar={false}
              >
                <LoginRoute
                  authed={authed}
                  online={online}
                  forcedUpdate={props.forcedUpdate}
                  hint={props.warehouseHint}
                  settings={props.settings}
                  setSettings={props.setSettings}
                />
              </Layout>
            }
          />
          <Route element={<RequireAuth authed={authed} />}>
            <Route
              element={
                <Layout
                  connectionState={props.connectionState}
                  onMinimize={props.onMinimize}
                  onToggleMaximize={props.onToggleMaximize}
                  onClose={props.onClose}
                  status={props.status}
                  forcedUpdate={props.forcedUpdate}
                  update={props.update}
                  onStartUpdate={props.onStartUpdate}
                >
                  <Outlet />
                </Layout>
              }
            >
              <Route
                index
                element={<Navigate to={defaultAuthedPath} replace />}
              />
              <Route
                path="status"
                element={
                  <SettingsPage
                    status={props.status}
                    settings={props.settings}
                    setSettings={props.setSettings}
                    logs={props.logs}
                    update={props.update}
                    setUpdate={props.setUpdate}
                    forcedUpdate={props.forcedUpdate}
                    onTestPrint={props.onTestPrint}
                    onCheckUpdates={props.onCheckUpdates}
                    onStartUpdate={props.onStartUpdate}
                    onSaveSettings={props.onSaveSettings}
                    courierAdmin={props.courierAccess === "allowed"}
                  />
                }
              />
              <Route
                path="status/accounts"
                element={
                  <CourierAdminGuard access={props.courierAccess} onRetry={props.onCheckCourierAccess}>
                    <React.Suspense fallback={<div className="p-6 text-sm text-muted-foreground" role="status">Загружаем управление аккаунтами…</div>}>
                      <div className="flex h-full min-h-0 flex-col">
                        <div className="flex shrink-0 items-center gap-2 border-b px-6 py-3 text-sm">
                          <Link to="/status" className="text-muted-foreground transition-colors hover:text-foreground">Настройки</Link>
                          <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
                          <span className="font-medium">Управление аккаунтами</span>
                        </div>
                        <div className="min-h-0 flex-1">
                          <CouriersPage />
                        </div>
                      </div>
                    </React.Suspense>
                  </CourierAdminGuard>
                }
              />
              <Route
                path="warehouse"
                element={
                  <WarehousePage
                    active
                    online={online}
                    forcedUpdate={props.forcedUpdate}
                    auth={props.status?.warehouseAuth ?? null}
                    settings={props.settings}
                  />
                }
              />
              <Route path="couriers" element={<Navigate to="/status/accounts" replace />} />
              <Route path="returns" element={<ReturnsPage />} />
              <Route path="*" element={<Navigate to={defaultAuthedPath} replace />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to={authed ? defaultAuthedPath : "/login"} replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}

function returnStatusLabel(status: WarehouseReturn["status"]): string {
  switch (status) {
    case "awaiting_receipt": return "Ожидает приёмки";
    case "pending_sync": return "Синхронизация с МойСклад";
    case "synced": return "Синхронизирован";
    case "sync_failed": return "Ошибка синхронизации";
    default: return status;
  }
}

function ReturnsPage() {
  const [items, setItems] = React.useState<WarehouseReturn[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [refreshing, setRefreshing] = React.useState(false);

  const loadReturns = React.useCallback(async (manual = false) => {
    if (!window.checkPrinter?.warehouseReturns) {
      setError("Загрузка возвратов недоступна в этой версии приложения.");
      setLoading(false);
      return;
    }

    if (manual) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const response: WarehouseReturnsResponse = await window.checkPrinter.warehouseReturns();
      setItems(response.items);
    } catch (loadError) {
      setError(String((loadError as Error)?.message || loadError || "Не удалось загрузить возвраты."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  React.useEffect(() => {
    void loadReturns();
  }, [loadReturns]);

  return (
    <section className="flex h-full min-h-0 flex-col">
      <header className="flex min-h-[72px] shrink-0 items-center justify-between gap-4 border-b px-6">
        <h1 className="text-xl font-semibold tracking-tight">Возвраты</h1>
        <Button type="button" variant="outline" size="sm" onClick={() => void loadReturns(true)} disabled={loading || refreshing}>
          {refreshing ? <Loader2 className="animate-spin" /> : <RefreshCw />}
          Обновить
        </Button>
      </header>
      <div className="min-h-0 flex-1 overflow-auto p-6">
        {loading ? (
          <div className="grid min-h-48 place-items-center text-sm text-muted-foreground" role="status">
            <span className="inline-flex items-center gap-2"><Loader2 className="size-4 animate-spin" /> Загружаем возвраты…</span>
          </div>
        ) : error ? (
          <div className="grid min-h-48 place-items-center p-6 text-center">
            <div className="grid justify-items-center gap-3 text-muted-foreground">
              <AlertCircle className="size-8 text-destructive" aria-hidden="true" />
              <p className="max-w-md text-sm">{error}</p>
              <Button type="button" variant="outline" size="sm" onClick={() => void loadReturns(true)} disabled={refreshing}>
                <RefreshCw className={refreshing ? "animate-spin" : ""} /> Повторить
              </Button>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="grid min-h-48 place-items-center p-6 text-center">
            <div className="grid justify-items-center gap-3 text-muted-foreground">
              <CircleX className="size-8" aria-hidden="true" />
              <p className="max-w-sm text-sm">Возвратов пока нет.</p>
            </div>
          </div>
        ) : (
          <div className="mx-auto grid w-full max-w-5xl gap-4">
            {items.map((item) => (
              <article key={item.queue_id} className="rounded-xl border bg-card p-5 text-card-foreground shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
                  <div>
                    <h2 className="text-base font-semibold">Заказ №{item.order_number || item.queue_id}</h2>
                    <p className="mt-1 text-xs text-muted-foreground">Задача #{item.queue_id}</p>
                  </div>
                  <Badge variant={item.status === "sync_failed" ? "destructive" : item.status === "synced" ? "secondary" : "outline"}>
                    {item.status === "synced" ? <CheckCircle2 className="mr-1 size-3" /> : null}
                    {returnStatusLabel(item.status)}
                  </Badge>
                </div>
                <div className="grid gap-2 pt-4">
                  {(item.lines || []).map((line) => (
                    <div key={line.position_id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 px-3 py-2 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{line.name}</p>
                        {line.sku ? <p className="text-xs text-muted-foreground">Артикул: {line.sku}</p> : null}
                      </div>
                      <p className="shrink-0 text-muted-foreground">
                        Принято: <span className="font-semibold text-foreground">{line.scanned_quantity}</span> / {line.expected_quantity}
                      </p>
                    </div>
                  ))}
                </div>
                {item.error_code ? <p className="mt-3 text-sm text-destructive">Ошибка: {item.error_code}</p> : null}
                {item.accepted_at ? <p className="mt-3 text-xs text-muted-foreground">Принят: {new Date(item.accepted_at).toLocaleString("ru-RU")}</p> : null}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function RequireNoForceUpdate({ forcedUpdate }: { forcedUpdate: boolean }) {
  const location = useLocation();
  if (forcedUpdate && location.pathname !== "/force-update") {
    return <Navigate to="/force-update" replace />;
  }
  return <Outlet />;
}

function LoginRoute(props: {
  authed: boolean;
  online: boolean;
  forcedUpdate: boolean;
  hint?: string | null;
  settings: Settings | null;
  setSettings: React.Dispatch<React.SetStateAction<Settings | null>>;
}) {
  if (props.authed) {
    return <Navigate to="/warehouse" replace />;
  }
  return (
    <LoginPage
      online={props.online}
      forcedUpdate={props.forcedUpdate}
      hint={props.hint}
      settings={props.settings}
      setSettings={props.setSettings}
    />
  );
}

function RequireAuth({ authed }: { authed: boolean }) {
  const location = useLocation();
  if (!authed) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return <Outlet />;
}

function CourierAdminGuard({
  access,
  children,
  onRetry,
}: {
  access: AppRoutesProps["courierAccess"];
  children: React.ReactNode;
  onRetry: () => Promise<void>;
}) {
  if (access === "allowed") return <>{children}</>;
  if (access === "checking" || access === "unknown") {
    return (
      <div className="flex min-h-[240px] items-center justify-center gap-2 text-sm text-muted-foreground" role="status">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
        Проверяем права доступа…
      </div>
    );
  }
  return (
    <div className="mx-auto flex min-h-[240px] max-w-xl flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-lg font-semibold">Доступ запрещён</h1>
      <p className="text-sm text-muted-foreground">
        {access === "denied" ? "Управление аккаунтами доступно только активному администратору." : "Не удалось проверить права доступа. Повторите попытку после восстановления соединения."}
      </p>
      {access === "error" ? <Button variant="outline" onClick={() => void onRetry()}>Повторить проверку</Button> : null}
      <Link className="text-sm font-medium underline underline-offset-4" to="/warehouse">
        Вернуться к заказам
      </Link>
    </div>
  );
}
