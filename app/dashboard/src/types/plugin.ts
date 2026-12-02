export type PluginTabButton = {
  id?: string;
  title: string;
  action?: "save_config" | "save" | "refresh" | "reset" | string;
  colorScheme?: string;
  variant?: "solid" | "outline" | "ghost" | string;
  size?: "xs" | "sm" | "md";
  icon?: string;
  url?: string;
  method?: string;
};

export type PluginTabConfig = {
  id: string;
  title: string;
  type?: "overview" | "app" | "config" | "api" | "custom" | string;
  buttons?: PluginTabButton[];
  url?: string;
};

export type PluginUiConfig = {
  title?: string;
  icon?: string;
  target?: "page" | "popup" | string;
  location?: "menu" | "header" | "both" | string;
  tabs?: (string | PluginTabConfig)[];
  admin_tabs?: (string | PluginTabConfig)[];
  [key: string]: any;
};

export type PluginSettingField = {
  key: string;
  label: string;
  type?: "string" | "boolean" | "number" | "select" | string;
  description?: string;
  options?: string[];
  default?: any;
  category?: string;
};

export type PluginType = {
  id: string;
  name: string;
  version: string;
  type?: "core" | "module" | "theme" | string;
  level?: 0 | 1 | 2 | number;
  capabilities?: string[];
  dependencies?: string[];
  description: string;
  author: string;
  enabled: boolean;
  has_api: boolean;
  api_url: string;
  ui?: PluginUiConfig | null;
  ui_url?: string;
  icon?: string | null;
  icon_url?: string;
  docs?: string | null;
  has_docs?: boolean;
  admin_tabs?: (string | PluginTabConfig)[] | null;
  has_config?: boolean;
  settings?: PluginSettingField[] | Record<string, PluginSettingField> | null;
  settings_category?: string | { id: string; title: string; icon?: string } | null;
  has_theme?: boolean;
  theme_url?: string;
  has_jobs?: boolean;
  sub_themes?: { id: string; name: string }[] | null;
  colors?: Record<string, string>;
  error?: string | null;
};

