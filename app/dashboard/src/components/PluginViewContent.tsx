import {
  Box,
  Button,
  chakra,
  Flex,
  FormControl,
  FormLabel,
  HStack,
  IconButton,
  Image,
  Input,
  Spinner,
  Switch,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  Text,
  Tooltip,
  useColorMode,
  useToast,
  VStack,
} from "@chakra-ui/react";
import {
  ArrowsPointingInIcon,
  ArrowsPointingOutIcon,
  ArrowUpTrayIcon,
  PhotoIcon,
  PlayIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { JsonEditor } from "components/JsonEditor";
import { MarkdownViewer } from "components/MarkdownViewer";
import { FC, useEffect, useMemo, useRef, useState } from "react";
import { fetch } from "service/http";
import { PluginTabButton, PluginTabConfig, PluginType } from "types/plugin";
import { HelloWorldApp } from "./plugins/HelloWorldApp";
import { SystemMonitorApp } from "./plugins/SystemMonitorApp";

const iconProps = { baseStyle: { w: 4, h: 4 } };
const FullScreenIcon = chakra(ArrowsPointingOutIcon, iconProps);
const ExitFullScreenIcon = chakra(ArrowsPointingInIcon, { baseStyle: { w: 3, h: 3 } });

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

type PluginViewContentProps = {
  plugin: PluginType;
  isModal?: boolean;
  viewContext?: "admin" | "app";
};

export const PluginViewContent: FC<PluginViewContentProps> = ({
  plugin,
  isModal = false,
  viewContext = "admin",
}) => {
  const { colorMode } = useColorMode();
  const isDark = colorMode === "dark";
  const borderColor = isDark ? "gray.700" : "light-border";
  const toast = useToast();

  // Configuration state
  const [pluginConfig, setPluginConfig] = useState<Record<string, any>>({});
  const [rawConfigJson, setRawConfigJson] = useState<string>("{}");
  const [loadingConfig, setLoadingConfig] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [uploadingKeys, setUploadingKeys] = useState<Record<string, boolean>>({});
  const editorRef = useRef<HTMLDivElement>(null);
  const [isFullScreen, setFullScreen] = useState(false);

  const getFieldSchema = (k: string) => {
    if (!plugin.settings) return null;
    if (Array.isArray(plugin.settings)) {
      return plugin.settings.find((s: any) => s.key === k);
    }
    return (plugin.settings as Record<string, any>)[k];
  };

  const handleFileUpload = async (key: string, file: File) => {
    setUploadingKeys((prev) => ({ ...prev, [key]: true }));
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res: any = await fetch(`/plugins/${plugin.id}/upload`, {
        method: "POST",
        body: formData,
      });
      if (res && res.url) {
        const updated = { ...pluginConfig, [key]: res.url };
        setPluginConfig(updated);
        setRawConfigJson(JSON.stringify(updated, null, 2));
        toast({
          title: "File uploaded successfully",
          description: res.filename,
          status: "success",
          duration: 3000,
          isClosable: true,
        });
      }
    } catch (err: any) {
      toast({
        title: "Upload failed",
        description: err?.message || String(err),
        status: "error",
        duration: 4000,
        isClosable: true,
      });
    } finally {
      setUploadingKeys((prev) => ({ ...prev, [key]: false }));
    }
  };

  // Generic API state
  const [apiResult, setApiResult] = useState<any>(null);
  const [apiLoading, setApiLoading] = useState(false);

  const handleFullScreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen();
      setFullScreen(false);
    } else {
      editorRef.current?.requestFullscreen();
      setFullScreen(true);
    }
  };

  useEffect(() => {
    const onFullscreenChange = () => {
      setFullScreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
    };
  }, []);

  // Load config from server
  const loadConfig = async () => {
    setLoadingConfig(true);
    try {
      const data = await fetch(`/plugins/${plugin.id}/config`, { method: "GET" });
      const cfg = data || {};
      setPluginConfig(cfg);
      setRawConfigJson(JSON.stringify(cfg, null, 2));
    } catch {
      setPluginConfig({});
      setRawConfigJson("{}");
    } finally {
      setLoadingConfig(false);
    }
  };

  const saveConfig = async (overrideConfig?: Record<string, any>) => {
    setSavingConfig(true);
    try {
      let target = overrideConfig;
      if (!target) {
        try {
          target = JSON.parse(rawConfigJson);
        } catch (err: any) {
          toast({
            title: "Invalid JSON format",
            description: err.message,
            status: "error",
            duration: 3500,
            isClosable: true,
          });
          setSavingConfig(false);
          return;
        }
      }
      const cleanTarget = target || {};
      await fetch(`/plugins/${plugin.id}/config`, {
        method: "PUT",
        body: cleanTarget,
      });
      setPluginConfig(cleanTarget);
      setRawConfigJson(JSON.stringify(cleanTarget, null, 2));
      toast({
        title: "Configuration saved successfully",
        status: "success",
        duration: 2500,
        isClosable: true,
      });
    } catch (err: any) {
      toast({
        title: "Failed to save configuration",
        description: err?.message || String(err),
        status: "error",
        duration: 3500,
        isClosable: true,
      });
    } finally {
      setSavingConfig(false);
    }
  };

  // Generic API ping
  const handleGenericApiPing = async () => {
    if (!plugin.api_url) return;
    setApiLoading(true);
    try {
      const data = await fetch(plugin.api_url, { method: "GET" });
      setApiResult(data);
    } catch (err: any) {
      setApiResult({ error: err?.message || String(err) });
    } finally {
      setApiLoading(false);
    }
  };

  useEffect(() => {
    if (plugin.has_config) {
      loadConfig();
    }
  }, [plugin.id, plugin.has_config]);

  // Handle action buttons defined on a tab
  const handleButtonAction = async (btn: PluginTabButton, tab: PluginTabConfig) => {
    const act = (btn.action || btn.id || btn.title).toLowerCase();
    if (act === "save_config" || act === "save" || act.includes("save")) {
      await saveConfig();
      return;
    }
    if (act === "refresh" || act.includes("refresh")) {
      await loadConfig();
      toast({
        title: "Refreshed",
        status: "info",
        duration: 2000,
        isClosable: true,
      });
      return;
    }
    if (act === "reset" || act.includes("reset")) {
      await loadConfig();
      toast({
        title: "Reset to saved server parameters",
        status: "info",
        duration: 2000,
        isClosable: true,
      });
      return;
    }
    if (btn.url) {
      try {
        const res = await fetch(btn.url, { method: (btn.method as any) || "POST" });
        toast({
          title: btn.title,
          description: res ? JSON.stringify(res) : "Executed successfully",
          status: "success",
          duration: 3000,
          isClosable: true,
        });
      } catch (err: any) {
        toast({
          title: `${btn.title} failed`,
          description: err?.message || String(err),
          status: "error",
          duration: 3500,
          isClosable: true,
        });
      }
    }
  };

  // Normalize tabs from author definition or provide default tabs based on viewContext
  const configuredTabs: PluginTabConfig[] = useMemo(() => {
    if (viewContext === "app") {
      // User page/modal context: ONLY show app/service/telemetry/custom tabs, NEVER overview or config
      const rawTabs = plugin.ui?.tabs;
      if (Array.isArray(rawTabs) && rawTabs.length > 0) {
        const excludedUserTabTypes = new Set([
          "overview", "docs", "documentation",
          "config", "configuration", "config_form", "settings",
          "json", "raw_json", "config_json",
          "api", "api_explorer",
        ]);

        const userTabs = rawTabs
          .map((t, idx) => {
            const id = typeof t === "string" ? t.toLowerCase() : (t.id || t.type || `tab-${idx}`);
            const type = typeof t === "string" ? t.toLowerCase() : (t.type || t.id || "app");
            const title = typeof t === "string" ? (t.charAt(0).toUpperCase() + t.slice(1)) : (t.title || (t as any).name || "Service");
            return {
              id,
              title,
              type,
              buttons: typeof t === "object" ? t.buttons || [] : [],
              url: typeof t === "object" ? t.url : undefined,
            };
          })
          .filter((t) => !excludedUserTabTypes.has(t.type.toLowerCase()));

        if (userTabs.length > 0) {
          return userTabs;
        }
      }

      // Default single application tab
      return [
        {
          id: "app",
          title: plugin.ui?.title || plugin.name,
          type: "app",
          buttons: [],
        },
      ];
    }

    // viewContext === "admin" (Plugins Page): Overview is always standard first tab; creator can customize other tabs via admin_tabs
    let overviewTitle = "Overview";
    const customAdminTabs: PluginTabConfig[] = [];
    const hasConfig = Boolean(plugin.has_config);

    const rawAdminTabs = plugin.admin_tabs ?? plugin.ui?.admin_tabs;

    if (Array.isArray(rawAdminTabs)) {
      rawAdminTabs.forEach((t, idx) => {
        if (!t) return;
        const id = typeof t === "string" ? t.toLowerCase() : (t.id || t.type || `tab-${idx}`);
        const type = typeof t === "string" ? t.toLowerCase() : (t.type || t.id || "custom");
        const title = typeof t === "string" ? (t.charAt(0).toUpperCase() + t.slice(1)) : (t.title || (t as any).name || id);

        if (type.toLowerCase() === "overview" || id.toLowerCase() === "overview") {
          if (typeof t === "object" && t.title) {
            overviewTitle = t.title;
          }
          return;
        }

        let normalizedType = type.toLowerCase();
        let normalizedTitle = title;
        if (normalizedType === "config" || normalizedType === "settings" || normalizedType === "configuration") {
          if (!hasConfig) return;
          normalizedType = "config";
          if (typeof t === "string") normalizedTitle = "Config";
        } else if (normalizedType === "json" || normalizedType === "raw_json") {
          if (!hasConfig) return;
          normalizedType = "json";
          if (typeof t === "string") normalizedTitle = "JSON";
        } else if (normalizedType === "api" || normalizedType === "api_explorer") {
          normalizedType = "api";
          if (typeof t === "string") normalizedTitle = "API Explorer";
        }

        customAdminTabs.push({
          id,
          title: normalizedTitle,
          type: normalizedType,
          buttons: typeof t === "object" ? t.buttons || [] : [],
          url: typeof t === "object" ? t.url : undefined,
        });
      });

      return [
        {
          id: "overview",
          title: overviewTitle,
          type: "overview",
          buttons: [],
        },
        ...customAdminTabs,
      ];
    }

    // Default admin tabs if not explicitly specified by plugin creator: Overview, and if config.json exists: Config, JSON
    const defaultTabs: PluginTabConfig[] = [
      {
        id: "overview",
        title: "Overview",
        type: "overview",
        buttons: [],
      },
    ];

    if (hasConfig) {
      defaultTabs.push(
        {
          id: "config",
          title: "Config",
          type: "config",
          buttons: [],
        },
        {
          id: "json",
          title: "JSON",
          type: "json",
          buttons: [],
        }
      );
    }

    return defaultTabs;
  }, [plugin.admin_tabs, plugin.has_config, plugin.ui?.admin_tabs, plugin.ui?.tabs, viewContext, plugin.ui?.title, plugin.name]);

  // If plugin provides custom static UI webview
  if (plugin.ui_url) {
    return (
      <Box w="full" h={isModal ? "500px" : "calc(100vh - 200px)"} borderRadius="lg" overflow="hidden" border="1px solid" borderColor={borderColor}>
        <iframe
          src={plugin.ui_url}
          title={plugin.name}
          style={{ width: "100%", height: "100%", border: "none" }}
        />
      </Box>
    );
  }

  // 1. Overview Documentation Content (Freeform Markdown Documentation)
  const renderOverviewDocsContent = () => {
    if (!plugin.docs || !plugin.docs.trim()) {
      return (
        <Box w="full" py={6} px={1}>
          <Text fontSize="sm" color={isDark ? "gray.400" : "gray.500"}>
            No data provided
          </Text>
        </Box>
      );
    }

    return (
      <VStack align="stretch" spacing={4} w="full" py={1}>
        <Box w="full" px={1}>
          <MarkdownViewer content={plugin.docs.trim()} />
        </Box>
      </VStack>
    );
  };

  // 2. Application Live Preview Content (Delegated to modular widgets)
  const renderAppContent = () => {
    if (plugin.id === "system_monitor") {
      return <SystemMonitorApp />;
    }
    if (plugin.id === "hello_world") {
      return <HelloWorldApp />;
    }
    return (
      <VStack align="stretch" spacing={4} py={2} w="full">
        <Text fontSize="sm" color={isDark ? "gray.300" : "gray.600"}>
          {plugin.description || "Active plugin module application."}
        </Text>
      </VStack>
    );
  };

  // 3. Configuration Form Content
  const renderConfigFormContent = () => {
    return (
      <VStack align="stretch" spacing={4} w="full" pt={1}>
        {loadingConfig ? (
          <VStack py={8}>
            <Spinner size="md" color="primary.500" />
            <Text fontSize="xs" color="gray.500">Loading parameters...</Text>
          </VStack>
        ) : Object.keys(pluginConfig).length === 0 ? (
          <VStack align="stretch" spacing={4} py={2}>
            <Text fontSize="xs" color="gray.500">
              No configuration parameters defined in <code>config.json</code>. You can define keys in the JSON tab.
            </Text>
            <HStack justifyContent="flex-end" pt={4} w="full">
              <Button
                size="sm"
                colorScheme="primary"
                isLoading={savingConfig}
                onClick={() => saveConfig()}
              >
                Save Settings
              </Button>
            </HStack>
          </VStack>
        ) : (
          <VStack spacing={4} align="stretch" maxW="560px">
            {Object.entries(pluginConfig).map(([key, val]) => {
              const schema = getFieldSchema(key);
              const isBool = typeof val === "boolean" || schema?.type === "boolean";
              const isNum = typeof val === "number" || schema?.type === "number";
              const isColor = schema?.type === "color" || key.toLowerCase().endsWith("_color");
              const isImage = schema?.type === "image" || key.toLowerCase().includes("image") || key.toLowerCase().includes("icon") || key.toLowerCase().includes("logo") || key.toLowerCase().includes("avatar");
              const isFile = schema?.type === "file";
              const isUploadType = isImage || isFile;
              const isUploading = Boolean(uploadingKeys[key]);
              const inputId = `config-upload-${plugin.id}-${key}`;
              const label = schema?.label || key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

              if (isBool) {
                return (
                  <FormControl
                    key={key}
                    display="flex"
                    alignItems="center"
                    justifyContent="space-between"
                  >
                    <Box pr={4}>
                      <FormLabel mb={0} fontSize="sm" fontWeight="medium">
                        {label}
                      </FormLabel>
                      {schema?.description && (
                        <Text fontSize="xs" color="gray.500">
                          {schema.description}
                        </Text>
                      )}
                    </Box>
                    <Switch
                      colorScheme="primary"
                      size="sm"
                      isChecked={Boolean(val)}
                      onChange={(e) => {
                        const updated = { ...pluginConfig, [key]: e.target.checked };
                        setPluginConfig(updated);
                        setRawConfigJson(JSON.stringify(updated, null, 2));
                      }}
                    />
                  </FormControl>
                );
              }

              if (isColor) {
                const defaultVal = schema?.default !== undefined ? String(schema.default) : "";
                const currentVal = val !== undefined && val !== "" ? String(val) : defaultVal;
                const hexColor = toStandardHex(currentVal, toStandardHex(defaultVal, "#141418"));
                const isCustomized = val !== undefined && val !== defaultVal;

                return (
                  <FormControl key={key}>
                    <FormLabel mb={1} fontSize="sm" fontWeight="medium">
                      {label}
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
                          onChange={(e) => {
                            const updated = { ...pluginConfig, [key]: e.target.value };
                            setPluginConfig(updated);
                            setRawConfigJson(JSON.stringify(updated, null, 2));
                          }}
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
                        value={val !== undefined ? String(val) : defaultVal}
                        onChange={(e) => {
                          const updated = { ...pluginConfig, [key]: e.target.value };
                          setPluginConfig(updated);
                          setRawConfigJson(JSON.stringify(updated, null, 2));
                        }}
                      />
                      {isCustomized ? (
                        <Tooltip label={defaultVal ? `Reset to default (${defaultVal})` : "Reset"}>
                          <IconButton
                            size="sm"
                            variant="ghost"
                            aria-label="Reset color"
                            icon={<XMarkIcon className="w-4 h-4" />}
                            onClick={() => {
                              const updated = { ...pluginConfig, [key]: defaultVal };
                              setPluginConfig(updated);
                              setRawConfigJson(JSON.stringify(updated, null, 2));
                            }}
                            flexShrink={0}
                          />
                        </Tooltip>
                      ) : null}
                    </HStack>
                    {schema?.description && (
                      <Text fontSize="xs" color="gray.500" mt={1}>
                        {schema.description}
                      </Text>
                    )}
                  </FormControl>
                );
              }

              return (
                <FormControl key={key}>
                  <FormLabel mb={1} fontSize="sm" fontWeight="medium">
                    {label}
                  </FormLabel>

                  {isUploadType ? (
                    <VStack align="stretch" spacing={2} w="full">
                      {isImage && val ? (
                        <Box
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
                          maxW="fit-content"
                        >
                          <Image
                            src={String(val)}
                            alt={label}
                            h="44px"
                            w="auto"
                            maxW="240px"
                            objectFit="contain"
                            borderRadius="sm"
                            fallback={
                              <Flex align="center" gap={1.5} color="gray.500" fontSize="xs" px={2}>
                                <PhotoIcon className="w-4 h-4" />
                                <Text>Preview unavailable</Text>
                              </Flex>
                            }
                          />
                        </Box>
                      ) : null}

                      <HStack spacing={2} align="center">
                        <Input
                          size="sm"
                          borderRadius="md"
                          value={String(val || "")}
                          placeholder={isImage ? "https://... or /api/plugins/..." : "/api/plugins/..."}
                          onChange={(e) => {
                            const updated = { ...pluginConfig, [key]: e.target.value };
                            setPluginConfig(updated);
                            setRawConfigJson(JSON.stringify(updated, null, 2));
                          }}
                        />
                        <input
                          id={inputId}
                          type="file"
                          accept={isImage ? "image/*,.ico" : undefined}
                          style={{ display: "none" }}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleFileUpload(key, file);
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
                          Upload
                        </Button>
                        {val ? (
                          <IconButton
                            size="sm"
                            variant="ghost"
                            aria-label="Clear field"
                            icon={<XMarkIcon className="w-4 h-4" />}
                            onClick={() => {
                              const updated = { ...pluginConfig, [key]: "" };
                              setPluginConfig(updated);
                              setRawConfigJson(JSON.stringify(updated, null, 2));
                            }}
                            flexShrink={0}
                          />
                        ) : null}
                      </HStack>
                    </VStack>
                  ) : isNum ? (
                    <Input
                      type="number"
                      size="sm"
                      borderRadius="md"
                      value={val}
                      onChange={(e) => {
                        const num = Number(e.target.value);
                        const updated = { ...pluginConfig, [key]: isNaN(num) ? e.target.value : num };
                        setPluginConfig(updated);
                        setRawConfigJson(JSON.stringify(updated, null, 2));
                      }}
                    />
                  ) : (
                    <Input
                      size="sm"
                      borderRadius="md"
                      value={String(val)}
                      onChange={(e) => {
                        const updated = { ...pluginConfig, [key]: e.target.value };
                        setPluginConfig(updated);
                        setRawConfigJson(JSON.stringify(updated, null, 2));
                      }}
                    />
                  )}

                  {schema?.description && (
                    <Text fontSize="xs" color="gray.500" mt={1}>
                      {schema.description}
                    </Text>
                  )}
                </FormControl>
              );
            })}

            <HStack justifyContent="flex-end" pt={4} w="full">
              <Button
                size="sm"
                colorScheme="primary"
                isLoading={savingConfig}
                onClick={() => saveConfig()}
              >
                Save Settings
              </Button>
            </HStack>
          </VStack>
        )}
      </VStack>
    );
  };

  // 4. Raw JSON Editor Content
  const renderRawJsonContent = () => {
    return (
      <VStack align="stretch" spacing={4} w="full" pt={1}>
        {loadingConfig ? (
          <VStack py={8}>
            <Spinner size="md" color="primary.500" />
            <Text fontSize="xs" color="gray.500">Loading parameters...</Text>
          </VStack>
        ) : (
          <VStack spacing={4} align="stretch" w="full">
            <Box position="relative" ref={editorRef} minHeight="300px" height="340px">
              <JsonEditor
                json={pluginConfig}
                onChange={(val: string) => {
                  setRawConfigJson(val);
                  try {
                    const parsed = JSON.parse(val);
                    setPluginConfig(parsed);
                  } catch {
                    // Invalid JSON while typing
                  }
                }}
              />
              <IconButton
                size="xs"
                aria-label="full screen"
                variant="ghost"
                position="absolute"
                top="2"
                right="4"
                zIndex="2"
                onClick={handleFullScreen}
              >
                {!isFullScreen ? <FullScreenIcon /> : <ExitFullScreenIcon />}
              </IconButton>
            </Box>

            <HStack justifyContent="flex-end" pt={4} w="full">
              <Button
                size="sm"
                colorScheme="primary"
                isLoading={savingConfig}
                onClick={() => saveConfig()}
              >
                Save Settings
              </Button>
            </HStack>
          </VStack>
        )}
      </VStack>
    );
  };

  // 5. API Explorer Content
  const renderApiExplorerContent = () => (
    <VStack align="stretch" spacing={4} w="full">
      <HStack justifyContent="space-between">
        <VStack align="start" spacing={0}>
          <Text fontSize="sm" fontWeight="bold">Endpoint Tester</Text>
          <Text fontSize="xs" color="gray.500">Route: {plugin.api_url}</Text>
        </VStack>
        <Button size="xs" leftIcon={<PlayIcon width="14" />} colorScheme="primary" isLoading={apiLoading} onClick={handleGenericApiPing}>
          Execute GET
        </Button>
      </HStack>

      <Box p={3} borderRadius="md" bg={isDark ? "gray.850" : "gray.100"} border="1px solid" borderColor={borderColor} fontFamily="monospace" fontSize="xs">
        <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>
          {apiResult ? JSON.stringify(apiResult, null, 2) : "// Click 'Execute GET' to query live plugin endpoint"}
        </pre>
      </Box>
    </VStack>
  );

  // Render individual tab body with its own manually configured buttons
  const renderTabBody = (tab: PluginTabConfig) => {
    return (
      <VStack align="stretch" spacing={3} w="full">
        {/* Buttons defined manually for this tab by the creator */}
        {tab.buttons && tab.buttons.length > 0 && (
          <HStack justifyContent="flex-end" spacing={2} mb={1} w="full">
            {tab.buttons.map((btn, bIdx) => (
              <Button
                key={btn.id || bIdx}
                size={btn.size || "sm"}
                colorScheme={
                  btn.colorScheme ||
                  (btn.action === "save_config" || btn.title.toLowerCase().includes("save")
                    ? "primary"
                    : "gray")
                }
                variant={btn.variant || "solid"}
                isLoading={
                  (btn.action === "save_config" || btn.title.toLowerCase().includes("save"))
                    ? savingConfig
                    : undefined
                }
                onClick={() => handleButtonAction(btn, tab)}
              >
                {btn.title}
              </Button>
            ))}
          </HStack>
        )}

        {/* Tab specific content */}
        {tab.type === "overview" || tab.type === "docs" || tab.type === "documentation" ? (
          renderOverviewDocsContent()
        ) : tab.type === "app" || tab.type === "telemetry" || tab.type === "service" || tab.type === "live" || tab.type === "preview" ? (
          renderAppContent()
        ) : tab.type === "config" || tab.type === "configuration" || tab.type === "config_form" ? (
          renderConfigFormContent()
        ) : tab.type === "json" || tab.type === "raw_json" || tab.type === "config_json" ? (
          renderRawJsonContent()
        ) : tab.type === "api" || tab.type === "api_explorer" ? (
          renderApiExplorerContent()
        ) : tab.url ? (
          <Box w="full" h="400px" borderRadius="md" overflow="hidden" border="1px solid" borderColor={borderColor}>
            <iframe src={tab.url} title={tab.title} style={{ width: "100%", height: "100%", border: "none" }} />
          </Box>
        ) : (
          renderOverviewDocsContent()
        )}
      </VStack>
    );
  };

  // If in user app view and only 1 tab exists, render content directly without tab headers
  if (viewContext === "app" && configuredTabs.length <= 1) {
    return (
      <VStack align="stretch" spacing={4} w="full">
        {renderTabBody(configuredTabs[0])}
      </VStack>
    );
  }

  // Render dynamic tabs assigned by creator
  return (
    <VStack align="stretch" spacing={4} w="full">
      <Tabs colorScheme="primary" variant="enclosed" size="sm" isLazy>
        <TabList borderColor={borderColor} mb={2}>
          {configuredTabs.map((tab) => (
            <Tab
              key={tab.id}
              fontWeight="semibold"
              _focus={{ boxShadow: "none" }}
              _selected={{
                color: isDark ? "primary.300" : "primary.600",
                bg: isDark ? "gray.800" : "white",
                borderColor: borderColor,
                borderBottomColor: isDark ? "gray.800" : "white",
              }}
            >
              {tab.title}
            </Tab>
          ))}
        </TabList>

        <TabPanels>
          {configuredTabs.map((tab) => (
            <TabPanel key={tab.id} px={0} py={2}>
              {renderTabBody(tab)}
            </TabPanel>
          ))}
        </TabPanels>
      </Tabs>
    </VStack>
  );
};
