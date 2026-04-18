import {
  AppShell,
  Center,
  ColorScheme,
  ColorSchemeProvider,
  createEmotionCache,
  createStyles,
  Loader,
  MantineProvider
} from "@mantine/core";
import { useLocalStorage } from "@mantine/hooks";
import { NotificationsProvider } from "@mantine/notifications";
import {
  HashRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";
import { useEffect } from "react";
import NotificationDrawer from "./components/drawer/NotificationDrawer";
import Sidebar from "./components/sidebar/Sidebar";
import LoginPage from "./pages/LoginPage";
import SearchPage from "./pages/SearchPage";
import AdminPage from "./pages/AdminPage";
import ConsolePage from "./pages/ConsolePage";
import SetupPage from "./pages/SetupPage";
import LogsPage from "./pages/LogsPage";

import { checkAuth, checkInitStatus } from "./state/authSlice";
import { connectWebSocket } from "./state/socketMiddleware";
import { getWebsocketURL } from "./state/util";
import { RootState, useAppDispatch, useAppSelector } from "./state/store";
import { useState } from "react";

const emotionCache = createEmotionCache({ key: "openbooks" });

const useStyles = createStyles(() => ({
  burger: {
    position: "absolute",
    bottom: 0,
    left: 0
  },
  wrapper: {
    boxSizing: "border-box",
    display: "flex",
    flexWrap: "nowrap",
    maxHeight: "100vh",
    minHeight: "100vh"
  }
}));

// Guard component for authenticated users
function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isCheckingAuth } = useAppSelector((s: RootState) => s.auth);

  if (isCheckingAuth) {
    return (
      <Center style={{ minHeight: "100vh" }}>
        <Loader size="xl" color="brand" />
      </Center>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return <>{children}</>;
}

// Guard component for system initialization
function InitRoute({ children }: { children: React.ReactNode }) {
  const { isInitialized } = useAppSelector((s: RootState) => s.auth);

  if (isInitialized === false) {
    return <SetupPage />;
  }

  return <>{children}</>;
}

// Guard component for admin users
function AdminRoute({ children }: { children: React.ReactNode }) {
  const { isAdmin, isCheckingAuth } = useAppSelector((s: RootState) => s.auth);

  if (isCheckingAuth) {
    return (
      <Center style={{ minHeight: "100vh" }}>
        <Loader size="xl" color="brand" />
      </Center>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  const { classes } = useStyles();
  const [colorScheme, setColorScheme] = useLocalStorage({
    key: "color-scheme",
    defaultValue: "light" as ColorScheme,
    getInitialValueInEffect: true
  });

  const dispatch = useAppDispatch();

  // Check for existing session and system status on mount
  useEffect(() => {
    dispatch(checkAuth());
    dispatch(checkInitStatus());
  }, [dispatch]);

  const { isCheckingAuth, isAuthenticated, isInitialized } = useAppSelector((s: RootState) => s.auth);

  // Trigger WebSocket connection when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      dispatch(connectWebSocket(getWebsocketURL().href));
    }
  }, [isAuthenticated, dispatch]);

  return (
    <ColorSchemeProvider
      colorScheme={colorScheme}
      toggleColorScheme={() =>
        setColorScheme((color) => (color === "dark" ? "light" : "dark"))
      }>
      <MantineProvider
        emotionCache={emotionCache}
        withGlobalStyles
        withNormalizeCSS
        theme={{
          colorScheme,
          activeStyles: { transform: "none" },
          primaryColor: "brand",
          primaryShade: { light: 4, dark: 2 },
          colors: {
            brand: [
              "#e0ecff",
              "#b0c6ff",
              "#7e9fff",
              "#4c79ff",
              "#3366ff",
              "#0039e6",
              "#002db4",
              "#002082",
              "#001351",
              "#000621"
            ]
          },
          components: {
            ActionIcon: {
              defaultProps: {
                radius: "md",
                color: "brand"
              }
            }
          }
        }}>
        <NotificationsProvider position="top-center">
          {isCheckingAuth || isInitialized === null ? (
            <Center style={{ minHeight: "100vh" }}>
              <Loader size="xl" color="brand" />
            </Center>
          ) : (
            <HashRouter>
              <InitRoute>
                <Routes>
                  {/* Authenticated Routes */}
                  <Route
                    path="/*"
                    element={
                      <PrivateRoute>
                        <AppShell
                          navbar={<Sidebar />}
                          padding={0}
                          styles={(theme) => ({
                            main: {
                              background:
                                theme.colorScheme === "dark"
                                  ? `linear-gradient(135deg, ${theme.colors.dark[8]} 0%, ${theme.colors.dark[7]} 50%, ${theme.colors.brand[9]} 100%)`
                                  : `linear-gradient(135deg, ${theme.colors.gray[1]} 0%, ${theme.colors.gray[0]} 50%, ${theme.colors.brand[0]} 100%)`
                            }
                          })}>
                          <div className={classes.wrapper}>
                            <Routes>
                              <Route path="/" element={<SearchPage />} />
                              <Route path="/logs" element={<LogsPage />} />
                              <Route
                                path="/admin"
                                element={
                                  <AdminRoute>
                                    <AdminPage />
                                  </AdminRoute>
                                }
                              />
                              <Route
                                path="/console/:username"
                                element={
                                  <AdminRoute>
                                    <ConsolePage />
                                  </AdminRoute>
                                }
                              />
                              {/* Fallback to SearchPage for any other nested route */}
                              <Route path="*" element={<Navigate to="/" replace />} />
                            </Routes>
                            <NotificationDrawer />
                          </div>
                        </AppShell>
                      </PrivateRoute>
                    }
                  />
                </Routes>
              </InitRoute>
            </HashRouter>
          )}
        </NotificationsProvider>
      </MantineProvider>
    </ColorSchemeProvider>
  );
}
