import {
  Box,
  Button,
  chakra,
  Flex,
  Grid,
  HStack,
  IconButton,
  Input,
  InputGroup,
  InputLeftElement,
  Spinner,
  Text,
  Tooltip,
  useColorMode,
  useToast,
  VStack,
} from "@chakra-ui/react";
import {
  ArrowLeftIcon,
  ArrowPathIcon,
  MagnifyingGlassIcon,
  MoonIcon,
  PlusIcon,
  PuzzlePieceIcon,
  SunIcon,
} from "@heroicons/react/24/outline";
import { Language } from "components/Language";
import { PluginViewContent } from "components/PluginViewContent";
import { FC, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "react-query";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { fetch } from "service/http";
import { getPluginIcon } from "utils/pluginIcons";
import { updateThemeColor } from "utils/themeColor";
import { applyTheme, getActiveTheme } from "utils/themeManager";

import { PluginType } from "types/plugin";

const iconProps = { baseStyle: { w: 4, h: 4 } };
const BackIcon = chakra(ArrowLeftIcon, iconProps);
const ReloadIcon = chakra(ArrowPathIcon, iconProps);
const SearchIcon = chakra(MagnifyingGlassIcon, iconProps);
const DarkIcon = chakra(MoonIcon, iconProps);
const LightIcon = chakra(SunIcon, iconProps);
const AddIcon = chakra(PlusIcon, iconProps);
const PluginsHeaderIcon = chakra(PuzzlePieceIcon, { baseStyle: { w: 6, h: 6 } });

const PluginIconDisplay: FC<{
  plugin: PluginType;
  size?: number | { base?: number; md?: number; lg?: number };
  isDark: boolean;
}> = ({
  plugin,
  size = 46,
  isDark,
}) => {
  const [imgError, setImgError] = useState(false);
  const iconUrl = plugin.icon_url;

  const baseVal = typeof size === "object" ? (size.base ?? 46) : size;
  const mdVal = typeof size === "object" ? (size.md ?? baseVal) : size;
  const lgVal = typeof size === "object" ? (size.lg ?? mdVal) : size;

  const boxSize =
    typeof size === "object"
      ? {
          base: `${baseVal}px`,
          md: `${mdVal}px`,
          lg: `${lgVal}px`,
        }
      : `${size}px`;

  const numericSize =
    typeof size === "number"
      ? size
      : (size.lg ?? size.md ?? size.base ?? 46);

  if (iconUrl && !imgError) {
    return (
      <chakra.img
        src={iconUrl}
        alt={plugin.name}
        boxSize={boxSize}
        w={boxSize}
        h={boxSize}
        minW={boxSize}
        minH={boxSize}
        objectFit="contain"
        borderRadius="md"
        overflow="hidden"
        flexShrink={0}
        loading="lazy"
        onError={() => setImgError(true)}
      />
    );
  }

  return (
    <Box
      boxSize={boxSize}
      w={boxSize}
      h={boxSize}
      minW={boxSize}
      minH={boxSize}
      display="flex"
      alignItems="center"
      justifyContent="center"
      borderRadius="md"
      overflow="hidden"
      flexShrink={0}
    >
      {getPluginIcon(
        plugin.ui?.icon || plugin.id,
        numericSize >= 90 ? 12 : numericSize >= 70 ? 10 : numericSize >= 50 ? 8 : 6,
        isDark ? "blue.300" : "blue.500"
      )}
    </Box>
  );
};

export const PluginsPage: FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { colorMode, toggleColorMode } = useColorMode();

  const [plugins, setPlugins] = useState<PluginType[]>([]);
  const [selectedPluginId, setSelectedPluginId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [uninstalling, setUninstalling] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadPlugins = async (autoSelectId?: string) => {
    setLoading(true);
    try {
      const data = await fetch("/plugins", { method: "GET" });
      const list = data || [];
      setPlugins(list);
      if (list.length > 0) {
        setSelectedPluginId((prev) => {
          if (autoSelectId && list.some((p: PluginType) => p.id === autoSelectId)) {
            return autoSelectId;
          }
          if (prev && list.some((p: PluginType) => p.id === prev)) {
            return prev;
          }
          return list[0].id;
        });
      } else {
        setSelectedPluginId(null);
      }
    } catch (err: any) {
      if (err?.status === 401 || err?.response?.status === 401) {
        navigate("/login");
        return;
      }
      toast({
        title: "Failed to load plugins",
        description: err?.message || String(err),
        status: "error",
        duration: 4000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleReload = async () => {
    setReloading(true);
    try {
      const data = await fetch("/plugins/reload", { method: "POST" });
      setPlugins(data || []);
      window.dispatchEvent(new Event("plugins-updated"));
      toast({
        title: "Plugins reloaded from disk",
        status: "success",
        duration: 3000,
        isClosable: true,
      });
    } catch (err: any) {
      toast({
        title: "Reload failed",
        description: err?.message || String(err),
        status: "error",
        duration: 4000,
        isClosable: true,
      });
    } finally {
      setReloading(false);
    }
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".zip")) {
      toast({
        title: "Invalid file",
        description: "Please upload a valid .zip plugin archive",
        status: "warning",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setImporting(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/plugins/import", {
        method: "POST",
        body: formData,
      });
      toast({
        title: "Plugin imported successfully",
        description: `Imported ${res?.name || file.name}`,
        status: "success",
        duration: 3000,
        isClosable: true,
      });
      await loadPlugins(res?.id);
      window.dispatchEvent(new Event("plugins-updated"));
    } catch (err: any) {
      toast({
        title: "Import failed",
        description: err?.data?.detail || err?.message || String(err),
        status: "error",
        duration: 4500,
        isClosable: true,
      });
    } finally {
      setImporting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleToggle = async (plugin: PluginType) => {
    setToggling(true);
    const nextState = !plugin.enabled;
    try {
      const updated = await fetch(`/plugins/${plugin.id}/toggle`, {
        method: "POST",
        body: { enabled: nextState },
      });
      if (plugin.type === "theme" && nextState) {
        await loadPlugins(plugin.id);
      } else {
        setPlugins((prev) =>
          prev.map((p) => (p.id === plugin.id ? { ...p, ...updated } : p))
        );
      }
      if (!nextState && getActiveTheme() === plugin.id) {
        applyTheme("default");
      }
      queryClient.invalidateQueries();
      window.dispatchEvent(new Event("plugins-updated"));
      toast({
        title: `Plugin ${plugin.name} is now ${nextState ? "active" : "disabled"}`,
        status: "info",
        duration: 2500,
        isClosable: true,
      });
    } catch (err: any) {
      toast({
        title: "Failed to toggle plugin",
        description: err?.message || String(err),
        status: "error",
        duration: 4000,
        isClosable: true,
      });
    } finally {
      setToggling(false);
    }
  };

  const handleUninstall = async (plugin: PluginType) => {
    if (!window.confirm(`Are you sure you want to uninstall "${plugin.name}"?`)) {
      return;
    }
    setUninstalling(true);
    try {
      await fetch(`/plugins/${plugin.id}`, { method: "DELETE" });
      if (getActiveTheme() === plugin.id) {
        applyTheme("default");
      }
      toast({
        title: "Plugin uninstalled",
        description: `${plugin.name} has been uninstalled`,
        status: "success",
        duration: 3000,
        isClosable: true,
      });
      await loadPlugins();
      queryClient.invalidateQueries();
      window.dispatchEvent(new Event("plugins-updated"));
    } catch (err: any) {
      toast({
        title: "Uninstall failed",
        description: err?.message || String(err),
        status: "error",
        duration: 4000,
        isClosable: true,
      });
    } finally {
      setUninstalling(false);
    }
  };

  useEffect(() => {
    loadPlugins();
  }, []);

  useEffect(() => {
    if (selectedPluginId) {
      const chip = document.getElementById(`plugin-chip-${selectedPluginId}`);
      chip?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }
  }, [selectedPluginId]);

  const filteredPlugins = useMemo(() => {
    if (!searchQuery.trim()) return plugins;
    const q = searchQuery.toLowerCase();
    return plugins.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.author.toLowerCase().includes(q)
    );
  }, [plugins, searchQuery]);

  const selectedPlugin = useMemo(() => {
    return plugins.find((p) => p.id === selectedPluginId) || null;
  }, [plugins, selectedPluginId]);

  const isDark = colorMode === "dark";
  const borderColor = isDark ? "gray.700" : "light-border";

  return (
    <VStack minH="100vh" p={{ base: 3, sm: 4, md: 6 }} spacing={{ base: 3, md: 6 }} align="stretch" w="full">
      {/* Top Navigation Bar */}
      <HStack justifyContent="space-between" alignItems="center">
        <HStack spacing={4}>
          <Tooltip label={t("users") || "Users"}>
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
            {t("header.plugins") || "Plugins"}
          </Text>
        </HStack>

        <HStack spacing={2}>
          <input
            type="file"
            ref={fileInputRef}
            style={{ display: "none" }}
            accept=".zip"
            onChange={handleFileImport}
          />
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
          <Tooltip label={t("plugins.reload")}>
            <IconButton
              size="sm"
              variant="outline"
              aria-label={t("plugins.reload")}
              icon={<ReloadIcon />}
              isLoading={reloading}
              onClick={handleReload}
            />
          </Tooltip>
          <Tooltip label={t("plugins.import")}>
            <IconButton
              size="sm"
              variant="outline"
              aria-label={t("plugins.import")}
              icon={<AddIcon />}
              isLoading={importing}
              onClick={() => fileInputRef.current?.click()}
            />
          </Tooltip>
        </HStack>
      </HStack>

      {/* Unified Single Workspace Card (One Outer Border) */}
      <Box
        borderRadius="xl"
        borderWidth="1px"
        borderStyle="solid"
        borderColor={borderColor}
        bg={isDark ? "gray.800" : "white"}
        w="full"
        h={{ base: "calc(100vh - 90px)", md: "calc(100vh - 110px)", lg: "calc(100vh - 125px)" }}
        minH={{ base: "480px", lg: "600px" }}
        overflow="hidden"
      >
        <Flex
          flexDirection={{ base: "column", lg: "row" }}
          h="full"
          w="full"
          align="stretch"
          overflow="hidden"
        >
          {/* Left Column on Desktop / Top Chips Row on Mobile */}
          <Box
            w={{ base: "full", lg: "370px" }}
            minW={{ lg: "370px" }}
            borderRightWidth={{ base: "0", lg: "1px" }}
            borderRightStyle="solid"
            borderRightColor={borderColor}
            borderBottomWidth={{ base: "1px", lg: "0" }}
            borderBottomStyle="solid"
            borderBottomColor={borderColor}
            p={{ base: 2.5, lg: 4 }}
            display="flex"
            flexDirection="column"
            overflow="hidden"
            flexShrink={0}
          >
            {/* Search Box */}
            <InputGroup size="sm" mb={{ base: 2, lg: 3 }}>
              <InputLeftElement pointerEvents="none">
                <SearchIcon color="gray.400" />
              </InputLeftElement>
              <Input
                placeholder={t("search") || "Search"}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                borderRadius="md"
                bg={isDark ? "gray.750" : "gray.50"}
                borderWidth="1px"
                borderStyle="solid"
                borderColor={borderColor}
                _focus={{ borderColor: "primary.500", boxShadow: "0 0 0 1px var(--chakra-colors-primary-500)" }}
              />
            </InputGroup>

            {/* Plugin Items List */}
            {loading ? (
              <VStack py={4}>
                <Spinner size="md" color="primary.500" />
              </VStack>
            ) : filteredPlugins.length === 0 ? (
              <Box py={2} textAlign="center">
                <Text fontSize="xs" color="gray.500">
                  No plugins found.
                </Text>
              </Box>
            ) : (
              <Flex
                flexDirection={{ base: "row", lg: "column" }}
                overflowX={{ base: "auto", lg: "hidden" }}
                overflowY={{ base: "hidden", lg: "auto" }}
                gap={{ base: 2, lg: 2 }}
                align="stretch"
                whiteSpace={{ base: "nowrap", lg: "normal" }}
                flex="1"
                py={{ base: 1, lg: 0 }}
                sx={{
                  "&::-webkit-scrollbar": {
                    display: "none",
                  },
                  scrollbarWidth: "none",
                }}
              >
                {filteredPlugins.map((plugin) => {
                  const isSelected = plugin.id === selectedPluginId;
                  return (
                    <HStack
                      key={plugin.id}
                      id={`plugin-chip-${plugin.id}`}
                      spacing={{ base: 2, lg: 3.5 }}
                      align="center"
                      w={{ base: "auto", lg: "full" }}
                      p={{ base: "6px 14px", lg: 3 }}
                      borderRadius={{ base: "full", lg: "lg" }}
                      border={{ base: "1px solid", lg: "none" }}
                      borderColor={{ base: isSelected ? "primary.500" : borderColor, lg: "transparent" }}
                      cursor="pointer"
                      flexShrink={0}
                      transition="all 0.15s ease"
                      bg={
                        isSelected
                          ? { base: "primary.500", lg: isDark ? "primary.900" : "primary.50" }
                          : isDark
                          ? { base: "gray.750", lg: "transparent" }
                          : { base: "gray.100", lg: "transparent" }
                      }
                      _hover={{
                        bg: isSelected
                          ? { base: "primary.600", lg: isDark ? "primary.850" : "primary.100" }
                          : isDark
                          ? "gray.700"
                          : "gray.150",
                      }}
                      onClick={() => setSelectedPluginId(plugin.id)}
                    >
                      <PluginIconDisplay plugin={plugin} size={{ base: 20, lg: 46 }} isDark={isDark} />

                      {/* Single text container child */}
                      <Box flex={1} minW={0}>
                        {/* Mobile compact title */}
                        <Text
                          display={{ base: "block", lg: "none" }}
                          fontSize="xs"
                          fontWeight={isSelected ? "bold" : "medium"}
                          color={isSelected ? "white" : isDark ? "white" : "gray.900"}
                          noOfLines={1}
                        >
                          {plugin.name}
                        </Text>

                        {/* Desktop rich card content */}
                        <VStack align="start" spacing="2px" w="full" display={{ base: "none", lg: "flex" }}>
                          <Text
                            fontWeight="bold"
                            fontSize="14px"
                            color={isDark ? "white" : "gray.900"}
                            noOfLines={1}
                            lineHeight="short"
                          >
                            {plugin.name}
                          </Text>

                          <Text
                            fontSize="12px"
                            color={isDark ? "gray.400" : "gray.600"}
                            noOfLines={1}
                            lineHeight="short"
                          >
                            {plugin.description || "No description."}
                          </Text>

                          <Text
                            fontSize="11px"
                            color={isDark ? "blue.400" : "blue.600"}
                            fontWeight="medium"
                            noOfLines={1}
                            lineHeight="short"
                          >
                            {plugin.author || plugin.id}
                          </Text>
                        </VStack>
                      </Box>
                    </HStack>
                  );
                })}
              </Flex>
            )}
          </Box>

          {/* Right Column: Plugin Settings & Details Panel */}
          <VStack
            spacing={5}
            align="stretch"
            p={{ base: 3, md: 6 }}
            h="full"
            flex={1}
            overflowY="auto"
          >
            {!selectedPlugin ? (
              <VStack py={24} spacing={3} color="gray.500">
                <PluginsHeaderIcon boxSize={12} color="gray.400" />
                <Text fontSize="lg" fontWeight="medium">
                  No Plugin Selected
                </Text>
                <Text fontSize="sm">
                  Select a plugin from the sidebar on the left to configure its settings.
                </Text>
              </VStack>
            ) : (
              <>
                {/* Plugin Header Section (VS Code Extension Layout) */}
                <HStack spacing={{ base: 3, sm: 5 }} align="flex-start" mb={2}>
                  <PluginIconDisplay plugin={selectedPlugin} size={{ base: 56, md: 96, lg: 96 }} isDark={isDark} />
                  <VStack align="start" spacing={1.5} flex={1} minW={0}>
                    {/* Line 1: Title */}
                    <Text
                      fontSize={{ base: "lg", md: "2xl" }}
                      fontWeight="bold"
                      lineHeight="1.2"
                      color={isDark ? "white" : "gray.900"}
                      noOfLines={{ base: 2, md: 1 }}
                    >
                      {selectedPlugin.name}
                    </Text>

                    {/* Line 2: Metadata row */}
                    <HStack
                      spacing={2}
                      fontSize="xs"
                      color={isDark ? "gray.400" : "gray.500"}
                      flexWrap="wrap"
                      alignItems="center"
                    >
                      <Text color={isDark ? "blue.300" : "blue.600"} fontWeight="medium">
                        {selectedPlugin.author || "Marzeta Community"}
                      </Text>
                      <Text color={isDark ? "gray.600" : "gray.300"}>|</Text>
                      <Text>
                        {selectedPlugin.type === "core" || selectedPlugin.level === 2
                          ? "Core Module"
                          : selectedPlugin.type === "theme" || selectedPlugin.level === 0
                          ? "Theme"
                          : "Module"}
                      </Text>
                      <Text color={isDark ? "gray.600" : "gray.300"}>|</Text>
                      <Text>v{selectedPlugin.version || "1.0.0"}</Text>
                      <Text color={isDark ? "gray.600" : "gray.300"}>|</Text>
                      <Text fontFamily="mono" fontSize="11px">id: {selectedPlugin.id}</Text>
                    </HStack>

                    {/* Line 3: Description */}
                    <Text
                      fontSize="sm"
                      color={isDark ? "gray.300" : "gray.600"}
                      lineHeight="normal"
                    >
                      {selectedPlugin.description || "No description provided."}
                    </Text>

                    {/* Line 4: Action Buttons row */}
                    <HStack spacing={2} pt={1} alignItems="center" flexWrap="wrap">
                      <Button
                        size="xs"
                        variant="outline"
                        colorScheme={selectedPlugin.enabled ? "orange" : "primary"}
                        h="26px"
                        px={3}
                        borderRadius="md"
                        fontWeight="medium"
                        fontSize="12px"
                        isLoading={toggling}
                        onClick={() => handleToggle(selectedPlugin)}
                      >
                        {selectedPlugin.enabled ? "Disable" : "Enable"}
                      </Button>

                      <Button
                        size="xs"
                        variant="outline"
                        colorScheme="red"
                        h="26px"
                        px={3}
                        borderRadius="md"
                        fontWeight="medium"
                        fontSize="12px"
                        isLoading={uninstalling}
                        onClick={() => handleUninstall(selectedPlugin)}
                      >
                        Uninstall
                      </Button>
                    </HStack>
                  </VStack>
                </HStack>

                {/* Plugin View with Author-Defined Tabs and Buttons */}
                <PluginViewContent plugin={selectedPlugin} key={selectedPlugin.id} />
              </>
            )}
          </VStack>
        </Flex>
      </Box>
    </VStack>
  );
};

export default PluginsPage;
