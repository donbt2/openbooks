import {
  Alert,
  Box,
  Button,
  Center,
  createStyles,
  List,
  Paper,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  Title,
  Transition,
} from "@mantine/core";
import { Check, ShieldCheck, UserPlus, Warning, Info } from "phosphor-react";
import { FormEvent, useState, useEffect } from "react";
import { useAppDispatch, useAppSelector } from "../state/store";
import { clearError, register, checkInitStatus } from "../state/authSlice";

const useStyles = createStyles((theme) => ({
  wrapper: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: theme.colorScheme === "dark" 
      ? `radial-gradient(circle at top right, ${theme.colors.brand[9]}, transparent), radial-gradient(circle at bottom left, ${theme.colors.dark[9]}, transparent), ${theme.colors.dark[8]}`
      : `radial-gradient(circle at top right, ${theme.colors.brand[0]}, transparent), radial-gradient(circle at bottom left, ${theme.colors.gray[1]}, transparent), ${theme.colors.gray[0]}`,
    padding: theme.spacing.md,
  },
  card: {
    width: "100%",
    maxWidth: 480,
    borderRadius: theme.radius.xl,
    overflow: "hidden",
    boxShadow: theme.shadows.xl,
    border: `1px solid ${theme.colorScheme === "dark" ? theme.colors.dark[4] : theme.colors.gray[2]}`,
    background: theme.colorScheme === "dark" ? theme.fn.rgba(theme.colors.dark[7], 0.8) : theme.white,
    backdropFilter: "blur(10px)",
  },
  header: {
    padding: `${theme.spacing.xl * 1.5}px ${theme.spacing.xl}px`,
    textAlign: "center",
    background: theme.fn.gradient({ from: "brand.6", to: "brand.8", deg: 45 }),
    color: theme.white,
  },
  body: {
    padding: theme.spacing.xl,
  },
  requirement: {
    fontSize: theme.fontSizes.xs,
    display: "flex",
    alignItems: "center",
    gap: 6,
    color: theme.colorScheme === "dark" ? theme.colors.dark[2] : theme.colors.gray[6],
    transition: "color 200ms ease",
    "&[data-met='true']": {
      color: theme.colors.green[6],
    },
  },
  submitButton: {
    height: 50,
    fontSize: theme.fontSizes.md,
    borderRadius: theme.radius.md,
  }
}));

export default function SetupPage() {
  const { classes, theme } = useStyles();
  const dispatch = useAppDispatch();
  const { isLoading, error } = useAppSelector((s) => s.auth);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const hasLength = password.length >= 10;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  const passwordsMatch = password === confirmPassword && password.length > 0;

  const allMet = hasLength && hasUpper && hasLower && hasNumber && hasSymbol && passwordsMatch && username.length >= 3;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!allMet) return;
    
    dispatch(clearError());
    const result = await dispatch(register({ username, password }));
    if (register.fulfilled.match(result)) {
      // Refresh init status to trigger app load
      dispatch(checkInitStatus());
    }
  };

  const Requirement = ({ label, met }: { label: string; met: boolean }) => (
    <Text className={classes.requirement} data-met={met}>
      {met ? <Check weight="bold" size={12} color={theme.colors.green[6]} /> : <Box sx={{ width: 12, height: 12, borderRadius: 2, border: `1px solid ${theme.colors.gray[4]}` }} />}
      {label}
    </Text>
  );

  return (
    <Box className={classes.wrapper}>
      <Paper className={classes.card}>
        <div className={classes.header}>
          <Center sx={{ marginBottom: 12 }}>
            <ShieldCheck size={48} weight="duotone" />
          </Center>
          <Title order={2} sx={{ fontWeight: 800, letterSpacing: -0.5 }}>System Setup</Title>
          <Text size="sm" sx={{ opacity: 0.8, marginTop: 4 }}>
            Initialize your OpenBooks instance by creating an administrator account.
          </Text>
        </div>

        <div className={classes.body}>
          <form onSubmit={handleSubmit}>
            <Stack spacing="lg">
              {error && (
                <Alert icon={<Warning size={16} />} color="red" variant="light" radius="md">
                  {error}
                </Alert>
              )}

              <TextInput
                label="Administrator Username"
                placeholder="e.g. admin"
                value={username}
                onChange={(e) => setUsername(e.currentTarget.value)}
                radius="md"
                required
                description="At least 3 characters"
              />

              <PasswordInput
                label="Password"
                placeholder="Secure password"
                value={password}
                onChange={(e) => setPassword(e.currentTarget.value)}
                radius="md"
                required
              />

              <Box>
                <Text size="xs" weight={700} color="dimmed" mb={8} sx={{ textTransform: "uppercase" }}>Security Requirements</Text>
                <Stack spacing={4}>
                  <Requirement label="At least 10 characters" met={hasLength} />
                  <Requirement label="Uppercase and Lowercase letters" met={hasUpper && hasLower} />
                  <Requirement label="Includes at least one number" met={hasNumber} />
                  <Requirement label="Includes at least one symbol (!@#$%^&*)" met={hasSymbol} />
                </Stack>
              </Box>

              <PasswordInput
                label="Confirm Password"
                placeholder="Repeat password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.currentTarget.value)}
                radius="md"
                required
                error={confirmPassword.length > 0 && !passwordsMatch ? "Passwords do not match" : null}
              />

              <Button
                type="submit"
                className={classes.submitButton}
                variant="gradient"
                gradient={{ from: "brand.5", to: "brand.7" }}
                disabled={!allMet || isLoading}
                loading={isLoading}
                leftIcon={<UserPlus size={20} weight="bold" />}
                fullWidth
              >
                Complete Setup
              </Button>

              <Alert icon={<Info size={16} />} color="blue" variant="light" radius="md" sx={{ marginTop: 8 }}>
                <Text size="xs">
                  This user will be the primary administrator. You can add more users and manage permissions from the Admin Dashboard after setup.
                </Text>
              </Alert>
            </Stack>
          </form>
        </div>
      </Paper>
    </Box>
  );
}
