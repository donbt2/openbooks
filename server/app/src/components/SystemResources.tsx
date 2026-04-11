import {
  Badge,
  Card,
  Center,
  Group,
  RingProgress,
  SimpleGrid,
  Stack,
  Text,
  Title,
  ThemeIcon,
  Tooltip,
} from "@mantine/core";
import { useEffect, useState, useRef } from "react";
import {
  Cpu,
  Database,
  HardDrive,
  Clock,
  Activity,
  AppWindow,
} from "phosphor-react";
import { getApiURL } from "../state/util";

interface Metrics {
  cpuUsage: number;
  memoryTotal: number;
  memoryUsed: number;
  memoryFree: number;
  diskTotal: number;
  diskUsed: number;
  diskFree: number;
  uptime: number;
  os: string;
  platform: string;
  goVersion: string;
  numGoroutine: number;
}

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

function formatUptime(seconds: number) {
  const d = Math.floor(seconds / (3600 * 24));
  const h = Math.floor((seconds % (3600 * 24)) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);

  const parts = [];
  if (d > 0) parts.push(`${d}d`);
  if (h > 0) parts.push(`${h}h`);
  if (m > 0) parts.push(`${m}m`);
  if (s > 0 || parts.length === 0) parts.push(`${s}s`);
  return parts.join(" ");
}

export default function SystemResources() {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const pollingRef = useRef<number | null>(null);

  const fetchMetrics = async () => {
    try {
      const url = getApiURL();
      url.pathname += "api/admin/system/metrics";
      const res = await fetch(url.href, { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setMetrics(data);
      }
    } catch (err) {
      console.error("Failed to fetch system metrics", err);
    }
  };

  useEffect(() => {
    fetchMetrics();
    pollingRef.current = window.setInterval(fetchMetrics, 3000);
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, []);

  if (!metrics) return <Text size="sm" color="dimmed">Loading system metrics...</Text>;

  const memUsagePercent = (metrics.memoryUsed / metrics.memoryTotal) * 100;
  const diskUsagePercent = (metrics.diskUsed / metrics.diskTotal) * 100;

  return (
    <Stack spacing="lg">
      <Group position="apart">
        <Title order={3}>System Resources</Title>
        <Badge variant="dot" color="green" sx={{ textTransform: 'none' }}>
          Live (every 3s)
        </Badge>
      </Group>

      <SimpleGrid cols={3} breakpoints={[{ maxWidth: "sm", cols: 1 }]}>
        {/* CPU USAGE */}
        <Card shadow="sm" p="lg" radius="md" withBorder>
          <Group position="apart">
            <Stack spacing={0}>
              <Text size="xs" color="dimmed" weight={700} transform="uppercase">
                Processor
              </Text>
              <Text weight={700} size="xl">
                CPU Usage
              </Text>
            </Stack>
            <ThemeIcon color="blue" variant="light" size="xl" radius="md">
              <Cpu size={28} />
            </ThemeIcon>
          </Group>
          <Center sx={{ height: 160 }}>
            <RingProgress
              size={140}
              thickness={12}
              roundCaps
              sections={[{ value: metrics.cpuUsage, color: metrics.cpuUsage > 80 ? 'red' : metrics.cpuUsage > 50 ? 'orange' : 'blue' }]}
              label={
                <Center>
                  <Text weight={700} align="center" size="lg">
                    {metrics.cpuUsage.toFixed(1)}%
                  </Text>
                </Center>
              }
            />
          </Center>
        </Card>

        {/* MEMORY USAGE */}
        <Card shadow="sm" p="lg" radius="md" withBorder>
          <Group position="apart">
            <Stack spacing={0}>
              <Text size="xs" color="dimmed" weight={700} transform="uppercase">
                Memory
              </Text>
              <Text weight={700} size="xl">
                RAM Stats
              </Text>
            </Stack>
            <ThemeIcon color="teal" variant="light" size="xl" radius="md">
              <Database size={28} />
            </ThemeIcon>
          </Group>
          <Center sx={{ height: 160 }}>
            <RingProgress
              size={140}
              thickness={12}
              roundCaps
              sections={[{ value: memUsagePercent, color: "teal" }]}
              label={
                <Stack spacing={0} align="center">
                  <Text weight={700} size="lg">
                    {memUsagePercent.toFixed(1)}%
                  </Text>
                  <Text size="xs" color="dimmed">used</Text>
                </Stack>
              }
            />
          </Center>
          <Group position="apart" mt="md">
            <Text size="xs" color="dimmed">Total Service: {formatBytes(metrics.memoryTotal)}</Text>
            <Text size="xs" color="dimmed">Free: {formatBytes(metrics.memoryFree)}</Text>
          </Group>
        </Card>

        {/* DISK USAGE */}
        <Card shadow="sm" p="lg" radius="md" withBorder>
          <Group position="apart">
            <Stack spacing={0}>
              <Text size="xs" color="dimmed" weight={700} transform="uppercase">
                Storage
              </Text>
              <Text weight={700} size="xl">
                Disk Space
              </Text>
            </Stack>
            <ThemeIcon color="orange" variant="light" size="xl" radius="md">
              <HardDrive size={28} />
            </ThemeIcon>
          </Group>
          <Center sx={{ height: 160 }}>
            <RingProgress
              size={140}
              thickness={12}
              roundCaps
              sections={[{ value: diskUsagePercent, color: "orange" }]}
              label={
                <Stack spacing={0} align="center">
                  <Text weight={700} size="lg">
                    {diskUsagePercent.toFixed(1)}%
                  </Text>
                  <Text size="xs" color="dimmed">capacity</Text>
                </Stack>
              }
            />
          </Center>
          <Group position="apart" mt="md">
            <Tooltip label="Usage for downloads directory">
              <Text size="xs" color="dimmed">Total: {formatBytes(metrics.diskTotal)}</Text>
            </Tooltip>
            <Text size="xs" color="dimmed">Free: {formatBytes(metrics.diskFree)}</Text>
          </Group>
        </Card>
      </SimpleGrid>

      {/* SYSTEM INFO FOOTER */}
      <SimpleGrid cols={4} breakpoints={[{ maxWidth: "sm", cols: 2 }]}>
        <Card withBorder p="xs" radius="md">
          <Group spacing="sm">
            <ThemeIcon color="gray" variant="light">
              <Clock />
            </ThemeIcon>
            <Stack spacing={0}>
              <Text size="xs" color="dimmed">System Uptime</Text>
              <Text size="sm" weight={600}>{formatUptime(metrics.uptime)}</Text>
            </Stack>
          </Group>
        </Card>
        <Card withBorder p="xs" radius="md">
          <Group spacing="sm">
            <ThemeIcon color="gray" variant="light">
              <Activity />
            </ThemeIcon>
            <Stack spacing={0}>
              <Text size="xs" color="dimmed">Active Goroutines</Text>
              <Text size="sm" weight={600}>{metrics.numGoroutine}</Text>
            </Stack>
          </Group>
        </Card>
        <Card withBorder p="xs" radius="md">
          <Group spacing="sm">
            <ThemeIcon color="gray" variant="light">
              <AppWindow />
            </ThemeIcon>
            <Stack spacing={0}>
              <Text size="xs" color="dimmed">Environment</Text>
              <Text size="sm" weight={600}>{metrics.platform} ({metrics.os})</Text>
            </Stack>
          </Group>
        </Card>
        <Card withBorder p="xs" radius="md">
          <Group spacing="sm">
            <ThemeIcon color="gray" variant="light">
              <Text size="xs" weight={900}>GO</Text>
            </ThemeIcon>
            <Stack spacing={0}>
              <Text size="xs" color="dimmed">Go Runtime</Text>
              <Text size="sm" weight={600}>{metrics.goVersion}</Text>
            </Stack>
          </Group>
        </Card>
      </SimpleGrid>
    </Stack>
  );
}
