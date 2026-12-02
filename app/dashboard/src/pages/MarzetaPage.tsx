import {
  Box,
  Button,
  chakra,
  Flex,
  FormControl,
  FormHelperText,
  FormLabel,
  HStack,
  Icon,
  IconButton,
  Image,
  Input,
  InputGroup,
  InputLeftElement,
  Select,
  Switch,
  Text,
  Tooltip,
  useColorMode,
  useToast,
  VStack,
} from "@chakra-ui/react";
import {
  ArrowLeftIcon,
  ArrowUpTrayIcon,
  BellAlertIcon,
  CheckIcon,
  DocumentMinusIcon,
  GlobeAltIcon,
  MagnifyingGlassIcon,
  MoonIcon,
  PhotoIcon,
  PuzzlePieceIcon,
  ShieldCheckIcon,
  ShieldExclamationIcon,
  SquaresPlusIcon,
  SunIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { Language } from "components/Language";
import { NodesContent } from "components/NodesModal";
import { ResetAllUsageModal } from "components/ResetAllUsageModal";
import { useDashboard } from "contexts/DashboardContext";
import { FC, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { fetch } from "service/http";
import { PluginSettingField, PluginType } from "types/plugin";
import { getPluginIcon } from "utils/pluginIcons";
import { applyTheme, getActiveTheme } from "utils/themeManager";
import { updateThemeColor } from "utils/themeColor";

const iconProps = { baseStyle: { w: 4, h: 4 } };
const BackIcon = chakra(ArrowLeftIcon, iconProps);
const DarkIcon = chakra(MoonIcon, iconProps);
const LightIcon = chakra(SunIcon, iconProps);
const SearchIcon = chakra(MagnifyingGlassIcon, iconProps);
const SaveIcon = chakra(CheckIcon, iconProps);

const HappCategoryIcon: FC<{ width?: number; height?: number }> = ({ width = 16, height = 16 }) => (
  <chakra.img
    src="/api/plugins/happ/icon"
    alt="Happ"
    w={`${width}px`}
    h={`${height}px`}
    borderRadius="3px"
    objectFit="contain"
    flexShrink={0}
  />
);

const defaultSettings = {
  subscription: {
    url_prefix: "",
    path: "sub",
    update_interval: "12",
    profile_title: "Subscription",
    support_url: "https://t.me/",
    page_theme: "classic",
  },
  telegram: {
    api_token: "",
    admin_id: "",
    logger_channel_id: 0,
    proxy_url: "",
  },
  webhook: {
    address: "",
    secret: "",
  },
  anticensorship: {
    default_vless_flow: "xtls-rprx-vision",
    fragment_setting: "",
    noise_setting: "",
    ech_setting: "",
    finalmask_setting: "",
  },
  security: {
    jwt_expire_minutes: 1440,
    allowed_origins: "*",
    docs_enabled: true,
    users_autodelete_days: -1,
  },
};

const toStandardHex = (val: any, fallback = "#141418"): string => {
  if (!val || typeof val !== "string") return fallback;
  let s = val.trim().toLowerCase();
  if (!s.startsWith("#")) s = "#" + s;
  if (/^#[0-9a-f]{6}$/.test(s)) return s;
  if (/^#[0-9a-f]{3}$/.test(s)) {
    return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`;
  }
  return fallback;
};

export const MarzetaPage: FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const toast = useToast();
  const { onResetAllUsage } = useDashboard();
  const { colorMode, toggleColorMode } = useColorMode();
  const isDark = colorMode === "dark";
  const borderColor = isDark ? "gray.700" : "light-border";
  const hoverBg = isDark ? "whiteAlpha.100" : "blackAlpha.50";
  const activeBg = isDark ? "whiteAlpha.200" : "primary.50";

  // Active Category & Scroll Spy
  const [activeCategory, setActiveCategory] = useState<string>("subscriptions");
  const activeCategoryRef = useRef<string>("subscriptions");
  activeCategoryRef.current = activeCategory;
  const [searchQuery, setSearchQuery] = useState("");
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isUserScrollingRef = useRef(false);

  // Marzeta system settings
  const [settings, setSettings] = useState<any>(defaultSettings);
  const [initialSettings, setInitialSettings] = useState<any>(defaultSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  // Themes and plugins
  const [plugins, setPlugins] = useState<PluginType[]>([]);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [pluginsLoaded, setPluginsLoaded] = useState(false);
  const [activeTheme, setActiveThemeState] = useState<string>(getActiveTheme());
  const [pluginConfigs, setPluginConfigs] = useState<Record<string, Record<string, any>>>({});
  const [initialPluginConfigs, setInitialPluginConfigs] = useState<Record<string, Record<string, any>>>({});
  const [uploadingFields, setUploadingFields] = useState<Record<string, boolean>>({});

  // Fetch settings from API
  const loadSettings = async () => {
    try {
      const data = await fetch("/marzeta/settings", { method: "GET" });
      if (data && typeof data === "object") {
        setSettings(data);
        setInitialSettings(JSON.parse(JSON.stringify(data)));
        setSettingsLoaded(true);
      }
    } catch (err: any) {
      if (err?.status === 401 || err?.response?.status === 401 || err?.statusCode === 401) {
        navigate("/login");
        return;
      }
    }
  };

  // Fetch plugins from API
  const loadPlugins = async () => {
    try {
      const list = await fetch("/plugins", { method: "GET" });
      const allPlugins = list || [];
      setPlugins(allPlugins);
      setPluginsLoaded(true);

      const configurable = allPlugins.filter(
        (p: PluginType) => p.settings && (Array.isArray(p.settings) ? p.settings.length > 0 : Object.keys(p.settings).length > 0)
      );

      const loadedConfigs: Record<string, Record<string, any>> = {};
      for (const p of configurable) {
        try {
          const cfg = await fetch(`/plugins/${p.id}/config`, { method: "GET" });
          loadedConfigs[p.id] = cfg || {};
        } catch {
          loadedConfigs[p.id] = {};
        }
      }
      setPluginConfigs(loadedConfigs);
      setInitialPluginConfigs(JSON.parse(JSON.stringify(loadedConfigs)));
    } catch {
      setPluginsLoaded(true);
    }
  };

  useEffect(() => {
    loadSettings();
    loadPlugins();

    const onThemeChange = (e: any) => {
      setActiveThemeState(e.detail?.theme || getActiveTheme());
    };
    const onPluginsUpdated = () => {
      loadPlugins();
      loadSettings();
    };
    window.addEventListener("marzeta-theme-changed", onThemeChange);
    window.addEventListener("plugins-updated", onPluginsUpdated);
    return () => {
      window.removeEventListener("marzeta-theme-changed", onThemeChange);
      window.removeEventListener("plugins-updated", onPluginsUpdated);
    };
  }, []);

  // Normalize plugin settings list
  const getPluginSettingFields = (plugin: PluginType): PluginSettingField[] => {
    if (!plugin.settings) return [];
    if (Array.isArray(plugin.settings)) {
      return plugin.settings;
    }
    return Object.entries(plugin.settings).map(([key, val]: [string, any]) => ({
      key,
      label: val.label || key,
      type: val.type || "string",
      description: val.description || "",
      options: val.options || [],
      default: val.default,
      category: val.category,
    }));
  };

  const themePlugins = useMemo(
    () => plugins.filter((p) => (p.has_theme || Boolean(p.theme_url)) && p.enabled),
    [plugins]
  );
  const configurablePlugins = useMemo(() => {
    return plugins.filter((p) => {
      const fields = getPluginSettingFields(p);
      return fields.length > 0 && p.enabled;
    });
  }, [plugins]);

  // Fallback to default theme if the currently active theme plugin is disabled
  useEffect(() => {
    if (activeTheme !== "default" && plugins.length > 0) {
      const isAvailable = themePlugins.some((p) => p.id === activeTheme);
      if (!isAvailable) {
        applyTheme("default");
        setActiveThemeState("default");
      }
    }
  }, [plugins, themePlugins, activeTheme]);

  // All configurable plugins, sorted alphabetically by id, strictly after System
  const sortedPluginSettings = useMemo(() => {
    return [...configurablePlugins]
      .filter((p) => p.id !== "sub_themes")
      .sort((a, b) => a.id.localeCompare(b.id));
  }, [configurablePlugins]);

  // Subscription page themes
  const availableSubThemes = useMemo(() => {
    const list: { id: string; name: string }[] = [
      { id: "classic", name: t("marzeta.sub.themeClassic", "Marzban Classic") },
    ];

    // Collect all sub_themes from all currently ENABLED plugins
    const enabledPlugins = plugins.filter((p) => p.enabled);
    for (const p of enabledPlugins) {
      if (p.sub_themes && Array.isArray(p.sub_themes)) {
        for (const th of p.sub_themes) {
          const thId = typeof th === "string" ? th : th.id;
          const thName = typeof th === "string" ? th : (th.name || th.id);
          if (thId && !list.some((item) => item.id === thId)) {
            list.push({ id: thId, name: thName });
          }
        }
      }
    }

    // While plugins are still loading from API, keep the currently saved theme in options so <Select> doesn't reset to classic
    const savedTheme = settings?.subscription?.page_theme;
    if (!pluginsLoaded && savedTheme && !list.some((item) => item.id === savedTheme)) {
      list.push({ id: savedTheme, name: savedTheme });
    }

    return list;
  }, [plugins, pluginsLoaded, settings?.subscription?.page_theme, t]);

  // Fallback to classic ONLY after BOTH settings and plugins have loaded and the active theme is genuinely unavailable
  useEffect(() => {
    if (!settingsLoaded || !pluginsLoaded) return;

    const currentTheme = settings?.subscription?.page_theme;
    if (currentTheme && currentTheme !== "classic") {
      const isAvailable = availableSubThemes.some((th) => th.id === currentTheme);
      if (!isAvailable) {
        setSettings((prev: any) => ({
          ...prev,
          subscription: {
            ...prev.subscription,
            page_theme: "classic",
          },
        }));
        setInitialSettings((prev: any) => ({
          ...prev,
          subscription: {
            ...prev?.subscription,
            page_theme: "classic",
          },
        }));
      }
    }
  }, [settingsLoaded, pluginsLoaded, availableSubThemes, settings?.subscription?.page_theme]);

  const allThemes = useMemo(() => [
    {
      id: "default",
      name: t("marzeta.themes.defaultName", "Marzeta Default"),
      author: "Marzeta Core Team",
      description: t("marzeta.themes.defaultDesc", "Classic clean ultramarine blue palette"),
      colors: ["#396fe4", "#222C3B", "#F9FAFB", "#66ff99"],
    },
    ...themePlugins.map((plugin) => ({
      id: plugin.id,
      name: plugin.name,
      author: plugin.author || "Community",
      description: plugin.description || "Custom theme plugin for Marzeta",
      colors: Object.values((plugin as any).colors || {
        primary: "#81a1c1",
        background: "#2e3440",
        surface: "#3b4252",
        accent: "#88c0d0",
      }),
    })),
  ], [t, themePlugins]);

  const selectedTheme = useMemo(() => {
    return allThemes.find((th) => th.id === activeTheme) || allThemes[0];
  }, [allThemes, activeTheme]);

  const q = searchQuery.toLowerCase().trim();

  // Determine if a setting matches search
  const isMatch = (text: string, desc = "") => {
    if (!q) return true;
    const combined = `${text} ${desc}`.toLowerCase();
    return combined.includes(q);
  };

  const pluginMatchesSearch = (plugin: PluginType) => {
    if (!q) return true;
    const nameMatch = isMatch(plugin.name, plugin.description);
    const fieldsMatch = getPluginSettingFields(plugin).some((f) => isMatch(f.label, f.description));
    return nameMatch || fieldsMatch;
  };

  // Dynamic search matching per section
  const hasSubMatches = useMemo(() => {
    if (!q) return true;
    return (
      isMatch(t("marzeta.sub.urlPrefix", "URL Prefix"), "domain host") ||
      isMatch(t("marzeta.sub.path", "Route Path"), "sub") ||
      isMatch(t("marzeta.sub.interval", "Update Interval (hours)"), "interval hours") ||
      isMatch(t("marzeta.sub.profileTitle", "Profile Title"), "profile name") ||
      isMatch(t("marzeta.sub.supportUrl", "Support URL"), "support chat telegram") ||
      isMatch(t("marzeta.sub.pageTheme", "Subscription Page Theme"), "theme template landing page") ||
      "subscription".includes(q) || "подписки".includes(q)
    );
  }, [q, t]);

  const hasNodeMatches = useMemo(() => {
    if (!q) return true;
    return (
      isMatch(t("marzeta.nodes.title", "Nodes"), "proxy nodes xray api port certificates") ||
      "node".includes(q) || "узлы".includes(q) || "server".includes(q)
    );
  }, [q, t]);

  const hasNotifMatches = useMemo(() => {
    if (!q) return true;
    return (
      isMatch(t("marzeta.notif.botToken", "Bot Token"), "token telegram") ||
      isMatch(t("marzeta.notif.adminId", "Admin IDs"), "admin telegram") ||
      isMatch(t("marzeta.notif.loggerChannel", "Logger Channel ID"), "log channel") ||
      isMatch(t("marzeta.notif.proxyUrl", "Proxy URL"), "socks proxy") ||
      isMatch(t("marzeta.notif.webhookAddress", "Webhook URL"), "webhook endpoint") ||
      isMatch(t("marzeta.notif.webhookSecret", "Webhook Secret"), "secret key") ||
      "bot".includes(q) || "telegram".includes(q) || "webhook".includes(q) || "уведомления".includes(q)
    );
  }, [q, t]);

  const hasAntiMatches = useMemo(() => {
    if (!q) return true;
    return (
      isMatch(t("marzeta.anti.vlessFlow", "Default Flow"), "xtls vision vless") ||
      isMatch(t("marzeta.anti.fragment", "Fragment Preset"), "fragment dpi tls") ||
      isMatch(t("marzeta.anti.noise", "Noise Preset"), "noise packet") ||
      isMatch(t("marzeta.anti.ech", "ECH Domain"), "ech sni") ||
      "xray".includes(q) || "vless".includes(q) || "fragment".includes(q) || "noise".includes(q) || "ech".includes(q)
    );
  }, [q, t]);

  const matchingThemes = useMemo(() => {
    if (!q) return allThemes;
    return allThemes.filter((th) => isMatch(th.name, `${th.author} ${th.description}`) || "theme".includes(q) || "темы".includes(q));
  }, [q, allThemes]);

  const hasThemeMatches = matchingThemes.length > 0;

  const hasSecMatches = useMemo(() => {
    if (!q) return true;
    const coreMatch =
      isMatch(t("marzeta.sec.jwt", "JWT Expiry (minutes)"), "jwt session") ||
      isMatch(t("marzeta.sec.cors", "CORS Origins"), "cors domain") ||
      isMatch(t("marzeta.themes.title", "Themes"), "theme palette color") ||
      isMatch(t("marzeta.sec.docs", "API Documentation"), "swagger redoc docs") ||
      isMatch(t("marzeta.sec.autodelete", "Auto-delete Expired Users (days)"), "expired autodelete") ||
      isMatch(t("resetAllUsage", "Reset All Usages"), t("resetAllUsage.desc", "Clear bandwidth counters for all users")) ||
      "system".includes(q) || "система".includes(q) || "reset".includes(q) || "сброс".includes(q) || "theme".includes(q) || "темы".includes(q);
    return coreMatch || hasThemeMatches;
  }, [q, t, hasThemeMatches]);

  // Combined categories list: Built-in categories first, followed by ALL plugins sorted by id after System
  const categories = useMemo(() => {
    const list: { id: string; title: string; icon: any; badge?: number; hasMatches: boolean }[] = [
      { id: "subscriptions", title: t("marzeta.cat.subscriptions", "Subscriptions"), icon: GlobeAltIcon, hasMatches: hasSubMatches },
      { id: "nodes", title: t("marzeta.cat.nodes", "Nodes"), icon: SquaresPlusIcon, hasMatches: hasNodeMatches },
      { id: "notifications", title: t("marzeta.cat.notifications", "Notifications"), icon: BellAlertIcon, hasMatches: hasNotifMatches },
      { id: "anticensorship", title: t("marzeta.cat.anticensorship", "Xray Core"), icon: ShieldExclamationIcon, hasMatches: hasAntiMatches },
      { id: "security", title: t("marzeta.cat.system", "System"), icon: ShieldCheckIcon, hasMatches: hasSecMatches },
    ];

    // All plugins are strictly AFTER System, sorted alphabetically by id
    for (const p of sortedPluginSettings) {
      const catTitle =
        (typeof p.settings_category === "object" && p.settings_category?.title) || p.name;
      list.push({
        id: `plugin-${p.id}`,
        title: catTitle,
        icon: p.id === "happ" ? HappCategoryIcon : PuzzlePieceIcon,
        hasMatches: pluginMatchesSearch(p),
      });
    }

    return list;
  }, [t, sortedPluginSettings, hasSubMatches, hasNodeMatches, hasNotifMatches, hasAntiMatches, hasSecMatches]);

  const visibleCategories = useMemo(() => {
    if (!q) return categories;
    return categories.filter((c) => c.hasMatches);
  }, [q, categories]);

  // Smooth anchor scroll to section (universal for container and window)
  const scrollToCategory = (catId: string) => {
    setActiveCategory(catId);
    const container = scrollContainerRef.current;
    const target = document.getElementById(`section-${catId}`);
    const chip = document.getElementById(`tab-chip-${catId}`);

    if (chip) {
      chip.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }

    if (target) {
      isUserScrollingRef.current = true;
      if (container && container.scrollHeight > container.clientHeight) {
        const topOffset = target.offsetTop - container.offsetTop - 12;
        container.scrollTo({ top: Math.max(0, topOffset), behavior: "smooth" });
      } else {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      setTimeout(() => {
        isUserScrollingRef.current = false;
      }, 500);
    }
  };

  // Scroll Spy to keep sidebar anchor highlight synchronized
  useEffect(() => {
    const container = scrollContainerRef.current;
    let rafId: number | null = null;

    const updateScrollSpy = () => {
      if (isUserScrollingRef.current) return;
      const categoryIds = categories.map((c) => c.id);

      const isContainerScroll = Boolean(container && container.scrollHeight > container.clientHeight);
      const scrollPos = isContainerScroll ? container!.scrollTop : window.scrollY;
      const baseOffset = isContainerScroll ? container!.offsetTop : 0;

      for (let i = categoryIds.length - 1; i >= 0; i--) {
        const id = categoryIds[i];
        const el = document.getElementById(`section-${id}`);
        if (el && el.offsetParent !== null) {
          const elTop = isContainerScroll
            ? el.offsetTop - baseOffset - 80
            : el.getBoundingClientRect().top - 140;

          const isInView = isContainerScroll ? scrollPos >= elTop : elTop <= 0;

          if (isInView) {
            if (activeCategoryRef.current !== id) {
              activeCategoryRef.current = id;
              setActiveCategory(id);
              const chip = document.getElementById(`tab-chip-${id}`);
              chip?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
            }
            break;
          }
        }
      }
    };

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        updateScrollSpy();
        rafId = null;
      });
    };

    if (container) {
      container.addEventListener("scroll", handleScroll, { passive: true });
    }
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (container) container.removeEventListener("scroll", handleScroll);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [searchQuery, categories]);

  // Check if any settings have changed from loaded state
  const hasSettingsChanges = useMemo(() => {
    const coreChanged = settings && initialSettings && JSON.stringify(settings) !== JSON.stringify(initialSettings);
    const pluginsChanged = JSON.stringify(pluginConfigs) !== JSON.stringify(initialPluginConfigs);
    return Boolean(coreChanged || pluginsChanged);
  }, [settings, initialSettings, pluginConfigs, initialPluginConfigs]);

  // Save all settings (core + modified plugin configs)
  const handleSaveSettings = async () => {
    setSavingSettings(true);
    try {
      if (settings && initialSettings && JSON.stringify(settings) !== JSON.stringify(initialSettings)) {
        await fetch("/marzeta/settings", {
          method: "PUT",
          body: settings,
        });
        setInitialSettings(JSON.parse(JSON.stringify(settings)));
      }

      for (const [pluginId, cfg] of Object.entries(pluginConfigs)) {
        if (JSON.stringify(cfg) !== JSON.stringify(initialPluginConfigs[pluginId])) {
          // Preserve all default values so partial updates never omit settings
          const pluginDef = plugins.find((p) => p.id === pluginId);
          const fields = pluginDef ? getPluginSettingFields(pluginDef) : [];
          const fullConfig: Record<string, any> = {};
          for (const f of fields) {
            if (f.default !== undefined) {
              fullConfig[f.key] = f.default;
            }
          }
          Object.assign(fullConfig, cfg);

          await fetch(`/plugins/${pluginId}/config`, {
            method: "PUT",
            body: fullConfig,
          });
        }
      }
      setInitialPluginConfigs(JSON.parse(JSON.stringify(pluginConfigs)));

      toast({
        title: t("marzeta.saved", "Settings saved successfully"),
        status: "success",
        duration: 3000,
        isClosable: true,
      });
    } catch (err: any) {
      toast({
        title: t("marzeta.failed", "Failed to save settings"),
        description: err?.message || String(err),
        status: "error",
        duration: 4000,
        isClosable: true,
      });
    } finally {
      setSavingSettings(false);
    }
  };

  // Switch Theme
  const handleSelectTheme = async (themeId: string) => {
    applyTheme(themeId);
    setActiveThemeState(themeId);

    if (themeId !== "default") {
      const targetPlugin = plugins.find((p) => p.id === themeId);
      if (targetPlugin && !targetPlugin.enabled) {
        try {
          await fetch(`/plugins/${themeId}/toggle`, {
            method: "POST",
            body: { enabled: true },
          });
          setPlugins((prev) =>
            prev.map((p) => (p.id === themeId ? { ...p, enabled: true } : p))
          );
        } catch {
          // ignore
        }
      }
    }

    toast({
      title: themeId === "default" ? t("marzeta.themes.active", "Active") : t("marzeta.themes.apply", "Theme applied"),
      description: themeId === "default" ? t("marzeta.themes.defaultName", "Marzeta Default") : `${themeId}`,
      status: "info",
      duration: 2500,
      isClosable: true,
    });
  };

  // Update plugin field
  const handlePluginFieldChange = (pluginId: string, key: string, value: any) => {
    setPluginConfigs((prev) => ({
      ...prev,
      [pluginId]: {
        ...(prev[pluginId] || {}),
        [key]: value,
      },
    }));
  };

  // Upload file / image asset for a plugin setting
  const handleFileUpload = async (pluginId: string, key: string, file: File) => {
    const uploadKey = `${pluginId}:${key}`;
    setUploadingFields((prev) => ({ ...prev, [uploadKey]: true }));
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res: any = await fetch(`/plugins/${pluginId}/upload`, {
        method: "POST",
        body: formData,
      });
      if (res && res.url) {
        handlePluginFieldChange(pluginId, key, res.url);
        toast({
          title: t("common.success", "Success"),
          description: t("marzeta.fileUploaded", "File uploaded successfully"),
          status: "success",
          duration: 3000,
          isClosable: true,
        });
      }
    } catch (err: any) {
      toast({
        title: t("common.error", "Error"),
        description: err?.message || String(err),
        status: "error",
        duration: 4000,
        isClosable: true,
      });
    } finally {
      setUploadingFields((prev) => ({ ...prev, [uploadKey]: false }));
    }
  };

  // Render plugin form fields flatly without enclosing grey card
  const renderPluginFormControls = (plugin: PluginType) => {
    const fields = getPluginSettingFields(plugin);
    const currentConfig = pluginConfigs[plugin.id] || {};

    return (
      <VStack spacing={4} align="stretch" maxW="520px">
        {fields.map((field) => {
          if (q && !isMatch(field.label, field.description || "")) return null;

          const rawVal = currentConfig[field.key];
          const defaultVal = field.default !== undefined ? String(field.default) : "";
          const val =
            rawVal !== undefined && rawVal !== ""
              ? rawVal
              : defaultVal;

          if (field.type === "boolean") {
            return (
              <FormControl
                key={field.key}
                display="flex"
                alignItems="center"
                justifyContent="space-between"
              >
                <Box pr={3}>
                  <FormLabel mb={0} fontSize="sm" fontWeight="medium">
                    {field.label}
                  </FormLabel>
                  {field.description && (
                    <Text fontSize="xs" color="gray.500">
                      {field.description}
                    </Text>
                  )}
                </Box>
                <Switch
                  colorScheme="primary"
                  size="sm"
                  isChecked={Boolean(val)}
                  onChange={(e) =>
                    handlePluginFieldChange(plugin.id, field.key, e.target.checked)
                  }
                />
              </FormControl>
            );
          }

          if (field.type === "select" && field.options) {
            return (
              <FormControl key={field.key}>
                <FormLabel fontSize="sm" mb={1} fontWeight="medium">
                  {field.label}
                </FormLabel>
                <Select
                  size="sm"
                  value={String(val)}
                  onChange={(e) =>
                    handlePluginFieldChange(plugin.id, field.key, e.target.value)
                  }
                >
                  {field.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </Select>
                {field.description && (
                  <Text fontSize="xs" color="gray.500" mt={1}>
                    {field.description}
                  </Text>
                )}
              </FormControl>
            );
          }

          if (field.type === "color") {
            const defaultVal = field.default !== undefined ? String(field.default) : "";
            const rawVal = currentConfig[field.key];
            const currentVal = rawVal !== undefined && rawVal !== "" ? String(rawVal) : defaultVal;
            const hexColor = toStandardHex(currentVal, toStandardHex(defaultVal, "#141418"));
            const isCustomized = rawVal !== undefined && rawVal !== defaultVal;

            return (
              <FormControl key={field.key}>
                <FormLabel fontSize="sm" mb={1} fontWeight="medium">
                  {field.label}
                </FormLabel>
                <HStack spacing={2} align="center">
                  <Box
                    w="34px"
                    h="32px"
                    borderRadius="md"
                    borderWidth="1px"
                    borderColor={borderColor}
                    overflow="hidden"
                    flexShrink={0}
                    position="relative"
                    cursor="pointer"
                    bg={hexColor}
                  >
                    <input
                      type="color"
                      value={hexColor}
                      onChange={(e) =>
                        handlePluginFieldChange(plugin.id, field.key, e.target.value)
                      }
                      style={{
                        position: "absolute",
                        top: "-8px",
                        left: "-8px",
                        width: "50px",
                        height: "48px",
                        cursor: "pointer",
                        border: "none",
                        background: "transparent",
                      }}
                    />
                  </Box>
                  <Input
                    size="sm"
                    maxW="140px"
                    fontFamily="mono"
                    fontSize="xs"
                    placeholder={defaultVal || "#hex"}
                    value={rawVal !== undefined ? String(rawVal) : defaultVal}
                    onChange={(e) =>
                      handlePluginFieldChange(plugin.id, field.key, e.target.value)
                    }
                  />
                  {isCustomized ? (
                    <Tooltip label={defaultVal ? `${t("common.reset", "Reset to default")} (${defaultVal})` : t("common.reset", "Reset")}>
                      <IconButton
                        size="sm"
                        variant="ghost"
                        aria-label="Reset color"
                        icon={<XMarkIcon className="w-4 h-4" />}
                        onClick={() => handlePluginFieldChange(plugin.id, field.key, defaultVal)}
                        flexShrink={0}
                      />
                    </Tooltip>
                  ) : null}
                </HStack>
                {field.description && (
                  <Text fontSize="xs" color="gray.500" mt={1}>
                    {field.description}
                  </Text>
                )}
              </FormControl>
            );
          }

          if (field.type === "image" || field.type === "file") {
            const isImage = field.type === "image";
            const uploadKey = `${plugin.id}:${field.key}`;
            const isUploading = Boolean(uploadingFields[uploadKey]);
            const inputId = `file-upload-${plugin.id}-${field.key}`;

            return (
              <FormControl key={field.key}>
                <FormLabel fontSize="sm" mb={1} fontWeight="medium">
                  {field.label}
                </FormLabel>

                {isImage && val ? (
                  <Box
                    mb={2}
                    p={2}
                    borderWidth="1px"
                    borderRadius="md"
                    bg="#14151f"
                    borderColor="rgba(255, 255, 255, 0.15)"
                    backgroundImage="radial-gradient(circle, rgba(255,255,255,0.15) 1px, transparent 1px)"
                    backgroundSize="8px 8px"
                    display="inline-flex"
                    alignItems="center"
                    justifyContent="center"
                    minH="56px"
                    minW="56px"
                    maxH="80px"
                  >
                    <Image
                      src={String(val)}
                      alt={field.label}
                      h="44px"
                      w="auto"
                      maxW="240px"
                      objectFit="contain"
                      borderRadius="sm"
                      fallback={
                        <Flex align="center" gap={1.5} color="gray.500" fontSize="xs" px={2}>
                          <PhotoIcon className="w-4 h-4" />
                          <Text>{t("marzeta.imagePreview", "Preview unavailable")}</Text>
                        </Flex>
                      }
                    />
                  </Box>
                ) : null}

                <HStack spacing={2} align="center">
                  <Input
                    size="sm"
                    value={String(val)}
                    placeholder={isImage ? "https://... or /api/plugins/..." : "/api/plugins/..."}
                    onChange={(e) => handlePluginFieldChange(plugin.id, field.key, e.target.value)}
                  />
                  <input
                    id={inputId}
                    type="file"
                    accept={isImage ? "image/*,.ico" : undefined}
                    style={{ display: "none" }}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        handleFileUpload(plugin.id, field.key, file);
                      }
                      e.target.value = "";
                    }}
                  />
                  <Button
                    as="label"
                    htmlFor={inputId}
                    size="sm"
                    variant="outline"
                    cursor="pointer"
                    isLoading={isUploading}
                    leftIcon={<ArrowUpTrayIcon className="w-4 h-4" />}
                    flexShrink={0}
                  >
                    {t("marzeta.upload", "Upload")}
                  </Button>
                  {rawVal !== undefined && rawVal !== (field.default || "") ? (
                    <Tooltip label={field.default ? `${t("common.reset", "Reset to default")}` : t("common.clear", "Clear")}>
                      <IconButton
                        size="sm"
                        variant="ghost"
                        aria-label="Reset field"
                        icon={<XMarkIcon className="w-4 h-4" />}
                        onClick={() => handlePluginFieldChange(plugin.id, field.key, field.default !== undefined ? String(field.default) : "")}
                        flexShrink={0}
                      />
                    </Tooltip>
                  ) : null}
                </HStack>

                {field.description && (
                  <Text fontSize="xs" color="gray.500" mt={1}>
                    {field.description}
                  </Text>
                )}
              </FormControl>
            );
          }

          return (
            <FormControl key={field.key}>
              <FormLabel fontSize="sm" mb={1} fontWeight="medium">
                {field.label}
              </FormLabel>
              <Input
                size="sm"
                type={field.type === "number" ? "number" : "text"}
                value={val}
                onChange={(e) => {
                  const v =
                    field.type === "number"
                      ? parseFloat(e.target.value) || 0
                      : e.target.value;
                  handlePluginFieldChange(plugin.id, field.key, v);
                }}
              />
              {field.description && (
                <Text fontSize="xs" color="gray.500" mt={1}>
                  {field.description}
                </Text>
              )}
            </FormControl>
          );
        })}

        <HStack spacing={3} pt={2}>
          <Button
            size="sm"
            colorScheme="primary"
            leftIcon={<SaveIcon />}
            isLoading={savingSettings}
            onClick={handleSaveSettings}
          >
            {t("marzeta.save", "Save Settings")}
          </Button>
        </HStack>
      </VStack>
    );
  };

  const totalMatchesCount = visibleCategories.length;

  return (
    <VStack minH="100vh" p={{ base: 3, sm: 4, md: 6 }} spacing={{ base: 3, md: 6 }} align="stretch" w="full">
      {/* Top Header Bar */}
      <HStack justifyContent="space-between" alignItems="center">
        <HStack spacing={4}>
          <Tooltip label={t("users", "Users")}>
            <IconButton
              size="sm"
              variant="outline"
              aria-label="Back to users"
              icon={<BackIcon />}
              borderRadius="md"
              onClick={() => navigate("/")}
            />
          </Tooltip>
          <Text as="h1" fontWeight="bold" fontSize="2xl">
            {t("marzeta.title", "Marzeta")}
          </Text>
        </HStack>

        <HStack spacing={3}>
          {hasSettingsChanges && (
            <Button
              size="sm"
              colorScheme="primary"
              leftIcon={<SaveIcon />}
              isLoading={savingSettings}
              onClick={handleSaveSettings}
            >
              {t("marzeta.save", "Save Settings")}
            </Button>
          )}
          <IconButton
            size="sm"
            variant="outline"
            aria-label="switch theme"
            onClick={() => {
              updateThemeColor(colorMode === "dark" ? "light" : "dark");
              toggleColorMode();
            }}
          >
            {colorMode === "light" ? <DarkIcon /> : <LightIcon />}
          </IconButton>
          <Language />
        </HStack>
      </HStack>

      {/* Main Workspace */}
      <Box
        borderRadius="xl"
        borderWidth="1px"
        borderStyle="solid"
        borderColor={borderColor}
        bg={isDark ? "gray.800" : "white"}
        w="full"
        h={{ base: "calc(100vh - 90px)", md: "calc(100vh - 110px)", lg: "calc(100vh - 125px)" }}
        minH={{ base: "480px", lg: "600px" }}
        display="flex"
        flexDirection="column"
        overflow="hidden"
      >
        {/* Top Search Bar */}
        <Box
          px={{ base: 2.5, lg: 6 }}
          py={{ base: 2.5, lg: 3 }}
          borderBottomWidth="1px"
          borderBottomStyle="solid"
          borderBottomColor={borderColor}
        >
          <InputGroup size="sm" w="full">
            <InputLeftElement pointerEvents="none">
              <SearchIcon color="gray.400" />
            </InputLeftElement>
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("search") || "Search"}
              borderRadius="md"
              bg={isDark ? "gray.750" : "gray.50"}
              borderWidth="1px"
              borderStyle="solid"
              borderColor={borderColor}
              _focus={{ borderColor: "primary.500", boxShadow: "0 0 0 1px var(--chakra-colors-primary-500)" }}
            />
            {searchQuery && (
              <IconButton
                size="xs"
                variant="ghost"
                aria-label="Clear search"
                icon={<chakra.svg as={XMarkIcon} w={4} h={4} />}
                position="absolute"
                right={2}
                top="50%"
                transform="translateY(-50%)"
                zIndex={2}
                onClick={() => setSearchQuery("")}
              />
            )}
          </InputGroup>
        </Box>

        {/* 2-Column Split Body */}
        <Flex flex="1" overflow="hidden" flexDirection={{ base: "column", lg: "row" }}>
          {/* Left Navigation Anchor Sidebar */}
          <Box
            w={{ base: "full", lg: "250px" }}
            minW={{ lg: "250px" }}
            borderRightWidth={{ base: "0", lg: "1px" }}
            borderRightStyle="solid"
            borderRightColor={borderColor}
            borderBottomWidth={{ base: "1px", lg: "0" }}
            borderBottomStyle="solid"
            borderBottomColor={borderColor}
            p={{ base: 2.5, lg: 3 }}
            bg={isDark ? "gray.850" : "gray.50"}
            overflowX={{ base: "auto", lg: "hidden" }}
            overflowY={{ base: "hidden", lg: "auto" }}
            whiteSpace={{ base: "nowrap", lg: "normal" }}
            flexShrink={0}
            sx={{
              "&::-webkit-scrollbar": {
                display: "none",
              },
              scrollbarWidth: "none",
            }}
          >
            {visibleCategories.length === 0 ? (
              <Text fontSize="xs" color="gray.500" p={2} textAlign="center">
                Нет совпадений
              </Text>
            ) : (
              <Flex
                flexDirection={{ base: "row", lg: "column" }}
                gap={{ base: 2, lg: 1 }}
                align="stretch"
              >
                {visibleCategories.map((cat) => {
                  const IconComponent = cat.icon;
                  const isSelected = activeCategory === cat.id;
                  return (
                    <HStack
                      key={cat.id}
                      id={`tab-chip-${cat.id}`}
                      as="button"
                      onClick={() => scrollToCategory(cat.id)}
                      px={{ base: "14px", lg: 3 }}
                      py={{ base: "6px", lg: 2 }}
                      borderRadius={{ base: "full", lg: "md" }}
                      spacing={2}
                      textAlign="left"
                      cursor="pointer"
                      transition="all 0.15s ease"
                      bg={
                        isSelected
                          ? { base: "primary.500", lg: isDark ? "whiteAlpha.200" : "primary.50" }
                          : isDark
                          ? { base: "gray.750", lg: "transparent" }
                          : { base: "gray.100", lg: "transparent" }
                      }
                      color={
                        isSelected
                          ? { base: "white", lg: isDark ? "white" : "primary.600" }
                          : isDark
                          ? "gray.300"
                          : "gray.700"
                      }
                      fontWeight={isSelected ? "semibold" : "medium"}
                      borderLeft={{ base: "none", lg: "3px solid" }}
                      borderLeftColor={isSelected ? "primary.500" : "transparent"}
                      border={{ base: "1px solid", lg: "none" }}
                      borderColor={{ base: isSelected ? "primary.500" : borderColor, lg: "transparent" }}
                      flexShrink={0}
                      _hover={{
                        bg: isSelected
                          ? { base: "primary.600", lg: isDark ? "whiteAlpha.250" : "primary.100" }
                          : isDark
                          ? "gray.700"
                          : "gray.150",
                      }}
                    >
                      <IconComponent width={16} height={16} />
                      <Text fontSize={{ base: "xs", lg: "sm" }} noOfLines={1}>
                        {cat.title}
                      </Text>
                    </HStack>
                  );
                })}
              </Flex>
            )}
          </Box>

          {/* Right Main Content Panel */}
          <Box
            ref={scrollContainerRef}
            flex="1"
            p={{ base: 3, md: 8 }}
            overflowY="auto"
          >
            {q && totalMatchesCount === 0 ? (
              <Box p={12} textAlign="center">
                <Box color="gray.400" mb={3} display="flex" justifyContent="center">
                  <SearchIcon width={36} height={36} />
                </Box>
                <Text fontWeight="semibold" fontSize="lg" mb={1}>
                  Ничего не найдено
                </Text>
                <Text fontSize="sm" color="gray.500" mb={4}>
                  По запросу "{searchQuery}" не найдено ни одной настройки.
                </Text>
                <Button size="sm" variant="outline" onClick={() => setSearchQuery("")}>
                  Сбросить поиск
                </Button>
              </Box>
            ) : (
              <VStack spacing={10} align="stretch" maxW="850px">
                {/* 1. Subscriptions Settings Section */}
                {hasSubMatches && (
                  <Box id="section-subscriptions">
                    <VStack spacing={5} align="stretch">
                      <Box pb={2} borderBottomWidth="1px" borderBottomStyle="solid" borderBottomColor={borderColor}>
                        <Text as="h2" fontSize="xl" fontWeight="bold">
                          {t("marzeta.sub.title", "Subscriptions")}
                        </Text>
                      </Box>

                      {isMatch(t("marzeta.sub.urlPrefix", "URL Prefix")) && (
                        <FormControl>
                          <FormLabel fontSize="sm" mb={1} fontWeight="medium">
                            {t("marzeta.sub.urlPrefix", "URL Prefix")}
                          </FormLabel>
                          <Input
                            maxW="520px"
                            size="sm"
                            value={settings.subscription.url_prefix}
                            placeholder="https://sub.example.com"
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                subscription: { ...settings.subscription, url_prefix: e.target.value },
                              })
                            }
                          />
                        </FormControl>
                      )}

                      {isMatch(t("marzeta.sub.path", "Route Path")) && (
                        <FormControl>
                          <FormLabel fontSize="sm" mb={1} fontWeight="medium">
                            {t("marzeta.sub.path", "Route Path")}
                          </FormLabel>
                          <Input
                            maxW="520px"
                            size="sm"
                            value={settings.subscription.path}
                            placeholder="sub"
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                subscription: { ...settings.subscription, path: e.target.value },
                              })
                            }
                          />
                        </FormControl>
                      )}

                      {isMatch(t("marzeta.sub.interval", "Update Interval (hours)")) && (
                        <FormControl>
                          <FormLabel fontSize="sm" mb={1} fontWeight="medium">
                            {t("marzeta.sub.interval", "Update Interval (hours)")}
                          </FormLabel>
                          <Input
                            maxW="520px"
                            size="sm"
                            value={settings.subscription.update_interval}
                            placeholder="12"
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                subscription: { ...settings.subscription, update_interval: e.target.value },
                              })
                            }
                          />
                        </FormControl>
                      )}

                      {isMatch(t("marzeta.sub.profileTitle", "Profile Title")) && (
                        <FormControl>
                          <FormLabel fontSize="sm" mb={1} fontWeight="medium">
                            {t("marzeta.sub.profileTitle", "Profile Title")}
                          </FormLabel>
                          <Input
                            maxW="520px"
                            size="sm"
                            value={settings.subscription.profile_title}
                            placeholder="Marzeta Subscription"
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                subscription: { ...settings.subscription, profile_title: e.target.value },
                              })
                            }
                          />
                        </FormControl>
                      )}

                      {isMatch(t("marzeta.sub.supportUrl", "Support URL")) && (
                        <FormControl>
                          <FormLabel fontSize="sm" mb={1} fontWeight="medium">
                            {t("marzeta.sub.supportUrl", "Support URL")}
                          </FormLabel>
                          <Input
                            maxW="520px"
                            size="sm"
                            value={settings.subscription.support_url}
                            placeholder="https://t.me/your_channel"
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                subscription: { ...settings.subscription, support_url: e.target.value },
                              })
                            }
                          />
                        </FormControl>
                      )}

                      {isMatch(t("marzeta.sub.pageTheme", "Subscription Page Theme"), "theme template landing page") && (
                        <FormControl>
                          <FormLabel fontSize="sm" mb={1} fontWeight="medium">
                            {t("marzeta.sub.pageTheme", "Subscription Page Theme")}
                          </FormLabel>
                          <Select
                            maxW="520px"
                            size="sm"
                            value={settings.subscription.page_theme || "classic"}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                subscription: { ...settings.subscription, page_theme: e.target.value },
                              })
                            }
                          >
                            {availableSubThemes.map((th) => (
                              <option key={th.id} value={th.id}>
                                {th.name}
                              </option>
                            ))}
                          </Select>
                        </FormControl>
                      )}
                    </VStack>
                  </Box>
                )}

                {/* 2. Nodes Section */}
                {hasNodeMatches && (
                  <Box id="section-nodes">
                    <VStack spacing={5} align="stretch">
                      <Box pb={2} borderBottomWidth="1px" borderBottomStyle="solid" borderBottomColor={borderColor}>
                        <Text as="h2" fontSize="xl" fontWeight="bold">
                          {t("marzeta.nodes.title", "Nodes")}
                        </Text>
                      </Box>

                      {/* Inline Node Settings */}
                      <NodesContent maxW="600px" />
                    </VStack>
                  </Box>
                )}

                {/* 3. Notifications Section */}
                {hasNotifMatches && (
                  <Box id="section-notifications">
                    <VStack spacing={5} align="stretch">
                      <Box pb={2} borderBottomWidth="1px" borderBottomStyle="solid" borderBottomColor={borderColor}>
                        <Text as="h2" fontSize="xl" fontWeight="bold">
                          {t("marzeta.notif.title", "Notifications")}
                        </Text>
                      </Box>

                      {isMatch(t("marzeta.notif.botToken", "Bot Token")) && (
                        <FormControl>
                          <FormLabel fontSize="sm" mb={1} fontWeight="medium">
                            {t("marzeta.notif.botToken", "Bot Token")}
                          </FormLabel>
                          <Input
                            maxW="520px"
                            size="sm"
                            type="password"
                            value={settings.telegram.api_token}
                            placeholder="123456789:ABCDefgh..."
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                telegram: { ...settings.telegram, api_token: e.target.value },
                              })
                            }
                          />
                        </FormControl>
                      )}

                      {isMatch(t("marzeta.notif.adminId", "Admin IDs")) && (
                        <FormControl>
                          <FormLabel fontSize="sm" mb={1} fontWeight="medium">
                            {t("marzeta.notif.adminId", "Admin IDs")}
                          </FormLabel>
                          <Input
                            maxW="520px"
                            size="sm"
                            value={settings.telegram.admin_id}
                            placeholder="12345678, 87654321"
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                telegram: { ...settings.telegram, admin_id: e.target.value },
                              })
                            }
                          />
                        </FormControl>
                      )}

                      {isMatch(t("marzeta.notif.loggerChannel", "Logger Channel ID")) && (
                        <FormControl>
                          <FormLabel fontSize="sm" mb={1} fontWeight="medium">
                            {t("marzeta.notif.loggerChannel", "Logger Channel ID")}
                          </FormLabel>
                          <Input
                            maxW="520px"
                            size="sm"
                            type="number"
                            value={settings.telegram.logger_channel_id || ""}
                            placeholder="-1001234567890"
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                telegram: { ...settings.telegram, logger_channel_id: parseInt(e.target.value) || 0 },
                              })
                            }
                          />
                        </FormControl>
                      )}

                      {isMatch(t("marzeta.notif.proxyUrl", "Proxy URL")) && (
                        <FormControl>
                          <FormLabel fontSize="sm" mb={1} fontWeight="medium">
                            {t("marzeta.notif.proxyUrl", "Proxy URL")}
                          </FormLabel>
                          <Input
                            maxW="520px"
                            size="sm"
                            value={settings.telegram.proxy_url}
                            placeholder="socks5://user:pass@1.2.3.4:1080"
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                telegram: { ...settings.telegram, proxy_url: e.target.value },
                              })
                            }
                          />
                        </FormControl>
                      )}

                      <Box h="1px" bg={borderColor} my={1} />

                      {isMatch(t("marzeta.notif.webhookAddress", "Webhook URL")) && (
                        <FormControl>
                          <FormLabel fontSize="sm" mb={1} fontWeight="medium">
                            {t("marzeta.notif.webhookAddress", "Webhook URL")}
                          </FormLabel>
                          <Input
                            maxW="520px"
                            size="sm"
                            value={settings.webhook.address}
                            placeholder="https://billing.example.com/api/webhook"
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                webhook: { ...settings.webhook, address: e.target.value },
                              })
                            }
                          />
                        </FormControl>
                      )}

                      {isMatch(t("marzeta.notif.webhookSecret", "Webhook Secret")) && (
                        <FormControl>
                          <FormLabel fontSize="sm" mb={1} fontWeight="medium">
                            {t("marzeta.notif.webhookSecret", "Webhook Secret")}
                          </FormLabel>
                          <Input
                            maxW="520px"
                            size="sm"
                            type="password"
                            value={settings.webhook.secret}
                            placeholder="Secret"
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                webhook: { ...settings.webhook, secret: e.target.value },
                              })
                            }
                          />
                        </FormControl>
                      )}
                    </VStack>
                  </Box>
                )}

                {/* 4. Xray Core Section */}
                {hasAntiMatches && (
                  <Box id="section-anticensorship">
                    <VStack spacing={5} align="stretch">
                      <Box pb={2} borderBottomWidth="1px" borderBottomStyle="solid" borderBottomColor={borderColor}>
                        <Text as="h2" fontSize="xl" fontWeight="bold">
                          {t("marzeta.anti.title", "Xray Core")}
                        </Text>
                      </Box>

                      {isMatch(t("marzeta.anti.vlessFlow", "Default Flow")) && (
                        <FormControl>
                          <FormLabel fontSize="sm" mb={1} fontWeight="medium">
                            {t("marzeta.anti.vlessFlow", "Default Flow")}
                          </FormLabel>
                          <Select
                            maxW="520px"
                            size="sm"
                            value={settings.anticensorship.default_vless_flow}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                anticensorship: { ...settings.anticensorship, default_vless_flow: e.target.value },
                              })
                            }
                          >
                            <option value="xtls-rprx-vision">xtls-rprx-vision</option>
                            <option value="none">none</option>
                          </Select>
                        </FormControl>
                      )}

                      {isMatch(t("marzeta.anti.fragment", "Fragment Preset")) && (
                        <FormControl>
                          <FormLabel fontSize="sm" mb={1} fontWeight="medium">
                            {t("marzeta.anti.fragment", "Fragment Preset")}
                          </FormLabel>
                          <Input
                            maxW="520px"
                            size="sm"
                            value={settings.anticensorship.fragment_setting}
                            placeholder="100-200,10-20,tlshello"
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                anticensorship: { ...settings.anticensorship, fragment_setting: e.target.value },
                              })
                            }
                          />
                        </FormControl>
                      )}

                      {isMatch(t("marzeta.anti.noise", "Noise Preset")) && (
                        <FormControl>
                          <FormLabel fontSize="sm" mb={1} fontWeight="medium">
                            {t("marzeta.anti.noise", "Noise Preset")}
                          </FormLabel>
                          <Input
                            maxW="520px"
                            size="sm"
                            value={settings.anticensorship.noise_setting}
                            placeholder="10-30,20-40"
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                anticensorship: { ...settings.anticensorship, noise_setting: e.target.value },
                              })
                            }
                          />
                        </FormControl>
                      )}

                      {isMatch(t("marzeta.anti.ech", "ECH Domain")) && (
                        <FormControl>
                          <FormLabel fontSize="sm" mb={1} fontWeight="medium">
                            {t("marzeta.anti.ech", "ECH Domain")}
                          </FormLabel>
                          <Input
                            maxW="520px"
                            size="sm"
                            value={settings.anticensorship.ech_setting}
                            placeholder="cloudflare-ech.com"
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                anticensorship: { ...settings.anticensorship, ech_setting: e.target.value },
                              })
                            }
                          />
                        </FormControl>
                      )}
                    </VStack>
                  </Box>
                )}

                {/* 5. System Section */}
                {hasSecMatches && (
                  <Box id="section-security">
                    <VStack spacing={5} align="stretch">
                      <Box pb={2} borderBottomWidth="1px" borderBottomStyle="solid" borderBottomColor={borderColor}>
                        <Text as="h2" fontSize="xl" fontWeight="bold">
                          {t("marzeta.cat.system", "System")}
                        </Text>
                      </Box>

                      {isMatch(t("marzeta.sec.autodelete", "Auto-delete Expired Users (days)")) && (
                        <FormControl>
                          <FormLabel fontSize="sm" mb={1} fontWeight="medium">
                            {t("marzeta.sec.autodelete", "Auto-delete Expired Users (days)")}
                          </FormLabel>
                          <Input
                            maxW="500px"
                            size="sm"
                            type="number"
                            value={settings.security.users_autodelete_days}
                            placeholder="-1"
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                security: {
                                  ...settings.security,
                                  users_autodelete_days: parseInt(e.target.value) || -1,
                                },
                              })
                            }
                          />
                        </FormControl>
                      )}

                      {isMatch(t("marzeta.sec.jwt", "JWT Expiry (minutes)")) && (
                        <FormControl>
                          <FormLabel fontSize="sm" mb={1} fontWeight="medium">
                            {t("marzeta.sec.jwt", "JWT Expiry (minutes)")}
                          </FormLabel>
                          <Input
                            maxW="500px"
                            size="sm"
                            type="number"
                            value={settings.security.jwt_expire_minutes}
                            placeholder="1440"
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                security: {
                                  ...settings.security,
                                  jwt_expire_minutes: parseInt(e.target.value) || 1440,
                                },
                              })
                            }
                          />
                        </FormControl>
                      )}

                      {isMatch(t("marzeta.sec.cors", "CORS Origins")) && (
                        <FormControl>
                          <FormLabel fontSize="sm" mb={1} fontWeight="medium">
                            {t("marzeta.sec.cors", "CORS Origins")}
                          </FormLabel>
                          <Input
                            maxW="500px"
                            size="sm"
                            value={settings.security.allowed_origins}
                            placeholder="*"
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                security: { ...settings.security, allowed_origins: e.target.value },
                              })
                            }
                          />
                        </FormControl>
                      )}

                      {/* Themes Setting */}
                      {isMatch(t("marzeta.themes.title", "Themes"), "theme palette color") && (
                        <FormControl maxW="500px">
                          <FormLabel fontSize="sm" mb={1} fontWeight="medium">
                            {t("marzeta.themes.title", "Themes")}
                          </FormLabel>
                          <HStack spacing={3} alignItems="center">
                            <Select
                              size="sm"
                              value={activeTheme || "default"}
                              onChange={(e) => handleSelectTheme(e.target.value)}
                              borderRadius="md"
                              bg={isDark ? "gray.750" : "gray.50"}
                              borderWidth="1px"
                              borderStyle="solid"
                              borderColor={borderColor}
                              _focus={{ borderColor: "primary.500", boxShadow: "0 0 0 1px var(--chakra-colors-primary-500)" }}
                              flex={1}
                            >
                              {allThemes.map((theme) => (
                                <option key={theme.id} value={theme.id}>
                                  {theme.name}
                                </option>
                              ))}
                            </Select>

                            {/* Color preview swatches for selected theme */}
                            {selectedTheme && (
                              <HStack spacing={1.5} flexShrink={0} pl={1}>
                                {selectedTheme.colors.slice(0, 4).map((c: any, i: number) => (
                                  <Box
                                    key={i}
                                    w={4}
                                    h={4}
                                    borderRadius="full"
                                    bg={String(c)}
                                    border="1px solid rgba(0,0,0,0.2)"
                                  />
                                ))}
                              </HStack>
                            )}
                          </HStack>
                        </FormControl>
                      )}

                      {isMatch(t("marzeta.sec.docs", "API Documentation")) && (
                        <FormControl display="flex" alignItems="center" justifyContent="space-between" maxW="500px">
                          <FormLabel mb={0} fontSize="sm" fontWeight="medium">
                            {t("marzeta.sec.docs", "API Documentation")}
                          </FormLabel>
                          <Switch
                            colorScheme="primary"
                            size="sm"
                            isChecked={settings.security.docs_enabled}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                security: { ...settings.security, docs_enabled: e.target.checked },
                              })
                            }
                          />
                        </FormControl>
                      )}

                      {/* Reset All Usages */}
                      {isMatch(t("resetAllUsage", "Reset All Usages")) && (
                        <FormControl display="flex" alignItems="center" justifyContent="space-between" maxW="500px">
                          <Box pr={3}>
                            <FormLabel mb={0} fontSize="sm" fontWeight="medium">
                              {t("resetAllUsage", "Reset All Usages")}
                            </FormLabel>
                            <Text fontSize="xs" color="gray.500">
                              {t("resetAllUsage.desc", "Clear bandwidth counters for all users")}
                            </Text>
                          </Box>
                          <Button
                            colorScheme="red"
                            variant="outline"
                            size="xs"
                            leftIcon={<DocumentMinusIcon width={14} height={14} />}
                            onClick={() => onResetAllUsage(true)}
                          >
                            {t("reset", "Reset")}
                          </Button>
                        </FormControl>
                      )}
                    </VStack>
                  </Box>
                )}

                {/* 6. All Plugins (Always last in settings, strictly after System, sorted alphabetically by id) */}
                {sortedPluginSettings.map((plugin) => {
                  if (!pluginMatchesSearch(plugin)) return null;
                  const catTitle =
                    (typeof plugin.settings_category === "object" && plugin.settings_category?.title) || plugin.name;
                  return (
                    <Box key={plugin.id} id={`section-plugin-${plugin.id}`}>
                      <VStack spacing={5} align="stretch">
                        <Box pb={2} borderBottomWidth="1px" borderBottomStyle="solid" borderBottomColor={borderColor}>
                          <HStack spacing={2.5} alignItems="center">
                            {plugin.id === "happ" ? (
                              <chakra.img src="/api/plugins/happ/icon" alt="Happ" w={6} h={6} borderRadius="md" objectFit="contain" />
                            ) : plugin.icon_url ? (
                              <chakra.img src={plugin.icon_url} alt={plugin.name} w={6} h={6} borderRadius="md" objectFit="contain" />
                            ) : (
                              <Icon as={PuzzlePieceIcon} w={5} h={5} color="blue.400" />
                            )}
                            <Text as="h2" fontSize="xl" fontWeight="bold">
                              {catTitle}
                            </Text>
                          </HStack>
                        </Box>
                        {renderPluginFormControls(plugin)}
                      </VStack>
                    </Box>
                  );
                })}
              </VStack>
            )}
          </Box>
        </Flex>
      </Box>

      {/* Modals mounted on /marzeta */}
      <ResetAllUsageModal />
    </VStack>
  );
};

export default MarzetaPage;
