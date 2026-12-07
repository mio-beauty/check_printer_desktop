const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("checkPrinter", {
  getStatus: () => ipcRenderer.invoke("getStatus"),
  getSettings: () => ipcRenderer.invoke("getSettings"),
  setSettings: (next) => ipcRenderer.invoke("setSettings", next),
  onStatus: (cb) => {
    const listener = (_event, payload) => cb(payload);
    ipcRenderer.on("status", listener);
    return () => ipcRenderer.removeListener("status", listener);
  },
  onLog: (cb) => {
    const listener = (_event, payload) => cb(payload);
    ipcRenderer.on("log", listener);
    return () => ipcRenderer.removeListener("log", listener);
  },
  onWarehouseHint: (cb) => {
    const listener = (_event, payload) => cb(payload);
    ipcRenderer.on("warehouse:hint", listener);
    return () => ipcRenderer.removeListener("warehouse:hint", listener);
  },
  getLogs: () => ipcRenderer.invoke("getLogs"),
  testPrint: (text) => ipcRenderer.invoke("testPrint", text),
  printerProbe: () => ipcRenderer.invoke("printer:probe"),
  usbPrinters: () => ipcRenderer.invoke("usb:printers"),
  usbProbe: () => ipcRenderer.invoke("usb:probe"),
  usbTestPrint: (text) => ipcRenderer.invoke("usb:testPrint", text),
  checkUpdates: () => ipcRenderer.invoke("checkUpdates"),
  startUpdate: () => ipcRenderer.invoke("startUpdate"),
  openExternalUrl: (url) => ipcRenderer.invoke("openExternalUrl", url),
  deviceActivate: (code) => ipcRenderer.invoke("device:activate", { code }),
  windowMinimize: () => ipcRenderer.invoke("window:minimize"),
  windowToggleMaximize: () => ipcRenderer.invoke("window:toggleMaximize"),
  windowClose: () => ipcRenderer.invoke("window:close"),
  warehouseLogin: (phone, password) => ipcRenderer.invoke("warehouse:login", { phone, password }),
  warehouseLogout: () => ipcRenderer.invoke("warehouse:logout"),
  warehouseOrders: (params) => ipcRenderer.invoke("warehouse:orders", params || {}),
  warehouseReturns: () => ipcRenderer.invoke("warehouse:returns"),
  warehouseReturnScan: (queueId, barcode, operationId, quantity) =>
    ipcRenderer.invoke("warehouse:returnScan", { queueId, barcode, operationId, quantity }),
  warehouseReturnAccept: (queueId) => ipcRenderer.invoke("warehouse:returnAccept", queueId),
  warehouseOrderDetail: (queueId) => ipcRenderer.invoke("warehouse:orderDetail", queueId),
  warehouseOrderEvents: (queueId) => ipcRenderer.invoke("warehouse:orderEvents", queueId),
  warehousePrintRetry: (queueId) => ipcRenderer.invoke("warehouse:printRetry", queueId),
  warehouseReasons: () => ipcRenderer.invoke("warehouse:reasons"),
  warehouseErrorSounds: () => ipcRenderer.invoke("warehouse:errorSounds"),
  warehousePickingStart: (queueId) => ipcRenderer.invoke("warehouse:pickingStart", queueId),
  warehousePickingConfirmUpdate: (queueId, updatedAt, statusOnly) => ipcRenderer.invoke("warehouse:pickingConfirmUpdate", queueId, updatedAt, statusOnly),
  warehousePickingScan: (queueId, code) => ipcRenderer.invoke("warehouse:pickingScan", { queueId, code }),
  warehousePickingFinish: (queueId, reason_code, comment) =>
    ipcRenderer.invoke("warehouse:pickingFinish", { queueId, reason_code, comment }),
  warehousePickingFail: (queueId, reason_code, comment) =>
    ipcRenderer.invoke("warehouse:pickingFail", { queueId, reason_code, comment }),
  couriersAdminStatus: () => ipcRenderer.invoke("couriers:adminStatus"),
  couriersList: () => ipcRenderer.invoke("couriers:list"),
  couriersOptions: () => ipcRenderer.invoke("couriers:options"),
  couriersGet: (userId) => ipcRenderer.invoke("couriers:get", userId),
  couriersCreate: (payload) => ipcRenderer.invoke("couriers:create", payload),
  couriersUpdate: (userId, payload) => ipcRenderer.invoke("couriers:update", userId, payload),
  couriersDeactivate: (userId) => ipcRenderer.invoke("couriers:deactivate", userId),
});
