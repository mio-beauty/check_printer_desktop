import * as React from "react";
import type { ConnectionState } from "./TitleBar";

export type TitleBarActivityState = ConnectionState | null;

type TitleBarActivityContextValue = {
  activity: TitleBarActivityState;
  setActivity: (next: TitleBarActivityState) => void;
};

type WarehouseLogoutContextValue = {
  logout: () => Promise<void>;
};

const TitleBarActivityContext = React.createContext<TitleBarActivityContextValue | null>(null);

export function TitleBarActivityProvider(props: {
  value: TitleBarActivityContextValue;
  children: React.ReactNode;
}) {
  return <TitleBarActivityContext.Provider value={props.value}>{props.children}</TitleBarActivityContext.Provider>;
}

export function useTitleBarActivity(): TitleBarActivityContextValue {
  const ctx = React.useContext(TitleBarActivityContext);
  if (!ctx) {
    throw new Error("useTitleBarActivity must be used within <TitleBarActivityProvider>");
  }
  return ctx;
}

const WarehouseLogoutContext = React.createContext<WarehouseLogoutContextValue | null>(null);

export function WarehouseLogoutProvider(props: {
  logout: () => Promise<void>;
  children: React.ReactNode;
}) {
  const value = React.useMemo(() => ({ logout: props.logout }), [props.logout]);
  return <WarehouseLogoutContext.Provider value={value}>{props.children}</WarehouseLogoutContext.Provider>;
}

export function useWarehouseLogout(): WarehouseLogoutContextValue {
  const ctx = React.useContext(WarehouseLogoutContext);
  if (!ctx) {
    throw new Error("useWarehouseLogout must be used within <WarehouseLogoutProvider>");
  }
  return ctx;
}

