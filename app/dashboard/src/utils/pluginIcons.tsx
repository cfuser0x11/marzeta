import { chakra } from "@chakra-ui/react";
import {
  BellIcon,
  ChartBarIcon,
  CommandLineIcon,
  CpuChipIcon,
  CubeTransparentIcon,
  GlobeAltIcon,
  PuzzlePieceIcon,
  ServerIcon,
  WrenchScrewdriverIcon,
} from "@heroicons/react/24/outline";
import React from "react";

const baseProps = { baseStyle: { w: 4, h: 4 } };

const Cpu = chakra(CpuChipIcon, baseProps);
const Chart = chakra(ChartBarIcon, baseProps);
const Server = chakra(ServerIcon, baseProps);
const Terminal = chakra(CommandLineIcon, baseProps);
const Wrench = chakra(WrenchScrewdriverIcon, baseProps);
const Bell = chakra(BellIcon, baseProps);
const Globe = chakra(GlobeAltIcon, baseProps);
const Cube = chakra(CubeTransparentIcon, baseProps);
const Puzzle = chakra(PuzzlePieceIcon, baseProps);

const HappIconComponent: React.FC<{ w?: any; h?: any; color?: string; boxSize?: any }> = ({
  w = 4,
  h = 4,
  boxSize,
}) => {
  const finalW = boxSize || w;
  const finalH = boxSize || h;
  const sizePx = typeof finalW === "number" ? `${finalW * 4}px` : finalW;
  return (
    <chakra.img
      src="/api/plugins/happ/icon"
      alt="Happ"
      w={sizePx}
      h={sizePx}
      minW={sizePx}
      minH={sizePx}
      borderRadius="4px"
      objectFit="contain"
      display="inline-block"
      flexShrink={0}
    />
  );
};

export const getPluginIcon = (name?: string, size = 4, color?: string) => {
  const customProps: any = { w: size, h: size };
  if (color) customProps.color = color;
  switch ((name || "").toLowerCase().trim()) {
    case "happ":
    case "happ_app":
    case "happ-proxy":
      return <HappIconComponent {...customProps} />;
    case "cpu":
    case "cpu-chip":
    case "processor":
      return <Cpu {...customProps} />;
    case "chart":
    case "analytics":
    case "metrics":
      return <Chart {...customProps} />;
    case "server":
    case "host":
    case "node":
      return <Server {...customProps} />;
    case "terminal":
    case "code":
    case "cmd":
      return <Terminal {...customProps} />;
    case "wrench":
    case "tools":
    case "settings":
      return <Wrench {...customProps} />;
    case "bell":
    case "notifications":
      return <Bell {...customProps} />;
    case "globe":
    case "web":
    case "network":
      return <Globe {...customProps} />;
    case "cube":
      return <Cube {...customProps} />;
    default:
      return <Puzzle {...customProps} />;
  }
};
