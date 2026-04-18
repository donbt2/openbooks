import {
  ActionIcon,
  Box,
  Card,
  Container,
  Group,
  Stack,
  Text,
  Title,
  Tooltip,
} from "@mantine/core";
import { Eraser, Terminal } from "phosphor-react";
import { useEffect, useRef } from "react";
import { clearConsole } from "../state/stateSlice";
import { RootState, useAppDispatch, useAppSelector } from "../state/store";

export default function LogsPage() {
  const dispatch = useAppDispatch();
  const scrollRef = useRef<HTMLDivElement>(null);

  const ircUsername = useAppSelector((state: RootState) => state.state.username);
  const authUsername = useAppSelector((state: RootState) => state.auth.user);
  const targetUsername = ircUsername || authUsername || "";
  const logs = useAppSelector((state: RootState) => state.state.consoleLogs[targetUsername] || []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <Container
      size="xl"
      sx={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: 20 }}
    >
      <Group position="apart" mb="md">
        <Group>
          <Terminal weight="bold" size={22} />
          <Title order={2}>IRC Logs</Title>
        </Group>
        <Tooltip label="Clear local IRC logs">
          <ActionIcon
            variant="light"
            size="lg"
            onClick={() => targetUsername && dispatch(clearConsole(targetUsername))}
            disabled={!targetUsername}
          >
            <Eraser weight="bold" />
          </ActionIcon>
        </Tooltip>
      </Group>

      <Card
        p="xs"
        shadow="xl"
        radius="md"
        sx={(theme) => ({
          flex: 1,
          display: "flex",
          flexDirection: "column",
          backgroundColor: theme.colorScheme === "dark" ? theme.colors.dark[9] : theme.colors.gray[9],
          color: theme.colors.green[6],
          fontFamily: "monospace",
          overflow: "hidden",
          border: `1px solid ${theme.colors.dark[4]}`,
        })}
      >
        <Box
          ref={scrollRef}
          sx={{
            flex: 1,
            overflowY: "auto",
            padding: 10,
            fontSize: 13,
            lineHeight: 1.4,
            "&::-webkit-scrollbar": { width: 8 },
            "&::-webkit-scrollbar-thumb": { backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 4 },
          }}
        >
          {logs.length === 0 ? (
            <Stack align="center" justify="center" sx={{ minHeight: 220 }}>
              <Text color="dimmed" italic>
                Waiting for IRC traffic...
              </Text>
              <Text color="dimmed" size="sm">
                Run a search or download to see raw protocol logs in real-time.
              </Text>
            </Stack>
          ) : (
            logs.map((log, i) => (
              <div key={i} style={{ marginBottom: 2, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                {log}
              </div>
            ))
          )}
        </Box>
      </Card>

      <Text size="xs" color="dimmed" mt="sm">
        Live IRC protocol data from your current OpenBooks connection.
      </Text>
    </Container>
  );
}
