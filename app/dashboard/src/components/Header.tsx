import {
  Box,
  chakra,
  HStack,
  IconButton,
  Menu,
  MenuButton,
  MenuItem,
  MenuList,
  Text,
  Tooltip,
  useColorMode,
} from "@chakra-ui/react";
import {
  ArrowLeftOnRectangleIcon,
  Bars3Icon,
  ChartPieIcon,
  Cog6ToothIcon,
  CubeTransparentIcon,
  DocumentMinusIcon,
  LinkIcon,
  MoonIcon,
  PuzzlePieceIcon,
  SquaresPlusIcon,
  SunIcon,
} from "@heroicons/react/24/outline";
import { useDashboard } from "contexts/DashboardContext";
import useGetUser from "hooks/useGetUser";
import { FC, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "react-query";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { fetch } from "service/http";
import { PluginType } from "types/plugin";
import { getPluginIcon } from "utils/pluginIcons";
import { updateThemeColor } from "utils/themeColor";
import { Language } from "./Language";
import { PluginModal } from "./PluginModal";

const iconProps = {
  baseStyle: {
    w: 4,
    h: 4,
  },
};

const DarkIcon = chakra(MoonIcon, iconProps);
const LightIcon = chakra(SunIcon, iconProps);
const CoreSettingsIcon = chakra(CubeTransparentIcon, iconProps);
const SettingsIcon = chakra(Bars3Icon, iconProps);
const LogoutIcon = chakra(ArrowLeftOnRectangleIcon, iconProps);
const HostsIcon = chakra(LinkIcon, iconProps);
const NodesUsageIcon = chakra(ChartPieIcon, iconProps);
const PluginsIcon = chakra(PuzzlePieceIcon, iconProps);
const MarzetaIcon = chakra(Cog6ToothIcon, iconProps);

export const Header: FC = () => {
  const navigate = useNavigate();
  const { userData, getUserIsSuccess, getUserIsPending } = useGetUser();

  const isSudo = () => {
    if (!getUserIsPending && getUserIsSuccess) {
      return userData.is_sudo;
    }
    return false;
  };

  const {
    onEditingHosts,
    onShowingNodesUsage,
  } = useDashboard();
  const { t } = useTranslation();
  const { colorMode, toggleColorMode } = useColorMode();
  const isDark = colorMode === "dark";
  const queryClient = useQueryClient();

  const { data: pluginsData } = useQuery(
    "active-ui-plugins",
    () => fetch("/plugins"),
    {
      staleTime: 2000,
      refetchOnWindowFocus: true,
    }
  );

  const activeUiPlugins = useMemo(() => {
    const list: PluginType[] = (pluginsData as PluginType[]) || [];
    return list.filter((p) => p.enabled && p.ui);
  }, [pluginsData]);

  const [modalPlugin, setModalPlugin] = useState<PluginType | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const handlePluginsUpdated = () => {
      queryClient.invalidateQueries("active-ui-plugins");
    };

    window.addEventListener("plugins-updated", handlePluginsUpdated);
    return () => {
      window.removeEventListener("plugins-updated", handlePluginsUpdated);
    };
  }, [queryClient]);

  const handlePluginAction = (plugin: PluginType) => {
    const target = plugin.ui?.target || "page";
    if (target === "popup") {
      setModalPlugin(plugin);
      setIsModalOpen(true);
    } else {
      navigate(`/plugin/${plugin.id}`);
    }
  };

  const menuItemProps = {
    maxW: "170px",
    fontSize: "sm",
    cursor: "pointer",
    _hover: {
      bg: isDark ? "whiteAlpha.200" : "gray.100",
    },
    _focus: {
      bg: isDark ? "whiteAlpha.200" : "gray.100",
    },
  };

  return (
    <>
      <HStack
        gap={2}
        justifyContent="space-between"
        __css={{
          "& .menuList": {
            direction: "ltr",
            "& .chakra-menu__menu-item:hover, & .chakra-menu__menu-item[data-hover], & .chakra-menu__menu-item:focus, & .chakra-menu__menu-item[data-focus]": {
              bg: isDark ? "whiteAlpha.200 !important" : "gray.100 !important",
            },
          },
        }}
        position="relative"
      >
        <Text as="h1" fontWeight="semibold" fontSize="2xl">
          {t("users")}
        </Text>
        <Box overflow="auto" css={{ direction: "rtl" }}>
          <HStack alignItems="center">
            <Menu autoSelect={false}>
              <MenuButton
                as={IconButton}
                size="sm"
                variant="outline"
                icon={<SettingsIcon />}
                position="relative"
              ></MenuButton>
              <MenuList
                minW="170px"
                zIndex={99999}
                className="menuList"
                motionProps={{
                  transition: { duration: 0.08, ease: "easeOut" },
                }}
              >
                {isSudo() && (
                  <>
                    <MenuItem
                      {...menuItemProps}
                      icon={<HostsIcon />}
                      onClick={onEditingHosts.bind(null, true)}
                    >
                      {t("header.hostSettings")}
                    </MenuItem>
                    <MenuItem
                      {...menuItemProps}
                      icon={<NodesUsageIcon />}
                      onClick={onShowingNodesUsage.bind(null, true)}
                    >
                      {t("header.nodesUsage")}
                    </MenuItem>
                    <MenuItem
                      {...menuItemProps}
                      icon={<PluginsIcon />}
                      onClick={() => navigate("/plugins")}
                    >
                      {t("header.plugins")}
                    </MenuItem>
                    <MenuItem
                      {...menuItemProps}
                      icon={<MarzetaIcon />}
                      onClick={() => navigate("/marzeta")}
                    >
                      Marzeta
                    </MenuItem>
                    {/* Dynamic Plugin Menu Items */}
                    {activeUiPlugins
                      .filter((p) => (p.ui?.location || "menu") !== "header")
                      .map((p) => (
                        <MenuItem
                          key={p.id}
                          {...menuItemProps}
                          icon={
                            p.icon_url ? (
                              <chakra.img
                                src={p.icon_url}
                                alt={p.name}
                                w="16px"
                                h="16px"
                                minW="16px"
                                minH="16px"
                                borderRadius="3px"
                                objectFit="contain"
                              />
                            ) : (
                              getPluginIcon(p.ui?.icon)
                            )
                          }
                          onClick={() => handlePluginAction(p)}
                        >
                          {p.ui?.title || p.name}
                        </MenuItem>
                      ))}
                  </>
                )}
                <Link to="/login">
                  <MenuItem {...menuItemProps} icon={<LogoutIcon />}>
                    {t("header.logout")}
                  </MenuItem>
                </Link>
              </MenuList>
            </Menu>

            {isSudo() && (
              <IconButton
                size="sm"
                variant="outline"
                aria-label="core"
                onClick={() => {
                  useDashboard.setState({ isEditingCore: true });
                }}
              >
                <CoreSettingsIcon />
              </IconButton>
            )}

            {/* Dynamic Plugin Header Buttons */}
            {isSudo() &&
              activeUiPlugins
                .filter((p) => p.ui?.location === "header" || p.ui?.location === "both")
                .map((p) => (
                  <Tooltip key={p.id} label={p.ui?.title || p.name}>
                    <IconButton
                      size="sm"
                      variant="outline"
                      aria-label={p.ui?.title || p.name}
                      icon={
                        p.icon_url ? (
                          <chakra.img
                            src={p.icon_url}
                            alt={p.name}
                            w="16px"
                            h="16px"
                            minW="16px"
                            minH="16px"
                            borderRadius="3px"
                            objectFit="contain"
                          />
                        ) : (
                          getPluginIcon(p.ui?.icon)
                        )
                      }
                      onClick={() => handlePluginAction(p)}
                    />
                  </Tooltip>
                ))}

            <Language />

            <IconButton
              size="sm"
              variant="outline"
              aria-label="switch theme"
              onClick={() => {
                updateThemeColor(colorMode == "dark" ? "light" : "dark");
                toggleColorMode();
              }}
            >
              {colorMode === "light" ? <DarkIcon /> : <LightIcon />}
            </IconButton>
          </HStack>
        </Box>
      </HStack>

      {/* Dynamic Plugin Popup Modal */}
      <PluginModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        plugin={modalPlugin}
      />
    </>
  );
};
