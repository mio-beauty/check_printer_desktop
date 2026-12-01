import * as React from "react";
import { Link, useLocation } from "react-router-dom";
import { LogOut, PackageCheck, Settings, Truck } from "lucide-react";
import mioBeautyLogo from "../../../../electron/assets/mio-beauty.png";
import { cn } from "@/lib/utils";
import { BoxCheckIcon } from "@/components/icons";

type AppSidebarProps = {
  warehouseName?: string | null;
  warehousePhone?: string | null;
  showCouriers?: boolean;
  onLogout: () => Promise<void>;
};

const navigation = [
  { name: "Заказы", url: "/warehouse", icon: PackageCheck },
  { name: "Настройки", url: "/status", icon: Settings },
  { name: "Курьеры", url: "/couriers", icon: Truck, adminOnly: true },
];

export function AppSidebar({
  warehouseName,
  warehousePhone,
  showCouriers = false,
  onLogout,
}: AppSidebarProps) {
  const { pathname } = useLocation();
  const [loggingOut, setLoggingOut] = React.useState(false);
  const items = navigation.filter((item) => !item.adminOnly || showCouriers);

  const logout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="app-navigation">
      <Link to="/warehouse" className="app-navigation-brand" aria-label="Mio Beauty — заказы">
        <span className="app-navigation-mark" aria-hidden="true"><BoxCheckIcon /></span>
        <span className="app-navigation-wordmark">
          <img src={mioBeautyLogo} alt="MIO BEAUTY" />
          <span>Склад</span>
        </span>
      </Link>

      <nav className="app-navigation-links" aria-label="Основная навигация">
        {items.map(({ name, url, icon: Icon }) => {
          const active = pathname === url || (url === "/warehouse" && pathname.startsWith("/warehouse/"));
          return (
            <Link
              key={url}
              to={url}
              aria-current={active ? "page" : undefined}
              className={cn("app-navigation-link", active && "is-active")}
            >
              <Icon aria-hidden="true" />
              <span>{name}</span>
            </Link>
          );
        })}
      </nav>

      <div className="app-navigation-account">
        <div className="app-navigation-account-copy">
          <span>{warehousePhone || "Гость склада"}</span>
          <span>{warehouseName || "Склад"}</span>
        </div>
        <button type="button" className="app-navigation-logout" onClick={() => void logout()} disabled={loggingOut} aria-label="Выйти">
          <LogOut aria-hidden="true" />
          <span>{loggingOut ? "Выходим…" : "Выйти"}</span>
        </button>
      </div>
    </header>
  );
}
