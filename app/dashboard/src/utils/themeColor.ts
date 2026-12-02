import { ColorMode } from "@chakra-ui/react";

export const updateThemeColor = (colorMode: ColorMode) => {
  const el = document.querySelector('meta[name="theme-color"]');
  const activeTheme = localStorage.getItem("marzeta_active_theme");
  if (activeTheme === "nord_theme") {
    el?.setAttribute("content", colorMode === "dark" ? "#2E3440" : "#ECEFF4");
  } else {
    el?.setAttribute("content", colorMode === "dark" ? "#1A202C" : "#3B81F6");
  }
};
