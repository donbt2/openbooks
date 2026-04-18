import {
  ActionIcon,
  Burger,
  createStyles,
  Group,
  MediaQuery,
  Navbar,
  SegmentedControl,
  Text,
  Tooltip,
  useMantineColorScheme
} from "@mantine/core";
import { motion, AnimatePresence } from "framer-motion";
import { useLocalStorage } from "@mantine/hooks";
import {
  BellSimple,
  IdentificationBadge,
  MoonStars,
  Plugs,
  Shield,
  Sidebar as SidebarIcon,
  SignOut,
  Sun,
  Terminal
} from "phosphor-react";
import { useNavigate } from "react-router-dom";
import { logout } from "../../state/authSlice";
import { toggleDrawer } from "../../state/notificationSlice";
import { toggleSidebar } from "../../state/stateSlice";
import { RootState, useAppDispatch, useAppSelector } from "../../state/store";
import History from "./History";
import Library from "./Library";

const useStyles = createStyles((theme, _params, getRef) => {
  return {
    navbar: {
      backgroundColor:
        theme.colorScheme === "dark" 
          ? theme.fn.rgba(theme.colors.dark[8], 0.95) 
          : theme.fn.rgba(theme.white, 0.95),
      backdropFilter: "blur(12px)",
      boxShadow: "4px 0 24px rgba(0,0,0,0.05)",
      borderRight: theme.colorScheme === "dark" 
        ? `1px solid ${theme.colors.dark[6]}` 
        : `1px solid ${theme.colors.gray[2]}`,
    },
    footer: {
      borderTop: `1px solid ${
        theme.colorScheme === "dark"
          ? theme.colors.dark[6]
          : theme.colors.gray[2]
      }`,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing.md,
      backgroundColor: theme.colorScheme === "dark" 
          ? theme.fn.rgba(theme.colors.dark[8], 0.5) 
          : theme.fn.rgba(theme.colors.gray[0], 0.5),
    }
  };
});

export default function Sidebar() {
  const { classes } = useStyles();
  const { colorScheme, toggleColorScheme } = useMantineColorScheme();
  const navigate = useNavigate();

  const dispatch = useAppDispatch();
  const connected = useAppSelector((store: RootState) => store.state.isConnected);
  const username = useAppSelector((store: RootState) => store.state.username);
  const authUser = useAppSelector((store: RootState) => store.auth.user);
  const isAdmin = useAppSelector((store: RootState) => store.auth.isAdmin);
  const opened = useAppSelector((store: RootState) => store.state.isSidebarOpen);

  const [index, setIndex] = useLocalStorage<"books" | "history">({
    key: "sidebar-state",
    defaultValue: "history"
  });

  if (!opened) {
    return <></>;
  }

  return (
    <Navbar
      width={{ sm: 300 }}
      hiddenBreakpoint="sm"
      hidden={!opened}
      className={classes.navbar}>
      <Navbar.Section p="sm">
        <Group position="apart">
          <Text weight="bold" size="lg">
            OpenBooks
          </Text>
          <Group>
            <Tooltip
              label={`OpenBooks server ${
                connected ? "connected" : "disconnected"
              }.`}>
              <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                <ActionIcon
                  disabled={!connected}
                  onClick={() => dispatch(toggleDrawer())}
                  variant="light"
                  color={connected ? "brand" : "gray"}>
                  <BellSimple weight="bold" size={18} />
                </ActionIcon>
              </motion.div>
            </Tooltip>
            <MediaQuery largerThan="sm" styles={{ display: "none" }}>
              <Burger
                opened={opened}
                onClick={() => dispatch(toggleSidebar())}
                size="sm"
              />
            </MediaQuery>
          </Group>
        </Group>

        <Text size="sm" color="dimmed">
          Download eBooks from IRC Highway
        </Text>

        <SegmentedControl
          size="sm"
          styles={(theme) => ({
            root: {
              marginTop: theme.spacing.md
            },
            label: {
              fontSize: theme.fontSizes.xs
            }
          })}
          value={index}
          onChange={(value: "books" | "history") => setIndex(value)}
          data={[
            { label: "Search History", value: "history" },
            { label: "Previous Downloads", value: "books" }
          ]}
          fullWidth
        />
      </Navbar.Section>

      <Navbar.Section grow p="xs" style={{ overflow: "auto" }}>
        {index === "history" ? <History /> : <Library />}
      </Navbar.Section>

      <Navbar.Section className={classes.footer} p="sm">
        <Group position="apart" noWrap>
          <Group>
            {username || authUser ? (
              <>
                <IdentificationBadge size={24} />
                <Text
                  size="sm"
                  lineClamp={1}
                  style={{
                    maxWidth: 150,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap"
                  }}>
                  {authUser || username}
                </Text>
              </>
            ) : (
              <>
                <Plugs size={24} />
                <Text size="sm">Not connected.</Text>
              </>
            )}
          </Group>

          <Group align="end" spacing="xs">
            <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
              <ActionIcon variant="light" onClick={() => toggleColorScheme()}>
                {colorScheme === "dark" ? (
                  <Sun size={18} weight="bold" />
                ) : (
                  <MoonStars size={18} weight="bold" />
                )}
              </ActionIcon>
            </motion.div>
            <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
              <ActionIcon variant="light" onClick={() => dispatch(toggleSidebar())}>
                <SidebarIcon weight="bold" size={18} />
              </ActionIcon>
            </motion.div>
            <Tooltip label="IRC Logs">
              <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                <ActionIcon
                  variant="light"
                  onClick={() => {
                    navigate("/logs");
                  }}>
                  <Terminal weight="bold" size={18} />
                </ActionIcon>
              </motion.div>
            </Tooltip>
            {isAdmin && (
              <Tooltip label="Admin Dashboard">
                <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                  <ActionIcon
                    variant="light"
                    color="brand"
                    onClick={() => {
                        navigate("/admin");
                    }}>
                    <Shield weight="bold" size={18} />
                  </ActionIcon>
                </motion.div>
              </Tooltip>
            )}
            <Tooltip label="Sign out">
              <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                <ActionIcon
                  variant="light"
                  color="red"
                  onClick={() => dispatch(logout())}>
                  <SignOut weight="bold" size={18} />
                </ActionIcon>
              </motion.div>
            </Tooltip>
          </Group>
        </Group>
      </Navbar.Section>
    </Navbar>
  );
}
