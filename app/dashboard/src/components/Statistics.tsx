import { Box, BoxProps, Card, chakra, HStack, SimpleGrid, Text } from "@chakra-ui/react";
import {
  ChartBarIcon,
  ChartPieIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import { useDashboard } from "contexts/DashboardContext";
import { FC, PropsWithChildren, ReactElement, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "react-query";
import { fetch } from "service/http";
import { formatBytes, numberWithCommas } from "utils/formatByte";

const TotalUsersIcon = chakra(UsersIcon, {
  baseStyle: {
    w: 5,
    h: 5,
    position: "relative",
    zIndex: "2",
  },
});

const NetworkIcon = chakra(ChartBarIcon, {
  baseStyle: {
    w: 5,
    h: 5,
    position: "relative",
    zIndex: "2",
  },
});

const MemoryIcon = chakra(ChartPieIcon, {
  baseStyle: {
    w: 5,
    h: 5,
    position: "relative",
    zIndex: "2",
  },
});

type StatisticCardProps = {
  title: string;
  content: ReactNode;
  icon: ReactElement;
};

const StatisticCard: FC<PropsWithChildren<StatisticCardProps>> = ({
  title,
  content,
  icon,
}) => {
  return (
    <Card
      px={{ base: 3, sm: 4, xl: 6 }}
      py={5}
      h="88px"
      borderWidth="1px"
      borderColor="light-border"
      bg="#F9FAFB"
      _dark={{ borderColor: "gray.600", bg: "gray.750" }}
      borderStyle="solid"
      boxShadow="none"
      borderRadius="12px"
      width="full"
      display="flex"
      flexDirection="row"
      justifyContent="space-between"
      alignItems="center"
      columnGap={{ base: 2, sm: 3, xl: 4 }}
    >
      <HStack alignItems="center" columnGap={{ base: 2.5, sm: 3, xl: 4 }} minW="fit-content">
        <Box
          p={{ base: 1.5, sm: 2 }}
          flexShrink={0}
          position="relative"
          color="white"
          _before={{
            content: `""`,
            position: "absolute",
            top: 0,
            left: 0,
            bg: "primary.400",
            display: "block",
            w: "full",
            h: "full",
            borderRadius: "5px",
            opacity: ".5",
            z: "1",
          }}
          _after={{
            content: `""`,
            position: "absolute",
            top: "-5px",
            left: "-5px",
            bg: "primary.400",
            display: "block",
            w: "calc(100% + 10px)",
            h: "calc(100% + 10px)",
            borderRadius: "8px",
            opacity: ".4",
            z: "1",
          }}
        >
          {icon}
        </Box>
        <Text
          color="gray.600"
          _dark={{
            color: "gray.300",
          }}
          fontWeight="medium"
          textTransform="capitalize"
          fontSize={{ base: "sm", sm: "md", lg: "sm", xl: "md" }}
          whiteSpace="nowrap"
        >
          {title}
        </Text>
      </HStack>
      <Box
        fontSize={{
          base: "clamp(1.25rem, 5vw, 1.875rem)",
          lg: "clamp(1.35rem, 1.8vw, 1.875rem)",
          "2xl": "3xl",
        }}
        fontWeight="semibold"
        lineHeight="1"
        whiteSpace="nowrap"
        flexShrink={0}
      >
        {content}
      </Box>
    </Card>
  );
};
export const StatisticsQueryKey = "statistics-query-key";
export const Statistics: FC<BoxProps> = (props) => {
  const { version } = useDashboard();
  const { data: systemData } = useQuery({
    queryKey: StatisticsQueryKey,
    queryFn: () => fetch("/system"),
    refetchInterval: 5000,
    onSuccess: ({ version: currentVersion }) => {
      if (version !== currentVersion)
        useDashboard.setState({ version: currentVersion });
    },
  });
  const { t } = useTranslation();
  return (
    <SimpleGrid
      columns={{ base: 1, lg: 3 }}
      spacing={4}
      w="full"
      alignItems="stretch"
      {...props}
    >
      <StatisticCard
        title={t("activeUsers")}
        content={
          systemData && (
            <HStack alignItems="baseline" spacing={1} whiteSpace="nowrap">
              <Text>{numberWithCommas(systemData.users_active)}</Text>
              <Text
                fontWeight="normal"
                fontSize={{
                  base: "clamp(0.75rem, 3vw, 1rem)",
                  lg: "clamp(0.75rem, 1vw, 1.125rem)",
                  "2xl": "lg",
                }}
                as="span"
                display="inline-block"
                pb="2px"
                whiteSpace="nowrap"
                opacity={0.85}
              >
                / {numberWithCommas(systemData.total_user)}
              </Text>
            </HStack>
          )
        }
        icon={<TotalUsersIcon />}
      />
      <StatisticCard
        title={t("dataUsage")}
        content={
          systemData && (
            <Text whiteSpace="nowrap">
              {formatBytes(
                systemData.incoming_bandwidth + systemData.outgoing_bandwidth
              )}
            </Text>
          )
        }
        icon={<NetworkIcon />}
      />
      <StatisticCard
        title={t("memoryUsage")}
        content={
          systemData && (
            <HStack alignItems="baseline" spacing={1} whiteSpace="nowrap">
              <Text>{formatBytes(systemData.mem_used, 1, true)[0]}</Text>
              <Text
                fontWeight="normal"
                fontSize={{
                  base: "clamp(0.65rem, 2.6vw, 0.95rem)",
                  lg: "clamp(0.68rem, 0.9vw, 1.125rem)",
                  "2xl": "lg",
                }}
                as="span"
                display="inline-block"
                pb="2px"
                whiteSpace="nowrap"
                opacity={0.85}
              >
                {formatBytes(systemData.mem_used, 1, true)[1]} /{" "}
                {formatBytes(systemData.mem_total, 1)}
              </Text>
            </HStack>
          )
        }
        icon={<MemoryIcon />}
      />
    </SimpleGrid>
  );
};
