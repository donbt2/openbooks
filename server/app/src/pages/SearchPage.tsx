import {
  ActionIcon,
  Box,
  Center,
  Container,
  createStyles,
  Group,
  Loader,
  Stack,
  Text,
  TextInput,
  Title,
  Transition,
} from "@mantine/core";
import { useInputState } from "@mantine/hooks";
import { MagnifyingGlass, Books } from "phosphor-react";
import { useState, useEffect } from "react";
import BookTable from "../components/tables/BookTable";
import { sendSearch } from "../state/stateSlice";
import { RootState, useAppDispatch, useAppSelector } from "../state/store";

const useStyles = createStyles((theme) => ({
  wrapper: {
    paddingTop: 80,
    paddingBottom: 40,
    width: "100%",
  },
  searchSection: {
    marginBottom: 40,
  },
  searchBar: {
    maxWidth: 600,
    margin: "0 auto",
    "& .mantine-TextInput-input": {
      height: 54,
      borderRadius: theme.radius.xl,
      paddingLeft: 54,
      paddingRight: 20,
      fontSize: theme.fontSizes.md,
      backgroundColor: theme.colorScheme === "dark" 
        ? theme.fn.rgba(theme.colors.dark[6], 0.8) 
        : theme.white,
      border: `2px solid ${theme.colorScheme === "dark" ? theme.colors.dark[4] : theme.colors.gray[2]}`,
      transition: "all 200ms ease",
      "&:focus": {
        borderColor: theme.colors.brand[5],
        boxShadow: `0 0 0 4px ${theme.fn.rgba(theme.colors.brand[5], 0.1)}`,
      },
    },
    "& .mantine-TextInput-icon": {
      width: 54,
    }
  },
  tableContainer: {
    background: theme.colorScheme === "dark" 
      ? theme.fn.rgba(theme.colors.dark[7], 0.3) 
      : theme.fn.rgba(theme.white, 0.5),
    backdropFilter: "blur(10px)",
    borderRadius: theme.radius.lg,
    border: `1px solid ${theme.colorScheme === "dark" ? theme.colors.dark[4] : theme.colors.gray[2]}`,
    overflow: "hidden",
    minHeight: 400,
    display: "flex",
    flexDirection: "column",
  },
  emptyState: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 80,
    textAlign: "center",
  }
}));

export default function SearchPage() {
  const { classes, theme } = useStyles();
  const dispatch = useAppDispatch();
  const [query, setQuery] = useInputState("");
  const activeItem = useAppSelector((state: RootState) => state.state.activeItem);
  const isConnected = useAppSelector((state: RootState) => state.state.isConnected);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim() && isConnected) {
      dispatch(sendSearch(query.trim()));
    }
  };

  const books = activeItem?.results || [];
  const isLoading = activeItem?.results === undefined && activeItem?.query !== undefined;

  return (
    <Transition mounted={mounted} transition="fade" duration={600}>
      {(styles) => (
        <Box className={classes.wrapper} style={styles}>
          <Container size="lg">
            <Stack spacing={40}>
              <div className={classes.searchSection}>
                <Stack spacing="xs" align="center" mb="xl">
                   <Title order={1} sx={{ fontSize: 42, letterSpacing: -1 }}>
                    Search <Text component="span" color="brand" inherit>Books</Text>
                  </Title>
                  <Text color="dimmed" size="sm">
                    Search millions of eBooks on IRC Highway
                  </Text>
                </Stack>

                <form onSubmit={handleSearch}>
                  <TextInput
                    className={classes.searchBar}
                    placeholder="Search by title or author..."
                    value={query}
                    onChange={setQuery}
                    icon={<MagnifyingGlass size={24} weight="bold" color={theme.colors.brand[5]} />}
                    rightSection={
                      <ActionIcon 
                        size={38} 
                        radius="xl" 
                        variant="filled" 
                        color="brand" 
                        type="submit"
                        disabled={!query.trim() || !isConnected}
                        sx={{ marginRight: 8 }}
                      >
                        <MagnifyingGlass size={20} weight="bold" />
                      </ActionIcon>
                    }
                  />
                </form>
                {!isConnected && (
                  <Text color="red" size="xs" align="center" mt="sm" weight={600}>
                    Disconnected from IRC server. Please check your connection.
                  </Text>
                )}
              </div>

              <div className={classes.tableContainer}>
                {books.length > 0 ? (
                  <BookTable books={books} />
                ) : (
                  <div className={classes.emptyState}>
                    {isLoading ? (
                      <Stack align="center" spacing="md">
                        <Loader size="lg" color="brand" />
                        <Text color="dimmed" weight={500}>Searching IRC Highway...</Text>
                      </Stack>
                    ) : (
                      <Stack align="center" spacing="sm">
                        <Box sx={{ opacity: 0.15 }}>
                           <Books size={120} weight="duotone" />
                        </Box>
                        <Title order={3} color="dimmed">No Results Yet</Title>
                        <Text color="dimmed" size="sm" sx={{ maxWidth: 350 }}>
                          Enter a search query above to find eBooks. Results will appear here in real-time.
                        </Text>
                      </Stack>
                    )}
                  </div>
                )}
              </div>
            </Stack>
          </Container>
        </Box>
      )}
    </Transition>
  );
}
