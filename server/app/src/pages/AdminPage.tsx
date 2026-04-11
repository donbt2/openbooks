import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Container,
  Group,
  Modal,
  PasswordInput,
  ScrollArea,
  Stack,
  Table,
  Text,
  Title,
  Tooltip
} from "@mantine/core";
import { showNotification } from "@mantine/notifications";
import {
  ArrowsClockwise,
  Check,
  Key,
  ShieldCheck,
  ShieldSlash,
  Terminal,
  Trash,
  User,
  Power,
  Monitor,
  X
} from "phosphor-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import SystemResources from "../components/SystemResources";
import { getApiURL } from "../state/util";

interface UserData {
  username: string;
  createdAt: string;
  isAdmin: boolean;
}

export default function AdminPage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetAllModalOpen, setResetAllModalOpen] = useState(false);
  const [restartModalOpen, setRestartModalOpen] = useState(false);
  const [shutdownModalOpen, setShutdownModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const url = getApiURL();
      url.pathname += "api/admin/users";
      const res = await fetch(url.href, { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } catch (err) {
      showNotification({
        title: "Error",
        message: "Failed to fetch users",
        color: "red"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleToggleAdmin = async (targetUsername: string) => {
    try {
      const url = getApiURL();
      url.pathname += "api/admin/users/toggle-admin";
      const res = await fetch(url.href, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ username: targetUsername })
      });
      if (res.ok) {
        showNotification({
          title: "Success",
          message: `Admin status updated for ${targetUsername}`,
          color: "green"
        });
        fetchUsers();
      }
    } catch (err) {
      showNotification({
        title: "Error",
        message: "Action failed",
        color: "red"
      });
    }
  };

  const handleResetPassword = async () => {
    if (!selectedUser || !newPassword) return;
    try {
      const url = getApiURL();
      url.pathname += "api/admin/users/reset-password";
      const res = await fetch(url.href, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ username: selectedUser, password: newPassword })
      });
      if (res.ok) {
        showNotification({
          title: "Success",
          message: `Password reset for ${selectedUser}`,
          color: "green"
        });
        setResetModalOpen(false);
        setNewPassword("");
      }
    } catch (err) {
      showNotification({
        title: "Error",
        message: "Reset failed",
        color: "red"
      });
    }
  };

  const handleResetAllUsers = async () => {
    try {
      const url = getApiURL();
      url.pathname += "api/admin/users";
      const res = await fetch(url.href, {
        method: "DELETE",
        credentials: "include"
      });
      if (res.ok) {
        showNotification({
          title: "System Reset",
          message: "All users have been deleted. You have been logged out.",
          color: "red"
        });
        // Redirect to login/home which will trigger re-auth check
        window.location.href = "/";
      }
    } catch (err) {
      showNotification({
        title: "Error",
        message: "Reset failed",
        color: "red"
      });
    }
  };
 
  const handleRestartServer = async () => {
    try {
      const url = getApiURL();
      url.pathname += "api/admin/system/restart";
      const res = await fetch(url.href, {
        method: "POST",
        credentials: "include"
      });
      if (res.ok) {
        showNotification({
          title: "Restarting",
          message: "The server is restarting. This page will disconnect.",
          color: "blue",
          loading: true
        });
        setRestartModalOpen(false);
      }
    } catch (err) {
      showNotification({ title: "Error", message: "Restart request failed", color: "red" });
    }
  };

  const handleShutdownServer = async () => {
    try {
      const url = getApiURL();
      url.pathname += "api/admin/system/shutdown";
      const res = await fetch(url.href, {
        method: "POST",
        credentials: "include"
      });
      if (res.ok) {
        showNotification({
          title: "Shutting Down",
          message: "The server is shutting down. The app will be unavailable.",
          color: "red"
        });
        setShutdownModalOpen(false);
      }
    } catch (err) {
      showNotification({ title: "Error", message: "Shutdown request failed", color: "red" });
    }
  };

  const rows = users.map((u) => (
    <tr key={u.username}>
      <td>
        <Group spacing="sm">
          <User size={18} weight="bold" />
          <Text size="sm" weight={500}>
            {u.username}
          </Text>
        </Group>
      </td>
      <td>
        <Text size="sm" color="dimmed">
          {new Date(u.createdAt).toLocaleDateString()}
        </Text>
      </td>
      <td>
        {u.isAdmin ? (
          <Badge color="brand" variant="light" leftSection={<ShieldCheck size={12} weight="bold" />}>
            Admin
          </Badge>
        ) : (
          <Badge color="gray" variant="light">
            User
          </Badge>
        )}
      </td>
      <td>
        <Group spacing={8} position="right">
          <Tooltip label="Reset Password">
            <ActionIcon
              color="blue"
              variant="light"
              onClick={() => {
                setSelectedUser(u.username);
                setResetModalOpen(true);
              }}>
              <Key weight="bold" size={16} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label={u.isAdmin ? "Remove Admin" : "Make Admin"}>
            <ActionIcon
              color={u.isAdmin ? "red" : "brand"}
              variant="light"
              onClick={() => handleToggleAdmin(u.username)}>
              {u.isAdmin ? <ShieldSlash weight="bold" size={16} /> : <ShieldCheck weight="bold" size={16} />}
            </ActionIcon>
          </Tooltip>
          <Tooltip label="Open Console">
            <ActionIcon
              color="gray"
              variant="light"
              onClick={() => {
                navigate(`/console/${u.username}`);
              }}>
              <Terminal weight="bold" size={16} />
            </ActionIcon>
          </Tooltip>
        </Group>
      </td>
    </tr>
  ));

  return (
    <Container size="md" sx={{ width: "100%", paddingTop: 40 }}>
      <Stack spacing={40} mb={40}>
        {/* SERVER RESOURCES SECTION */}
        <Card shadow="sm" p="xl" radius="md" withBorder sx={(theme) => ({
            background: theme.colorScheme === "dark" 
              ? theme.fn.rgba(theme.colors.dark[7], 0.5) 
              : theme.white,
            backdropFilter: "blur(10px)"
        })}>
          <SystemResources />
        </Card>

        {/* SERVER MANAGEMENT SECTION */}
        <Card shadow="sm" p="lg" radius="md" withBorder sx={(theme) => ({
            background: theme.colorScheme === "dark" 
              ? theme.fn.rgba(theme.colors.dark[7], 0.5) 
              : theme.white,
            backdropFilter: "blur(10px)"
        })}>
          <Stack>
            <Group position="apart">
              <Group>
                <Monitor size={24} weight="bold" />
                <Title order={2}>Server Management</Title>
              </Group>
            </Group>
            
            <Text size="sm" color="dimmed">
              Physical server operations for the backend instance.
            </Text>

            <Group>
              <Button 
                variant="light" 
                color="blue" 
                leftIcon={<ArrowsClockwise size={18} />}
                onClick={() => setRestartModalOpen(true)}
              >
                Restart Server
              </Button>
              <Button 
                variant="light" 
                color="red" 
                leftIcon={<Power size={18} />}
                onClick={() => setShutdownModalOpen(true)}
              >
                Shutdown Server
              </Button>
            </Group>
          </Stack>
        </Card>

        {/* USER MANAGEMENT SECTION */}
        <Card shadow="sm" p="lg" radius="md" withBorder sx={(theme) => ({
            background: theme.colorScheme === "dark" 
              ? theme.fn.rgba(theme.colors.dark[7], 0.5) 
              : theme.white,
            backdropFilter: "blur(10px)"
        })}>
        <Stack>
          <Group position="apart">
            <Title order={2}>User Management</Title>
            <Group>
              <Button
                variant="subtle"
                leftIcon={<ArrowsClockwise size={18} />}
                onClick={fetchUsers}
                loading={loading}>
                Refresh
              </Button>
              <Button
                variant="light"
                color="red"
                leftIcon={<Trash size={18} />}
                onClick={() => setResetAllModalOpen(true)}>
                Destroy All Users
              </Button>
            </Group>
          </Group>

          <ScrollArea>
            <Table verticalSpacing="md">
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Created</th>
                  <th>Role</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>{rows}</tbody>
            </Table>
          </ScrollArea>
        </Stack>
        </Card>
      </Stack>

      <Modal
        opened={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title={`Reset Password for ${selectedUser}`}
        radius="md">
        <Stack>
          <PasswordInput
            label="New Password"
            placeholder="Enter new password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
          <Group position="right">
            <Button variant="light" color="gray" onClick={() => setResetModalOpen(false)}>
              Cancel
            </Button>
            <Button
              color="brand"
              onClick={handleResetPassword}
              disabled={!newPassword}>
              Reset Password
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal
        opened={resetAllModalOpen}
        onClose={() => setResetAllModalOpen(false)}
        title="DANGER: Destroy All Users?"
        radius="md">
        <Stack>
          <Text size="sm">
            This will permanently delete <b>all registered users</b> (including yourself) and wipe the authentication database. 
            The next person to register will become the new Admin.
          </Text>
          <Group position="right">
            <Button variant="light" color="gray" onClick={() => setResetAllModalOpen(false)}>
              Cancel
            </Button>
            <Button
              color="red"
              onClick={handleResetAllUsers}>
              Yes, Delete Everything
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal
        opened={restartModalOpen}
        onClose={() => setRestartModalOpen(false)}
        title="Restart Server Instance?"
        radius="md"
      >
        <Stack>
          <Text size="sm">
            This will terminate the current Go process. If running in Docker with a restart policy, the container will automatically reboot. 
            All active IRC connections will be dropped.
          </Text>
          <Group position="right">
            <Button variant="light" color="gray" onClick={() => setRestartModalOpen(false)}>
              Cancel
            </Button>
            <Button color="blue" onClick={handleRestartServer}>
              Restart Now
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal
        opened={shutdownModalOpen}
        onClose={() => setShutdownModalOpen(false)}
        title="DANGER: Shutdown Server?"
        radius="md"
      >
        <Stack>
          <Text size="sm">
            This will gracefully terminate the server process. You will need manual access to the host machine or Docker dashboard to start it again.
          </Text>
          <Group position="right">
            <Button variant="light" color="gray" onClick={() => setShutdownModalOpen(false)}>
              Cancel
            </Button>
            <Button color="red" onClick={handleShutdownServer}>
              Confirm Shutdown
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Container>
  );
}
