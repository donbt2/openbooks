import {
  Alert,
  Anchor,
  Box,
  Button,
  Center,
  createStyles,
  Group,
  Loader,
  Paper,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { Warning, BookOpen, UserPlus, SignIn } from "phosphor-react";
import { FormEvent, useState } from "react";
import { useAppDispatch, useAppSelector } from "../state/store";
import { clearError, login, register } from "../state/authSlice";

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
    maxWidth: 420,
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
  },
  header: {
    background:
      theme.colorScheme === "dark"
        ? `linear-gradient(135deg, ${theme.colors.brand[8]} 0%, ${theme.colors.brand[9]} 100%)`
        : `linear-gradient(135deg, ${theme.colors.brand[4]} 0%, ${theme.colors.brand[6]} 100%)`,
    padding: `${theme.spacing.xl}px ${theme.spacing.xl}px`,
    textAlign: "center" as const,
  },
  headerTitle: {
    color: theme.white,
    fontWeight: 700,
    fontSize: 24,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    color: theme.fn.rgba(theme.white, 0.75),
    fontSize: theme.fontSizes.sm,
    marginTop: 4,
  },
  body: {
    padding: theme.spacing.xl,
  },
  submitButton: {
    height: 44,
    fontWeight: 600,
    fontSize: theme.fontSizes.sm,
    letterSpacing: 0.3,
    transition: "all 150ms ease",
    "&:hover": {
      transform: "translateY(-1px)",
      boxShadow: "0 4px 12px rgba(51, 102, 255, 0.35)",
    },
  },
  toggleLink: {
    fontSize: theme.fontSizes.sm,
    fontWeight: 500,
  },
  logoIcon: {
    marginBottom: 8,
    filter: "drop-shadow(0 2px 8px rgba(0,0,0,0.2))",
  },
}));

export default function LoginPage() {
  const { classes, theme } = useStyles();
  const dispatch = useAppDispatch();
  const { isLoading, error } = useAppSelector((s) => s.auth);

  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [registrationSuccess, setRegistrationSuccess] = useState(false);

  const validForm = isRegisterMode
    ? username.length >= 3 && password.length >= 6 && password === confirmPassword
    : username.length > 0 && password.length > 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    dispatch(clearError());

    if (isRegisterMode) {
      const result = await dispatch(register({ username, password }));
      if (register.fulfilled.match(result)) {
        setRegistrationSuccess(true);
        setIsRegisterMode(false);
        setPassword("");
        setConfirmPassword("");
      }
    } else {
      dispatch(login({ username, password }));
    }
  };

  const toggleMode = () => {
    setIsRegisterMode((m) => !m);
    setPassword("");
    setConfirmPassword("");
    setRegistrationSuccess(false);
    dispatch(clearError());
  };

  return (
    <Box className={classes.wrapper}>
      <Paper className={classes.card}>
        <div className={classes.header}>
          <Center className={classes.logoIcon}>
            <BookOpen size={40} weight="duotone" color="white" />
          </Center>
          <Text className={classes.headerTitle}>OpenBooks</Text>
          <Text className={classes.headerSubtitle}>
            {isRegisterMode
              ? "Create an account to get started"
              : "Sign in to download eBooks"}
          </Text>
        </div>

        <div className={classes.body}>
          <form onSubmit={handleSubmit}>
            <Stack spacing="md">
              {registrationSuccess && (
                <Alert
                  color="green"
                  variant="light"
                  radius="md"
                  title="Account created!">
                  You can now sign in with your credentials.
                </Alert>
              )}

              {error && (
                <Alert
                  icon={<Warning size={18} />}
                  color="red"
                  variant="light"
                  radius="md"
                  title="Error">
                  {error}
                </Alert>
              )}

              <TextInput
                id="login-username"
                label="Username"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.currentTarget.value)}
                radius="md"
                size="md"
                required
                autoFocus
                error={
                  isRegisterMode && username.length > 0 && username.length < 3
                    ? "At least 3 characters"
                    : undefined
                }
              />

              <PasswordInput
                id="login-password"
                label="Password"
                placeholder={
                  isRegisterMode
                    ? "At least 6 characters"
                    : "Enter your password"
                }
                value={password}
                onChange={(e) => setPassword(e.currentTarget.value)}
                radius="md"
                size="md"
                required
                error={
                  isRegisterMode && password.length > 0 && password.length < 6
                    ? "At least 6 characters"
                    : undefined
                }
              />

              {isRegisterMode && (
                <PasswordInput
                  id="login-confirm-password"
                  label="Confirm Password"
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.currentTarget.value)}
                  radius="md"
                  size="md"
                  required
                  error={
                    confirmPassword.length > 0 && confirmPassword !== password
                      ? "Passwords do not match"
                      : undefined
                  }
                />
              )}

              <Button
                id="login-submit"
                className={classes.submitButton}
                type="submit"
                fullWidth
                radius="md"
                disabled={!validForm || isLoading}
                variant="gradient"
                gradient={{ from: "brand.4", to: "brand.3" }}
                leftIcon={
                  isLoading ? (
                    <Loader size={16} color="white" />
                  ) : isRegisterMode ? (
                    <UserPlus size={18} weight="bold" />
                  ) : (
                    <SignIn size={18} weight="bold" />
                  )
                }>
                {isLoading
                  ? "Please wait..."
                  : isRegisterMode
                  ? "Create Account"
                  : "Sign In"}
              </Button>

              <Group position="center" mt={4}>
                <Text size="sm" color="dimmed">
                  {isRegisterMode
                    ? "Already have an account?"
                    : "Don't have an account?"}
                </Text>
                <Anchor
                  component="button"
                  type="button"
                  className={classes.toggleLink}
                  onClick={toggleMode}>
                  {isRegisterMode ? "Sign in" : "Create one"}
                </Anchor>
              </Group>
            </Stack>
          </form>
        </div>
      </Paper>
    </Box>
  );
}
