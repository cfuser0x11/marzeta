import {
  Box,
  Button,
  HStack,
  Input,
  Text,
  useColorMode,
  VStack,
} from "@chakra-ui/react";
import { SparklesIcon } from "@heroicons/react/24/outline";
import { FC, useState } from "react";
import { fetch } from "service/http";

export const HelloWorldApp: FC = () => {
  const { colorMode } = useColorMode();
  const isDark = colorMode === "dark";
  const borderColor = isDark ? "gray.700" : "light-border";

  const [hwName, setHwName] = useState("Admin");
  const [hwLoading, setHwLoading] = useState(false);
  const [hwResponse, setHwResponse] = useState<any>(null);

  const handleHello = async () => {
    setHwLoading(true);
    try {
      const data = await fetch(`/plugins/hello_world/greeting?name=${encodeURIComponent(hwName)}`, {
        method: "GET",
      });
      setHwResponse(data);
    } catch (err: any) {
      setHwResponse({ error: err?.message || String(err) });
    } finally {
      setHwLoading(false);
    }
  };

  return (
    <VStack align="stretch" spacing={4} w="full">
      <Box p={5} borderRadius="lg" border="1px solid" borderColor={borderColor} bg={isDark ? "gray.750" : "gray.50"}>
        <HStack spacing={2} mb={2}>
          <SparklesIcon width="20" color="#3182CE" />
          <Text fontSize="md" fontWeight="bold">Hello World Interactive Service</Text>
        </HStack>
        <Text fontSize="sm" color="gray.500" mb={4}>
          Test dynamic inter-process communication with Marzeta backend API routes.
        </Text>

        <HStack spacing={3} maxW="400px" mb={4}>
          <Input
            size="sm"
            placeholder="Enter name..."
            value={hwName}
            onChange={(e) => setHwName(e.target.value)}
          />
          <Button size="sm" colorScheme="primary" isLoading={hwLoading} onClick={handleHello}>
            Send Request
          </Button>
        </HStack>

        {hwResponse && (
          <Box p={3} borderRadius="md" bg={isDark ? "gray.850" : "white"} border="1px solid" borderColor={borderColor}>
            <Text fontSize="xs" fontWeight="semibold" color="gray.500" mb={1}>RESPONSE:</Text>
            <Text fontSize="sm" fontWeight="bold" color="primary.500" mb={2}>
              {hwResponse.message || JSON.stringify(hwResponse)}
            </Text>
            <Text fontSize="11px" color="gray.400">
              Framework: {hwResponse.framework || "Marzeta Engine"}
            </Text>
          </Box>
        )}
      </Box>
    </VStack>
  );
};
