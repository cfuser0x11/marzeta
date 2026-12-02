import { createHashRouter, redirect } from "react-router-dom";
import { getAuthToken } from "../utils/authStorage";
import { Dashboard } from "./Dashboard";
import { Login } from "./Login";
import { MarzetaPage } from "./MarzetaPage";
import { PluginCustomPage } from "./PluginCustomPage";
import { PluginsPage } from "./PluginsPage";

const authLoader = () => {
    const token = getAuthToken();
    if (!token) {
        return redirect("/login");
    }
    return null;
};

export const router = createHashRouter([
    {
        path: "/",
        element: <Dashboard />,
        loader: authLoader,
    },
    {
        path: "/plugins",
        element: <PluginsPage />,
        loader: authLoader,
    },
    {
        path: "/marzeta",
        element: <MarzetaPage />,
        loader: authLoader,
    },
    {
        path: "/plugin/:pluginId",
        element: <PluginCustomPage />,
        loader: authLoader,
    },
    {
        path: "/login",
        element: <Login />,
    },
    {
        path: "/login/",
        element: <Login />,
    },
]);