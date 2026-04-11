import {
  Button,
  Center,
  createStyles,
  Group,
  List,
  Paper,
  PasswordInput,
  Stack,
  Text,
  ThemeIcon,
  Title,
  Transition,
  Box,
} from "@mantine/core";
import { showNotification } from "@mantine/notifications";
import { 
  Check, 
  ShieldCheck, 
  X, 
  Password, 
  Fingerprint, 
  RocketLaunch,
  CircleWavyCheck
} from "phosphor-react";
import { useState, useEffect } from "react";
import { register } from "../state/authSlice";
import { useAppDispatch } from "../state/store";

const useStyles = createStyles((theme) => ({
  wrapper: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background:
      theme.colorScheme === "dark"
        ? `linear-gradient(135deg, ${theme.colors.dark[8]} 0%, ${theme.colors.dark[9]} 50%, ${theme.colors.brand[9]} 100%)`
        : `linear-gradient(135deg, ${theme.colors.brand[0]} 0%, ${theme.colors.gray[0]} 50%, ${theme.colors.brand[1]} 100%)`,
    padding: theme.spacing.md,
  },
  card: {
    width: "100%",
    maxWidth: 450,
    borderRadius: theme.radius.lg,
    overflow: "hidden",
    boxShadow:
      theme.colorScheme === "dark"
        ? "0 20px 60px rgba(0, 0, 0, 0.5)"
        : "0 20px 60px rgba(0, 0, 0, 0.08)",
    border:
      theme.colorScheme === "dark"
        ? `1px solid ${theme.colors.dark[5]}`
        : `1px solid ${theme.colors.gray[2]}`,
    backgroundColor: theme.colorScheme === "dark" ? theme.colors.dark[7] : theme.white,
  },
  header: {
    background:
      theme.colorScheme === "dark"
        ? `linear-gradient(135deg, ${theme.colors.brand[8]} 0%, ${theme.colors.brand[9]} 100%)`
        : `linear-gradient(135deg, ${theme.colors.brand[5]} 0%, ${theme.colors.brand[7]} 100%)`,
    padding: `${theme.spacing.xl * 1.5}px ${theme.spacing.xl}px`,
    textAlign: "center" as const,
  },
  headerTitle: {
    color: theme.white,
    fontWeight: 800,
    fontSize: 28,
    letterSpacing: -1,
  },
  headerSubtitle: {
    color: theme.fn.rgba(theme.white, 0.8),
    fontSize: theme.fontSizes.sm,
    marginTop: 4,
    fontWeight: 500,
  },
  body: {
    padding: theme.spacing.xl,
  },
  requirementItem: {
    fontSize: theme.fontSizes.xs,
    color: theme.colorScheme === "dark" ? theme.colors.dark[2] : theme.colors.gray[6],
    fontWeight: 500,
    transition: "color 200ms ease",
  },
  requirementMet: {
    color: theme.colorScheme === "dark" ? theme.white : theme.colors.dark[8],
  },
  submitButton: {
    height: 48,
    fontWeight: 600,
    fontSize: theme.fontSizes.md,
    letterSpacing: 0.3,
    transition: "all 150ms ease",
    background: `linear-gradient(45deg, ${theme.colors.brand[6]} 0%, ${theme.colors.brand[4]} 100%)`,
    "&:not(:disabled):hover": {
      transform: "translateY(-1px)",
      boxShadow: "0 8px 20px rgba(51, 102, 255, 0.35)",
    },
  },
  usernameBadge: {
    backgroundColor: theme.colorScheme === "dark" ? theme.colors.dark[6] : theme.colors.gray[0],
    padding: `8px 12px`,
    borderRadius: theme.radius.md,
    border: `1px solid ${theme.colorScheme === "dark" ? theme.colors.dark[4] : theme.colors.gray[2]}`,
  }
}));

export default function SetupPage() {
  const { classes, theme } = useStyles();
  const dispatch = useAppDispatch();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const requirements = [
    { re: /.{10,}/, label: "10+ characters" },
    { re: /[0-9]/, label: "Includes a number" },
    { re: /[a-z]/, label: "Includes a lowercase" },
    { re: /[A-Z]/, label: "Includes an uppercase" },
    { re: /[!@#$%^&*()_+\-=[\]{}|;':",./<>?]/, label: "Includes a symbol" },
  ];

  const checks = requirements.map((req) => ({
    met: req.re.test(password),
    label: req.label,
  }));

  const passwordsMatch = confirmPassword !== "" && password === confirmPassword;
  const allMet = checks.every((c) => c.met) && passwordsMatch;

  const handleSetup = async () => {
    setLoading(true);
    try {
      const result = await dispatch(register({ username: "admin", password }));
      if (register.fulfilled.match(result)) {
        showNotification({
          title: "Setup Complete",
          message: "The administrator account has been successfully created.",
          color: "green",
          icon: <CircleWavyCheck size={18} weight="bold" />,
        });
        window.location.reload();
      } else {
        showNotification({
          title: "Registration Error",
          message: (result.payload as string) || "Failed to create administrator account",
          color: "red",
          icon: <X size={18} weight="bold" />,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Transition mounted={mounted} transition="fade" duration={600} timingFunction="ease">
      {(styles) => (
        <Box className={classes.wrapper} style={styles}>
          <Paper className={classes.card}>
            <div className={classes.header}>
              <Center mb="md">
                <ShieldCheck size={56} weight="duotone" color="white" />
              </Center>
              <Text className={classes.headerTitle}>Welcome Creator</Text>
              <Text className={classes.headerSubtitle}>
                Initialize your secure administrator account
              </Text>
            </div>

            <div className={classes.body}>
              <Stack spacing="xl">
                <Stack spacing={8}>
                  <Text size="xs" weight={700} color="dimmed" transform="uppercase" sx={{ letterSpacing: 0.5 }}>
                    Primary Administrator
                  </Text>
                  <Group className={classes.usernameBadge} spacing="xs">
                    <Fingerprint size={18} color={theme.colors.brand[5]} weight="bold" />
                    <Text weight={700} size="sm">admin</Text>
                    <Text size="xs" color="dimmed" sx={{ marginLeft: "auto" }}>Locked</Text>
                  </Group>
                </Stack>

                <Stack spacing="md">
                  <PasswordInput
                    label="Set Password"
                    placeholder="Enter complex password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    icon={<Password size={16} />}
                    size="md"
                    radius="md"
                    required
                  />

                  <PasswordInput
                    label="Verify Password"
                    placeholder="Confirm password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    icon={<Password size={16} />}
                    size="md"
                    radius="md"
                    error={confirmPassword !== "" && !passwordsMatch ? "Passwords must match" : null}
                    required
                  />
                </Stack>

                <Stack spacing={10}>
                  <Text size="xs" weight={700} color="dimmed" transform="uppercase" sx={{ letterSpacing: 0.5 }}>
                    Security Shield
                  </Text>
                  <Group spacing={8} grow>
                    {checks.map((check, i) => (
                      <Group key={i} spacing={4} noWrap className={`${classes.requirementItem} ${check.met ? classes.requirementMet : ""}`}>
                        <ThemeIcon color={check.met ? "green" : "gray"} size={14} radius="xl" variant="light">
                          {check.met ? <Check size={8} weight="bold" /> : <X size={8} weight="bold" />}
                        </ThemeIcon>
                        <Text inherit>{check.label}</Text>
                      </Group>
                    ))}
                    <Group spacing={4} noWrap className={`${classes.requirementItem} ${passwordsMatch ? classes.requirementMet : ""}`}>
                        <ThemeIcon color={passwordsMatch ? "green" : "gray"} size={14} radius="xl" variant="light">
                          {passwordsMatch ? <Check size={8} weight="bold" /> : <X size={8} weight="bold" />}
                        </ThemeIcon>
                        <Text inherit>Match</Text>
                      </Group>
                  </Group>
                </Stack>

                <Button
                  className={classes.submitButton}
                  fullWidth
                  radius="md"
                  onClick={handleSetup}
                  disabled={!allMet}
                  loading={loading}
                  leftIcon={<RocketLaunch size={20} weight="bold" />}
                >
                  Complete Initialization
                </Button>
                
                <Text size="xs" color="dimmed" align="center" px="md">
                  This setup wizard will only appear once to secure the system.
                </Text>
              </Stack>
            </div>
          </Paper>
        </Box>
      )}
    </Transition>
  );
}
