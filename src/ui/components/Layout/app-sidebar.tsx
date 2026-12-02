import * as React from "react";
import { Link, useLocation } from "react-router-dom";
import mioBeautyLogo from "../../../../electron/assets/mio-beauty.png";
import { cn } from "@/lib/utils";
import { BoxCheckIcon } from "@/components/icons";
import ordersIcon from "@/assets/icons/navigation/Orders bold.svg";
import returnsIcon from "@/assets/icons/navigation/ic_close_filled.svg";
import settingsIcon from "@/assets/icons/navigation/ic_settings_02.svg";

type AppSidebarProps = {
  returnedProductCount?: number | null;
};

const navigation = [
  { name: "Заказы", url: "/warehouse", icon: ordersIcon },
  { name: "Возвраты", url: "/returns", icon: returnsIcon },
  { name: "Настройки", url: "/status", icon: settingsIcon },
];

export function AppSidebar({ returnedProductCount }: AppSidebarProps) {
  const { pathname } = useLocation();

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
        {navigation.map(({ name, url, icon: Icon }) => {
          const active = pathname === url
            || (url === "/warehouse" && pathname.startsWith("/warehouse/"))
            || (url === "/status" && (pathname.startsWith("/status/") || pathname === "/couriers"));
          return (
            <Link
              key={url}
              to={url}
              aria-current={active ? "page" : undefined}
              className={cn("app-navigation-link", active && "is-active")}
            >
              <span className="app-navigation-icon">
                <img src={Icon} alt="" aria-hidden="true" />
                {url === "/returns" && typeof returnedProductCount === "number" ? (
                  <span className="app-navigation-count" aria-label={
                    `${returnedProductCount} ta qaytgan tovar`
                  }>
                    {returnedProductCount > 99 ? "99+" : returnedProductCount}
                  </span>
                ) : null}
              </span>
              <span>{name}</span>
            </Link>
          );
        })}
      </nav>

    </header>
  );
}
