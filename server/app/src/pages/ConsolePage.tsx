import {
  ActionIcon,
  Box,
  Button,
  Card,
  Container,
  Group,
  Stack,
  Text,
  TextInput,
  Title,
  Tooltip,
} from "@mantine/core";
import { showNotification } from "@mantine/notifications";
import { ArrowLeft, Eraser, PaperPlaneTilt, Terminal } from "phosphor-react";
import { useEffect, useRef, useState } from "react";
import { MessageType } from "../state/messages";
import { clearConsole, sendMessage } from "../state/stateSlice";
import { RootState, useAppDispatch, useAppSelector } from "../state/store";

export default function ConsolePage() {
  const dispatch = useAppDispatch();
  const [command, setCommand] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const targetUsername = window.location.hash.split("/").pop() || "";
  const logs = useAppSelector((state: RootState) => state.state.consoleLogs[targetUsername] || []);
  const isConnected = useAppSelector((state: RootState) => state.state.isConnected);

  useEffect(() => {
    if (targetUsername && isConnected) {
      dispatch(
        sendMessage({
          type: MessageType.CONSOLE_ATTACH,
          payload: { targetUsername }
        })
      );
    }
  }, [targetUsername, isConnected, dispatch]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const handleSendCommand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!command.trim()) return;

    dispatch(
      sendMessage({
        type: MessageType.CONSOLE_SEND,
        payload: { targetUsername, raw: command }
      })
    );
    setCommand("");
    showNotification({
      title: "Command Sent",
      message: command,
      color: "brand",
      autoClose: 2000
    });
  };

  return (
    <Container size="xl" sx={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: 20 }}>
      <Group position="apart" mb="md">
        <Group>
          <ActionIcon variant="light" size="lg" onClick={() => window.location.hash = "#/admin"}>
            <ArrowLeft weight="bold" />
          </ActionIcon>
          <Title order={2}>
            Console: <span style={{ opacity: 0.6 }}>{targetUsername}</span>
          </Title>
        </Group>
        <Tooltip label="Clear local console logs">
          <ActionIcon variant="light" size="lg" onClick={() => dispatch(clearConsole(targetUsername))}>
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
          border: `1px solid ${theme.colors.dark[4]}`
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
            '&::-webkit-scrollbar': { width: 8 },
            '&::-webkit-scrollbar-thumb': { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 4 }
          }}
        >
          {logs.length === 0 ? (
            <Text color="dimmed" italic>
              Waiting for IRC data... (Perform an action as {targetUsername} to see activity)
            </Text>
          ) : (
            logs.map((log, i) => (
              <div key={i} style={{ marginBottom: 2 }}>
                <span style={{ color: "#555", marginRight: 8 }}>[{new Date().toLocaleTimeString()}]</span>
                {log}
              </div>
            ))
          )}
        </Box>

        <Box sx={(theme) => ({
          borderTop: `1px solid ${theme.colors.dark[4]}`,
          padding: 10,
          backgroundColor: theme.fn.rgba(theme.black, 0.2)
        })}>
          <form onSubmit={handleSendCommand}>
            <Group spacing="xs">
              <Terminal weight="bold" size={20} />
              <TextInput
                placeholder="Send raw IRC command..."
                variant="unstyled"
                sx={{ flex: 1, input: { color: "white", fontFamily: "monospace" } }}
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                autoComplete="off"
              />
              <ActionIcon type="submit" variant="transparent" disabled={!command.trim()}>
                <PaperPlaneTilt weight="bold" size={20} color="white" />
              </ActionIcon>
            </Group>
          </form>
        </Box>
      </Card>

      <Text size="xs" color="dimmed" mt="sm">
        Warning: Terminal commands are sent directly to the IRC server as the target user.
      </Text>
    </Container>
  );
}
