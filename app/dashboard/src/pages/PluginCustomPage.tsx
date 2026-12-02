import {
  Box,
  chakra,
  HStack,
  IconButton,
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
  MoonIcon,
  SunIcon,
} from "@heroicons/react/24/outline";
import { Language } from "components/Language";
import { PluginViewContent } from "components/PluginViewContent";
import { FC, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { fetch } from "service/http";
import { PluginType } from "types/plugin";
import { updateThemeColor } from "utils/themeColor";

const iconProps = { baseStyle: { w: 4, h: 4 } };
const BackIcon = chakra(ArrowLeftIcon, iconProps);
const ReloadIcon = chakra(ArrowPathIcon, iconProps);
const DarkIcon = chakra(MoonIcon, iconProps);
const LightIcon = chakra(SunIcon, iconProps);

export const PluginCustomPage: FC = () => {
  const { pluginId } = useParams<{ pluginId: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const toast = useToast();
  const { colorMode, toggleColorMode } = useColorMode();
  const isDark = colorMode === "dark";
  const borderColor = isDark ? "gray.700" : "light-border";

  const [plugin, setPlugin] = useState<PluginType | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloading, setReloading] = useState(false);

  const loadPlugin = async () => {
    if (!pluginId) return;
    setLoading(true);
    try {
      const data = await fetch(`/plugins/${pluginId}`, { method: "GET" });
      setPlugin(data);
    } catch (err: any) {
      toast({
        title: "Failed to load plugin",
        description: err?.message || String(err),
        status: "error",
        duration: 4000,
        isClosable: true,
      });
      navigate("/plugins");
    } finally {
      setLoading(false);
    }
  };

  const handleReload = async () => {
    setReloading(true);
    await loadPlugin();
    setReloading(false);
  };

  useEffect(() => {
    loadPlugin();
  }, [pluginId]);

  return (
    <VStack minH="100vh" p={6} spacing={6} align="stretch" w="full">
      {/* Top Header Bar */}
      <HStack justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={3}>
        <HStack spacing={4} alignItems="center">
          <Tooltip label={t("users") || "Users"}>
            <IconButton
              size="sm"
              variant="outline"
              aria-label="Back to dashboard"
              icon={<BackIcon />}
              borderRadius="md"
              onClick={() => navigate("/")}
            />
          </Tooltip>

          <VStack align="start" spacing={0}>
            <Text as="h1" fontWeight="bold" fontSize="2xl">
              {plugin ? plugin.ui?.title || plugin.name : "Plugin"}
            </Text>
            {plugin?.description && (
              <Text fontSize="xs" color="gray.500">
                {plugin.description}
              </Text>
            )}
          </VStack>
        </HStack>

        <HStack spacing={2} alignItems="center">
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
          <Tooltip label="Reload">
            <IconButton
              size="sm"
              variant="outline"
              aria-label="Reload"
              icon={<ReloadIcon />}
              isLoading={reloading}
              onClick={handleReload}
            />
          </Tooltip>
        </HStack>
      </HStack>

      {/* Main Single Workspace Card */}
      <Box
        borderRadius="xl"
        border="1px solid"
        borderColor={borderColor}
        bg={isDark ? "gray.800" : "white"}
        w="full"
        minH="600px"
        p={6}
        overflow="hidden"
      >
        {loading ? (
          <VStack py={24} spacing={3}>
            <Spinner size="lg" color="primary.500" />
            <Text fontSize="sm" color="gray.500">
              Loading plugin interface...
            </Text>
          </VStack>
        ) : !plugin ? (
          <VStack py={24} spacing={3} color="gray.500">
            <Text fontSize="lg" fontWeight="medium">
              Plugin Not Found
            </Text>
          </VStack>
        ) : (
          <PluginViewContent plugin={plugin} isModal={false} viewContext="app" />
        )}
      </Box>
    </VStack>
  );
};
