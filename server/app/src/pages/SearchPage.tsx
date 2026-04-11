import {
  Button,
  Card,
  Center,
  Container,
  Group,
  List,
  PasswordInput,
  Stack,
  Text,
  ThemeIcon,
  Title,
  Transition,
} from "@mantine/core";
import { showNotification } from "@mantine/notifications";
import { 
  Check, 
  ShieldCheck, 
  X, 
  Password, 
  Fingerprint, 
  RocketLaunch 
} from "phosphor-react";
import { useState, useEffect } from "react";
import { register } from "../state/authSlice";
import { useAppDispatch } from "../state/store";

export default function SetupPage() {
  const dispatch = useAppDispatch();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const requirements = [
    { re: /.{10,}/, label: "At least 10 characters" },
    { re: /[0-9]/, label: "Includes at least one number" },
    { re: /[a-z]/, label: "Includes at least one lowercase letter" },
    { re: /[A-Z]/, label: "Includes at least one uppercase letter" },
    { re: /[!@#$%^&*()_+\-=[\]{}|;':",./<>?]/, label: "Includes at least one symbol" },
  ];

  const checks = requirements.map((req) => ({
    met: req.re.test(password),
    label: req.label,
  }));

  const allMet = checks.every((c) => c.met) && password === confirmPassword && password !== "";

  const handleSetup = async () => {
    setLoading(true);
    try {
      const result = await dispatch(register({ username: "admin", password }));
      if (register.fulfilled.match(result)) {
        showNotification({
          title: "System Initialized",
          message: "Admin account created successfully. Welcome to OpenBooks!",
          color: "green",
          icon: <RocketLaunch size={18} weight="bold" />,
        });
        // App.tsx uses checkAuth which will now see initialized=true
        window.location.reload();
      } else {
        showNotification({
          title: "Setup Failed",
          message: (result.payload as string) || "An error occurred",
          color: "red",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Transition mounted={mounted} transition="fade" duration={800} timingFunction="ease">
      {(styles) => (
        <div style={{ 
          ...styles,
          minHeight: "100vh", 
          background: "linear-gradient(45deg, #001351 0%, #000621 100%)",
          display: "flex",
          alignItems: "center"
        }}>
          <Container size="xs">
            <Stack spacing="xl">
              <Center>
                <Stack spacing={0} align="center">
                  <ShieldCheck size={64} color="#4c79ff" weight="duotone" />
                  <Title order={1} color="white" sx={{ letterSpacing: -1 }}>
                    Setup Wizard
                  </Title>
                  <Text color="dimmed" size="sm">
                    Initialize your OpenBooks instance
                  </Text>
                </Stack>
              </Center>

              <Card shadow="xl" p="xl" radius="lg" withBorder sx={(theme) => ({
                backgroundColor: theme.fn.rgba(theme.colors.dark[7], 0.8),
                backdropFilter: "blur(16px)",
                borderColor: theme.colors.dark[4],
              })}>
                <Stack spacing="lg">
                  <Stack spacing={4}>
                    <Text size="sm" weight={600} color="dimmed">Username</Text>
                    <Card p="xs" withBorder sx={(theme) => ({ backgroundColor: theme.colors.dark[6] })}>
                      <Group spacing="xs">
                        <Fingerprint size={18} color="#aaa" />
                        <Text weight={700} color="white">admin</Text>
                      </Group>
                    </Card>
                    <Text size="xs" color="dimmed">The primary administrator account is fixed to 'admin'.</Text>
                  </Stack>

                  <PasswordInput
                    label="Admin Password"
                    placeholder="Create a strong password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    icon={<Password size={16} />}
                    size="md"
                    required
                  />

                  <PasswordInput
                    label="Confirm Password"
                    placeholder="Repeat your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    icon={<Password size={16} />}
                    size="md"
                    error={confirmPassword !== "" && password !== confirmPassword ? "Passwords do not match" : null}
                    required
                  />

                  <Stack spacing="xs">
                    <Text size="xs" weight={700} color="dimmed" transform="uppercase">Requirements</Text>
                    <List center spacing="xs" size="xs">
                      {checks.map((check, i) => (
                        <List.Item
                          key={i}
                          icon={
                            <ThemeIcon color={check.met ? "green" : "gray"} size={16} radius="xl" variant="light">
                              {check.met ? <Check size={10} weight="bold" /> : <X size={10} weight="bold" />}
                            </ThemeIcon>
                          }
                          sx={{ color: check.met ? "#fff" : "#888" }}
                        >
                          {check.label}
                        </List.Item>
                      ) )}
                    </List>
                  </Stack>

                  <Button
                    fullWidth
                    size="md"
                    radius="md"
                    color="brand"
                    onClick={handleSetup}
                    disabled={!allMet}
                    loading={loading}
                    leftIcon={<RocketLaunch size={18} weight="bold" />}
                    sx={{
                      background: "linear-gradient(45deg, #4c79ff 0%, #3366ff 100%)",
                      boxShadow: allMet ? "0 4px 15px rgba(51, 102, 255, 0.4)" : "none",
                      "&:not(:disabled):hover": {
                        transform: "translateY(-1px)",
                      }
                    }}
                  >
                    Finish Setup
                  </Button>
                </Stack>
              </Card>
            </Stack>
          </Container>
        </div>
      )}
    </Transition>
  );
}
