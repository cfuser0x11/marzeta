import {
  Badge,
  Box,
  Button,
  FormControl,
  FormLabel,
  Grid,
  HStack,
  Input,
  NumberInput,
  NumberInputField,
  Progress,
  Spinner,
  Stat,
  StatHelpText,
  StatLabel,
  StatNumber,
  Text,
  useColorMode,
  VStack,
} from "@chakra-ui/react";
import { ArrowPathIcon } from "@heroicons/react/24/outline";
import { FC, useEffect, useState } from "react";
import { fetch } from "service/http";

export const SystemMonitorApp: FC = () => {
  const { colorMode } = useColorMode();
  const isDark = colorMode === "dark";
  const borderColor = isDark ? "gray.700" : "light-border";

  const [sysStatus, setSysStatus] = useState<any>(null);
  const [loadingSys, setLoadingSys] = useState(false);
  const [pingHost, setPingHost] = useState("1.1.1.1");
  const [pingPort, setPingPort] = useState(443);
  const [pinging, setPinging] = useState(false);
  const [pingResult, setPingResult] = useState<any>(null);

  const loadSysStatus = async () => {
    setLoadingSys(true);
    try {
      const data = await fetch("/plugins/system_monitor/status", { method: "GET" });
      setSysStatus(data);
    } catch {
      // ignore
    } finally {
      setLoadingSys(false);
    }
  };

  const handlePing = async () => {
    setPinging(true);
    setPingResult(null);
    try {
      const data = await fetch("/plugins/system_monitor/ping", {
        method: "POST",
        body: { host: pingHost, port: Number(pingPort) },
      });
      setPingResult(data);
    } catch (err: any) {
      setPingResult({ success: false, message: err?.message || String(err), latency_ms: -1 });
    } finally {
      setPinging(false);
    }
  };

  useEffect(() => {
    loadSysStatus();
    const interval = setInterval(loadSysStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <VStack align="stretch" spacing={5} w="full">
      <HStack justifyContent="space-between">
        <Text fontSize="xs" fontWeight="bold" textTransform="uppercase" color="gray.500">
          Host Metrics & Telemetry
        </Text>
        <Button
          size="xs"
          variant="outline"
          leftIcon={<ArrowPathIcon width="14" />}
          isLoading={loadingSys}
          onClick={loadSysStatus}
        >
          Refresh
        </Button>
      </HStack>

      {sysStatus ? (
        <Grid templateColumns={{ base: "1fr", md: "repeat(3, 1fr)" }} gap={4}>
          {/* CPU Card */}
          <Box p={4} borderRadius="lg" border="1px solid" borderColor={borderColor} bg={isDark ? "gray.750" : "gray.50"}>
            <Stat>
              <StatLabel fontSize="xs" color="gray.500">CPU Usage</StatLabel>
              <StatNumber fontSize="2xl" color="primary.500">
                {sysStatus.cpu?.percent ?? 0}%
              </StatNumber>
              <StatHelpText fontSize="xs" mb={2}>
                {sysStatus.cpu?.cores} Logical Cores
              </StatHelpText>
              <Progress value={sysStatus.cpu?.percent ?? 0} size="sm" colorScheme="primary" borderRadius="full" />
            </Stat>
          </Box>

          {/* Memory Card */}
          <Box p={4} borderRadius="lg" border="1px solid" borderColor={borderColor} bg={isDark ? "gray.750" : "gray.50"}>
            <Stat>
              <StatLabel fontSize="xs" color="gray.500">Memory (RAM)</StatLabel>
              <StatNumber fontSize="2xl" color="green.500">
                {sysStatus.memory?.percent ?? 0}%
              </StatNumber>
              <StatHelpText fontSize="xs" mb={2}>
                {((sysStatus.memory?.used_bytes || 0) / (1024 ** 3)).toFixed(1)} GB /{" "}
                {((sysStatus.memory?.total_bytes || 0) / (1024 ** 3)).toFixed(1)} GB
              </StatHelpText>
              <Progress value={sysStatus.memory?.percent ?? 0} size="sm" colorScheme="green" borderRadius="full" />
            </Stat>
          </Box>

          {/* Disk Card */}
          <Box p={4} borderRadius="lg" border="1px solid" borderColor={borderColor} bg={isDark ? "gray.750" : "gray.50"}>
            <Stat>
              <StatLabel fontSize="xs" color="gray.500">Storage (Disk)</StatLabel>
              <StatNumber fontSize="2xl" color="cyan.500">
                {sysStatus.disk?.percent ?? 0}%
              </StatNumber>
              <StatHelpText fontSize="xs" mb={2}>
                {((sysStatus.disk?.used_bytes || 0) / (1024 ** 3)).toFixed(1)} GB /{" "}
                {((sysStatus.disk?.total_bytes || 0) / (1024 ** 3)).toFixed(1)} GB
              </StatHelpText>
              <Progress value={sysStatus.disk?.percent ?? 0} size="sm" colorScheme="cyan" borderRadius="full" />
            </Stat>
          </Box>
        </Grid>
      ) : (
        <VStack py={8}>
          <Spinner size="md" color="primary.500" />
          <Text fontSize="sm" color="gray.500">Fetching host diagnostics...</Text>
        </VStack>
      )}

      {/* System Info Banner */}
      {sysStatus && (
        <HStack p={3} borderRadius="md" bg={isDark ? "gray.750" : "gray.50"} border="1px solid" borderColor={borderColor} fontSize="xs" spacing={6} flexWrap="wrap">
          <Text><b>OS:</b> {sysStatus.os}</Text>
          <Text><b>Arch:</b> {sysStatus.architecture}</Text>
          <Text><b>Uptime:</b> {Math.floor((sysStatus.uptime_seconds || 0) / 3600)}h {Math.floor(((sysStatus.uptime_seconds || 0) % 3600) / 60)}m</Text>
        </HStack>
      )}

      {/* Ping Utility Box */}
      <Box p={4} borderRadius="lg" border="1px solid" borderColor={borderColor} bg={isDark ? "gray.800" : "white"}>
        <Text fontSize="sm" fontWeight="bold" mb={3}>
          TCP Connectivity & Latency Ping
        </Text>
        <HStack spacing={3} alignItems="flex-end" flexWrap="wrap">
          <FormControl maxW="200px">
            <FormLabel fontSize="xs" mb={1}>Target Host</FormLabel>
            <Input size="sm" value={pingHost} onChange={(e) => setPingHost(e.target.value)} placeholder="1.1.1.1" />
          </FormControl>
          <FormControl maxW="100px">
            <FormLabel fontSize="xs" mb={1}>Port</FormLabel>
            <NumberInput size="sm" value={pingPort} min={1} max={65535} onChange={(_, val) => setPingPort(val)}>
              <NumberInputField />
            </NumberInput>
          </FormControl>
          <Button size="sm" colorScheme="primary" isLoading={pinging} onClick={handlePing}>
            Test Ping
          </Button>
          {pingResult && (
            <HStack spacing={2} pt={1}>
              <Badge colorScheme={pingResult.success ? "green" : "red"} fontSize="xs" p={1} borderRadius="md">
                {pingResult.success ? `${pingResult.latency_ms.toFixed(1)} ms` : "Failed"}
              </Badge>
              <Text fontSize="xs" color="gray.500">{pingResult.message}</Text>
            </HStack>
          )}
        </HStack>
      </Box>
    </VStack>
  );
};
