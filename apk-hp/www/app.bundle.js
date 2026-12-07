(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res) => function __init() {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // node_modules/@capacitor/core/dist/index.js
  var createCapacitorPlatforms, initPlatforms, CapacitorPlatforms, addPlatform, setPlatform, ExceptionCode, CapacitorException, getPlatformId, createCapacitor, initCapacitorGlobal, Capacitor, registerPlugin, Plugins, WebPlugin, encode, decode, CapacitorCookiesPluginWeb, CapacitorCookies, readBlobAsBase64, normalizeHttpHeaders, buildUrlParams, buildRequestInit, CapacitorHttpPluginWeb, CapacitorHttp;
  var init_dist = __esm({
    "node_modules/@capacitor/core/dist/index.js"() {
      createCapacitorPlatforms = (win) => {
        const defaultPlatformMap = /* @__PURE__ */ new Map();
        defaultPlatformMap.set("web", { name: "web" });
        const capPlatforms = win.CapacitorPlatforms || {
          currentPlatform: { name: "web" },
          platforms: defaultPlatformMap
        };
        const addPlatform2 = (name, platform) => {
          capPlatforms.platforms.set(name, platform);
        };
        const setPlatform2 = (name) => {
          if (capPlatforms.platforms.has(name)) {
            capPlatforms.currentPlatform = capPlatforms.platforms.get(name);
          }
        };
        capPlatforms.addPlatform = addPlatform2;
        capPlatforms.setPlatform = setPlatform2;
        return capPlatforms;
      };
      initPlatforms = (win) => win.CapacitorPlatforms = createCapacitorPlatforms(win);
      CapacitorPlatforms = /* @__PURE__ */ initPlatforms(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
      addPlatform = CapacitorPlatforms.addPlatform;
      setPlatform = CapacitorPlatforms.setPlatform;
      (function(ExceptionCode2) {
        ExceptionCode2["Unimplemented"] = "UNIMPLEMENTED";
        ExceptionCode2["Unavailable"] = "UNAVAILABLE";
      })(ExceptionCode || (ExceptionCode = {}));
      CapacitorException = class extends Error {
        constructor(message2, code, data) {
          super(message2);
          this.message = message2;
          this.code = code;
          this.data = data;
        }
      };
      getPlatformId = (win) => {
        var _a, _b;
        if (win === null || win === void 0 ? void 0 : win.androidBridge) {
          return "android";
        } else if ((_b = (_a = win === null || win === void 0 ? void 0 : win.webkit) === null || _a === void 0 ? void 0 : _a.messageHandlers) === null || _b === void 0 ? void 0 : _b.bridge) {
          return "ios";
        } else {
          return "web";
        }
      };
      createCapacitor = (win) => {
        var _a, _b, _c, _d, _e;
        const capCustomPlatform = win.CapacitorCustomPlatform || null;
        const cap = win.Capacitor || {};
        const Plugins2 = cap.Plugins = cap.Plugins || {};
        const capPlatforms = win.CapacitorPlatforms;
        const defaultGetPlatform = () => {
          return capCustomPlatform !== null ? capCustomPlatform.name : getPlatformId(win);
        };
        const getPlatform = ((_a = capPlatforms === null || capPlatforms === void 0 ? void 0 : capPlatforms.currentPlatform) === null || _a === void 0 ? void 0 : _a.getPlatform) || defaultGetPlatform;
        const defaultIsNativePlatform = () => getPlatform() !== "web";
        const isNativePlatform = ((_b = capPlatforms === null || capPlatforms === void 0 ? void 0 : capPlatforms.currentPlatform) === null || _b === void 0 ? void 0 : _b.isNativePlatform) || defaultIsNativePlatform;
        const defaultIsPluginAvailable = (pluginName) => {
          const plugin = registeredPlugins.get(pluginName);
          if (plugin === null || plugin === void 0 ? void 0 : plugin.platforms.has(getPlatform())) {
            return true;
          }
          if (getPluginHeader(pluginName)) {
            return true;
          }
          return false;
        };
        const isPluginAvailable = ((_c = capPlatforms === null || capPlatforms === void 0 ? void 0 : capPlatforms.currentPlatform) === null || _c === void 0 ? void 0 : _c.isPluginAvailable) || defaultIsPluginAvailable;
        const defaultGetPluginHeader = (pluginName) => {
          var _a2;
          return (_a2 = cap.PluginHeaders) === null || _a2 === void 0 ? void 0 : _a2.find((h) => h.name === pluginName);
        };
        const getPluginHeader = ((_d = capPlatforms === null || capPlatforms === void 0 ? void 0 : capPlatforms.currentPlatform) === null || _d === void 0 ? void 0 : _d.getPluginHeader) || defaultGetPluginHeader;
        const handleError = (err) => win.console.error(err);
        const pluginMethodNoop = (_target, prop, pluginName) => {
          return Promise.reject(`${pluginName} does not have an implementation of "${prop}".`);
        };
        const registeredPlugins = /* @__PURE__ */ new Map();
        const defaultRegisterPlugin = (pluginName, jsImplementations = {}) => {
          const registeredPlugin = registeredPlugins.get(pluginName);
          if (registeredPlugin) {
            console.warn(`Capacitor plugin "${pluginName}" already registered. Cannot register plugins twice.`);
            return registeredPlugin.proxy;
          }
          const platform = getPlatform();
          const pluginHeader = getPluginHeader(pluginName);
          let jsImplementation;
          const loadPluginImplementation = async () => {
            if (!jsImplementation && platform in jsImplementations) {
              jsImplementation = typeof jsImplementations[platform] === "function" ? jsImplementation = await jsImplementations[platform]() : jsImplementation = jsImplementations[platform];
            } else if (capCustomPlatform !== null && !jsImplementation && "web" in jsImplementations) {
              jsImplementation = typeof jsImplementations["web"] === "function" ? jsImplementation = await jsImplementations["web"]() : jsImplementation = jsImplementations["web"];
            }
            return jsImplementation;
          };
          const createPluginMethod = (impl, prop) => {
            var _a2, _b2;
            if (pluginHeader) {
              const methodHeader = pluginHeader === null || pluginHeader === void 0 ? void 0 : pluginHeader.methods.find((m) => prop === m.name);
              if (methodHeader) {
                if (methodHeader.rtype === "promise") {
                  return (options) => cap.nativePromise(pluginName, prop.toString(), options);
                } else {
                  return (options, callback) => cap.nativeCallback(pluginName, prop.toString(), options, callback);
                }
              } else if (impl) {
                return (_a2 = impl[prop]) === null || _a2 === void 0 ? void 0 : _a2.bind(impl);
              }
            } else if (impl) {
              return (_b2 = impl[prop]) === null || _b2 === void 0 ? void 0 : _b2.bind(impl);
            } else {
              throw new CapacitorException(`"${pluginName}" plugin is not implemented on ${platform}`, ExceptionCode.Unimplemented);
            }
          };
          const createPluginMethodWrapper = (prop) => {
            let remove;
            const wrapper = (...args) => {
              const p = loadPluginImplementation().then((impl) => {
                const fn = createPluginMethod(impl, prop);
                if (fn) {
                  const p2 = fn(...args);
                  remove = p2 === null || p2 === void 0 ? void 0 : p2.remove;
                  return p2;
                } else {
                  throw new CapacitorException(`"${pluginName}.${prop}()" is not implemented on ${platform}`, ExceptionCode.Unimplemented);
                }
              });
              if (prop === "addListener") {
                p.remove = async () => remove();
              }
              return p;
            };
            wrapper.toString = () => `${prop.toString()}() { [capacitor code] }`;
            Object.defineProperty(wrapper, "name", {
              value: prop,
              writable: false,
              configurable: false
            });
            return wrapper;
          };
          const addListener = createPluginMethodWrapper("addListener");
          const removeListener = createPluginMethodWrapper("removeListener");
          const addListenerNative = (eventName, callback) => {
            const call = addListener({ eventName }, callback);
            const remove = async () => {
              const callbackId = await call;
              removeListener({
                eventName,
                callbackId
              }, callback);
            };
            const p = new Promise((resolve) => call.then(() => resolve({ remove })));
            p.remove = async () => {
              console.warn(`Using addListener() without 'await' is deprecated.`);
              await remove();
            };
            return p;
          };
          const proxy = new Proxy({}, {
            get(_, prop) {
              switch (prop) {
                // https://github.com/facebook/react/issues/20030
                case "$$typeof":
                  return void 0;
                case "toJSON":
                  return () => ({});
                case "addListener":
                  return pluginHeader ? addListenerNative : addListener;
                case "removeListener":
                  return removeListener;
                default:
                  return createPluginMethodWrapper(prop);
              }
            }
          });
          Plugins2[pluginName] = proxy;
          registeredPlugins.set(pluginName, {
            name: pluginName,
            proxy,
            platforms: /* @__PURE__ */ new Set([
              ...Object.keys(jsImplementations),
              ...pluginHeader ? [platform] : []
            ])
          });
          return proxy;
        };
        const registerPlugin2 = ((_e = capPlatforms === null || capPlatforms === void 0 ? void 0 : capPlatforms.currentPlatform) === null || _e === void 0 ? void 0 : _e.registerPlugin) || defaultRegisterPlugin;
        if (!cap.convertFileSrc) {
          cap.convertFileSrc = (filePath) => filePath;
        }
        cap.getPlatform = getPlatform;
        cap.handleError = handleError;
        cap.isNativePlatform = isNativePlatform;
        cap.isPluginAvailable = isPluginAvailable;
        cap.pluginMethodNoop = pluginMethodNoop;
        cap.registerPlugin = registerPlugin2;
        cap.Exception = CapacitorException;
        cap.DEBUG = !!cap.DEBUG;
        cap.isLoggingEnabled = !!cap.isLoggingEnabled;
        cap.platform = cap.getPlatform();
        cap.isNative = cap.isNativePlatform();
        return cap;
      };
      initCapacitorGlobal = (win) => win.Capacitor = createCapacitor(win);
      Capacitor = /* @__PURE__ */ initCapacitorGlobal(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
      registerPlugin = Capacitor.registerPlugin;
      Plugins = Capacitor.Plugins;
      WebPlugin = class {
        constructor(config) {
          this.listeners = {};
          this.retainedEventArguments = {};
          this.windowListeners = {};
          if (config) {
            console.warn(`Capacitor WebPlugin "${config.name}" config object was deprecated in v3 and will be removed in v4.`);
            this.config = config;
          }
        }
        addListener(eventName, listenerFunc) {
          let firstListener = false;
          const listeners = this.listeners[eventName];
          if (!listeners) {
            this.listeners[eventName] = [];
            firstListener = true;
          }
          this.listeners[eventName].push(listenerFunc);
          const windowListener = this.windowListeners[eventName];
          if (windowListener && !windowListener.registered) {
            this.addWindowListener(windowListener);
          }
          if (firstListener) {
            this.sendRetainedArgumentsForEvent(eventName);
          }
          const remove = async () => this.removeListener(eventName, listenerFunc);
          const p = Promise.resolve({ remove });
          return p;
        }
        async removeAllListeners() {
          this.listeners = {};
          for (const listener in this.windowListeners) {
            this.removeWindowListener(this.windowListeners[listener]);
          }
          this.windowListeners = {};
        }
        notifyListeners(eventName, data, retainUntilConsumed) {
          const listeners = this.listeners[eventName];
          if (!listeners) {
            if (retainUntilConsumed) {
              let args = this.retainedEventArguments[eventName];
              if (!args) {
                args = [];
              }
              args.push(data);
              this.retainedEventArguments[eventName] = args;
            }
            return;
          }
          listeners.forEach((listener) => listener(data));
        }
        hasListeners(eventName) {
          return !!this.listeners[eventName].length;
        }
        registerWindowListener(windowEventName, pluginEventName) {
          this.windowListeners[pluginEventName] = {
            registered: false,
            windowEventName,
            pluginEventName,
            handler: (event) => {
              this.notifyListeners(pluginEventName, event);
            }
          };
        }
        unimplemented(msg = "not implemented") {
          return new Capacitor.Exception(msg, ExceptionCode.Unimplemented);
        }
        unavailable(msg = "not available") {
          return new Capacitor.Exception(msg, ExceptionCode.Unavailable);
        }
        async removeListener(eventName, listenerFunc) {
          const listeners = this.listeners[eventName];
          if (!listeners) {
            return;
          }
          const index = listeners.indexOf(listenerFunc);
          this.listeners[eventName].splice(index, 1);
          if (!this.listeners[eventName].length) {
            this.removeWindowListener(this.windowListeners[eventName]);
          }
        }
        addWindowListener(handle) {
          window.addEventListener(handle.windowEventName, handle.handler);
          handle.registered = true;
        }
        removeWindowListener(handle) {
          if (!handle) {
            return;
          }
          window.removeEventListener(handle.windowEventName, handle.handler);
          handle.registered = false;
        }
        sendRetainedArgumentsForEvent(eventName) {
          const args = this.retainedEventArguments[eventName];
          if (!args) {
            return;
          }
          delete this.retainedEventArguments[eventName];
          args.forEach((arg) => {
            this.notifyListeners(eventName, arg);
          });
        }
      };
      encode = (str) => encodeURIComponent(str).replace(/%(2[346B]|5E|60|7C)/g, decodeURIComponent).replace(/[()]/g, escape);
      decode = (str) => str.replace(/(%[\dA-F]{2})+/gi, decodeURIComponent);
      CapacitorCookiesPluginWeb = class extends WebPlugin {
        async getCookies() {
          const cookies = document.cookie;
          const cookieMap = {};
          cookies.split(";").forEach((cookie) => {
            if (cookie.length <= 0)
              return;
            let [key, value] = cookie.replace(/=/, "CAP_COOKIE").split("CAP_COOKIE");
            key = decode(key).trim();
            value = decode(value).trim();
            cookieMap[key] = value;
          });
          return cookieMap;
        }
        async setCookie(options) {
          try {
            const encodedKey = encode(options.key);
            const encodedValue = encode(options.value);
            const expires = `; expires=${(options.expires || "").replace("expires=", "")}`;
            const path = (options.path || "/").replace("path=", "");
            const domain = options.url != null && options.url.length > 0 ? `domain=${options.url}` : "";
            document.cookie = `${encodedKey}=${encodedValue || ""}${expires}; path=${path}; ${domain};`;
          } catch (error) {
            return Promise.reject(error);
          }
        }
        async deleteCookie(options) {
          try {
            document.cookie = `${options.key}=; Max-Age=0`;
          } catch (error) {
            return Promise.reject(error);
          }
        }
        async clearCookies() {
          try {
            const cookies = document.cookie.split(";") || [];
            for (const cookie of cookies) {
              document.cookie = cookie.replace(/^ +/, "").replace(/=.*/, `=;expires=${(/* @__PURE__ */ new Date()).toUTCString()};path=/`);
            }
          } catch (error) {
            return Promise.reject(error);
          }
        }
        async clearAllCookies() {
          try {
            await this.clearCookies();
          } catch (error) {
            return Promise.reject(error);
          }
        }
      };
      CapacitorCookies = registerPlugin("CapacitorCookies", {
        web: () => new CapacitorCookiesPluginWeb()
      });
      readBlobAsBase64 = async (blob) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const base64String = reader.result;
          resolve(base64String.indexOf(",") >= 0 ? base64String.split(",")[1] : base64String);
        };
        reader.onerror = (error) => reject(error);
        reader.readAsDataURL(blob);
      });
      normalizeHttpHeaders = (headers = {}) => {
        const originalKeys = Object.keys(headers);
        const loweredKeys = Object.keys(headers).map((k) => k.toLocaleLowerCase());
        const normalized = loweredKeys.reduce((acc, key, index) => {
          acc[key] = headers[originalKeys[index]];
          return acc;
        }, {});
        return normalized;
      };
      buildUrlParams = (params, shouldEncode = true) => {
        if (!params)
          return null;
        const output = Object.entries(params).reduce((accumulator, entry) => {
          const [key, value] = entry;
          let encodedValue;
          let item;
          if (Array.isArray(value)) {
            item = "";
            value.forEach((str) => {
              encodedValue = shouldEncode ? encodeURIComponent(str) : str;
              item += `${key}=${encodedValue}&`;
            });
            item.slice(0, -1);
          } else {
            encodedValue = shouldEncode ? encodeURIComponent(value) : value;
            item = `${key}=${encodedValue}`;
          }
          return `${accumulator}&${item}`;
        }, "");
        return output.substr(1);
      };
      buildRequestInit = (options, extra = {}) => {
        const output = Object.assign({ method: options.method || "GET", headers: options.headers }, extra);
        const headers = normalizeHttpHeaders(options.headers);
        const type = headers["content-type"] || "";
        if (typeof options.data === "string") {
          output.body = options.data;
        } else if (type.includes("application/x-www-form-urlencoded")) {
          const params = new URLSearchParams();
          for (const [key, value] of Object.entries(options.data || {})) {
            params.set(key, value);
          }
          output.body = params.toString();
        } else if (type.includes("multipart/form-data") || options.data instanceof FormData) {
          const form = new FormData();
          if (options.data instanceof FormData) {
            options.data.forEach((value, key) => {
              form.append(key, value);
            });
          } else {
            for (const key of Object.keys(options.data)) {
              form.append(key, options.data[key]);
            }
          }
          output.body = form;
          const headers2 = new Headers(output.headers);
          headers2.delete("content-type");
          output.headers = headers2;
        } else if (type.includes("application/json") || typeof options.data === "object") {
          output.body = JSON.stringify(options.data);
        }
        return output;
      };
      CapacitorHttpPluginWeb = class extends WebPlugin {
        /**
         * Perform an Http request given a set of options
         * @param options Options to build the HTTP request
         */
        async request(options) {
          const requestInit = buildRequestInit(options, options.webFetchExtra);
          const urlParams = buildUrlParams(options.params, options.shouldEncodeUrlParams);
          const url = urlParams ? `${options.url}?${urlParams}` : options.url;
          const response = await fetch(url, requestInit);
          const contentType = response.headers.get("content-type") || "";
          let { responseType = "text" } = response.ok ? options : {};
          if (contentType.includes("application/json")) {
            responseType = "json";
          }
          let data;
          let blob;
          switch (responseType) {
            case "arraybuffer":
            case "blob":
              blob = await response.blob();
              data = await readBlobAsBase64(blob);
              break;
            case "json":
              data = await response.json();
              break;
            case "document":
            case "text":
            default:
              data = await response.text();
          }
          const headers = {};
          response.headers.forEach((value, key) => {
            headers[key] = value;
          });
          return {
            data,
            headers,
            status: response.status,
            url: response.url
          };
        }
        /**
         * Perform an Http GET request given a set of options
         * @param options Options to build the HTTP request
         */
        async get(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "GET" }));
        }
        /**
         * Perform an Http POST request given a set of options
         * @param options Options to build the HTTP request
         */
        async post(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "POST" }));
        }
        /**
         * Perform an Http PUT request given a set of options
         * @param options Options to build the HTTP request
         */
        async put(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "PUT" }));
        }
        /**
         * Perform an Http PATCH request given a set of options
         * @param options Options to build the HTTP request
         */
        async patch(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "PATCH" }));
        }
        /**
         * Perform an Http DELETE request given a set of options
         * @param options Options to build the HTTP request
         */
        async delete(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "DELETE" }));
        }
      };
      CapacitorHttp = registerPlugin("CapacitorHttp", {
        web: () => new CapacitorHttpPluginWeb()
      });
    }
  });

  // node_modules/@capacitor/local-notifications/dist/esm/web.js
  var web_exports = {};
  __export(web_exports, {
    LocalNotificationsWeb: () => LocalNotificationsWeb
  });
  var LocalNotificationsWeb;
  var init_web = __esm({
    "node_modules/@capacitor/local-notifications/dist/esm/web.js"() {
      init_dist();
      LocalNotificationsWeb = class extends WebPlugin {
        constructor() {
          super(...arguments);
          this.pending = [];
          this.deliveredNotifications = [];
          this.hasNotificationSupport = () => {
            if (!("Notification" in window) || !Notification.requestPermission) {
              return false;
            }
            if (Notification.permission !== "granted") {
              try {
                new Notification("");
              } catch (e) {
                if (e.name == "TypeError") {
                  return false;
                }
              }
            }
            return true;
          };
        }
        async getDeliveredNotifications() {
          const deliveredSchemas = [];
          for (const notification of this.deliveredNotifications) {
            const deliveredSchema = {
              title: notification.title,
              id: parseInt(notification.tag),
              body: notification.body
            };
            deliveredSchemas.push(deliveredSchema);
          }
          return {
            notifications: deliveredSchemas
          };
        }
        async removeDeliveredNotifications(delivered) {
          for (const toRemove of delivered.notifications) {
            const found = this.deliveredNotifications.find((n) => n.tag === String(toRemove.id));
            found === null || found === void 0 ? void 0 : found.close();
            this.deliveredNotifications = this.deliveredNotifications.filter(() => !found);
          }
        }
        async removeAllDeliveredNotifications() {
          for (const notification of this.deliveredNotifications) {
            notification.close();
          }
          this.deliveredNotifications = [];
        }
        async createChannel() {
          throw this.unimplemented("Not implemented on web.");
        }
        async deleteChannel() {
          throw this.unimplemented("Not implemented on web.");
        }
        async listChannels() {
          throw this.unimplemented("Not implemented on web.");
        }
        async schedule(options) {
          if (!this.hasNotificationSupport()) {
            throw this.unavailable("Notifications not supported in this browser.");
          }
          for (const notification of options.notifications) {
            this.sendNotification(notification);
          }
          return {
            notifications: options.notifications.map((notification) => ({
              id: notification.id
            }))
          };
        }
        async getPending() {
          return {
            notifications: this.pending
          };
        }
        async registerActionTypes() {
          throw this.unimplemented("Not implemented on web.");
        }
        async cancel(pending) {
          this.pending = this.pending.filter((notification) => !pending.notifications.find((n) => n.id === notification.id));
        }
        async areEnabled() {
          const { display } = await this.checkPermissions();
          return {
            value: display === "granted"
          };
        }
        async changeExactNotificationSetting() {
          throw this.unimplemented("Not implemented on web.");
        }
        async checkExactNotificationSetting() {
          throw this.unimplemented("Not implemented on web.");
        }
        async requestPermissions() {
          if (!this.hasNotificationSupport()) {
            throw this.unavailable("Notifications not supported in this browser.");
          }
          const display = this.transformNotificationPermission(await Notification.requestPermission());
          return { display };
        }
        async checkPermissions() {
          if (!this.hasNotificationSupport()) {
            throw this.unavailable("Notifications not supported in this browser.");
          }
          const display = this.transformNotificationPermission(Notification.permission);
          return { display };
        }
        transformNotificationPermission(permission) {
          switch (permission) {
            case "granted":
              return "granted";
            case "denied":
              return "denied";
            default:
              return "prompt";
          }
        }
        sendPending() {
          var _a;
          const toRemove = [];
          const now = (/* @__PURE__ */ new Date()).getTime();
          for (const notification of this.pending) {
            if (((_a = notification.schedule) === null || _a === void 0 ? void 0 : _a.at) && notification.schedule.at.getTime() <= now) {
              this.buildNotification(notification);
              toRemove.push(notification);
            }
          }
          this.pending = this.pending.filter((notification) => !toRemove.find((n) => n === notification));
        }
        sendNotification(notification) {
          var _a;
          if ((_a = notification.schedule) === null || _a === void 0 ? void 0 : _a.at) {
            const diff = notification.schedule.at.getTime() - (/* @__PURE__ */ new Date()).getTime();
            this.pending.push(notification);
            setTimeout(() => {
              this.sendPending();
            }, diff);
            return;
          }
          this.buildNotification(notification);
        }
        buildNotification(notification) {
          const localNotification = new Notification(notification.title, {
            body: notification.body,
            tag: String(notification.id)
          });
          localNotification.addEventListener("click", this.onClick.bind(this, notification), false);
          localNotification.addEventListener("show", this.onShow.bind(this, notification), false);
          localNotification.addEventListener("close", () => {
            this.deliveredNotifications = this.deliveredNotifications.filter(() => !this);
          }, false);
          this.deliveredNotifications.push(localNotification);
          return localNotification;
        }
        onClick(notification) {
          const data = {
            actionId: "tap",
            notification
          };
          this.notifyListeners("localNotificationActionPerformed", data);
        }
        onShow(notification) {
          this.notifyListeners("localNotificationReceived", notification);
        }
      };
    }
  });

  // node_modules/@capacitor/preferences/dist/esm/web.js
  var web_exports2 = {};
  __export(web_exports2, {
    PreferencesWeb: () => PreferencesWeb
  });
  var PreferencesWeb;
  var init_web2 = __esm({
    "node_modules/@capacitor/preferences/dist/esm/web.js"() {
      init_dist();
      PreferencesWeb = class extends WebPlugin {
        constructor() {
          super(...arguments);
          this.group = "CapacitorStorage";
        }
        async configure({ group }) {
          if (typeof group === "string") {
            this.group = group;
          }
        }
        async get(options) {
          const value = this.impl.getItem(this.applyPrefix(options.key));
          return { value };
        }
        async set(options) {
          this.impl.setItem(this.applyPrefix(options.key), options.value);
        }
        async remove(options) {
          this.impl.removeItem(this.applyPrefix(options.key));
        }
        async keys() {
          const keys = this.rawKeys().map((k) => k.substring(this.prefix.length));
          return { keys };
        }
        async clear() {
          for (const key of this.rawKeys()) {
            this.impl.removeItem(key);
          }
        }
        async migrate() {
          var _a;
          const migrated = [];
          const existing = [];
          const oldprefix = "_cap_";
          const keys = Object.keys(this.impl).filter((k) => k.indexOf(oldprefix) === 0);
          for (const oldkey of keys) {
            const key = oldkey.substring(oldprefix.length);
            const value = (_a = this.impl.getItem(oldkey)) !== null && _a !== void 0 ? _a : "";
            const { value: currentValue } = await this.get({ key });
            if (typeof currentValue === "string") {
              existing.push(key);
            } else {
              await this.set({ key, value });
              migrated.push(key);
            }
          }
          return { migrated, existing };
        }
        async removeOld() {
          const oldprefix = "_cap_";
          const keys = Object.keys(this.impl).filter((k) => k.indexOf(oldprefix) === 0);
          for (const oldkey of keys) {
            this.impl.removeItem(oldkey);
          }
        }
        get impl() {
          return window.localStorage;
        }
        get prefix() {
          return this.group === "NativeStorage" ? "" : `${this.group}.`;
        }
        rawKeys() {
          return Object.keys(this.impl).filter((k) => k.indexOf(this.prefix) === 0);
        }
        applyPrefix(key) {
          return this.prefix + key;
        }
      };
    }
  });

  // node_modules/@capacitor-community/native-audio/dist/esm/audio-asset.js
  var AudioAsset;
  var init_audio_asset = __esm({
    "node_modules/@capacitor-community/native-audio/dist/esm/audio-asset.js"() {
      AudioAsset = class {
        constructor(audio) {
          this.audio = audio;
        }
      };
    }
  });

  // node_modules/@capacitor-community/native-audio/dist/esm/web.js
  var web_exports3 = {};
  __export(web_exports3, {
    NativeAudioWeb: () => NativeAudioWeb
  });
  var NativeAudioWeb;
  var init_web3 = __esm({
    "node_modules/@capacitor-community/native-audio/dist/esm/web.js"() {
      init_dist();
      init_audio_asset();
      NativeAudioWeb = class _NativeAudioWeb extends WebPlugin {
        async resume(options) {
          const audio = this.getAudioAsset(options.assetId).audio;
          if (audio.paused) {
            return audio.play();
          }
        }
        async pause(options) {
          const audio = this.getAudioAsset(options.assetId).audio;
          return audio.pause();
        }
        async getCurrentTime(options) {
          const audio = this.getAudioAsset(options.assetId).audio;
          return { currentTime: audio.currentTime };
        }
        async getDuration(options) {
          const audio = this.getAudioAsset(options.assetId).audio;
          if (Number.isNaN(audio.duration)) {
            throw "no duration available";
          }
          if (!Number.isFinite(audio.duration)) {
            throw "duration not available => media resource is streaming";
          }
          return { duration: audio.duration };
        }
        async configure(options) {
          throw `configure is not supported for web: ${JSON.stringify(options)}`;
        }
        async preload(options) {
          var _a;
          if (_NativeAudioWeb.AUDIO_ASSET_BY_ASSET_ID.has(options.assetId)) {
            throw "AssetId already exists. Unload first if like to change!";
          }
          if (!((_a = options.assetPath) === null || _a === void 0 ? void 0 : _a.length)) {
            throw "no assetPath provided";
          }
          if (!options.isUrl && !new RegExp("^/?" + _NativeAudioWeb.FILE_LOCATION).test(options.assetPath)) {
            const slashPrefix = options.assetPath.startsWith("/") ? "" : "/";
            options.assetPath = `${_NativeAudioWeb.FILE_LOCATION}${slashPrefix}${options.assetPath}`;
          }
          const audio = new Audio(options.assetPath);
          audio.autoplay = false;
          audio.loop = false;
          audio.preload = "auto";
          if (options.volume) {
            audio.volume = options.volume;
          }
          _NativeAudioWeb.AUDIO_ASSET_BY_ASSET_ID.set(options.assetId, new AudioAsset(audio));
        }
        async play(options) {
          var _a;
          const audio = this.getAudioAsset(options.assetId).audio;
          await this.stop(options);
          audio.loop = false;
          audio.currentTime = (_a = options.time) !== null && _a !== void 0 ? _a : 0;
          return audio.play();
        }
        async loop(options) {
          const audio = this.getAudioAsset(options.assetId).audio;
          await this.stop(options);
          audio.loop = true;
          return audio.play();
        }
        async stop(options) {
          const audio = this.getAudioAsset(options.assetId).audio;
          audio.pause();
          audio.loop = false;
          audio.currentTime = 0;
        }
        async unload(options) {
          await this.stop(options);
          _NativeAudioWeb.AUDIO_ASSET_BY_ASSET_ID.delete(options.assetId);
        }
        async setVolume(options) {
          if (typeof (options === null || options === void 0 ? void 0 : options.volume) !== "number") {
            throw "no volume provided";
          }
          const audio = this.getAudioAsset(options.assetId).audio;
          audio.volume = options.volume;
        }
        async isPlaying(options) {
          const audio = this.getAudioAsset(options.assetId).audio;
          return { isPlaying: !audio.paused };
        }
        getAudioAsset(assetId) {
          this.checkAssetId(assetId);
          if (!_NativeAudioWeb.AUDIO_ASSET_BY_ASSET_ID.has(assetId)) {
            throw `no asset for assetId "${assetId}" available. Call preload first!`;
          }
          return _NativeAudioWeb.AUDIO_ASSET_BY_ASSET_ID.get(assetId);
        }
        checkAssetId(assetId) {
          if (typeof assetId !== "string") {
            throw "assetId must be a string";
          }
          if (!(assetId === null || assetId === void 0 ? void 0 : assetId.length)) {
            throw "no assetId provided";
          }
        }
      };
      NativeAudioWeb.FILE_LOCATION = "assets/sounds";
      NativeAudioWeb.AUDIO_ASSET_BY_ASSET_ID = /* @__PURE__ */ new Map();
    }
  });

  // www/app.js
  init_dist();

  // node_modules/@capacitor/local-notifications/dist/esm/index.js
  init_dist();

  // node_modules/@capacitor/local-notifications/dist/esm/definitions.js
  var Weekday;
  (function(Weekday2) {
    Weekday2[Weekday2["Sunday"] = 1] = "Sunday";
    Weekday2[Weekday2["Monday"] = 2] = "Monday";
    Weekday2[Weekday2["Tuesday"] = 3] = "Tuesday";
    Weekday2[Weekday2["Wednesday"] = 4] = "Wednesday";
    Weekday2[Weekday2["Thursday"] = 5] = "Thursday";
    Weekday2[Weekday2["Friday"] = 6] = "Friday";
    Weekday2[Weekday2["Saturday"] = 7] = "Saturday";
  })(Weekday || (Weekday = {}));

  // node_modules/@capacitor/local-notifications/dist/esm/index.js
  var LocalNotifications = registerPlugin("LocalNotifications", {
    web: () => Promise.resolve().then(() => (init_web(), web_exports)).then((m) => new m.LocalNotificationsWeb())
  });

  // node_modules/@capacitor/preferences/dist/esm/index.js
  init_dist();
  var Preferences = registerPlugin("Preferences", {
    web: () => Promise.resolve().then(() => (init_web2(), web_exports2)).then((m) => new m.PreferencesWeb())
  });

  // node_modules/@capacitor-community/native-audio/dist/esm/index.js
  init_dist();
  var NativeAudio = registerPlugin("NativeAudio", {
    web: () => Promise.resolve().then(() => (init_web3(), web_exports3)).then((m) => new m.NativeAudioWeb())
  });

  // www/app.js
  var BackgroundGeolocation = registerPlugin("BackgroundGeolocation");
  var cfg = window.RADAR_CONFIG || {};
  var { supabaseUrl, supabaseAnonKey } = cfg;
  var client = supabaseUrl && supabaseAnonKey && !supabaseUrl.includes("YOUR_PROJECT") ? window.supabase.createClient(supabaseUrl, supabaseAnonKey) : null;
  var authView = document.querySelector("#auth-view");
  var consentView = document.querySelector("#consent-view");
  var deviceView = document.querySelector("#device-view");
  var errorBox = document.querySelector("#app-error");
  var currentUser;
  var device;
  var watcherId;
  var browserWatchId;
  var channel;
  var heartbeatId;
  var lastSentAt = 0;
  var lastPosition;
  var wasLostMode = false;
  var alertSilenced = false;
  var lostReportRequested = false;
  var pinDialogResolver;
  var pinDialogMode;
  var pinAttempts = 0;
  var audioReady = false;
  var audioPromise;
  function message(error) {
    console.error(error);
    return error?.message || "Terjadi kesalahan. Periksa koneksi internet.";
  }
  function setError(text) {
    errorBox.textContent = text || "";
  }
  function preferenceKey(suffix) {
    return `radar_${currentUser.id}_${suffix}`;
  }
  async function getPreference(key) {
    const { value } = await Preferences.get({ key });
    return value;
  }
  async function setPreference(key, value) {
    await Preferences.set({ key, value });
  }
  function bytesToBase64(bytes) {
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
  }
  async function derivePinHash(pin, salt) {
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits(
      { name: "PBKDF2", salt, iterations: 31e4, hash: "SHA-256" },
      key,
      256
    );
    return bytesToBase64(new Uint8Array(bits));
  }
  function showPinDialog(mode) {
    const dialog = document.querySelector("#pin-dialog");
    const confirmWrap = document.querySelector("#pin-confirm-wrap");
    const isSetup2 = mode === "setup";
    pinDialogMode = mode;
    document.querySelector("#pin-title").textContent = isSetup2 ? "Buat PIN Pemilik" : "Verifikasi PIN Pemilik";
    document.querySelector("#pin-help").textContent = isSetup2 ? "Buat PIN angka 6\u201310 digit. PIN hanya melindungi pengaturan di aplikasi ini." : "Masukkan PIN untuk melanjutkan. PIN tidak mencegah penghentian atau penghapusan melalui pengaturan Android.";
    document.querySelector("#pin-submit").textContent = isSetup2 ? "Simpan PIN" : "Verifikasi";
    confirmWrap.classList.toggle("hidden", !isSetup2);
    document.querySelector("#pin-entry").value = "";
    document.querySelector("#pin-confirm").value = "";
    document.querySelector("#pin-error").textContent = "";
    dialog.showModal();
    document.querySelector("#pin-entry").focus();
    return new Promise((resolve) => {
      pinDialogResolver = resolve;
    });
  }
  async function ensureOwnerPin() {
    const storedHash = await getPreference(preferenceKey("pin_hash"));
    const storedSalt = await getPreference(preferenceKey("pin_salt"));
    if (storedHash && storedSalt) return true;
    const pin = await showPinDialog("setup");
    if (!pin) return false;
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const hash = await derivePinHash(pin, salt);
    await setPreference(preferenceKey("pin_salt"), bytesToBase64(salt));
    await setPreference(preferenceKey("pin_hash"), hash);
    return true;
  }
  async function verifyOwnerPin() {
    return await showPinDialog("verify");
  }
  async function registerDevice(user) {
    const key = `radar_device_id_${user.id}`;
    const savedId = localStorage.getItem(key);
    if (savedId) {
      const { data: data2, error: error2 } = await client.from("devices").select("*").eq("id", savedId).maybeSingle();
      if (error2) throw error2;
      if (data2) return data2;
    }
    const label = prompt("Beri nama untuk perangkat ini:", `HP ${(/* @__PURE__ */ new Date()).toLocaleDateString("id-ID")}`);
    if (label === null) throw new Error("Pendaftaran perangkat dibatalkan.");
    const { data, error } = await client.from("devices").insert({
      user_id: user.id,
      name: label.trim() || "Perangkat Android",
      platform: "android"
    }).select("*").single();
    if (error) throw error;
    localStorage.setItem(key, data.id);
    return data;
  }
  async function updateDevice(patch) {
    if (!device) return;
    const { error } = await client.from("devices").update(patch).eq("id", device.id);
    if (error) throw error;
    device = { ...device, ...patch };
    if (patch.name) document.querySelector("#device-name").textContent = patch.name;
  }
  async function readBattery() {
    if (!navigator.getBattery) return null;
    try {
      const battery = await navigator.getBattery();
      return Math.round(battery.level * 100);
    } catch (error) {
      console.warn("Battery status is unavailable", error);
      return null;
    }
  }
  async function sendLocation(position) {
    lastPosition = position;
    const now = Date.now();
    if (now - lastSentAt < 3e4) return;
    lastSentAt = now;
    const coords = position.coords || position;
    const batteryLevel = await readBattery();
    await updateDevice({
      last_lat: coords.latitude,
      last_lng: coords.longitude,
      last_seen: (/* @__PURE__ */ new Date()).toISOString(),
      battery_level: batteryLevel,
      battery_critical: batteryLevel != null && batteryLevel <= 3
    });
    const { error } = await client.from("location_history").insert({
      device_id: device.id,
      user_id: currentUser.id,
      latitude: coords.latitude,
      longitude: coords.longitude,
      accuracy: coords.accuracy
    });
    if (error) throw error;
    document.querySelector("#last-location").textContent = `Lokasi: ${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)} (akurasi \xB1${Math.round(coords.accuracy || 0)} m)`;
    document.querySelector("#battery").textContent = `Baterai: ${batteryLevel == null ? "tidak tersedia" : `${batteryLevel}%`}`;
    document.querySelector("#tracking-status").textContent = `Lokasi dibagikan \xB7 ${(/* @__PURE__ */ new Date()).toLocaleTimeString("id-ID")}`;
  }
  async function prepareAudio() {
    if (audioReady) return;
    if (!audioPromise) {
      audioPromise = NativeAudio.preload({ assetId: "lost-siren", assetPath: "siren.wav", audioChannelNum: 1, volume: 0.65 }).then(() => {
        audioReady = true;
      }).finally(() => {
        audioPromise = void 0;
      });
    }
    await audioPromise;
  }
  async function stopAlert() {
    if (audioReady) await NativeAudio.stop({ assetId: "lost-siren" });
  }
  async function playAlert() {
    if (alertSilenced) return;
    try {
      await prepareAudio();
      await NativeAudio.loop({ assetId: "lost-siren" });
    } catch (error) {
      console.error("Could not play the visible lost-mode alert", error);
      setError("Mode Hilang aktif, tetapi audio tidak tersedia. Periksa volume dan izin audio perangkat.");
    }
  }
  function showLostMode(active) {
    const banner = document.querySelector("#lost-banner");
    banner.classList.toggle("hidden", !active);
    if (active && !wasLostMode) {
      alertSilenced = false;
      playAlert();
    }
    if (!active && wasLostMode) stopAlert().catch((error) => setError(message(error)));
    wasLostMode = active;
  }
  async function startProtection() {
    setError("");
    document.querySelector("#service-status").textContent = "Meminta izin lokasi dan notifikasi\u2026";
    try {
      if (Capacitor.isNativePlatform()) {
        const permission = await LocalNotifications.requestPermissions();
        if (permission.display !== "granted") {
          throw new Error("Izin notifikasi diperlukan agar layanan lokasi latar belakang tampil dengan jelas.");
        }
        if (watcherId) {
          await BackgroundGeolocation.removeWatcher({ id: watcherId });
          watcherId = void 0;
        }
        watcherId = await BackgroundGeolocation.addWatcher({
          backgroundTitle: "Perlindungan Perangkat Aktif",
          backgroundMessage: "Lokasi dibagikan ke admin yang Anda setujui. Ketuk notifikasi untuk mengelola.",
          requestPermissions: true,
          stale: false,
          distanceFilter: 25
        }, (location, error) => {
          if (error) {
            setError(error.message || "Pembaruan lokasi dihentikan oleh izin/perangkat.");
            document.querySelector("#service-status").textContent = "Lokasi tidak aktif \u2014 periksa izin Android";
            document.querySelector("#permission-settings").classList.remove("hidden");
            return;
          }
          if (location) {
            document.querySelector("#permission-settings").classList.add("hidden");
            sendLocation(location).catch((failure) => setError(message(failure)));
          }
        });
        document.querySelector("#service-status").textContent = "Aktif \u2014 notifikasi foreground terlihat";
      } else {
        if (!navigator.geolocation) throw new Error("Perangkat ini tidak menyediakan GPS.");
        if (browserWatchId != null) navigator.geolocation.clearWatch(browserWatchId);
        browserWatchId = navigator.geolocation.watchPosition(
          (position) => sendLocation(position).catch((error) => setError(message(error))),
          (error) => setError(error.message),
          { enableHighAccuracy: true, maximumAge: 15e3, timeout: 2e4 }
        );
        document.querySelector("#service-status").textContent = "Aktif di foreground browser";
      }
      if (heartbeatId != null) clearInterval(heartbeatId);
      heartbeatId = setInterval(() => {
        if (lastPosition) sendLocation(lastPosition).catch((error) => setError(message(error)));
      }, 3e4);
      await setPreference(preferenceKey("tracking_enabled"), "true");
      document.querySelector("#resume-protection").classList.add("hidden");
    } catch (error) {
      document.querySelector("#service-status").textContent = "Perlindungan belum aktif";
      document.querySelector("#resume-protection").classList.remove("hidden");
      if (Capacitor.isNativePlatform()) document.querySelector("#permission-settings").classList.remove("hidden");
      setError(message(error));
    }
  }
  async function stopProtection() {
    if (watcherId) {
      await BackgroundGeolocation.removeWatcher({ id: watcherId });
      watcherId = void 0;
    }
    if (browserWatchId != null) {
      navigator.geolocation.clearWatch(browserWatchId);
      browserWatchId = void 0;
    }
    if (heartbeatId != null) {
      clearInterval(heartbeatId);
      heartbeatId = void 0;
    }
    await setPreference(preferenceKey("tracking_enabled"), "false");
    document.querySelector("#service-status").textContent = "Perlindungan dimatikan oleh pemilik";
    document.querySelector("#resume-protection").classList.remove("hidden");
  }
  async function beginAuthenticatedSession(user) {
    currentUser = user;
    const consent = await getPreference(preferenceKey("tracking_consent"));
    if (consent !== "accepted") {
      authView.classList.add("hidden");
      consentView.classList.remove("hidden");
      return;
    }
    await startApp(user);
  }
  async function startApp(user) {
    currentUser = user;
    const hasPin = await ensureOwnerPin();
    if (!hasPin) {
      await client.auth.signOut();
      currentUser = void 0;
      return;
    }
    device = await registerDevice(user);
    authView.classList.add("hidden");
    consentView.classList.add("hidden");
    deviceView.classList.remove("hidden");
    document.querySelector("#device-name").textContent = device.name;
    document.querySelector("#settings-name").value = device.name;
    document.querySelector("#settings-device-id").textContent = device.id;
    showLostMode(device.lost_mode);
    try {
      await prepareAudio();
    } catch (error) {
      console.warn("Siren asset could not be preloaded", error);
    }
    if (await getPreference(preferenceKey("tracking_enabled")) === "false") {
      document.querySelector("#service-status").textContent = "Perlindungan dimatikan oleh pemilik";
      document.querySelector("#resume-protection").classList.remove("hidden");
    } else {
      await startProtection();
    }
    if (channel) await client.removeChannel(channel);
    channel = client.channel(`device-${device.id}`).on("postgres_changes", { event: "UPDATE", schema: "public", table: "devices", filter: `id=eq.${device.id}` }, (payload) => {
      device = payload.new;
      document.querySelector("#device-name").textContent = device.name;
      document.querySelector("#settings-name").value = device.name;
      showLostMode(device.lost_mode);
    }).subscribe();
    setError("");
  }
  async function ownerSettings() {
    if (!await verifyOwnerPin()) return false;
    document.querySelector("#lost-banner").classList.add("hidden");
    document.querySelector("#settings-view").classList.remove("hidden");
    document.querySelector("#settings-name").value = device.name;
    return true;
  }
  function openLostReport() {
    lostReportRequested = true;
    document.querySelector("#lost-banner").classList.add("hidden");
    document.querySelector("#report-notice").classList.remove("hidden");
    document.querySelector("#report-cancel").classList.remove("hidden");
    document.querySelector("#report-message").value = "Laporan Mode Hilang";
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => sendLocation(position).catch((error) => setError(message(error))),
        (error) => setError(`Lokasi laporan belum diperbarui: ${error.message}`),
        { enableHighAccuracy: true, maximumAge: 0, timeout: 2e4 }
      );
    }
    document.querySelector("#report-form").scrollIntoView({ behavior: "smooth", block: "center" });
    document.querySelector("#report-file").click();
  }
  async function reportSubmit(event) {
    event.preventDefault();
    setError("");
    const form = event.currentTarget;
    const submit = document.querySelector("#report-submit");
    submit.disabled = true;
    try {
      const file = document.querySelector("#report-file").files[0];
      if (lostReportRequested && !file) throw new Error("Pilih foto sebelum mengirim laporan Mode Hilang.");
      let attachmentPath = null;
      if (file) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
          throw new Error("Pilih JPG, PNG, atau WebP berukuran maksimal 5 MB.");
        }
        attachmentPath = `${currentUser.id}/${device.id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const { error: uploadError } = await client.storage.from("sos-attachments").upload(attachmentPath, file, {
          contentType: file.type,
          upsert: false
        });
        if (uploadError) throw uploadError;
      }
      const { error } = await client.from("intruder_logs").insert({
        device_id: device.id,
        user_id: currentUser.id,
        event_type: "user_report",
        message: document.querySelector("#report-message").value.trim() || null,
        attachment_path: attachmentPath
      });
      if (error) throw error;
      form.reset();
      document.querySelector("#report-notice").classList.add("hidden");
      document.querySelector("#report-cancel").classList.add("hidden");
      lostReportRequested = false;
      if (device.lost_mode) document.querySelector("#lost-banner").classList.remove("hidden");
      setError("Laporan berhasil dikirim ke pemilik.");
    } catch (error) {
      setError(message(error));
    } finally {
      submit.disabled = false;
    }
  }
  document.querySelector("#auth-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    setError("");
    try {
      const { data, error } = await client.auth.signInWithPassword({
        email: document.querySelector("#email").value,
        password: document.querySelector("#password").value
      });
      if (error) throw error;
      await beginAuthenticatedSession(data.user);
    } catch (error) {
      setError(message(error));
    }
  });
  document.querySelector("#signup").addEventListener("click", async () => {
    setError("");
    try {
      const { data, error } = await client.auth.signUp({
        email: document.querySelector("#email").value,
        password: document.querySelector("#password").value
      });
      if (error) throw error;
      if (data.session) await beginAuthenticatedSession(data.user);
      else setError("Akun dibuat. Verifikasi email, lalu masuk kembali untuk memberi persetujuan.");
    } catch (error) {
      setError(message(error));
    }
  });
  document.querySelector("#consent-enable").addEventListener("click", async () => {
    if (!document.querySelector("#consent-accept").checked) {
      setError("Centang persetujuan terlebih dahulu.");
      return;
    }
    try {
      await setPreference(preferenceKey("tracking_consent"), "accepted");
      await startApp(currentUser);
    } catch (error) {
      setError(message(error));
    }
  });
  document.querySelector("#consent-cancel").addEventListener("click", async () => {
    await client.auth.signOut();
    currentUser = void 0;
    consentView.classList.add("hidden");
    authView.classList.remove("hidden");
  });
  document.querySelector("#report-form").addEventListener("submit", reportSubmit);
  document.querySelector("#report-cancel").addEventListener("click", () => {
    lostReportRequested = false;
    document.querySelector("#report-form").reset();
    document.querySelector("#report-notice").classList.add("hidden");
    document.querySelector("#report-cancel").classList.add("hidden");
    if (device.lost_mode) document.querySelector("#lost-banner").classList.remove("hidden");
  });
  document.querySelector("#lost-report").addEventListener("click", openLostReport);
  document.querySelector("#lost-settings").addEventListener("click", async () => {
    try {
      await ownerSettings();
    } catch (error) {
      setError(message(error));
    }
  });
  document.querySelector("#silence-alert").addEventListener("click", async () => {
    alertSilenced = true;
    try {
      await stopAlert();
    } catch (error) {
      setError(message(error));
    }
  });
  document.querySelector("#acknowledge").addEventListener("click", async () => {
    try {
      const { error } = await client.from("intruder_logs").insert({
        device_id: device.id,
        user_id: currentUser.id,
        event_type: "lost_mode_acknowledged",
        message: "Pengguna melihat peringatan Mode Hilang."
      });
      if (error) throw error;
      setError("Peringatan tercatat. Halaman Mode Hilang tetap aktif.");
    } catch (error) {
      setError(message(error));
    }
  });
  document.querySelector("#settings-open").addEventListener("click", async () => {
    try {
      await ownerSettings();
    } catch (error) {
      setError(message(error));
    }
  });
  document.querySelector("#settings-close").addEventListener("click", () => {
    document.querySelector("#settings-view").classList.add("hidden");
    if (device.lost_mode) document.querySelector("#lost-banner").classList.remove("hidden");
  });
  document.querySelector("#rename-device").addEventListener("click", async () => {
    try {
      if (!await verifyOwnerPin()) return;
      const name = document.querySelector("#settings-name").value.trim();
      if (!name || name.length > 80) throw new Error("Nama perangkat harus 1\u201380 karakter.");
      await updateDevice({ name });
      setError("Nama perangkat diperbarui.");
    } catch (error) {
      setError(message(error));
    }
  });
  document.querySelector("#stop-protection").addEventListener("click", async () => {
    try {
      if (!await verifyOwnerPin()) return;
      if (!confirm("Matikan berbagi lokasi? Admin tidak akan menerima pembaruan baru.")) return;
      await stopProtection();
      setError("Perlindungan dimatikan. Anda dapat mengaktifkannya kembali kapan saja.");
    } catch (error) {
      setError(message(error));
    }
  });
  document.querySelector("#resume-protection").addEventListener("click", startProtection);
  document.querySelector("#permission-settings").addEventListener("click", () => {
    BackgroundGeolocation.openSettings().catch((error) => setError(message(error)));
  });
  document.querySelector("#signout").addEventListener("click", async () => {
    try {
      if (!await verifyOwnerPin()) return;
      await stopProtection();
      await stopAlert();
      if (channel) await client.removeChannel(channel);
      await client.auth.signOut();
      device = void 0;
      currentUser = void 0;
      deviceView.classList.add("hidden");
      authView.classList.remove("hidden");
      document.querySelector("#settings-view").classList.add("hidden");
    } catch (error) {
      setError(message(error));
    }
  });
  document.querySelector("#pin-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const isSetup2 = pinDialogMode === "setup";
    const pin = document.querySelector("#pin-entry").value;
    const errorLabel = document.querySelector("#pin-error");
    if (!/^\d{6,10}$/.test(pin)) {
      errorLabel.textContent = "PIN harus terdiri dari 6\u201310 angka.";
      return;
    }
    if (isSetup2 && pin !== document.querySelector("#pin-confirm").value) {
      errorLabel.textContent = "PIN tidak cocok.";
      return;
    }
    if (!isSetup2) {
      const storedHash = await getPreference(preferenceKey("pin_hash"));
      const storedSalt = await getPreference(preferenceKey("pin_salt"));
      if (!storedHash || !storedSalt) {
        errorLabel.textContent = "PIN belum dikonfigurasi. Keluar dan masuk kembali.";
        return;
      }
      const hash = await derivePinHash(pin, Uint8Array.from(atob(storedSalt), (char) => char.charCodeAt(0)));
      if (hash !== storedHash) {
        pinAttempts += 1;
        errorLabel.textContent = pinAttempts >= 5 ? "Terlalu banyak percobaan. Tunggu 30 detik sebelum mencoba lagi." : "PIN salah.";
        if (pinAttempts >= 5) {
          document.querySelector("#pin-submit").disabled = true;
          await new Promise((resolve2) => setTimeout(resolve2, 3e4));
          pinAttempts = 0;
          document.querySelector("#pin-submit").disabled = false;
          errorLabel.textContent = "";
        }
        return;
      }
      pinAttempts = 0;
    }
    document.querySelector("#pin-dialog").close();
    const resolve = pinDialogResolver;
    pinDialogResolver = void 0;
    if (resolve) resolve(isSetup2 ? pin : true);
  });
  document.querySelector("#pin-cancel").addEventListener("click", () => {
    document.querySelector("#pin-dialog").close();
    const resolve = pinDialogResolver;
    pinDialogResolver = void 0;
    if (resolve) resolve(isSetup ? null : false);
  });
  document.querySelector("#pin-dialog").addEventListener("cancel", (event) => {
    event.preventDefault();
    document.querySelector("#pin-cancel").click();
  });
  if (!client) {
    document.querySelector("#auth-form").classList.add("hidden");
    setError("Isi URL dan anon key Supabase di www/config.js sebelum build.");
  } else {
    client.auth.getSession().then(async ({ data, error }) => {
      if (error) setError(message(error));
      else if (data.session) {
        try {
          await beginAuthenticatedSession(data.session.user);
        } catch (failure) {
          setError(message(failure));
        }
      }
    });
  }
})();
/*! Bundled license information:

@capacitor/core/dist/index.js:
  (*! Capacitor: https://capacitorjs.com/ - MIT License *)
*/
