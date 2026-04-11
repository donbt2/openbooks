import {
  ActionIcon,
  Button,
  Center,
  createStyles,
  Group,
  Image,
  MediaQuery,
  Stack,
  TextInput,
  Title,
  Tooltip
} from "@mantine/core";
import { MagnifyingGlass, Sidebar, Warning, BookBookmark, Hash, Shield } from "phosphor-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import image from "../assets/reading.svg";
import BookTable from "../components/tables/BookTable";
import ErrorTable from "../components/tables/ErrorTable";
import { MessageType } from "../state/messages";
import { sendMessage, sendSearch, toggleSidebar } from "../state/stateSlice";
import { RootState, useAppDispatch, useAppSelector } from "../state/store";

const useStyles = createStyles(
  (theme, { errorMode }: { errorMode: boolean }) => ({
    stack: {
      minWidth: "100%",
      margin: theme.spacing.xl,
      position: "relative",
      zIndex: 1,
    },
    wFull: {
      width: "100%"
    },
    errorToggle: {
      "alignSelf": "start",
      "height": "24px",
      "marginBottom": theme.spacing.xs,
      "fontWeight": 500,
      "color":
        theme.colorScheme === "dark"
          ? errorMode
            ? theme.colors.dark[8]
            : theme.colors.dark[2]
          : errorMode
            ? theme.colors.white
            : theme.colors.dark[3],
      "&:hover": {
        backgroundColor:
          theme.colorScheme === "dark"
            ? errorMode
              ? theme.colors.brand[3]
              : theme.colors.dark[7]
            : errorMode
              ? theme.colors.brand[5]
              : theme.colors.gray[1]
      }
    }
  })
);

export default function SearchPage() {
  const dispatch = useAppDispatch();
  const activeItem = useAppSelector((store: RootState) => store.state.activeItem);
  const opened = useAppSelector((store: RootState) => store.state.isSidebarOpen);
  const isAdmin = useAppSelector((store: RootState) => store.auth.isAdmin);

  const [searchQuery, setSearchQuery] = useState("");
  const [showErrors, setShowErrors] = useState(false);

  const hasErrors = (activeItem?.errors ?? []).length > 0;
  const errorMode = showErrors && activeItem;
  const validInput = errorMode
    ? searchQuery.startsWith("!")
    : searchQuery !== "";

  const { classes, theme } = useStyles({ errorMode: !!errorMode });

  useEffect(() => {
    setShowErrors(false);
  }, [activeItem]);

  const searchHandler = (event: FormEvent) => {
    event.preventDefault();

    if (errorMode) {
      dispatch(
        sendMessage({
          type: MessageType.DOWNLOAD,
          payload: { book: searchQuery }
        })
      );
    } else {
      dispatch(sendSearch(searchQuery));
    }

    setSearchQuery("");
  };

  const bookTable = useMemo(
    () => <BookTable books={activeItem?.results ?? []} />,
    [activeItem?.results]
  );

  const errorTable = useMemo(
    () => (
      <ErrorTable
        errors={activeItem?.errors ?? []}
        setSearchQuery={setSearchQuery}
      />
    ),
    [activeItem?.errors]
  );

  return (
    <Stack
      spacing={0}
      align="center"
      sx={(theme) => ({ width: "100%", margin: theme.spacing.xl })}>
      <form className={classes.wFull} onSubmit={(e) => searchHandler(e)}>
        <Group
          noWrap
          spacing="md"
          sx={(theme) => ({ marginBottom: theme.spacing.md })}>
          {!opened && (
            <ActionIcon size="lg" onClick={() => dispatch(toggleSidebar())}>
              <Sidebar weight="bold" size={20}></Sidebar>
            </ActionIcon>
          )}
          <TextInput
            className={classes.wFull}
            variant="filled"
            disabled={activeItem !== null && !activeItem.results}
            value={searchQuery}
            onChange={(e: any) => setSearchQuery(e.target.value)}
            placeholder={
              errorMode ? "Download a book manually." : "Search for a book."
            }
            radius="md"
            type="search"
            size="md"
            icon={<MagnifyingGlass weight="bold" size={20} />}
            required
            styles={(theme) => ({
              input: {
                transition: "all 0.2s ease",
                "&:focus-within": {
                  boxShadow: theme.shadows.md,
                  border: `1px solid ${theme.colors.brand[5]}`,
                },
              },
            })}
          />

          <Button
            type="submit"
            size="md"
            disabled={!validInput}
            radius="md"
            variant={validInput ? "gradient" : "default"}
            gradient={{ from: "brand.5", to: "brand.7" }}
            sx={{
              transition: "transform 150ms ease, box-shadow 150ms ease",
              "&:hover": validInput ? {
                transform: "translateY(-1px)",
                boxShadow: "0 6px 12px rgba(51, 102, 255, 0.25)"
              } : {}
            }}>
            {errorMode ? "Download" : "Search"}
          </Button>

          {isAdmin && (
            <Tooltip label="Admin Dashboard">
              <ActionIcon
                size="lg"
                variant="light"
                color="brand"
                onClick={() => { window.location.hash = "#/admin"; }}>
                <Shield weight="bold" size={20} />
              </ActionIcon>
            </Tooltip>
          )}
        </Group>
      </form>

      {hasErrors && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.2 }}>
          <Button
            className={classes.errorToggle}
            variant={errorMode ? "filled" : "subtle"}
            onClick={() => setShowErrors((show) => !show)}
            leftIcon={<Warning size={18} />}
            size="xs"
            color="red">
            {activeItem?.errors?.length} Parsing{" "}
            {activeItem?.errors?.length === 1 ? "Error" : "Errors"}
          </Button>
        </motion.div>
      )}

      <AnimatePresence mode="wait">
        {!activeItem ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            style={{ width: "100%", height: "100%" }}>
            <Center style={{ height: "100%", width: "100%" }}>
              <Stack align="center" mt="xl">
                <Title weight={600} align="center" order={2} sx={(theme) => ({
                  color: theme.colorScheme === "dark" ? theme.colors.dark[1] : theme.colors.gray[7],
                  marginBottom: theme.spacing.lg
                })}>
                  What would you like to read today?
                </Title>
                <MediaQuery smallerThan="md" styles={{ display: "none" }}>
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    transition={{ type: "spring", stiffness: 300 }}>
                    <Image
                      width={450}
                      fit="contain"
                      src={image}
                      alt="person reading"
                      style={{ filter: "drop-shadow(0 20px 30px rgba(0,0,0,0.15))" }}
                    />
                  </motion.div>
                </MediaQuery>
                <MediaQuery largerThan="md" styles={{ display: "none" }}>
                  <Image
                    width={250}
                    fit="contain"
                    src={image}
                    alt="person reading"
                  />
                </MediaQuery>
              </Stack>
            </Center>
          </motion.div>
        ) : (
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            style={{ width: "100%", flex: 1, display: "flex", flexDirection: "column" }}>
            {errorMode ? errorTable : bookTable}
          </motion.div>
        )}
      </AnimatePresence>
    </Stack>
  );
}
